// Starlight Bazaar: the resident companions.
//   - Boco the Chocobo: trots his promenade, looks around and naps; offer him a
//     Gysahl Green and he hops for joy, shedding golden feathers.
//   - The Moogle Tent: a star-crowned campsite, lantern-lit at night; resting
//     there restores HP/MP to the old save jingle.
//   - Mog, Stiltz and Kupo: Moogles hovering by the fountain, tent and tavern.
// Frames come 1:1 from critterSheets.generated.ts, whose baselines and heads are
// already lined up, so they are never trimmed or recentered here.

import type { Layout, Point } from "../../layout.ts";
import type { Drawable, Light, PaintInfo, SceneryActions, SceneryClickable, SoundRecipe } from "../../theme.ts";
import { drawPixelText, pixelTextWidth } from "../../themekit.ts";
import { CHOCOBO_FRAMES, MOOGLE_FRAMES, type ChocoboFrameKey, type MoogleFrameKey, type PackedCritterSprite } from "./critterSheets.generated.ts";
import { draw2x, Grid, hiRes, markRes, OUTLINE, P, RES } from "./kit.ts";
import { planOf, type GuildChocoboSpot, type GuildMoogleSpot, type GuildPlan } from "./plan.ts";

type Ctx = CanvasRenderingContext2D;

const clamp01 = (u: number): number => Math.max(0, Math.min(1, u));
const easeOutQuart = (u: number): number => 1 - (1 - clamp01(u)) ** 4;
/** ~10% playful overshoot for hops & bubble pops. */
const easeOutBack = (u: number): number => {
  const x = clamp01(u) - 1;
  return 1 + 2.70158 * x * x * x + 1.70158 * x * x;
};
const smoothstep = (u: number): number => {
  const x = clamp01(u);
  return x * x * (3 - 2 * x);
};
/** Snap native coordinates to the 2× pixel grid. */
const snap = (v: number): number => Math.round(v * RES) / RES;

// ------------------------------------------------------------------ copy

const BOCO_LINES = ["Kweh!", "Kweh-kweh!", "Wark!", "Got any Gysahl Greens?"] as const;
const TENT_LINES = ["HP/MP restored, kupo!", "Progress saved, kupo!", "Cozy inside, kupo!"] as const;
const MOOGLE_LINES = [
  "Kupo!",
  "Kupo-po!",
  "Don't tug the pom-pom, kupo!",
  "Fresh Mognet mail, kupo!",
  "Starlight's bright today, kupo!",
] as const;

const MOOGLE_HOVER: Record<GuildMoogleSpot["role"], string> = {
  fountain: "Mog the Moogle · say kupo",
  tent: "Stiltz the Moogle · pet the pom-pom",
  tavern: "Kupo the Moogle · check Mognet mail",
};

// ------------------------------------------------------------------ Web Audio RPG synth sounds

