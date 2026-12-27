// atmochi.pet companions in the browser, the user's own and (on pet day) cast
// mutuals': metadata and decoded walk sheets (3 columns × 4 rows, rows: down, left, right, up), cached by
// DID + sprite CID so evolutions and outfit changes refresh automatically.

import type { Sheet } from "./party.ts";

export interface OfficePet {
  did: string;
  handle: string;
  name: string;
  form: string;
  color: string | null;
  spriteCid: string | null;
  animationSpeed: number;
}

/** Fetches an atmochi sprite sheet's PNG bytes by DID and blob CID. */
export type PetSheetLoader = (did: string, cid: string) => Promise<Uint8Array | null>;

const sheets = new Map<string, Sheet>();
const asked = new Map<string, number>();
const listeners = new Set<() => void>();
let loader: PetSheetLoader | null = null;
let current: OfficePet | null = null;
const mutualPets = new Map<string, OfficePet | null>();
/** Entries from before a rotation: still what's shown, but due to be read again. */
const expired = new Set<string>();
let version = 0;

const RETRY_MS = 5 * 60_000;

function changed(): void {
  version++;
  for (const fn of listeners) fn();
}

export function petVersion(): number {
  return version;
}

export function onPetChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setPetLoader(fn: PetSheetLoader | null): void {
  loader = fn;
}

async function decode(bytes: Uint8Array): Promise<Sheet | null> {
  const blob = new Blob([bytes as BlobPart], { type: "image/png" });
  const image = await createImageBitmap(blob);
  if (image.width % 3 !== 0 || image.height % 4 !== 0) return null;
  return { image, frameW: image.width / 3, frameH: image.height / 4 };
}

function keyOf(pet: OfficePet): string | null {
  return pet.spriteCid ? `${pet.did}|${pet.spriteCid}` : null;
}

function request(did: string, cid: string): void {
  const key = `${did}|${cid}`;
  const at = asked.get(key);
  if (!loader || (at !== undefined && (sheets.has(key) || Date.now() - at < RETRY_MS))) return;
  asked.set(key, Date.now());
  loader(did, cid)
    .then((bytes) => (bytes ? decode(bytes) : null))
    .then((sheet) => {
      if (!sheet) return;
      sheets.set(key, sheet);
      changed();
    })
    .catch(() => undefined);
}

function samePet(a: OfficePet | null | undefined, b: OfficePet | null | undefined): boolean {
  return (
    a?.did === b?.did &&
    a?.name === b?.name &&
    a?.form === b?.form &&
    a?.color === b?.color &&
    a?.spriteCid === b?.spriteCid &&
    a?.animationSpeed === b?.animationSpeed &&
    a?.handle === b?.handle
  );
}

export function setOfficePet(pet: OfficePet | null): void {
  if (samePet(current, pet)) return;
  current = pet;
  if (pet?.spriteCid) request(pet.did, pet.spriteCid);
  changed();
}

export function officePet(): OfficePet | null {
  return current;
}

/**
 * Store companion atmochi.pet records for cast mutuals (null = checked, no
 * record). A DID that isn't in `map` keeps what it had.
 */
export function setMutualPets(map: Record<string, OfficePet | null>): void {
  let dirty = false;
  for (const [did, pet] of Object.entries(map)) {
    expired.delete(did);
    const prev = mutualPets.get(did);
    if (!mutualPets.has(did) || !samePet(prev, pet)) {
      mutualPets.set(did, pet);
      dirty = true;
    }
    if (pet?.spriteCid) request(pet.did, pet.spriteCid);
  }
  if (dirty) changed();
}

/** True when `did` has a current result (pet or null) in the mutual pet store, so needn't be asked about. */
export function hasMutualPetEntry(did: string): boolean {
  return mutualPets.has(did) && !expired.has(did);
}

/** The companion atmochi.pet for a cast mutual DID, or null if none / not yet loaded. */
export function mutualPetOf(did: string): OfficePet | null {
  return mutualPets.get(did) ?? null;
}

/**
 * Mark every mutual's entry as due for another read (a rotation). The pets
 * stay as they were until an answer replaces them, so a read that fails
 * sends nobody home.
 */
export function expireMutualPets(): void {
  for (const did of mutualPets.keys()) expired.add(did);
}

/** Decoded walk sheet for any atmochi.pet, requesting it on first read; null until ready. */
export function petSheetOf(pet: OfficePet): Sheet | null {
  const key = keyOf(pet);
  if (!key) return null;
  const hit = sheets.get(key);
  if (hit) return hit;
  request(pet.did, pet.spriteCid!);
  return null;
}

/** The active boss pet's decoded walk sheet, requesting it on first read; null until ready. */
export function petSheet(): Sheet | null {
  return current ? petSheetOf(current) : null;
}

/** Put a decoded sheet in directly (preview, tests). */
export function putPetSheet(did: string, cid: string, sheet: Sheet): void {
  sheets.set(`${did}|${cid}`, sheet);
  changed();
}

/** Start over (tests). */
export function resetPet(): void {
  sheets.clear();
  asked.clear();
  mutualPets.clear();
  expired.clear();
  current = null;
  loader = null;
  version++;
}
