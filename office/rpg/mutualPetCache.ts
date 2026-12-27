// The server's side of Bring Your Pet to Work Day: DID -> PDS endpoints and
// cast mutuals' atmochi.pet records, cached and read once however many ask.
// Public reads only.

import { fetchAtmochiPetsBatch, isDid, resolvePds, type AtmochiPet, type Fetcher } from "./atproto.ts";

const PDS_TTL = 6 * 60 * 60_000;
const PDS_MISS_TTL = 10 * 60_000;
const MUTUAL_PET_TTL = 6 * 60 * 60_000;
const MUTUAL_PET_MISS_TTL = 60 * 60_000;

export function createMutualPetCache(options: {
  fetcher: Fetcher;
  /** A mutual's handle from the latest party, for the pet's tooltip. */
  handleOf: (did: string) => string | undefined;
}) {
  const { fetcher, handleOf } = options;
  const pdsCache = new Map<string, { at: number; pds: string | null }>();
  const pdsInflight = new Map<string, Promise<string | null>>();
  const mutualPetCache = new Map<string, { at: number; pet: AtmochiPet | null }>();
  const mutualPetInflight = new Map<string, Promise<AtmochiPet | null>>();
  /** Bumped by `reset`: a batch from before it keeps its answers out of the cache. */
  let generation = 0;

  /** Cached DID -> PDS endpoint resolution with in-flight deduplication. */
  function readPds(did: string, signal?: AbortSignal): Promise<string | null> {
    const hit = pdsCache.get(did);
    if (hit && Date.now() - hit.at < (hit.pds === null ? PDS_MISS_TTL : PDS_TTL)) return Promise.resolve(hit.pds);
    const running = pdsInflight.get(did);
    if (running) return running;
    const promise = resolvePds(fetcher, did, signal ?? AbortSignal.timeout(8_000))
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

  /** Batch-read mutuals' atmochi.pet records with caching, deduplication, and bounded concurrency. */
  async function readMutualPets(rawDids: string[]): Promise<Record<string, AtmochiPet | null>> {
    const out: Record<string, AtmochiPet | null> = {};
    const valid = [...new Set(rawDids.filter(isDid))];
    if (valid.length === 0) return out;
    const startGeneration = generation;
    const now = Date.now();
    const pending: Promise<void>[] = [];
    const toFetch: { did: string; handle: string }[] = [];

    for (const did of valid) {
      const hit = mutualPetCache.get(did);
      if (hit && now - hit.at < (hit.pet ? MUTUAL_PET_TTL : MUTUAL_PET_MISS_TTL)) {
        out[did] = withLatestHandle(did, hit.pet);
        continue;
      }
      const running = mutualPetInflight.get(did);
      if (running) {
        pending.push(
          running.then((pet) => {
            out[did] = withLatestHandle(did, pet);
          }),
        );
        continue;
      }
      toFetch.push({ did, handle: handleOf(did) ?? did });
    }

    if (toFetch.length > 0) {
      const resolvers = new Map<string, (pet: AtmochiPet | null) => void>();
      const promises = new Map<string, Promise<AtmochiPet | null>>();
      const settled = new Set<string>();
      /** Drop this batch's in-flight entry, but not one a later batch put there after a rotation. */
      const clearInflight = (did: string) => {
        if (mutualPetInflight.get(did) === promises.get(did)) mutualPetInflight.delete(did);
      };
      for (const entry of toFetch) {
        let resolveOne!: (pet: AtmochiPet | null) => void;
        const one = new Promise<AtmochiPet | null>((resolve) => {
          resolveOne = resolve;
        });
        resolvers.set(entry.did, resolveOne);
        promises.set(entry.did, one);
        mutualPetInflight.set(entry.did, one);
        pending.push(
          one.then((pet) => {
            out[entry.did] = withLatestHandle(entry.did, pet);
          }),
        );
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
          settled.add(did);
          clearInflight(did);
          resolvers.get(did)?.(pet);
        },
      }).catch(() => {
        // Goes by what this batch settled, not by the in-flight map: a rotation may have cleared that.
        for (const [did, resolveOne] of resolvers) {
          if (settled.has(did)) continue;
          settled.add(did);
          clearInflight(did);
          resolveOne(null);
        }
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
