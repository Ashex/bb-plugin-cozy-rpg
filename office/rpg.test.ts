// The rpg.actor party: reading characters off the network (with a canned
// fetch: no test talks to the real one) and casting them as threads.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { APPVIEW, fetchFollowedBy, fetchItems, fetchMutualActors, fetchSprite, isDid, MAX_SPRITE_BYTES, normalizeIdentifier, pngSize, resolveDid, RPG_ACTOR, type Fetcher } from "./rpg/atproto.ts";
import { actorOf, keepCast, memberOf, resetParty, setParty, youActor } from "./rpg/party.ts";

const did = (n: number) => `did:plc:${n.toString(32).padStart(24, "a").replace(/[018 9]/g, "b")}`;
const ME = did(1);

/** A fetch that answers from a table of URL prefixes, and notes what was asked. */
function canned(routes: Record<string, (url: URL) => Response | unknown>): { fetcher: Fetcher; asked: string[]; headers: Record<string, string>[] } {
  const asked: string[] = [];
  const headers: Record<string, string>[] = [];
  const fetcher: Fetcher = async (url, init) => {
    asked.push(url);
    headers.push(init?.headers ?? {});
    const hit = Object.keys(routes).find((prefix) => url.startsWith(prefix));
    if (!hit) return new Response("not found", { status: 404 });
    const out = routes[hit]!(new URL(url));
    return out instanceof Response ? out : Response.json(out);
  };
  return { fetcher, asked, headers };
}

function png(w: number, h: number, extra = 0): Uint8Array {
  const b = new Uint8Array(33 + extra);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  new DataView(b.buffer).setUint32(16, w);
  new DataView(b.buffer).setUint32(20, h);
  return b;
}

test("handles are tidied, DIDs kept, anything else refused", () => {
  assert.equal(normalizeIdentifier(" @Alice.Example.COM "), "alice.example.com");
  assert.equal(normalizeIdentifier("at://alice.example.com/app.bsky.feed.post/3k"), "alice.example.com");
  assert.equal(normalizeIdentifier("https://bsky.app/profile/alice.example.com"), "alice.example.com");
  assert.equal(normalizeIdentifier(ME), ME);
  for (const bad of ["", "alice", "alice..com", "a b.com", "https://evil.example/x?y", "did:plc:short", "alice.example.com:8080", "-a.com"]) {
    assert.equal(normalizeIdentifier(bad), null, bad);
  }
  assert.ok(isDid("did:web:example.com"));
  assert.ok(!isDid("did:plc:UPPERCASEUPPERCASEUPPERC"));
});

test("a handle resolves through the AppView, then through its own domain", async () => {
  const viaAppView = canned({ [`${APPVIEW}/xrpc/com.atproto.identity.resolveHandle`]: () => ({ did: ME }) });
  assert.equal(await resolveDid(viaAppView.fetcher, "alice.example.com"), ME);
  assert.equal(viaAppView.asked.length, 1);

  const viaDomain = canned({ "https://alice.example.com/.well-known/atproto-did": () => new Response(`${ME}\n`) });
  assert.equal(await resolveDid(viaDomain.fetcher, "alice.example.com"), ME);

  const nowhere = canned({ "https://alice.example.com/.well-known/atproto-did": () => new Response("<html>not a did</html>") });
  assert.equal(await resolveDid(nowhere.fetcher, "alice.example.com"), null);
  // A DID needs no lookup; something that is neither is never put in a URL.
  const none = canned({});
  assert.equal(await resolveDid(none.fetcher, ME), ME);
  assert.equal(await resolveDid(none.fetcher, "evil.example/x"), null);
  assert.deepEqual(none.asked, []);
});

test("nothing that is read carries credentials", async () => {
  const net = canned({
    [`${APPVIEW}/xrpc/app.bsky.graph.getFollows`]: () => ({ follows: [{ did: did(2), handle: "b.example" }] }),
    [`${APPVIEW}/xrpc/app.bsky.graph.getRelationships`]: () => ({ relationships: [] }),
    [`${RPG_ACTOR}/api/actors`]: () => ({ actors: [{ did: did(2), hasSprite: true }] }),
    [`${RPG_ACTOR}/api/sprite/normalized`]: () => new Response(png(144, 192) as BodyInit),
    [`${RPG_ACTOR}/api/equipment`]: () => ({ items: {} }),
  });
  await fetchMutualActors(net.fetcher, ME);
  await fetchSprite(net.fetcher, ME);
  await fetchItems(net.fetcher, ME);
  assert.ok(net.asked.length >= 5);
  for (const h of net.headers) for (const name of Object.keys(h)) assert.ok(!/^(authorization|cookie|dpop)$/i.test(name), name);
});

