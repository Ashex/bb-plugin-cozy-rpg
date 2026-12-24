// Reading rpg.actor characters off the AT Protocol network. Everything here
// is a public, unauthenticated read: handles resolve through the public
// Bluesky AppView (or the handle's own domain), sprites and inventories come
// from the rpg.actor registry (https://rpg.actor/dev-guide), and the social
// graph from the AppView's public graph endpoints. No session, no app
// password, no OAuth: nothing is ever written.
//
// The functions take their `fetch`, so the server passes the real one and the
// tests a canned one.

export const RPG_ACTOR = "https://rpg.actor";
export const APPVIEW = "https://public.api.bsky.app";

export type Fetcher = (url: string, init?: { signal?: AbortSignal; headers?: Record<string, string> }) => Promise<Response>;

/** Who's asking, as the registry's guide asks of polite clients. */
const HEADERS = { "user-agent": "Cozy RPG (bb plugin; reads public actor.rpg.* data)" };

export interface ActorProfile {
  did: string;
  handle: string;
  displayName: string;
}

/** Something the character holds (an `equipment.rpg.item` record, as the registry indexes it). */
export interface ActorItem {
  title: string;
  /** The slot or layer it belongs to ("tops", "righthand", …); empty when unknown. */
  category: string;
  description: string;
}

const DID_RE = /^did:(?:plc:[a-z2-7]{24}|web:[A-Za-z0-9.%:_-]{1,200})$/;
const HANDLE_RE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export function isDid(s: string): boolean {
  return DID_RE.test(s);
}

/**
 * What someone typed for "your handle", tidied: "@Alice.Example.com",
 * "at://alice.example.com" and a bsky.app profile link all become
 * "alice.example.com"; a DID stays a DID. Null when it's neither.
 */