export const CRITTER_SOUNDS: Record<string, SoundRecipe> = {
  /** Bright two-syllable "kw-EH!": a quick rise into a playful falling call. */
  "chocobo-kweh": (k) => {
    k.tone(880, 0, 0.08, "triangle", 0.05, 1480);
    k.tone(1760, 0, 0.07, "sine", 0.016, 2960);
    k.tone(1660, 0.1, 0.2, "triangle", 0.055, 1175);
    k.tone(3320, 0.1, 0.15, "sine", 0.016, 2350);
  },
  /** Bouncy harp-bell "ku-po!" with a tiny sparkle on top. */
  "moogle-kupo": (k) => {
    k.tone(783.99, 0, 0.12, "triangle", 0.045, 830.61);
    k.tone(1567.98, 0, 0.1, "sine", 0.014);
    k.tone(1174.66, 0.14, 0.32, "triangle", 0.048, 1318.51);
    k.tone(2637.02, 0.15, 0.24, "sine", 0.014);
    k.tone(3951.07, 0.24, 0.18, "sine", 0.008);
  },
  /** The nostalgic night-at-the-inn arpeggio: C5–E5–G5–B5–C6 left ringing. */
  "moogle-tent": (k) => {
    [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((f, i) => {
      const last = i === 4;
      k.tone(f, i * 0.11, last ? 1.1 : 0.42, "triangle", 0.042);
      k.tone(f * 2, i * 0.11 + 0.02, last ? 1.3 : 0.5, "sine", 0.011);
    });
  },
};

// ------------------------------------------------------------------ sprites

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const facingLeft = new WeakMap<PackedCritterSprite, HTMLCanvasElement>();
const facingRight = new WeakMap<PackedCritterSprite, HTMLCanvasElement>();

/** Unpack a palette-indexed frame into a cached 2× canvas; `flipX` mirrors it (left -> right). */
export function decodeCritterSprite(sprite: PackedCritterSprite, flipX = false): HTMLCanvasElement {
  const cache = flipX ? facingRight : facingLeft;
  const hit = cache.get(sprite);
  if (hit) return hit;
  const g = new Grid(sprite.w, sprite.h);
  for (let i = 0; i < sprite.px.length; i++) {
    const ch = sprite.px[i]!;
    if (ch !== ".") g.px[i] = sprite.pal[ALPHABET.indexOf(ch)] ?? null;
  }
  const canvas = markRes((flipX ? g.flipped() : g).toCanvas(), RES);
  cache.set(sprite, canvas);
  return canvas;
}

/** Draw a frame with its bottom center at (x, y), on the 2× pixel grid. */
function stand(ctx: Ctx, sprite: PackedCritterSprite, x: number, y: number, flipX = false): void {
  const spr = decodeCritterSprite(sprite, flipX);
  draw2x(ctx, spr, snap(x - spr.width / 4), snap(y - spr.height / 2));
}

/** Ground shadow of 1px scanlines; the radii are in 2× pixels. */
function groundShadow(ctx: Ctx, x: number, y: number, rx: number, ry: number): void {
  hiRes(ctx, (c) => {
    const cx = Math.round(x * 2);
    const cy = Math.round(y * 2) - 1;
    c.fillStyle = "rgba(24,16,40,0.3)";
    for (let dy = -ry; dy <= ry; dy++) {
      const hw = Math.round(rx * Math.sqrt(1 - (dy / (ry + 0.5)) ** 2));
      c.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1);
    }
  });
}

/** Four-armed sparkle centered on a 2× pixel. */
function crossSparkle(c: Ctx, cx: number, cy: number, arm: number, color: string): void {
  c.fillStyle = color;
  c.fillRect(cx - arm, cy, arm * 2 + 2, 2);
  c.fillRect(cx, cy - arm, 2, arm * 2 + 2);
}

/** Three staggered "z"s drifting up from a sleeper's head at (x, y); `at` is seconds asleep. */
function sleepMotes(ctx: Ctx, x: number, y: number, at: number): void {
  hiRes(ctx, (c) => {
    for (let i = 0; i < 3; i++) {
      const age = at - i * 0.8;
      if (age < 0) continue;
      const u = (age % 2.4) / 2.4;
      const px = Math.round((x + u * 6 + Math.sin(u * 5 + i) * 1.2) * 2);
      const py = Math.round((y - u * 12) * 2);
      const size = u < 0.4 ? 1 : 2;
      c.globalAlpha = Math.sin(u * Math.PI);
      drawPixelText(c, "z", px + 1, py + 1, OUTLINE, size);
      drawPixelText(c, "z", px, py, P.crystalGlint, size);
    }
    c.globalAlpha = 1;
  });
}

// ------------------------------------------------------------------ clicks

/** How long a clicked companion celebrates (s). */
const CHEER = 3.4;

interface Reaction {
  t0: number;
  line: string;
  /** Seconds the companion's routine had already been held up by earlier clicks. */
  held: number;
}

const reactions = new WeakMap<Layout, Map<string, Reaction>>();

/** Seconds since the last click on `id`, or null when it's back to its routine. */
function reactingFor(L: Layout, id: string, t: number): number | null {
  const r = reactions.get(L)?.get(id);
  const k = r ? t - r.t0 : -1;
  return k >= 0 && k < CHEER ? k : null;
}

