// Reading rpg.actor characters off the AT Protocol network. Everything here
// is a public, unauthenticated read: handles resolve through the public
// Bluesky AppView (or the handle's own domain), sprites come from the rpg.actor
// registry (https://rpg.actor/dev-guide), and the social graph from the
// AppView's public graph endpoints. No session, no app password, no OAuth:
// nothing is ever written.
//
// The functions take their `fetch`, so the server passes the real one and the
// tests a canned one.

export const RPG_ACTOR = "https://rpg.actor";
export const APPVIEW = "https://public.api.bsky.app";
export const PLC_DIRECTORY = "https://plc.directory";
export const BSKY_CDN = "https://cdn.bsky.app";
export const ATMOCHI_COLLECTION = "dev.arigonzalez.atmochi.pet";

export type Fetcher = (url: string, init?: { signal?: AbortSignal; headers?: Record<string, string> }) => Promise<Response>;

/** Who's asking, as the registry's guide asks of polite clients. */
const HEADERS = { "user-agent": "Cozy RPG (bb plugin; reads public AT Protocol records)" };

export interface ActorProfile {
  did: string;
  handle: string;
  displayName: string;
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
  s = s
    .replace(/^at:\/\//i, "")
    .replace(/^@/, "")
    .replace(/\/.*$/, "");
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
  const back = await fetchFollowedBy(
    fetcher,
    did,
    candidates.map((c) => c.did),
    signal,
  );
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

// ---------------------------------------------------------------- atmochi.pet

export interface AtmochiPet {
  did: string;
  handle: string;
  name: string;
  form: string;
  color: string | null;
  spriteCid: string | null;
  animationSpeed: number;
}

const CID_RE = /^[a-zA-Z0-9]{10,120}$/;

export function isCid(s: string): boolean {
  return CID_RE.test(s);
}

/** True for loopback, private, link-local, or local-only hostnames/IPs. */
function isPrivateOrLocalHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return true;
  // IPv4 literals
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (v4) {
    const a = Number(v4[1]);
    const b = Number(v4[2]);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  // IPv6 literals (loopback, unspecified, link-local, unique-local, mapped v4)
  if (h.includes(":")) {
    if (h === "::" || h === "::1" || h.startsWith("fe80:") || h.startsWith("fc") || h.startsWith("fd") || h.startsWith("::ffff:")) return true;
  }
  return false;
}

/** Validate an https:// public PDS origin/endpoint from a DID document. */
function httpsEndpoint(raw: string): string | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" || u.username || u.password) return null;
    if (isPrivateOrLocalHost(u.hostname)) return null;
    return u.origin + u.pathname.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

/** Resolve a DID's Personal Data Server endpoint from its DID document; null when there's none to be had. */
export async function resolvePds(fetcher: Fetcher, did: string, signal?: AbortSignal): Promise<string | null> {
  try {
    return await resolvePdsStrict(fetcher, did, signal);
  } catch {
    return null;
  }
}

/**
 * `resolvePds` for a caller that must tell "no PDS" from "couldn't find out":
 * throws when the DID document can't be read.
 */
export async function resolvePdsStrict(fetcher: Fetcher, did: string, signal?: AbortSignal): Promise<string | null> {
  if (!isDid(did)) return null;
  let docUrl: string;
  if (did.startsWith("did:plc:")) {
    docUrl = `${PLC_DIRECTORY}/${did}`;
  } else if (did.startsWith("did:web:")) {
    // Per the AT Protocol DID spec, only bare domain did:web identifiers are supported (no path segments).
    const rawHost = did.slice("did:web:".length);
    if (!rawHost || rawHost.includes(":")) return null;
    let host: string;
    try {
      host = decodeURIComponent(rawHost).toLowerCase();
    } catch {
      return null;
    }
    if (!HANDLE_RE.test(host) || isPrivateOrLocalHost(host)) return null;
    docUrl = `https://${host}/.well-known/did.json`;
  } else {
    return null;
  }
  const doc = obj(await getJson(fetcher, docUrl, signal));
  const services = Array.isArray(doc.service) ? doc.service : [];
  for (const s of services) {
    const o = obj(s);
    if (o.id === "#atproto_pds" || o.type === "AtprotoPersonalDataServer") {
      const endpoint = httpsEndpoint(str(o.serviceEndpoint));
      if (endpoint) return endpoint;
    }
  }
  return null;
}

/**
 * Fetch the user's `dev.arigonzalez.atmochi.pet` (`rkey: "self"`) record from
 * their PDS. Returns null when the account has no atmochi or the PDS is unreachable.
 * Pass `pdsOverride` to reuse a cached PDS endpoint instead of re-resolving the DID doc.
 */
export async function fetchAtmochiPet(
  fetcher: Fetcher,
  did: string,
  handle: string,
  signal?: AbortSignal,
  pdsOverride?: string | null,
): Promise<AtmochiPet | null> {
  if (!isDid(did)) return null;
  const pds = pdsOverride !== undefined ? (pdsOverride ? httpsEndpoint(pdsOverride) : null) : await resolvePds(fetcher, did, signal);
  if (!pds) return null;
  const url = `${pds}/xrpc/com.atproto.repo.getRecord?repo=${encodeURIComponent(did)}&collection=${encodeURIComponent(ATMOCHI_COLLECTION)}&rkey=self`;
  const res = await fetcher(url, { signal, headers: { accept: "application/json", ...HEADERS } });
  if (res.status === 400 || res.status === 404) return null;
  if (!res.ok) throw new Error(`atmochi pet: HTTP ${res.status}`);
  const body = obj(await res.json());
  const value = obj(body.value);
  const name = str(value.name).trim().slice(0, 64);
  if (!name) return null;
  const form = str(value.form).trim().slice(0, 64) || "blob";
  const colorRaw = str(value.color).trim().slice(0, 64);
  const sheet = obj(value.spriteSheet);
  const blob = obj(sheet.spriteSheet);
  const ref = obj(blob.ref);
  const rawCid = str(ref.$link).trim();
  const spriteCid = isCid(rawCid) ? rawCid : null;
  const rawSpeed = typeof sheet.animationSpeed === "number" && Number.isFinite(sheet.animationSpeed) ? sheet.animationSpeed : 200;
  const animationSpeed = Math.max(50, Math.min(2000, Math.round(rawSpeed)));
  return { did, handle, name, form, color: colorRaw || null, spriteCid, animationSpeed };
}

/** One account's read: its pet, null when it has none, undefined when the read failed and is worth trying again. */
export type PetRead = AtmochiPet | null | undefined;

/**
 * Fetch `atmochi.pet` records for multiple DIDs with bounded concurrency and per-DID
 * timeouts so one slow or unreachable PDS never stalls the rest of the cast. A DID
 * whose read failed is left out of the result (`onItem` gets undefined for it).
 */
export async function fetchAtmochiPetsBatch(
  fetcher: Fetcher,
  entries: readonly { did: string; handle: string; pds?: string | null }[],
  options?: {
    concurrency?: number;
    perDidTimeoutMs?: number;
    signal?: AbortSignal;
    /** Must throw when it can't find out (as `resolvePdsStrict` does), or a failure passes for "no pet". */
    resolvePds?: (did: string, signal?: AbortSignal) => Promise<string | null>;
    onItem?: (did: string, pet: PetRead) => void;
  },
): Promise<Record<string, AtmochiPet | null>> {
  const out: Record<string, AtmochiPet | null> = {};
  if (entries.length === 0) return out;
  const concurrency = Math.max(1, Math.min(options?.concurrency ?? 5, entries.length));
  const perDidTimeoutMs = options?.perDidTimeoutMs ?? 6_000;
  const parentSignal = options?.signal;
  const pdsResolver = options?.resolvePds ?? ((did: string, sig?: AbortSignal) => resolvePdsStrict(fetcher, did, sig));
  let cursor = 0;
  const worker = async () => {
    for (;;) {
      const idx = cursor++;
      if (idx >= entries.length) return;
      const entry = entries[idx]!;
      if (!isDid(entry.did)) {
        out[entry.did] = null;
        options?.onItem?.(entry.did, null);
        continue;
      }
      const timeoutSig = AbortSignal.timeout(perDidTimeoutMs);
      const sig = parentSignal ? AbortSignal.any([parentSignal, timeoutSig]) : timeoutSig;
      let pet: PetRead;
      try {
        const rawPds = entry.pds !== undefined ? entry.pds : await pdsResolver(entry.did, sig);
        const pds = rawPds ? httpsEndpoint(rawPds) : null;
        pet = pds ? await fetchAtmochiPet(fetcher, entry.did, entry.handle, sig, pds) : null;
      } catch {
        pet = undefined;
      }
      if (pet !== undefined) out[entry.did] = pet;
      options?.onItem?.(entry.did, pet);
    }
  };
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return out;
}

async function readPngSheet(res: Response): Promise<Uint8Array | null> {
  if (!res.ok) return null;
  const declared = Number(res.headers.get("content-length") ?? 0);
  if (declared > MAX_SPRITE_BYTES) return null;
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length > MAX_SPRITE_BYTES) return null;
  const size = pngSize(bytes);
  if (!size || size.w % 3 !== 0 || size.h % 4 !== 0 || size.w < 3 || size.h < 4 || size.w > 768 || size.h > 1024) return null;
  return bytes;
}

/**
 * Fetch an atmochi.pet sprite sheet PNG (3×4 walk sheet, typically 72×96 of 24×24 frames).
 * Tries the user's PDS (`com.atproto.sync.getBlob`) first, then Bluesky's image CDN.
 * Pass `pdsOverride` to reuse a cached PDS endpoint instead of re-resolving the DID doc.
 */
export async function fetchAtmochiSprite(
  fetcher: Fetcher,
  did: string,
  cid: string,
  signal?: AbortSignal,
  pdsOverride?: string | null,
): Promise<Uint8Array | null> {
  if (!isDid(did) || !isCid(cid)) return null;
  const pds = pdsOverride !== undefined ? (pdsOverride ? httpsEndpoint(pdsOverride) : null) : await resolvePds(fetcher, did, signal);
  if (pds) {
    try {
      const res = await fetcher(`${pds}/xrpc/com.atproto.sync.getBlob?did=${encodeURIComponent(did)}&cid=${encodeURIComponent(cid)}`, {
        signal,
        headers: { accept: "image/png", ...HEADERS },
      });
      const bytes = await readPngSheet(res);
      if (bytes) return bytes;
    } catch {
      // Fall through to Bluesky's CDN.
    }
  }
  const cdn = await fetcher(`${BSKY_CDN}/img/feed_fullsize/plain/${did}/${cid}@png`, {
    signal,
    headers: { accept: "image/png", ...HEADERS },
  });
  return readPngSheet(cdn);
}
