// When the cast rotates. The server keeps this clock and stamps every party
// with it, so the office and the buddy agree on who plays which thread.

/** Recheck mutuals and rotate cast sprites every 18 hours (within the 12-24h window). */
export const ROTATION_MS = 18 * 60 * 60_000;

/**
 * The clock counts 18-hour slots from the Unix epoch, not from when the server
 * started: a restart lands on the same casting, and a bb that's restarted
 * every day still rotates.
 */
export function createRotation(startedAt: number) {
  let epoch = Math.floor(startedAt / ROTATION_MS);
  return {
    get epoch(): number {
      return epoch;
    },
    /** When the current slot began (epoch ms). */
    get rotatedAt(): number {
      return epoch * ROTATION_MS;
    },
    /** Move on to the slot `now` is in; true when that's a new one. */
    advance(now: number): boolean {
      const next = Math.floor(now / ROTATION_MS);
      if (next <= epoch) return false;
      epoch = next;
      return true;
    },
  };
}