/** A companion's own clock: it stops while they celebrate, so they carry on from the same step. */
function routineTime(L: Layout, id: string, t: number): number {
  const r = reactions.get(L)?.get(id);
  return r ? t - r.held - Math.max(0, Math.min(CHEER, t - r.t0)) : t;
}

/** The companions' clickables; `guildClickables` keeps the rects on the panel. */
export function critterClickables(L: Layout): SceneryClickable[] {
  const plan = planOf(L);
  if (!plan) return [];
  const out: SceneryClickable[] = [];
  const { chocobo: b, moogleTent: tent } = plan;
  if (b) {
    out.push({ id: "chocobo", rect: { x: b.x0 - 15, y: b.y - 31, w: b.x1 - b.x0 + 30, h: 34 }, hover: "Boco the Chocobo · offer a Gysahl Green" });
  }
  if (tent) out.push({ id: "moogle-tent", rect: { x: tent.x - 11, y: tent.y - 23, w: 22, h: 25 }, hover: "Moogle Tent · rest & save" });
  for (const m of plan.moogles) out.push({ id: m.id, rect: { x: m.x - 11, y: m.y - 24, w: 22, h: 26 }, hover: MOOGLE_HOVER[m.role] });
  return out;
}

export function clickCritter(id: string, act: SceneryActions): string | null {
  const plan = planOf(act.L);
  if (!plan) return null;
  let lines: readonly string[];
  let sound: string;
  if (id === "chocobo" && plan.chocobo) [lines, sound] = [BOCO_LINES, "chocobo-kweh"];
  else if (id === "moogle-tent" && plan.moogleTent) [lines, sound] = [TENT_LINES, "moogle-tent"];
  else if (plan.moogles.some((m) => m.id === id)) [lines, sound] = [MOOGLE_LINES, "moogle-kupo"];
  else return null;

  let mine = reactions.get(act.L);
  if (!mine) reactions.set(act.L, (mine = new Map()));
  const prev = mine.get(id);
  const fresh = lines.filter((l) => l !== prev?.line);
  mine.set(id, {
    t0: act.t,
    line: fresh[Math.floor(Math.random() * fresh.length)]!,
    held: act.t - routineTime(act.L, id, act.t),
  });
  return sound;
}

// ------------------------------------------------------------------ Boco the Chocobo

const TROT = ["left_0", "left_1", "left_2"] as const;
/** Front frames of a relaxed stand: mostly still, now and then a shift of weight. */
const REST = ["front_1", "front_1", "front_0", "front_1", "front_1", "front_1", "front_2", "front_1"] as const;

interface BocoPose {
  x: number;
  frame: ChocoboFrameKey;
  flipX?: boolean;
  /** Seconds asleep. */
  asleep?: number;
}

function bocoPose(b: GuildChocoboSpot, t: number): BocoPose {
  const at = t % 22;
  const trot = TROT[Math.floor(t * 6.5) % 3]!;
  const rest = REST[Math.floor(t * 1.7) % REST.length]!;
  if (at < 3.6) return { x: b.x0 + (b.x1 - b.x0) * smoothstep(at / 3.6), frame: trot, flipX: true };
  if (at < 8) return { x: b.x1, frame: rest };
  if (at < 11.5) return { x: b.x1, frame: "sleep", asleep: at - 8 };
  if (at < 13.4) return { x: b.x1, frame: rest };
  if (at < 17) return { x: b.x1 - (b.x1 - b.x0) * smoothstep((at - 13.4) / 3.6), frame: trot };
  if (at < 18.8) return { x: b.x0, frame: rest };
  if (at < 20.4) return { x: b.x0, frame: at < 19.4 ? "back_0" : "back_1" };
  return { x: b.x0, frame: rest };
}

