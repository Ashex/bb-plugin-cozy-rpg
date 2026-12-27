// A sound held while the browser keeps audio locked, over a made-up Web Audio.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Sound } from "./sound.ts";

/** An AudioContext that stays suspended until `gesture()`, counting the oscillators it's asked for. */
function fakeAudio() {
  const made = { oscillators: 0 };
  let allowed = false;
  const waiting: (() => void)[] = [];
  // Any node or parameter: every member is another one, and it can be called.
  const node: unknown = new Proxy(function () {}, { get: (_, key) => (key === "then" ? undefined : node), apply: () => node, set: () => true });
  class FakeAudioContext {
    state = "suspended";
    currentTime = 1;
    sampleRate = 100;
    destination = node;
    resume(): Promise<void> {
      return new Promise((resolve) => {
        waiting.push(() => {
          this.state = "running";
          resolve();
        });
        if (allowed) for (const go of waiting.splice(0)) go();
      });
    }
    close = () => Promise.resolve();
    createGain = () => node;
    createDynamicsCompressor = () => node;
    createBiquadFilter = () => node;
    createBuffer = () => node;
    createBufferSource = () => node;
    createOscillator = () => {
      made.oscillators++;
      return node;
    };
  }
  (globalThis as { window?: unknown }).window = { AudioContext: FakeAudioContext };
  const settle = () => new Promise<void>((r) => setImmediate(r));
  return {
    made,
    settle,
    gesture: () => {
      allowed = true;
    },
  };
}

test("a sound held while audio is locked plays on the first unlock, once", async () => {
  const audio = fakeAudio();
  const sound = new Sound();
  sound.unlock(); // on mount, before any click
  sound.play("fanfare", false);
  sound.holdIfLocked("fanfare", () => true);
  await audio.settle();
  assert.equal(audio.made.oscillators, 0);
  audio.gesture();
  sound.unlock();
  await audio.settle();
  const once = audio.made.oscillators;
  assert.ok(once > 0);
  sound.unlock();
  await audio.settle();
  assert.equal(audio.made.oscillators, once);
});

test("a held sound that's no longer wanted, or muted since, isn't played", async () => {
  for (const [wanted, on] of [
    [false, true],
    [true, false],
  ] as const) {
    const audio = fakeAudio();
    const sound = new Sound();
    sound.unlock();
    sound.holdIfLocked("fanfare", () => wanted);
    sound.configure(on, 0.5);
    audio.gesture();
    sound.unlock();
    await audio.settle();
    assert.equal(audio.made.oscillators, 0, `wanted ${wanted}, sound on ${on}`);
  }
});

test("with audio already running nothing is held, so nothing plays twice", async () => {
  const audio = fakeAudio();
  audio.gesture();
  const sound = new Sound();
  sound.unlock();
  await audio.settle();
  sound.play("fanfare", false);
  const once = audio.made.oscillators;
  assert.ok(once > 0);
  sound.holdIfLocked("fanfare", () => true);
  sound.unlock();
  await audio.settle();
  assert.equal(audio.made.oscillators, once);
});