export function normalizeIdentifier(raw: string): string | null {
  let s = raw.trim();
  if (!s) return null;
  const profile = /^https?:\/\/[^/]+\/profile\/([^/?#]+)/i.exec(s);
  if (profile) s = decodeURIComponent(profile[1]!);
  s = s.replace(/^at:\/\//i, "").replace(/^@/, "").replace(/\/.*$/, "");
  if (isDid(s)) return s;
  s = s.toLowerCase();
  return s.length <= 253 && HANDLE_RE.test(s) ? s : null;
}

async function getJson(fetcher: Fetcher, url: string, signal?: AbortSignal): Promise<unknown> {
  const res = await fetcher(url, { signal, headers: { accept: "application/json", ...HEADERS } });
  if (!res.ok) throw new Error(`${new URL(url).host}: HTTP ${res.status}`);
  return res.json();
}

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const str = (v: unknown): string => (typeof v === "string" ? v : "");

/**
 * A handle's DID: asked of the public AppView first, then of the handle's own
 * domain (`/.well-known/atproto-did`), the way the protocol defines it. A DID
 * comes straight back.
 */
export async function resolveDid(fetcher: Fetcher, identifier: string, signal?: AbortSignal): Promise<string | null> {
  if (isDid(identifier)) return identifier;
  if (!HANDLE_RE.test(identifier)) return null;
  try {
    const did = str(obj(await getJson(fetcher, `${APPVIEW}/xrpc/com.atproto.identity.resolveHandle?handle=${encodeURIComponent(identifier)}`, signal)).did);
    if (isDid(did)) return did;
  } catch {
    // Not on the AppView (or it's down): the handle's own domain knows.
  }
  try {
    const res = await fetcher(`https://${identifier}/.well-known/atproto-did`, { signal, headers: HEADERS });
    if (!res.ok) return null;
    const did = (await res.text()).trim();
    return isDid(did) ? did : null;
  } catch {
    return null;
  }
}

/** Handle and display name from the public AppView; a bare DID when it doesn't know them. */
export async function fetchProfile(fetcher: Fetcher, did: string, signal?: AbortSignal): Promise<ActorProfile> {
  try {
    const p = obj(await getJson(fetcher, `${APPVIEW}/xrpc/app.bsky.actor.getProfile?actor=${encodeURIComponent(did)}`, signal));
    const handle = str(p.handle) || did;
    return { did, handle, displayName: str(p.displayName).trim() || handle };
  } catch {
    return { did, handle: did, displayName: did };
  }
}

/** Every DID in the rpg.actor registry that has a sprite. */
export async function fetchSpriteActors(fetcher: Fetcher, signal?: AbortSignal): Promise<Set<string>> {
  const body = obj(await getJson(fetcher, `${RPG_ACTOR}/api/actors`, signal));
  const out = new Set<string>();
  for (const a of Array.isArray(body.actors) ? body.actors : []) {
    const o = obj(a);
    const did = str(o.did);
    if (o.hasSprite === true && isDid(did)) out.add(did);
  }
  return out;
}

/** How many follows are read at most (100 a page). */
export const MAX_FOLLOW_PAGES = 50;
/** `app.bsky.graph.getRelationships` takes this many `others` a call. */
const RELATIONSHIP_BATCH = 30;
/** More adventurers than this never fit the hall anyway. */
export const MAX_MUTUALS = 60;

/** Everyone `did` follows, with their handles (public; up to MAX_FOLLOW_PAGES × 100). */
export async function fetchFollows(fetcher: Fetcher, did: string, signal?: AbortSignal): Promise<ActorProfile[]> {
  const out: ActorProfile[] = [];
  let cursor = "";
  for (let page = 0; page < MAX_FOLLOW_PAGES; page++) {
    const url = `${APPVIEW}/xrpc/app.bsky.graph.getFollows?actor=${encodeURIComponent(did)}&limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
    const body = obj(await getJson(fetcher, url, signal));
    for (const f of Array.isArray(body.follows) ? body.follows : []) {
      const o = obj(f);
      const d = str(o.did);
      if (!isDid(d)) continue;
      const handle = str(o.handle) || d;
      out.push({ did: d, handle, displayName: str(o.displayName).trim() || handle });
    }
    cursor = str(body.cursor);
    if (!cursor) break;
  }
  return out;
}

/** Which of `others` follow `did` back (public relationship lookups, 30 at a time). */
export async function fetchFollowedBy(fetcher: Fetcher, did: string, others: string[], signal?: AbortSignal): Promise<Set<string>> {
  const out = new Set<string>();
  for (let i = 0; i < others.length; i += RELATIONSHIP_BATCH) {
    const batch = others.slice(i, i + RELATIONSHIP_BATCH);
    const url = `${APPVIEW}/xrpc/app.bsky.graph.getRelationships?actor=${encodeURIComponent(did)}&${batch.map((o) => `others=${encodeURIComponent(o)}`).join("&")}`;
    const body = obj(await getJson(fetcher, url, signal));
    for (const r of Array.isArray(body.relationships) ? body.relationships : []) {
      const o = obj(r);
      if (str(o.followedBy) && str(o.following)) out.add(str(o.did));
    }
  }
  return out;
}

/**
 * Your mutuals who have an rpg.actor sprite: the people you follow, narrowed
 * to the registry's sprite holders, then to those who follow you back.
 */
export async function fetchMutualActors(fetcher: Fetcher, did: string, signal?: AbortSignal): Promise<ActorProfile[]> {
  const [follows, withSprite] = await Promise.all([fetchFollows(fetcher, did, signal), fetchSpriteActors(fetcher, signal)]);
  const seen = new Set<string>();
  const candidates = follows.filter((f) => f.did !== did && withSprite.has(f.did) && !seen.has(f.did) && seen.add(f.did));
  if (candidates.length === 0) return [];
  const back = await fetchFollowedBy(fetcher, did, candidates.map((c) => c.did), signal);
  return candidates.filter((c) => back.has(c.did)).slice(0, MAX_MUTUALS);
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
/** A walk sheet is a few kilobytes; anything near this isn't one. */
export const MAX_SPRITE_BYTES = 512_000;

/** Width and height from a PNG's header, or null when the bytes aren't a PNG. */
export function pngSize(bytes: Uint8Array): { w: number; h: number } | null {
  if (bytes.length < 24 || PNG_SIGNATURE.some((b, i) => bytes[i] !== b)) return null;
  const be = (o: number) => ((bytes[o]! << 24) | (bytes[o + 1]! << 16) | (bytes[o + 2]! << 8) | bytes[o + 3]!) >>> 0;
  // The first chunk is always IHDR: length (4), "IHDR" (4), width (4), height (4).
  if (String.fromCharCode(bytes[12]!, bytes[13]!, bytes[14]!, bytes[15]!) !== "IHDR") return null;
  return { w: be(16), h: be(20) };
}

/**
 * An actor's walk sheet in the registry's standard form (a 144×192 PNG: 3
 * columns of 48×48 frames, rows facing down, left, right, up), with whatever
 * they have equipped composed in. Null when they have no sprite.
 */
export async function fetchSprite(fetcher: Fetcher, did: string, signal?: AbortSignal): Promise<Uint8Array | null> {
  if (!isDid(did)) return null;
  const res = await fetcher(`${RPG_ACTOR}/api/sprite/normalized?did=${encodeURIComponent(did)}`, { signal, headers: { accept: "image/png", ...HEADERS } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`rpg.actor sprite: HTTP ${res.status}`);
  const declared = Number(res.headers.get("content-length") ?? 0);
  if (declared > MAX_SPRITE_BYTES) return null;
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length > MAX_SPRITE_BYTES) return null;
  const size = pngSize(bytes);
  // Three columns and four rows of whole frames, and not a poster.
  if (!size || size.w % 3 !== 0 || size.h % 4 !== 0 || size.w < 3 || size.h < 4 || size.w > 768 || size.h > 1024) return null;
  return bytes;
}

/** What the character holds, as the registry's equipment index lists it. */
export async function fetchItems(fetcher: Fetcher, did: string, signal?: AbortSignal): Promise<ActorItem[]> {
  if (!isDid(did)) return [];
  const body = obj(await getJson(fetcher, `${RPG_ACTOR}/api/equipment?player=${encodeURIComponent(did)}`, signal));
  const out: ActorItem[] = [];
  for (const raw of Object.values(obj(body.items))) {
    const o = obj(raw);
    const title = str(o.title).trim() || str(o.item).trim();
    if (!title) continue;
    out.push({ title: title.slice(0, 80), category: str(o.category).slice(0, 40), description: str(o.description).trim().slice(0, 200) });
    if (out.length >= 40) break;
  }
  return out;
}
