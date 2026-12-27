// The browser's side of Bring Your Pet to Work Day: asking the server for the
// atmochi.pets of whoever is cast, until each DID is answered, once per
// rotation epoch. The server leaves out a DID it couldn't read, which is asked
// again the next time round.

import type { OfficePet } from "./pet.ts";

/** The most DIDs the `mutualPets` call takes at once. */
const BATCH = 60;

export function createMutualPetFetcher(options: {
  /** True while mutuals should bring their pets: pet day, with mutuals playing the threads. */
  active: () => boolean;
  /** The rotation epoch the casting is in now. */
  epoch: () => number;
  castDids: () => string[];
  has: (did: string) => boolean;
  ask: (dids: string[]) => Promise<{ pets: Record<string, OfficePet | null> }>;
  store: (pets: Record<string, OfficePet | null>) => void;
}): () => void {
  const { active, epoch, castDids, has, ask, store } = options;
  /** DID -> the rotation epoch its request started in; one from an older epoch doesn't count as in flight. */
  const inflight = new Map<string, number>();

  function fetchMissing(): void {
    if (!active()) return;
    const startEpoch = epoch();
    const batch = castDids()
      .filter((did) => !has(did) && inflight.get(did) !== startEpoch)
      .slice(0, BATCH);
    if (batch.length === 0) return;
    for (const did of batch) inflight.set(did, startEpoch);
    ask(batch)
      .then(
        (res) => {
          if (epoch() === startEpoch) store(res.pets);
        },
        () => undefined,
      )
      .finally(() => {
        for (const did of batch) {
          if (inflight.get(did) === startEpoch) inflight.delete(did);
        }
        // The cast rotated while this was out: its answer was dropped, so ask again for the new epoch.
        if (epoch() !== startEpoch) fetchMissing();
      });
  }

  return fetchMissing;
}