/** Five golden feathers shaken loose by the hop, drifting down around him. */
function bocoFeathers(ctx: Ctx, x: number, y: number, k: number): void {
  hiRes(ctx, (c) => {
    for (let i = 0; i < 5; i++) {
      const u = (k - 0.15 - i * 0.17) / 2.2;
      if (u <= 0 || u >= 1) continue;
      const side = i % 2 === 0 ? -1 : 1;
      const px = Math.round((x + side * (5 + easeOutQuart(u) * (7 + i * 1.5)) + Math.sin(u * 9 + i * 1.7) * 1.5) * 2);
      const py = Math.round((y - 26 + (i % 3) * 3 + easeOutQuart(u) * 20) * 2);
      c.globalAlpha = Math.min(1, (1 - u) * 2.5);
      if (i % 2 === 0) {
        // A feather: outlined quill rocking from side to side.
        const lean = Math.sin(u * 9 + i * 1.7) > 0 ? 2 : -2;
        c.fillStyle = P.goldLo;
        c.fillRect(px - 1, py - 1, 4, 4);
        c.fillRect(px - 1 + lean, py + 2, 4, 4);
        c.fillStyle = P.goldHi;
        c.fillRect(px, py, 2, 2);
        c.fillStyle = P.goldMid;
        c.fillRect(px + lean, py + 2, 2, 3);
      } else {
        crossSparkle(c, px, py, 2, P.goldHi);
      }
    }
    c.globalAlpha = 1;
  });
}

function drawBoco(ctx: Ctx, L: Layout, b: GuildChocoboSpot, t: number): void {
  const pose = bocoPose(b, routineTime(L, "chocobo", t));
  const k = reactingFor(L, "chocobo", t);
  if (k === null) {
    const sprite = CHOCOBO_FRAMES[pose.frame];
    groundShadow(ctx, pose.x, b.y, Math.round(sprite.w * 0.33), 3);
    stand(ctx, sprite, pose.x, b.y, pose.flipX);
    if (pose.asleep !== undefined) sleepMotes(ctx, pose.x + 6, b.y - 29, pose.asleep);
    return;
  }
  // Two joyful hops, then a happy chirp or two before he settles.
  const hop = k < 1.1 ? Math.sin(((k % 0.55) / 0.55) * Math.PI) * 5 : 0;
  const chirping = k < 1.3 || (k < 2.6 && Math.floor(k * 4) % 2 === 0);
  const sprite = CHOCOBO_FRAMES[chirping ? "chirp" : "front_1"];
  groundShadow(ctx, pose.x, b.y, Math.round(sprite.w * 0.33 - hop * 0.6), 3);
  stand(ctx, sprite, pose.x, b.y - hop);
  bocoFeathers(ctx, pose.x, b.y, k);
}

// ------------------------------------------------------------------ Moogle Tent

const duskOf = (night: number): number => smoothstep((night - 0.1) / 0.35);

function drawTent(ctx: Ctx, L: Layout, pt: Point, info: PaintInfo): void {
  const k = reactingFor(L, "moogle-tent", info.t);
  // Someone's snuggling in: the canvas rustles by one 2× pixel and settles within 0.6s.
  const rustle = k !== null && k < 0.6 ? Math.round(Math.sin(k * 38) * (1 - k / 0.6) * 1.4) / RES : 0;
  groundShadow(ctx, pt.x, pt.y, 19, 3);
  stand(ctx, MOOGLE_FRAMES.orange.tent, pt.x + rustle, pt.y);

  const dusk = duskOf(info.night);
  hiRes(ctx, (c) => {
    if (dusk > 0.01) {
      // The coral star on the ridge pole twinkles.
      const tw = 0.5 + 0.35 * Math.sin(info.t * 1.9) + 0.15 * Math.sin(info.t * 4.7);
      c.globalAlpha = dusk * tw * 0.8;
      crossSparkle(c, Math.round((pt.x + rustle) * 2) - 1, Math.round(pt.y * 2) - 39, tw > 0.75 ? 4 : 2, P.emberGlint);
    }
    if (k !== null) {
      for (let i = 0; i < 6; i++) {
        const u = (k - i * 0.14) / 1.5;
        if (u <= 0 || u >= 1) continue;
        const px = Math.round((pt.x - 10 + i * 4 + Math.sin(u * 5 + i * 1.6) * 1.5) * 2);
        const py = Math.round((pt.y - 4 - (i % 3) * 3 - easeOutQuart(u) * 20) * 2);
        c.globalAlpha = Math.sin(u * Math.PI);
        crossSparkle(c, px, py, u < 0.55 ? 3 : 1, i % 2 === 0 ? P.crystalHi : P.goldHi);
      }
    }
    c.globalAlpha = 1;
  });
}

