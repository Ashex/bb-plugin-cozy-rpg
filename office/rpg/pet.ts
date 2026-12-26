// The user's atmochi.pet companion, in the browser: metadata and its decoded
// walk sheet (3 columns × 4 rows, rows: down, left, right, up), cached by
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

export function setOfficePet(pet: OfficePet | null): void {
  const same =
    current?.did === pet?.did &&
    current?.name === pet?.name &&
    current?.form === pet?.form &&
    current?.color === pet?.color &&
    current?.spriteCid === pet?.spriteCid &&
    current?.animationSpeed === pet?.animationSpeed &&
    current?.handle === pet?.handle;
  if (same) return;
  current = pet;
  if (pet?.spriteCid) request(pet.did, pet.spriteCid);
  changed();
}

export function officePet(): OfficePet | null {
  return current;
}

/** The active pet's decoded walk sheet, requesting it on first read; null until ready. */
export function petSheet(): Sheet | null {
  if (!current) return null;
  const key = keyOf(current);
  if (!key) return null;
  const hit = sheets.get(key);
  if (hit) return hit;
  request(current.did, current.spriteCid!);
  return null;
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
  current = null;
  loader = null;
  version++;
}
