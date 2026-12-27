// The server's cache of mutuals' atmochi.pets, with a fetch that answers only
// when told to, so a rotation can land while a read is out.
import assert from "node:assert/strict";
import { test } from "node:test";
import { PLC_DIRECTORY, type Fetcher } from "./rpg/atproto.ts";
import { createMutualPetCache } from "./rpg/mutualPetCache.ts";

const did = (letter: string) => `did:plc:${letter.repeat(24)}`;
const A = did("a");
const B = did("b");
const PDS = "https://pds.example";

/** PDS lookups answer at once; each getRecord waits for `answer`. */
function held() {
  /** `answer` takes a pet's name, null for no record, or an HTTP error status. */
  const records: { repo: string; answer: (name: string | number | null) => void }[] = [];
  const asked: string[] = [];
  const fetcher: Fetcher = async (url) => {
    asked.push(url);
    if (url.startsWith(PLC_DIRECTORY)) return Response.json({ service: [{ id: "#atproto_pds", serviceEndpoint: PDS }] });
    const repo = new URL(url).searchParams.get("repo")!;
    return new Promise<Response>((resolve) => {
      records.push({
        repo,
        answer: (name) =>
          resolve(
            typeof name === "number"
              ? new Response("error", { status: name })
              : name === null
                ? new Response("RecordNotFound", { status: 400 })
                : Response.json({ value: { name } }),
          ),
      });
    });
  };
  /** Wait until `n` records have been asked for. */
  const askedFor = async (n: number) => {
    for (let i = 0; i < 100 && records.length < n; i++) await new Promise((r) => setImmediate(r));
    assert.equal(records.length, n);
  };
  return { fetcher, records, asked, askedFor };
}

test("pets and misses are cached, shared while in flight, and read with one PDS lookup a DID", async () => {
  const net = held();
  const cache = createMutualPetCache({ fetcher: net.fetcher, handleOf: (d) => (d === A ? "a.example" : undefined) });
  const first = cache.readMutualPets([A, B, A, "not-a-did"]);
  const second = cache.readMutualPets([A]);
  await net.askedFor(2);
  for (const r of net.records) r.answer(r.repo === A ? "Mochi" : null);
  assert.equal((await first)[A]?.name, "Mochi");
  assert.equal((await first)[A]?.handle, "a.example");
  assert.equal((await first)[B], null);
  assert.deepEqual(Object.keys(await first).sort(), [A, B]);
  assert.equal((await second)[A]?.name, "Mochi");
  // Both are cached now: nothing more is asked.
  const before = net.asked.length;
  const again = await cache.readMutualPets([A, B]);
  assert.equal(again[A]?.name, "Mochi");
  assert.equal(again[B], null);
  assert.equal(net.asked.length, before);
  assert.equal(net.asked.filter((u) => u.startsWith(PLC_DIRECTORY)).length, 2);
});

test("a rotation mid-read: the old answer stays out of the cache and leaves the new read in flight", async () => {
  const net = held();
  const cache = createMutualPetCache({ fetcher: net.fetcher, handleOf: () => undefined });
  const old = cache.readMutualPets([A]);
  await net.askedFor(1);
  cache.reset();
  const fresh = cache.readMutualPets([A]);
  // Not shared with the read from before the rotation.
  await net.askedFor(2);
  net.records[0]!.answer("Old");
  assert.equal((await old)[A]?.name, "Old");
  // The old read finishing didn't drop the new one's in-flight entry: a third caller shares it.
  const third = cache.readMutualPets([A]);
  await new Promise((r) => setImmediate(r));
  assert.equal(net.records.length, 2);
  net.records[1]!.answer("New");
  assert.equal((await fresh)[A]?.name, "New");
  assert.equal((await third)[A]?.name, "New");
  assert.equal((await cache.readMutualPets([A]))[A]?.name, "New");
  assert.equal(net.records.length, 2);
});

test("an old read answering last doesn't overwrite the newer one", async () => {
  const net = held();
  const cache = createMutualPetCache({ fetcher: net.fetcher, handleOf: () => undefined });
  const old = cache.readMutualPets([A]);
  await net.askedFor(1);
  cache.reset();
  const fresh = cache.readMutualPets([A]);
  await net.askedFor(2);
  net.records[1]!.answer("New");
  await fresh;
  net.records[0]!.answer("Old");
  await old;
  assert.equal((await cache.readMutualPets([A]))[A]?.name, "New");
});

test("one PDS failing doesn't hold back the others", async () => {
  const fetcher: Fetcher = async (url) => {
    if (url === `${PLC_DIRECTORY}/${A}`) throw new Error("down");
    if (url.startsWith(PLC_DIRECTORY)) return Response.json({ service: [{ id: "#atproto_pds", serviceEndpoint: PDS }] });
    return Response.json({ value: { name: "Pebble" } });
  };
  const cache = createMutualPetCache({ fetcher, handleOf: () => undefined });
  const got = await cache.readMutualPets([A, B]);
  assert.ok(!(A in got));
  assert.equal(got[B]?.name, "Pebble");
});

test("a failed read is left out, kept for under a minute, then read again", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  let up = false;
  let asked = 0;
  const fetcher: Fetcher = async (url) => {
    asked++;
    if (!up) throw new Error("no network yet");
    if (url.startsWith(PLC_DIRECTORY)) return Response.json({ service: [{ id: "#atproto_pds", serviceEndpoint: PDS }] });
    return new URL(url).searchParams.get("repo") === A ? Response.json({ value: { name: "Mochi" } }) : new Response("RecordNotFound", { status: 400 });
  };
  const cache = createMutualPetCache({ fetcher, handleOf: () => undefined });
  assert.deepEqual(await cache.readMutualPets([A, B]), {});
  // Within the failure's time it isn't read again, and still isn't called "no pet".
  up = true;
  const before = asked;
  t.mock.timers.tick(30_000);
  assert.deepEqual(await cache.readMutualPets([A, B]), {});
  assert.equal(asked, before);
  t.mock.timers.tick(30_000);
  const got = await cache.readMutualPets([A, B]);
  assert.equal(got[A]?.name, "Mochi");
  // No record: a definite null, present, and kept for the hour.
  assert.ok(B in got);
  assert.equal(got[B], null);
  const settled = asked;
  t.mock.timers.tick(30 * 60_000);
  assert.equal((await cache.readMutualPets([B]))[B], null);
  assert.equal(asked, settled);
});

test("a caller sharing a read that fails gets no answer for it either", async () => {
  const net = held();
  const cache = createMutualPetCache({ fetcher: net.fetcher, handleOf: () => undefined });
  const first = cache.readMutualPets([A]);
  const second = cache.readMutualPets([A]);
  await net.askedFor(1);
  net.records[0]!.answer(500);
  assert.deepEqual(await first, {});
  assert.deepEqual(await second, {});
});