// ------------------------------------------------------------------ Moogles

/** One step of a Moogle's day: hovering (facing you, left or right), or a pose on the ground. */
type Beat = { s: number; act: "fly" | "peek-left" | "peek-right" | "wave" | "cheer" | "front_1" | "sit" | "sleep" };

const MOOGLE_DAY: Record<GuildMoogleSpot["role"], readonly Beat[]> = {
  fountain: [
    { s: 7, act: "fly" },
    { s: 1.6, act: "front_1" },
    { s: 2.2, act: "wave" },
    { s: 5.5, act: "fly" },
    { s: 2, act: "front_1" },
  ],
  tent: [
    { s: 5.5, act: "fly" },
    { s: 3.5, act: "sit" },
    { s: 7, act: "sleep" },
    { s: 1.8, act: "sit" },
  ],
  tavern: [
    { s: 5, act: "fly" },
    { s: 2.4, act: "peek-left" },
    { s: 1.8, act: "cheer" },
    { s: 4.5, act: "fly" },
    { s: 2.4, act: "peek-right" },
    { s: 2, act: "wave" },
  ],
};

interface MooglePose {
  frame: MoogleFrameKey;
  flipX?: boolean;
  dx: number;
  /** Height above the ground (native px). */
  lift: number;
  asleep?: number;
}

function mooglePose(role: GuildMoogleSpot["role"], t: number): MooglePose {
  const day = MOOGLE_DAY[role];
  let at = t % day.reduce((sum, b) => sum + b.s, 0);
  let beat = day[0]!;
  for (beat of day) {
    if (at < beat.s) break;
    at -= beat.s;
  }
  const { act, s } = beat;
  if (act === "sleep") return { frame: act, dx: 0, lift: 0, asleep: at };
  // A friendly wave: hand up, hand down.
  if (act === "wave") return { frame: Math.floor(at * 3.5) % 3 === 2 ? "front_1" : "wave", dx: 0, lift: 0 };
  if (act === "cheer" || act === "front_1" || act === "sit") return { frame: act, dx: 0, lift: 0 };

  // Takes off and lands softly, swaying and bobbing in between.
  const air = smoothstep(Math.min(at, s - at) / 0.7);
  const dx = Math.sin(at * 1.3) * 3 * air;
  const lift = (3 + Math.round(Math.sin(t * 3.2) * 1.5)) * air;
  if (act === "fly") return { frame: Math.floor(t * 7) % 2 === 0 ? "fly_0" : "fly_1", dx, lift };
  return { frame: TROT[Math.floor(t * 6) % 3]!, flipX: act === "peek-right", dx, lift };
}

function drawMoogle(ctx: Ctx, L: Layout, m: GuildMoogleSpot, idx: number, t: number): void {
  const frames = MOOGLE_FRAMES[m.tone];
  let pose = mooglePose(m.role, routineTime(L, m.id, t) + idx * 4.3);
  const k = reactingFor(L, m.id, t);
  if (k !== null) {
    // Springs up in a burst of sparkles, lands cheering, and eases back to where they were hovering.
    const up = k < 0.3 ? easeOutBack(k / 0.3) : 1 - clamp01((k - 0.3) / 0.35) ** 2;
    const away = 1 - smoothstep(k / 0.5) + smoothstep((k - CHEER + 0.4) / 0.4);
    pose = { frame: k < 0.65 ? "sparkle" : "cheer", dx: pose.dx, lift: Math.max(up * 7, pose.lift * away) };
  }
  const sprite = frames[pose.frame];
  const x = m.x + pose.dx;
  groundShadow(ctx, x, m.y, Math.round(sprite.w * 0.38 - pose.lift * 0.7), 2);
  stand(ctx, sprite, x, m.y - pose.lift, pose.flipX);
  if (pose.asleep !== undefined) sleepMotes(ctx, x - 8, m.y - 13, pose.asleep);
}

