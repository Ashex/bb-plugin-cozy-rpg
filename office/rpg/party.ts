// The party, in the browser: whose rpg.actor character you are, which
// mutuals' characters stand in for your threads, and their walk sheets once
// they've loaded. The office asks `actorOf(threadId)` and `youActor()` when it
// draws someone; until a sheet is there (or when someone has none) the
// built-in figure is drawn instead, so nothing ever waits on the network.

import { hash } from "../pixel.ts";

/** A decoded walk sheet: 3 columns × 4 rows of frames (rows: down, left, right, up). */
export interface Sheet {
  image: CanvasImageSource;
  frameW: number;
  frameH: number;
}

/** Fetches a sheet's PNG bytes (through the plugin's server in bb, straight from rpg.actor in the preview). */
export type SheetLoader = (did: string) => Promise<Uint8Array | null>;

export interface PartyMember {
  did: string;
  handle: string;
  displayName: string;
}

const sheets = new Map<string, Sheet>();
/** Asked for already: loading, loaded, or known to have none. */
const asked = new Map<string, number>();
const listeners = new Set<() => void>();
let loader: SheetLoader | null = null;
let you: string | null = null;
let crew: PartyMember[] = [];
const cast = new Map<string, string>();
let version = 0;
const castListeners = new Set<() => void>();
let castNotifyScheduled = false;
let epoch = 0;

function notifyCast(): void {
  if (castNotifyScheduled || castListeners.size === 0) return;
  castNotifyScheduled = true;
  queueMicrotask(() => {
    castNotifyScheduled = false;
    for (const fn of castListeners) fn();
  });
}

/** Notified (in a microtask) whenever the set of cast mutual DIDs changes. */
export function onCastChange(fn: () => void): () => void {
  castListeners.add(fn);
  return () => castListeners.delete(fn);
}

/** Don't ask again for a sheet that failed to load for this long. */
const RETRY_MS = 5 * 60_000;

function changed(): void {
  version++;
  for (const fn of listeners) fn();
}

/** Bumps whenever the party or a sheet changes (for caches and re-renders). */
export function partyVersion(): number {
  return version;
}

export function onPartyChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setSheetLoader(fn: SheetLoader | null): void {
  loader = fn;
}

async function decode(bytes: Uint8Array): Promise<Sheet | null> {
  // From a Blob, not a URL: no image request leaves the page.
  const blob = new Blob([bytes as BlobPart], { type: "image/png" });
  const image = await createImageBitmap(blob);
  if (image.width % 3 !== 0 || image.height % 4 !== 0) return null;
  return { image, frameW: image.width / 3, frameH: image.height / 4 };
}

function request(did: string): void {
  const at = asked.get(did);
  if (!loader || (at !== undefined && (sheets.has(did) || Date.now() - at < RETRY_MS))) return;
  asked.set(did, Date.now());
  loader(did)
    .then((bytes) => (bytes ? decode(bytes) : null))
    .then((sheet) => {
      if (!sheet) return;
      sheets.set(did, sheet);
      changed();
    })
    .catch(() => undefined);
}

/** Someone's sheet when it has loaded (asking for it on the way); null until then. */
export function sheetOf(did: string): Sheet | null {
  const s = sheets.get(did);
  if (s) return s;
  request(did);
  return null;
}

/** Put a decoded sheet in directly (the preview, tests). */
export function putSheet(did: string, sheet: Sheet): void {
  sheets.set(did, sheet);
  changed();
}

/**
 * Who's in the party: `youDid` is your own character (null: the built-in
 * you), `members` the characters your threads are played by (empty: the
 * built-in workers), and `rotationEpoch` rotates thread-to-mutual casting.
 */
export function setParty(youDid: string | null, members: PartyMember[], rotationEpoch = 0): void {
  const same =
    you === youDid &&
    epoch === rotationEpoch &&
    crew.length === members.length &&
    crew.every((m, i) => m.did === members[i]!.did);
  if (same) return;
  you = youDid;
  crew = members;
  epoch = rotationEpoch;
  cast.clear();
  if (you) request(you);
  changed();
  notifyCast();
}

/** The rotation epoch the current casting was made in. */
export function partyEpoch(): number {
  return epoch;
}

/** DIDs currently cast to live threads. */
export function castDids(): string[] {
  return [...new Set(cast.values())];
}

export function youActor(): string | null {
  return you;
}

/**
 * The party member who plays a thread, if any. Each thread ranks the members
 * its own way (by a hash of thread, rotation epoch, and DID, so the same
 * thread keeps its character within an epoch and rotates across epochs) and
 * takes the first one nobody else has. A character plays one thread at a time:
 * with more threads than members, the rest keep the office's own figures.
 */
export function memberOf(threadId: string): PartyMember | null {
  if (crew.length === 0) return null;
  const hit = cast.get(threadId);
  if (hit !== undefined) return crew.find((m) => m.did === hit) ?? null;
  const taken = new Set(cast.values());
  const free = crew.filter((m) => !taken.has(m.did));
  if (free.length === 0) return null;
  const rank = (m: PartyMember) => hash(`${threadId}|${epoch}|${m.did}`);
  const pick = free.reduce((best, m) => (rank(m) < rank(best) || (rank(m) === rank(best) && m.did < best.did) ? m : best));
  cast.set(threadId, pick.did);
  notifyCast();
  return pick;
}

/**
 * The threads there are now: characters whose thread is gone are free to play
 * another. (Threads that found the party full are asked again as well.)
 */
export function keepCast(threadIds: Iterable<string>): void {
  const live = new Set(threadIds);
  let freed = false;
  for (const id of [...cast.keys()]) {
    if (live.has(id)) continue;
    cast.delete(id);
    freed = true;
  }
  if (freed) {
    changed();
    notifyCast();
  }
}

export function actorOf(threadId: string): string | null {
  return memberOf(threadId)?.did ?? null;
}

/** Start over (tests). */
export function resetParty(): void {
  sheets.clear();
  asked.clear();
  cast.clear();
  you = null;
  crew = [];
  epoch = 0;
  loader = null;
  version++;
}
