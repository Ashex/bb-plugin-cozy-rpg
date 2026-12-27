// The office asking the server for cast mutuals' pets: once per DID and
// rotation epoch, also when the cast rotates while a request is out.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createMutualPetFetcher } from "./rpg/mutualPetFetch.ts";
import type { OfficePet } from "./rpg/pet.ts";

const pet = (name: string): OfficePet => ({ did: "did:plc:x", handle: "x.example", name, form: "blob", color: null, spriteCid: null, animationSpeed: 200 });

/** A fetcher over a made-up casting, whose requests answer only when told to. */
function harness() {
  const state = { active: true, epoch: 1, cast: ["a", "b"] };
  const stored = new Map<string, OfficePet | null>();
  /** `answer` names a pet for each DID asked, or for only those listed (the server leaves out failed reads). */
  const calls: { dids: string[]; answer: (name: string, only?: string[]) => Promise<void>; fail: () => Promise<void> }[] = [];
  const settle = () => new Promise<void>((r) => setImmediate(r));
  const fetchMissing = createMutualPetFetcher({
    active: () => state.active,
    epoch: () => state.epoch,
    castDids: () => state.cast,
    has: (did) => stored.has(did),
    ask: (dids) =>
      new Promise((resolve, reject) => {
        calls.push({
          dids,
          answer: (name, only = dids) => {
            resolve({ pets: Object.fromEntries(only.map((d) => [d, pet(name)])) });
            return settle();
          },
          fail: () => {
            reject(new Error("offline"));
            return settle();
          },
        });
      }),
    store: (pets) => {
      for (const [d, p] of Object.entries(pets)) stored.set(d, p);
    },
  });
  return { state, stored, calls, fetchMissing };
}

test("each cast DID is asked for once: not while in flight, not once answered", async () => {
  const h = harness();
  h.fetchMissing();
  h.fetchMissing();
  h.state.cast = ["a", "b", "c"];
  h.fetchMissing();
  assert.deepEqual(
    h.calls.map((c) => c.dids),
    [["a", "b"], ["c"]],
  );
  await h.calls[0]!.answer("Mochi");
  await h.calls[1]!.answer("Pebble");
  h.fetchMissing();
  assert.equal(h.calls.length, 2);
  assert.equal(h.stored.get("c")?.name, "Pebble");
});

test("nothing is asked off pet day, and a failed request is asked again", async () => {
  const h = harness();
  h.state.active = false;
  h.fetchMissing();
  assert.equal(h.calls.length, 0);
  h.state.active = true;
  h.fetchMissing();
  await h.calls[0]!.fail();
  assert.equal(h.stored.size, 0);
  assert.equal(h.calls.length, 1);
  h.fetchMissing();
  assert.equal(h.calls.length, 2);
});

test("a DID the reply leaves out is asked for again the next time round", async () => {
  const h = harness();
  h.fetchMissing();
  await h.calls[0]!.answer("Mochi", ["a"]);
  assert.equal(h.stored.has("b"), false);
  // Not at once: on the next tick.
  assert.equal(h.calls.length, 1);
  h.fetchMissing();
  assert.deepEqual(h.calls[1]!.dids, ["b"]);
  await h.calls[1]!.answer("Pebble");
  assert.equal(h.stored.get("b")?.name, "Pebble");
  h.fetchMissing();
  assert.equal(h.calls.length, 2);
});

test("a rotation mid-request: the old answer is dropped and the new casting asked for", async () => {
  const h = harness();
  h.fetchMissing();
  h.state.epoch = 2;
  // A DID still cast after the rotation is asked again, though its old request is still out.
  h.fetchMissing();
  assert.deepEqual(
    h.calls.map((c) => c.dids),
    [
      ["a", "b"],
      ["a", "b"],
    ],
  );
  await h.calls[0]!.answer("Old");
  assert.equal(h.stored.size, 0);
  // The old request finishing didn't free the new one's DIDs.
  h.fetchMissing();
  assert.equal(h.calls.length, 2);
  await h.calls[1]!.answer("New");
  assert.equal(h.stored.get("a")?.name, "New");
});

test("an answer outlived by a rotation asks again by itself", async () => {
  const h = harness();
  h.fetchMissing();
  h.state.epoch = 2;
  await h.calls[0]!.answer("Old");
  assert.equal(h.stored.size, 0);
  assert.deepEqual(
    h.calls.map((c) => c.dids),
    [
      ["a", "b"],
      ["a", "b"],
    ],
  );
  await h.calls[1]!.answer("New");
  assert.equal(h.stored.get("b")?.name, "New");
});
