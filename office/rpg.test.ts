// The rpg.actor party: reading characters off the network (with a canned
// fetch: no test talks to the real one) and casting them as threads.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import {
  APPVIEW,
  ATMOCHI_COLLECTION,
  BSKY_CDN,
  fetchAtmochiPet,
  fetchAtmochiPetsBatch,
  fetchAtmochiSprite,
  fetchFollowedBy,
  fetchMutualActors,
  fetchSprite,
  isCid,
  isDid,
  MAX_SPRITE_BYTES,
  normalizeIdentifier,
  PLC_DIRECTORY,
  pngSize,
  resolveDid,
  resolvePds,
  resolvePdsStrict,
  RPG_ACTOR,
  type Fetcher,
} from "./rpg/atproto.ts";
import { actorOf, castDids, keepCast, memberOf, partyVersion, resetParty, setParty, youActor } from "./rpg/party.ts";
import { expireMutualPets, hasMutualPetEntry, mutualPetOf, officePet, petVersion, resetPet, setMutualPets, setOfficePet } from "./rpg/pet.ts";
import { createMutualPetCache } from "./rpg/mutualPetCache.ts";
import { DEFAULT_PET_DAY, isPetDay, localDateKey, petDayChipTitle, petDayHint, petDayOf, petDayToAnnounce, resolvePetDay } from "./rpg/petDay.ts";

const did = (n: number) =>
  `did:plc:${n
    .toString(32)
    .padStart(24, "a")
    .replace(/[018 9]/g, "b")}`;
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
  });
  await fetchMutualActors(net.fetcher, ME);
  await fetchSprite(net.fetcher, ME);
  assert.ok(net.asked.length >= 4);
  for (const h of net.headers) for (const name of Object.keys(h)) assert.ok(!/^(authorization|cookie|dpop)$/i.test(name), name);
});