// ------------------------------------------------------------------ live hooks

export function critterDecor(ctx: Ctx, L: Layout, info: PaintInfo): Drawable[] {
  const plan = planOf(L);
  if (!plan) return [];
  const out: Drawable[] = [];
  const { chocobo, moogleTent } = plan;
  if (chocobo) out.push({ z: chocobo.y + 0.5, draw: () => drawBoco(ctx, L, chocobo, info.t) });
  if (moogleTent) out.push({ z: moogleTent.y, draw: () => drawTent(ctx, L, moogleTent, info) });
  plan.moogles.forEach((m, i) => out.push({ z: m.y + 0.5, draw: () => drawMoogle(ctx, L, m, i, info.t) }));
  return out;
}

/** Gold-rimmed parchment speech bubble whose tail ends just above `bottom`. */
function drawBubble(ctx: Ctx, L: Layout, cx: number, bottom: number, text: string, k: number): void {
  const alpha = Math.min(1, k * 6, (CHEER - k) / 0.35);
  if (alpha <= 0.02) return;
  const lift = Math.round((1 - easeOutBack(k / 0.24)) * 6);
  const w = pixelTextWidth(text) + 8;
  const x = Math.round(Math.max(3, Math.min(L.W - w - 3, cx - w / 2)));
  const y = Math.round(Math.max(3, bottom - 12 + lift));
  const tailX = Math.round(Math.max(x + 4, Math.min(x + w - 5, cx)));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x - 1, y - 1, w + 2, 11);
  ctx.fillRect(tailX - 1, y + 10, 3, 1);
  ctx.fillRect(tailX, y + 11, 1, 1);
  ctx.fillStyle = P.goldMid;
  ctx.fillRect(x, y, w, 9);
  ctx.fillStyle = P.parchHi;
  ctx.fillRect(x + 1, y + 1, w - 2, 7);
  ctx.fillRect(tailX - 1, y + 9, 3, 1);
  drawPixelText(ctx, text, x + 4, y + 2, P.indigoDeep);
  ctx.restore();
}

/** Where a companion's bubble points: just above their head at full hop. */
function bubbleAnchor(plan: GuildPlan, L: Layout, id: string, t: number): Point | null {
  if (id === "chocobo") {
    const b = plan.chocobo;
    return b && { x: bocoPose(b, routineTime(L, id, t)).x, y: b.y - 36 };
  }
  if (id === "moogle-tent") return plan.moogleTent && { x: plan.moogleTent.x, y: plan.moogleTent.y - 24 };
  const m = plan.moogles.find((q) => q.id === id);
  return m ? { x: m.x, y: m.y - 29 } : null;
}

export function critterOverlay(ctx: Ctx, L: Layout, info: PaintInfo): void {
  const plan = planOf(L);
  if (!plan) return;
  for (const [id, r] of reactions.get(L) ?? []) {
    const k = reactingFor(L, id, info.t);
    const at = k === null ? null : bubbleAnchor(plan, L, id, info.t);
    if (k !== null && at) drawBubble(ctx, L, at.x, at.y, r.line, k);
  }
}

/** The lantern inside the Moogle Tent, warming the canvas from dusk. */
export function critterLights(L: Layout, info: PaintInfo): Light[] {
  const tent = planOf(L)?.moogleTent;
  const dusk = duskOf(info.night);
  if (!tent || dusk <= 0.01) return [];
  const k = 0.86 + 0.09 * Math.sin(info.t * 2.3) + 0.05 * Math.sin(info.t * 5.9);
  return [[tent.x, tent.y - 9, 34, 0.62 * k * dusk, "#ffc070", 0.32 * k * dusk]];
}
