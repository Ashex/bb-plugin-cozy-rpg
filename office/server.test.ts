// The server's party lookup, run for real against a made-up bb and network.
import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import type { Party } from "../contract.ts";
import { APPVIEW, RPG_ACTOR } from "./rpg/atproto.ts";
import { ROTATION_MS } from "./rpg/rotation.ts";
import plugin from "../server.ts";

const did = (letter: string) => `did:plc:${letter.repeat(24)}`;
const ME = did("a");

/** A sheet-shaped PNG header: three columns by four rows. */
function png(): Uint8Array {
  const b = new Uint8Array(33);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  new DataView(b.buffer).setUint32(16, 144);
  new DataView(b.buffer).setUint32(20, 192);
  return b;
}

/** The plugin's server over a network that can be taken down, or made to hold its follow lists back. */
async function server(t: TestContext) {
  t.mock.timers.enable({ apis: ["Date"], now: 30_000 * ROTATION_MS + 1_000 });
  const net = {
    /** "down": nothing answers. "no-follows": only the follow list fails. */
    state: "up" as "up" | "down" | "no-follows",
    mutuals: ["b"],
    /** When set, each follow list waits here for its turn to answer. */
    held: null as (() => void)[] | null,
  };
  t.mock.method(globalThis, "fetch", async (input: string) => {
    const url = new URL(input);
    if (net.state === "down") throw new TypeError("fetch failed");
    if (input.startsWith(`${APPVIEW}/xrpc/com.atproto.identity.resolveHandle`)) return Response.json({ did: ME });
    if (input.startsWith(`${APPVIEW}/xrpc/app.bsky.actor.getProfile`)) return Response.json({ handle: "me.example" });
    if (input.startsWith(`${APPVIEW}/xrpc/app.bsky.graph.getFollows`)) {
      if (net.state === "no-follows") return new Response("boom", { status: 502 });
      const follows = net.mutuals.map((letter) => ({ did: did(letter), handle: `${letter}.example` }));
      if (net.held) await new Promise<void>((resolve) => net.held!.push(resolve));
      return Response.json({ follows });
    }
    if (input.startsWith(`${APPVIEW}/xrpc/app.bsky.graph.getRelationships`)) {
      return Response.json({ relationships: url.searchParams.getAll("others").map((o) => ({ did: o, following: "at://x", followedBy: "at://y" })) });
    }
    if (input.startsWith(`${RPG_ACTOR}/api/actors`)) return Response.json({ actors: ["b", "c"].map((letter) => ({ did: did(letter), hasSprite: true })) });
    if (input.startsWith(`${RPG_ACTOR}/api/sprite/normalized`)) return new Response(png() as BodyInit);
    return new Response("not found", { status: 404 });
  });
  const settings = { rpgHandle: "me.example", rpgCrew: "mutuals", petDay: "fri" };
  const handlers: { party?: (input: { force: boolean }) => Promise<Party> } = {};
  await plugin({
    settings: { define: () => ({ get: async () => settings, experimental_set: async (next: Partial<typeof settings>) => void Object.assign(settings, next) }) },
    rpc: { register: (_: unknown, registered: typeof handlers) => Object.assign(handlers, registered) },
    events: { on: () => undefined },
    log: { warn: () => undefined },
  } as unknown as BbPluginApi);
  const party = () => handlers.party!({ force: false });
  const mutuals = (p: Party) => p.mutuals.map((m) => m.handle);
  return { net, settings, party, mutuals, later: (ms: number) => t.mock.timers.tick(ms) };
}

test("a recheck of the mutuals that fails keeps the ones from before, and says so", async (t) => {
  const s = await server(t);
  assert.deepEqual(s.mutuals(await s.party()), ["b.example"]);
  for (const state of ["no-follows", "down"] as const) {
    s.net.state = state;
    // Past the party's 30 minutes, and then across a rotation.
    for (const wait of [31 * 60_000, ROTATION_MS]) {
      s.later(wait);
      const stale = await s.party();
      assert.deepEqual(s.mutuals(stale), ["b.example"], state);
      assert.equal(stale.you?.handle, "me.example", state);
      assert.match(stale.error ?? "", /keeping the ones from before/, state);
    }
  }
  // Back again: the new list, and no complaint.
  s.net.state = "up";
  s.net.mutuals = ["c"];
  s.later(31 * 60_000);
  const fresh = await s.party();
  assert.deepEqual(s.mutuals(fresh), ["c.example"]);
  assert.equal(fresh.error, null);
});

test("another handle's lookup failing doesn't inherit these mutuals", async (t) => {
  const s = await server(t);
  await s.party();
  s.settings.rpgHandle = "other.example";
  s.net.state = "down";
  const other = await s.party();
  assert.deepEqual(other.mutuals, []);
  assert.equal(other.you, null);
});

test("a lookup from before a rotation that answers last doesn't overwrite the newer one", async (t) => {
  const s = await server(t);
  s.net.held = [];
  const heldFor = async (n: number) => {
    for (let i = 0; i < 100 && s.net.held!.length < n; i++) await new Promise((r) => setImmediate(r));
    assert.equal(s.net.held!.length, n);
  };
  const old = s.party();
  await heldFor(1);
  s.later(ROTATION_MS);
  s.net.mutuals = ["c"];
  const fresh = s.party();
  await heldFor(2);
  s.net.held[1]!();
  assert.deepEqual(s.mutuals(await fresh), ["c.example"]);
  s.net.held[0]!();
  await old;
  s.net.held = null;
  assert.deepEqual(s.mutuals(await s.party()), ["c.example"]);
});
