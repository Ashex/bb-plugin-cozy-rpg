// The server's rotation clock.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRotation, ROTATION_MS } from "./rpg/rotation.ts";

test("the cast rotates every 18 hours, within the 12 to 24 asked for", () => {
  assert.equal(ROTATION_MS, 18 * 3_600_000);
  const slot = 27_000 * ROTATION_MS;
  const clock = createRotation(slot);
  assert.equal(clock.epoch, 27_000);
  assert.equal(clock.rotatedAt, slot);
  assert.equal(clock.advance(slot + ROTATION_MS - 1), false);
  assert.equal(clock.epoch, 27_000);
  assert.equal(clock.advance(slot + ROTATION_MS), true);
  assert.equal(clock.epoch, 27_001);
  assert.equal(clock.rotatedAt, slot + ROTATION_MS);
  assert.equal(clock.advance(slot + ROTATION_MS + 1), false);
  // Asleep for days: straight to the current slot.
  assert.equal(clock.advance(slot + ROTATION_MS * 5.5), true);
  assert.equal(clock.epoch, 27_005);
});

test("a restart keeps the casting, and a daily restart still rotates it", () => {
  const morning = 27_000 * ROTATION_MS + 1;
  assert.equal(createRotation(morning).epoch, createRotation(morning + 3_600_000).epoch);
  assert.ok(createRotation(morning + 24 * 3_600_000).epoch > createRotation(morning).epoch);
});
