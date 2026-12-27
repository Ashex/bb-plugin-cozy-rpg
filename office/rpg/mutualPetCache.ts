// The server's side of Bring Your Pet to Work Day: DID -> PDS endpoints and
// cast mutuals' atmochi.pet records, cached and read once however many ask.
// Public reads only.

import { fetchAtmochiPetsBatch, isDid, resolvePdsStrict, type AtmochiPet, type Fetcher, type PetRead } from "./atproto.ts";

const PDS_TTL = 6 * 60 * 60_000;
const PDS_MISS_TTL = 10 * 60_000;
const MUTUAL_PET_TTL = 6 * 60 * 60_000;
const MUTUAL_PET_MISS_TTL = 60 * 60_000;
/** A failed read: under the client's one-minute retry, so the next one reads afresh. */
const MUTUAL_PET_FAIL_TTL = 45_000;

const petTtl = (pet: PetRead): number => (pet === undefined ? MUTUAL_PET_FAIL_TTL : pet === null ? MUTUAL_PET_MISS_TTL : MUTUAL_PET_TTL);

export function createMutualPetCache(options: {
  fetcher: Fetcher;
  /** A mutual's handle from the latest party, for the pet's tooltip. */
  handleOf: (did: string) => string | undefined;
}) {
  const { fetcher, handleOf } = options;
  const pdsCache = new Map<string, { at: number; pds: string | null }>();
  const pdsInflight = new Map<string, Promise<string | null>>();
  const mutualPetCache = new Map<string, { at: number; pet: PetRead }>();
  const mutualPetInflight = new Map<string, Promise<PetRead>>();
  /** Bumped by `reset`: a batch from before it keeps its answers out of the cache. */
  let generation = 0;

  /** Cached DID -> PDS endpoint resolution with in-flight deduplication; throws when the DID document can't be read. */
  function readPds(did: string, signal?: AbortSignal): Promise<string | null> {
    const hit = pdsCache.get(did);
    if (hit && Date.now() - hit.at < (hit.pds === null ? PDS_MISS_TTL : PDS_TTL)) return Promise.resolve(hit.pds);
    const running = pdsInflight.get(did);
    if (running) return running;
    const promise = resolvePdsStrict(fetcher, did, signal ?? AbortSignal.timeout(8_000))
      .then((pds) => {
        if (pdsCache.size > 300) pdsCache.clear();
        pdsCache.set(did, { at: Date.now(), pds });
        return pds;
      })
      .finally(() => pdsInflight.delete(did));
    pdsInflight.set(did, promise);
    return promise;
  }

  /** Overlay the latest known mutual handle so tooltips never stay stuck on a raw DID. */
  function withLatestHandle(did: string, pet: AtmochiPet | null): AtmochiPet | null {
    if (!pet) return null;
    const known = handleOf(did);
    return known && pet.handle !== known ? { ...pet, handle: known } : pet;
  }

  /**
   * Batch-read mutuals' atmochi.pet records with caching, deduplication, and bounded
   * concurrency. A DID in the answer has a pet or definitely none (null); one whose
   * read failed is left out, to be asked again.
   */
  async function readMutualPets(rawDids: string[]): Promise<Record<string, AtmochiPet | null>> {
    const out: Record<string, AtmochiPet | null> = {};
    const answer = (did: string, pet: PetRead) => {
      if (pet !== undefined) out[did] = withLatestHandle(did, pet);
    };
    const valid = [...new Set(rawDids.filter(isDid))];
    if (valid.length === 0) return out;
    const startGeneration = generation;
    const now = Date.now();
    const pending: Promise<void>[] = [];
    const toFetch: { did: string; handle: string }[] = [];

    for (const did of valid) {
      const hit = mutualPetCache.get(did);
      if (hit && now - hit.at < petTtl(hit.pet)) {
        answer(did, hit.pet);
        continue;
      }
      const running = mutualPetInflight.get(did);
      if (running) {
        pending.push(running.then((pet) => answer(did, pet)));
        continue;
      }
      toFetch.push({ did, handle: handleOf(did) ?? did });
    }

    if (toFetch.length > 0) {
      /** This batch's reads, by DID. */
      const reads = new Map<string, { promise: Promise<PetRead>; resolve: (pet: PetRead) => void; settled: boolean }>();
      /** Hand a read its answer and drop its in-flight entry, but not one a later batch put there after a rotation. */
      const settle = (did: string, pet: PetRead) => {
        const read = reads.get(did);
        if (!read || read.settled) return;
        read.settled = true;
        if (mutualPetInflight.get(did) === read.promise) mutualPetInflight.delete(did);
        read.resolve(pet);
      };
      for (const entry of toFetch) {
        let resolve!: (pet: PetRead) => void;
        const promise = new Promise<PetRead>((r) => {
          resolve = r;
        });
        reads.set(entry.did, { promise, resolve, settled: false });
        mutualPetInflight.set(entry.did, promise);
        pending.push(promise.then((pet) => answer(entry.did, pet)));
      }
      void fetchAtmochiPetsBatch(fetcher, toFetch, {
        concurrency: 5,
        perDidTimeoutMs: 6_000,
        resolvePds: (did, sig) => readPds(did, sig),
        onItem: (did, pet) => {
          if (generation === startGeneration) {
            if (mutualPetCache.size > 300) mutualPetCache.clear();
            mutualPetCache.set(did, { at: Date.now(), pet });
          }
          settle(did, pet);
        },
      }).catch(() => {
        // Goes by what this batch settled, not by the in-flight map: a rotation may have cleared that.
        for (const did of reads.keys()) settle(did, undefined);
      });
    }

    await Promise.all(pending);
    return out;
  }

  /** The cast rotated: read every pet afresh, including the ones being read right now. */
  function reset(): void {
    generation++;
    mutualPetCache.clear();
    mutualPetInflight.clear();
  }

  return { readPds, readMutualPets, reset };
}