test("mutuals are follows with a sprite who follow back", async () => {
  // 2 and 3 are followed and have sprites; only 2 follows back. 4 follows back but has no sprite; 5 isn't followed.
  const relationshipCalls: string[][] = [];
  const net = canned({
    [`${APPVIEW}/xrpc/app.bsky.graph.getFollows`]: (u) =>
      u.searchParams.get("cursor")
        ? {
            follows: [
              { did: did(4), handle: "d.example" },
              { did: "not-a-did", handle: "x" },
            ],
          }
        : {
            follows: [
              { did: did(2), handle: "b.example", displayName: " Bee " },
              { did: did(3), handle: "c.example" },
              { did: did(2), handle: "b.example" },
            ],
            cursor: "next",
          },
    [`${APPVIEW}/xrpc/app.bsky.graph.getRelationships`]: (u) => {
      const others = u.searchParams.getAll("others");
      relationshipCalls.push(others);
      return {
        relationships: others.map((o) => ({
          did: o,
          following: `at://${ME}/app.bsky.graph.follow/1`,
          ...(o === did(2) ? { followedBy: `at://${o}/app.bsky.graph.follow/1` } : {}),
        })),
      };
    },
    [`${RPG_ACTOR}/api/actors`]: () => ({
      actors: [
        { did: did(2), hasSprite: true },
        { did: did(3), hasSprite: true },
        { did: did(4), hasSprite: false },
        { did: did(5), hasSprite: true },
      ],
    }),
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
  await fetchFollowedBy(
    net.fetcher,
    ME,
    Array.from({ length: 65 }, (_, i) => did(100 + i)),
  );
  assert.deepEqual(sizes, [30, 30, 5]);
});

test("a sprite is a walk sheet or nothing", async () => {
  const sheet = (body: Uint8Array | string, status = 200) =>
    canned({ [`${RPG_ACTOR}/api/sprite/normalized`]: () => new Response(body as BodyInit, { status }) }).fetcher;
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
  assert.deepEqual(
    ["t1", "t2", "t3"].map((t) => actorOf(t)),
    cast,
  );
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

const SAMPLE_CID = "bafkreihdwdcefgh4dqkjv67uzcmw7ojee6xedzdetojuzjevtenxquvyku";
const SAMPLE_PDS = "https://pds.example";

test("CID validation accepts base32/base58 CIDs and rejects junk", () => {
  assert.ok(isCid(SAMPLE_CID));
  assert.ok(isCid("QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"));
  for (const bad of ["", "short", "../../etc/passwd", "cid with spaces", `${SAMPLE_CID}?x=1`]) {
    assert.ok(!isCid(bad), bad);
  }
});

test("resolvePds resolves did:plc and did:web and requires https", async () => {
  const plc = canned({
    [`${PLC_DIRECTORY}/${ME}`]: () => ({
      service: [{ id: "#atproto_pds", type: "AtprotoPersonalDataServer", serviceEndpoint: `${SAMPLE_PDS}/` }],
    }),
  });
  assert.equal(await resolvePds(plc.fetcher, ME), SAMPLE_PDS);

  const web = canned({
    "https://alice.example/.well-known/did.json": () => ({
      service: [{ id: "#atproto_pds", serviceEndpoint: "https://web-pds.example" }],
    }),
  });
  assert.equal(await resolvePds(web.fetcher, "did:web:alice.example"), "https://web-pds.example");

  const insecure = canned({
    [`${PLC_DIRECTORY}/${ME}`]: () => ({
      service: [{ id: "#atproto_pds", serviceEndpoint: "http://localhost:2583" }],
    }),
  });
  assert.equal(await resolvePds(insecure.fetcher, ME), null);

  // Reject did:web with paths, backslashes, or local/private hosts.
  const none = canned({});
  for (const badDid of [
    "did:web:alice.example:users:alice",
    "did:web:alice.example:%2e%2e",
    "did:web:alice.example%5cevil.example",
    "did:web:localhost",
    "did:web:foo.local",
  ]) {
    assert.equal(await resolvePds(none.fetcher, badDid), null, badDid);
  }
  assert.deepEqual(none.asked, []);

  // Reject private/loopback/link-local HTTPS serviceEndpoints.
  for (const badEndpoint of [
    "https://127.0.0.1",
    "https://10.0.0.1",
    "https://192.168.1.1",
    "https://172.16.0.1",
    "https://169.254.169.254",
    "https://localhost",
    "https://[::1]",
  ]) {
    const priv = canned({
      [`${PLC_DIRECTORY}/${ME}`]: () => ({
        service: [{ id: "#atproto_pds", serviceEndpoint: badEndpoint }],
      }),
    });
    assert.equal(await resolvePds(priv.fetcher, ME), null, badEndpoint);
  }
});

test("fetchAtmochiPet reads dev.arigonzalez.atmochi.pet self record defensively", async () => {
  const net = canned({
    [`${PLC_DIRECTORY}/${ME}`]: () => ({
      service: [{ id: "#atproto_pds", serviceEndpoint: SAMPLE_PDS }],
    }),
    [`${SAMPLE_PDS}/xrpc/com.atproto.repo.getRecord`]: (u) => {
      assert.equal(u.searchParams.get("collection"), ATMOCHI_COLLECTION);
      assert.equal(u.searchParams.get("rkey"), "self");
      return {
        value: {
          name: "  Mochi  ",
          form: "partypuff",
          color: "lavender",
          spriteSheet: {
            spriteSheet: { $type: "blob", ref: { $link: SAMPLE_CID }, mimeType: "image/png" },
            animationSpeed: 180,
          },
        },
      };
    },
  });
  assert.deepEqual(await fetchAtmochiPet(net.fetcher, ME, "alice.example"), {
    did: ME,
    handle: "alice.example",
    name: "Mochi",
    form: "partypuff",
    color: "lavender",
    spriteCid: SAMPLE_CID,
    animationSpeed: 180,
  });

  const missing = canned({
    [`${PLC_DIRECTORY}/${ME}`]: () => ({
      service: [{ id: "#atproto_pds", serviceEndpoint: SAMPLE_PDS }],
    }),
    [`${SAMPLE_PDS}/xrpc/com.atproto.repo.getRecord`]: () => new Response("RecordNotFound", { status: 400 }),
  });
  assert.equal(await fetchAtmochiPet(missing.fetcher, ME, "alice.example"), null);

  // Defense-in-depth: insecure or private PDS overrides are rejected without issuing requests.
  const none = canned({});
  assert.equal(await fetchAtmochiPet(none.fetcher, ME, "alice.example", undefined, "http://127.0.0.1:2583"), null);
  assert.equal(await fetchAtmochiPet(none.fetcher, ME, "alice.example", undefined, "https://169.254.169.254"), null);
  assert.deepEqual(none.asked, []);
  const rejected = await fetchAtmochiPetsBatch(none.fetcher, [
    { did: did(2), handle: "m2.example", pds: "http://127.0.0.1:2583" },
    { did: did(3), handle: "m3.example", pds: "https://169.254.169.254" },
  ]);
  assert.deepEqual(rejected, { [did(2)]: null, [did(3)]: null });
  assert.deepEqual(none.asked, []);

  // A sprite's rejected PDS is never asked either, nor re-resolved: only Bluesky's public CDN is.
  for (const badPds of ["http://127.0.0.1:2583", "https://169.254.169.254"]) {
    const cdnOnly = canned({ [`${BSKY_CDN}/`]: () => new Response(png(72, 96) as BodyInit) });
    assert.equal((await fetchAtmochiSprite(cdnOnly.fetcher, ME, SAMPLE_CID, undefined, badPds))?.length, 33);
    assert.deepEqual(cdnOnly.asked, [`${BSKY_CDN}/img/feed_fullsize/plain/${ME}/${SAMPLE_CID}@png`], badPds);
  }
});

test("fetchAtmochiSprite tries PDS first, falls back to CDN, and validates PNG", async () => {
  const fromPds = canned({
    [`${PLC_DIRECTORY}/${ME}`]: () => ({
      service: [{ id: "#atproto_pds", serviceEndpoint: SAMPLE_PDS }],
    }),
    [`${SAMPLE_PDS}/xrpc/com.atproto.sync.getBlob`]: () => new Response(png(72, 96) as BodyInit),
  });
  assert.equal((await fetchAtmochiSprite(fromPds.fetcher, ME, SAMPLE_CID))?.length, 33);
  assert.equal(fromPds.asked.filter((u) => u.startsWith(BSKY_CDN)).length, 0);

  const fallbackCdn = canned({
    [`${PLC_DIRECTORY}/${ME}`]: () => ({
      service: [{ id: "#atproto_pds", serviceEndpoint: SAMPLE_PDS }],
    }),
    [`${SAMPLE_PDS}/xrpc/com.atproto.sync.getBlob`]: () => new Response("gone", { status: 404 }),
    [`${BSKY_CDN}/img/feed_fullsize/plain/`]: () => new Response(png(72, 96) as BodyInit),
  });
  assert.equal((await fetchAtmochiSprite(fallbackCdn.fetcher, ME, SAMPLE_CID))?.length, 33);
  assert.equal(fallbackCdn.asked.filter((u) => u.startsWith(BSKY_CDN)).length, 1);

  const none = canned({});
  assert.equal(await fetchAtmochiSprite(none.fetcher, "bad-did", SAMPLE_CID), null);
  assert.equal(await fetchAtmochiSprite(none.fetcher, ME, "../bad"), null);
  assert.deepEqual(none.asked, []);
});

test("officePet state tracks set and reset", () => {
  resetPet();
  assert.equal(officePet(), null);
  const pet = { did: ME, handle: "alice.example", name: "Mochi", form: "blob", color: "mint", spriteCid: SAMPLE_CID, animationSpeed: 200 };
  setOfficePet(pet);
  assert.deepEqual(officePet(), pet);
  setOfficePet(null);
  assert.equal(officePet(), null);
});

test("petDay defaults to Friday, checks local weekdays, and handles midnight rollover", () => {
  assert.equal(DEFAULT_PET_DAY, "fri");
  assert.equal(petDayOf("tue"), "tue");
  assert.equal(petDayOf("off"), "off");
  assert.equal(petDayOf("bogus"), "fri");
  assert.equal(petDayOf(undefined), "fri");

  // 2026-12-24 is Thursday, 2026-12-25 is Friday in local time.
  const thuNight = new Date(2026, 11, 24, 23, 59, 59);
  const friMidnight = new Date(2026, 11, 25, 0, 0, 0);
  assert.equal(isPetDay("fri", thuNight), false);
  assert.equal(isPetDay("thu", thuNight), true);
  assert.equal(isPetDay("fri", friMidnight), true);
  assert.equal(isPetDay("off", friMidnight), false);
  assert.equal(localDateKey(thuNight), "2026-12-24");
  assert.equal(localDateKey(friMidnight), "2026-12-25");

  // Unloaded party (null) must never trigger pet day prematurely, even on Friday.
  assert.deepEqual(resolvePetDay(null, friMidnight), { today: false, mutualPets: false });
  assert.deepEqual(resolvePetDay({ petDay: "off", crew: "mutuals" }, friMidnight), { today: false, mutualPets: false });
  assert.deepEqual(resolvePetDay({ petDay: "fri", crew: "generic" }, friMidnight), { today: true, mutualPets: false });
  assert.deepEqual(resolvePetDay({ petDay: "fri", crew: "mutuals" }, friMidnight), { today: true, mutualPets: true });
});

test("pet day is announced once per local day, and never before the party has loaded", () => {
  const friday = new Date(2026, 11, 25, 9);
  const nextFriday = new Date(2027, 0, 1, 9);
  const party = { petDay: "fri" as const, crew: "mutuals" };
  assert.equal(petDayToAnnounce(null, null, friday), null);
  assert.equal(petDayToAnnounce(undefined, null, friday), null);
  assert.equal(petDayToAnnounce(party, null, friday), "2026-12-25");
  assert.equal(petDayToAnnounce(party, "2026-12-25", friday), null);
  assert.equal(petDayToAnnounce(party, "2026-12-25", nextFriday), "2027-01-01");
  // Crossing midnight into pet day with the office open.
  assert.equal(petDayToAnnounce(party, null, new Date(2026, 11, 24, 23, 59, 59)), null);
  assert.equal(petDayToAnnounce(party, null, new Date(2026, 11, 25, 0, 0, 0)), "2026-12-25");
  // The day is announced with generic adventurers too; only the mutuals' pets need mutuals.
  assert.equal(petDayToAnnounce({ petDay: "fri", crew: "generic" }, null, friday), "2026-12-25");
  assert.equal(petDayToAnnounce({ petDay: "off", crew: "mutuals" }, null, friday), null);
});

test("rotationEpoch rotates active thread casting across mutuals and tracks castDids", () => {
  const members = [member(2), member(3), member(4), member(5), member(6), member(7)];
  setParty(ME, members, 0);
  const v0 = partyVersion();
  const epoch0 = ["t1", "t2", "t3", "t4"].map((id) => actorOf(id));
  assert.equal(castDids().length, 4);
  // Same epoch stays deterministic.
  assert.deepEqual(
    ["t1", "t2", "t3", "t4"].map((id) => actorOf(id)),
    epoch0,
  );

  // Advancing rotationEpoch clears the cast, bumps partyVersion, and changes at least one assignment.
  setParty(ME, members, 1);
  assert.ok(partyVersion() > v0);
  assert.deepEqual(castDids(), []);
  const epoch1 = ["t1", "t2", "t3", "t4"].map((id) => actorOf(id));
  assert.equal(new Set(epoch1).size, 4);
  assert.notDeepEqual(epoch1, epoch0);
});

test("mutual pet store caches hits and misses without touching boss officePet", () => {
  resetPet();
  const bossPet = { did: ME, handle: "me.example", name: "BossPuff", form: "blob", color: "butter", spriteCid: SAMPLE_CID, animationSpeed: 200 };
  const m2Pet = { did: did(2), handle: "m2.example", name: "Boba", form: "cat", color: "lavender", spriteCid: SAMPLE_CID, animationSpeed: 180 };
  setOfficePet(bossPet);
  const vBefore = petVersion();
  assert.equal(hasMutualPetEntry(did(2)), false);
  assert.equal(mutualPetOf(did(2)), null);

  setMutualPets({ [did(2)]: m2Pet, [did(3)]: null });
  assert.ok(petVersion() > vBefore);
  assert.equal(hasMutualPetEntry(did(2)), true);
  assert.equal(hasMutualPetEntry(did(3)), true);
  assert.deepEqual(mutualPetOf(did(2)), m2Pet);
  assert.equal(mutualPetOf(did(3)), null);
  assert.deepEqual(officePet(), bossPet);

  // A rotation: due for another read, but shown until an answer replaces it.
  expireMutualPets();
  assert.equal(hasMutualPetEntry(did(2)), false);
  assert.equal(hasMutualPetEntry(did(3)), false);
  assert.deepEqual(mutualPetOf(did(2)), m2Pet);
  assert.deepEqual(officePet(), bossPet);
  // A reply that leaves it out (a failed read) changes nothing; the same record again settles it.
  setMutualPets({});
  assert.equal(hasMutualPetEntry(did(2)), false);
  assert.deepEqual(mutualPetOf(did(2)), m2Pet);
  setMutualPets({ [did(2)]: m2Pet });
  assert.equal(hasMutualPetEntry(did(2)), true);
  expireMutualPets();
  setMutualPets({ [did(2)]: null });
  assert.equal(hasMutualPetEntry(did(2)), true);
  assert.equal(mutualPetOf(did(2)), null);
});

test("fetchAtmochiPetsBatch bounds concurrency and tolerates per-DID failures", async () => {
  let inFlight = 0;
  let maxInFlight = 0;
  const pdsLookups: string[] = [];
  const entries = [2, 3, 4, 5, 6].map((n) => ({ did: did(n), handle: `m${n}.example` }));
  const fetcher: Fetcher = async (url) => {
    inFlight++;
    maxInFlight = Math.max(maxInFlight, inFlight);
    await new Promise((r) => setTimeout(r, 10));
    inFlight--;
    const u = new URL(url);
    const repo = u.searchParams.get("repo");
    if (repo === did(3)) return new Response("boom", { status: 500 });
    if (repo === did(4)) return new Response("RecordNotFound", { status: 400 });
    return Response.json({ value: { name: `Pet-${repo?.slice(-2)}`, form: "blob", color: "mint" } });
  };
  const res = await fetchAtmochiPetsBatch(fetcher, entries, {
    concurrency: 2,
    resolvePds: async (d) => {
      pdsLookups.push(d);
      return SAMPLE_PDS;
    },
  });
  assert.ok(maxInFlight <= 2, `expected max concurrency <= 2, got ${maxInFlight}`);
  assert.equal(pdsLookups.length, 5);
  assert.ok(res[did(2)]?.name.startsWith("Pet-"));
  // A 500 is a failure, left out to be tried again; a missing record is a definite none.
  assert.ok(!(did(3) in res));
  assert.equal(res[did(4)], null);
  assert.ok(res[did(5)]?.name.startsWith("Pet-"));
  assert.ok(res[did(6)]?.name.startsWith("Pet-"));
});

test("a second batch through the cache's resolver resolves no PDS again", async () => {
  const lookups: string[] = [];
  const net = canned({
    [`${PLC_DIRECTORY}/`]: (u) => {
      lookups.push(u.pathname.slice(1));
      return { service: [{ id: "#atproto_pds", serviceEndpoint: SAMPLE_PDS }] };
    },
    [`${SAMPLE_PDS}/xrpc/com.atproto.repo.getRecord`]: () => ({ value: { name: "Mochi" } }),
  });
  const cache = createMutualPetCache({ fetcher: net.fetcher, handleOf: () => undefined });
  const entries = [2, 3, 4].map((n) => ({ did: did(n), handle: `m${n}.example` }));
  const options = { resolvePds: (d: string, signal?: AbortSignal) => cache.readPds(d, signal) };
  await fetchAtmochiPetsBatch(net.fetcher, entries, options);
  const second = await fetchAtmochiPetsBatch(net.fetcher, entries, options);
  assert.equal(second[did(2)]?.name, "Mochi");
  assert.deepEqual(lookups.sort(), entries.map((e) => e.did).sort());
});

test("a DID document that can't be read is a failure; one with no PDS is a definite none", async () => {
  const down = canned({ [`${PLC_DIRECTORY}/`]: () => new Response("boom", { status: 503 }) });
  await assert.rejects(resolvePdsStrict(down.fetcher, ME));
  assert.equal(await resolvePds(down.fetcher, ME), null);
  assert.deepEqual(await fetchAtmochiPetsBatch(down.fetcher, [{ did: ME, handle: "me.example" }]), {});
  const bare = canned({ [`${PLC_DIRECTORY}/`]: () => ({ service: [] }) });
  assert.equal(await resolvePdsStrict(bare.fetcher, ME), null);
  assert.deepEqual(await fetchAtmochiPetsBatch(bare.fetcher, [{ did: ME, handle: "me.example" }]), { [ME]: null });
  // Not a DID at all: none, and nothing asked.
  const none = canned({});
  assert.deepEqual(await fetchAtmochiPetsBatch(none.fetcher, [{ did: "nope", handle: "x" }]), { nope: null });
  assert.deepEqual(none.asked, []);
});

test("the pet day copy only promises mutuals' pets when mutuals play the threads", () => {
  assert.equal(petDayHint("fri", "mutuals", false), "Every Friday, cast mutuals with an atmochi.pet bring them in.");
  assert.equal(petDayHint("fri", "mutuals", true), "Today is Bring Your Pet to Work Day! Cast mutuals with an atmochi.pet bring them in.");
  assert.equal(petDayHint("fri", "generic", false), "Every Friday is announced, but with generic adventurers no mutuals' pets come: pick Mutuals for that.");
  assert.equal(
    petDayHint("fri", "generic", true),
    "Today is Bring Your Pet to Work Day! With generic adventurers no mutuals' pets come: pick Mutuals for that.",
  );
  assert.equal(petDayHint("off", "generic", false), petDayHint("off", "mutuals", false));
  assert.equal(petDayChipTitle("tue", "mutuals"), "Mutuals bring their atmochi.pet every Tuesday");
  assert.match(petDayChipTitle("tue", "generic"), /every Tuesday \(no mutuals' pets/);
  assert.equal(petDayChipTitle("off", "generic"), "Turn off Bring Your Pet to Work Day");
});