test("mutuals are follows with a sprite who follow back", async () => {
  // 2 and 3 are followed and have sprites; only 2 follows back. 4 follows back but has no sprite; 5 isn't followed.
  const relationshipCalls: string[][] = [];
  const net = canned({
    [`${APPVIEW}/xrpc/app.bsky.graph.getFollows`]: (u) =>
      u.searchParams.get("cursor")
        ? { follows: [{ did: did(4), handle: "d.example" }, { did: "not-a-did", handle: "x" }] }
        : { follows: [{ did: did(2), handle: "b.example", displayName: " Bee " }, { did: did(3), handle: "c.example" }, { did: did(2), handle: "b.example" }], cursor: "next" },
    [`${APPVIEW}/xrpc/app.bsky.graph.getRelationships`]: (u) => {
      const others = u.searchParams.getAll("others");
      relationshipCalls.push(others);
      return {
        relationships: others.map((o) => ({ did: o, following: `at://${ME}/app.bsky.graph.follow/1`, ...(o === did(2) ? { followedBy: `at://${o}/app.bsky.graph.follow/1` } : {}) })),
      };
    },
    [`${RPG_ACTOR}/api/actors`]: () => ({ actors: [{ did: did(2), hasSprite: true }, { did: did(3), hasSprite: true }, { did: did(4), hasSprite: false }, { did: did(5), hasSprite: true }] }),
  });
  assert.deepEqual(await fetchMutualActors(net.fetcher, ME), [{ did: did(2), handle: "b.example", displayName: "Bee" }]);
  // Only sprite holders were asked about, each once.
  assert.deepEqual(relationshipCalls, [[did(2), did(3)]]);
});

test("relationships are asked 30 at a time", async () => {
  const sizes: number[] = [];
  const net = canned({
    [`${APPVIEW}/xrpc/app.bsky.graph.getRelationships`]: (u) => {
      sizes.push(u.searchParams.getAll("others").length);
      return { relationships: [] };
    },
  });
  await fetchFollowedBy(net.fetcher, ME, Array.from({ length: 65 }, (_, i) => did(100 + i)));
  assert.deepEqual(sizes, [30, 30, 5]);
});

test("a sprite is a walk sheet or nothing", async () => {
  const sheet = (body: Uint8Array | string, status = 200) => canned({ [`${RPG_ACTOR}/api/sprite/normalized`]: () => new Response(body as BodyInit, { status }) }).fetcher;
  assert.deepEqual(pngSize(png(144, 192)), { w: 144, h: 192 });
  assert.equal(pngSize(new TextEncoder().encode("<html>an error page, long enough to hold a header</html>")), null);
  assert.equal((await fetchSprite(sheet(png(144, 192)), ME))?.length, 33);
  assert.equal(await fetchSprite(sheet("no sprite", 404), ME), null);
  assert.equal(await fetchSprite(sheet("<html>oops</html>"), ME), null);
  // Not three columns by four rows of whole frames; a poster; a file too big to be a sheet.
  assert.equal(await fetchSprite(sheet(png(100, 192)), ME), null);
  assert.equal(await fetchSprite(sheet(png(3000, 4000)), ME), null);
  assert.equal(await fetchSprite(sheet(png(144, 192, MAX_SPRITE_BYTES)), ME), null);
  await assert.rejects(fetchSprite(sheet("down", 503), ME));
  // Never asked for something that isn't a DID.
  const none = canned({});
  assert.equal(await fetchSprite(none.fetcher, "../../etc/passwd"), null);
  assert.deepEqual(none.asked, []);
});

test("an inventory is read from the equipment index", async () => {
  const net = canned({
    [`${RPG_ACTOR}/api/equipment`]: () => ({ items: { a: { title: "Spear", category: "lefthand", description: "Pointy" }, b: { item: "bag_of_gold" }, c: { description: "nameless" }, d: "junk" } }),
  });
  assert.deepEqual(await fetchItems(net.fetcher, ME), [
    { title: "Spear", category: "lefthand", description: "Pointy" },
    { title: "bag_of_gold", category: "", description: "" },
  ]);
});

const member = (n: number) => ({ did: did(n), handle: `m${n}.example`, displayName: `M${n}` });

beforeEach(() => resetParty());

test("without a party, everyone is the built-in figure", () => {
  assert.equal(youActor(), null);
  assert.equal(actorOf("t1"), null);
});

test("each party member plays one thread, the same one every time", () => {
  setParty(ME, [member(2), member(3), member(4)]);
  assert.equal(youActor(), ME);
  const cast = ["t1", "t2", "t3"].map((t) => actorOf(t));
  assert.equal(new Set(cast).size, 3);
  assert.ok(cast.every((d) => d !== null && d !== ME));
  // Asked again, and in another order after starting over: the same casting for a thread on its own.
  assert.deepEqual(["t1", "t2", "t3"].map((t) => actorOf(t)), cast);
  const first = actorOf("t1");
  resetParty();
  setParty(ME, [member(4), member(3), member(2)]);
  assert.equal(actorOf("t1"), first);
});

test("more threads than members: the rest keep the built-in figures, until someone is free", () => {
  setParty(null, [member(2), member(3)]);
  const a = actorOf("t1");
  const b = actorOf("t2");
  assert.ok(a && b && a !== b);
  assert.equal(actorOf("t3"), null);
  // t1 is archived: its character can play t3.
  keepCast(["t2", "t3"]);
  assert.equal(actorOf("t3"), a);
  assert.equal(actorOf("t2"), b);
  assert.equal(memberOf("t3")?.handle, a === did(2) ? "m2.example" : "m3.example");
});

test("a new party recasts everyone", () => {
  setParty(null, [member(2)]);
  assert.equal(actorOf("t1"), did(2));
  setParty(null, [member(3)]);
  assert.equal(actorOf("t1"), did(3));
  setParty(null, []);
  assert.equal(actorOf("t1"), null);
});
