// Starlight Bazaar: interactive marketplace moments.
//   - Starlight Wishing Fountain: toss a curved parabolic gold coin into the
//     basin, triggering concentric easeOutQuart water splash rings, crystal
//     surge light, and inviting 1–3 nearby idle adventurers to make a wish.
//   - Aether Crystal Pylons (up to 2): trigger staggered harmonic cyan/violet
//     resonance wave rings (`easeOutQuart`) + shimmering chord + adventurer remarks.
//   - Bazaar Merchants: enthusiastic wave + 2× parchment speech bubble offering
//     playful 32-bit RPG wares with a coin-clink & brass counter chime.
//   - Boco, the Moogles & their tent are listed and routed here; they live in critters.ts.

import type { Layout, Point, Rect } from "../../layout.ts";
import type { Drawable, GatherCue, GatherSpot, Gathering, Light, PaintInfo, SceneryActions, SceneryClickable, SoundRecipe } from "../../theme.ts";
import { drawPixelText, pixelTextWidth } from "../../themekit.ts";
import { clickCritter, critterClickables, CRITTER_SOUNDS } from "./critters.ts";
import { CRYSTALS, hiRes, OUTLINE, P } from "./kit.ts";
import { planOf, type GuildCrystal, type GuildMerchant, type GuildPlan } from "./plan.ts";

type Ctx = CanvasRenderingContext2D;

const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;

/** Confident deceleration for expanding waves and ripples. */
const easeOutQuart = (u: number): number => 1 - (1 - Math.max(0, Math.min(1, u))) ** 4;
/** Smooth settle for horizontal coin arcs. */
const easeOutCubic = (u: number): number => 1 - (1 - Math.max(0, Math.min(1, u))) ** 3;
/** ~10% playful overshoot for bubble pops & sparkle flares. */
const easeOutBack = (u: number): number => {
  const x = Math.max(0, Math.min(1, u)) - 1;
  return 1 + 2.70158 * x * x * x + 1.70158 * x * x;
};

// ------------------------------------------------------------------ copy

const WISH_LINES = [
  "May the build pass!",
  "A critical hit on this PR!",
  "Blessed by the Starlight!",
  "Zero regressions, Starlight willing!",
  "May the tests stay green!",
] as const;

const CRYSTAL_LINES = [
  "Hear that aether hum?",
  "Crystal resonance is strong today.",
  "Pure Algol harmonics.",
  "The vault's singing again!",
  "Feels like a mana refresh.",
] as const;

const MERCHANT_WARES: Record<GuildMerchant["role"], readonly string[]> = {
  apothecary: [
    "Fresh Ether & Hi-Potions!",
    "Phoenix Down, lightly used!",
    "Mana tonic — brews in 3 ticks!",
    "No Mimics guaranteed!",
  ],
  smith: [
    "Mythril keycaps, half off!",
    "Starlight lanterns, freshly forged!",
    "Fine magitek trinkets!",
    "No Mimics guaranteed!",
  ],
  herald: [
    "Enchanted scrolls, freshly scribed!",
    "Fresh bounties on the quest board!",
    "Guild charters sealed while you wait!",
    "No Mimics guaranteed!",
  ],
};

const MERCHANT_HOVER: Record<GuildMerchant["role"], string> = {
  apothecary: "Bazaar Apothecary · talk to the bazaar merchant",
  smith: "Curio & Gear Merchant · talk to the bazaar merchant",
  herald: "Guild Herald · talk to the bazaar merchant",
};

// ------------------------------------------------------------------ Web Audio RPG synth sounds

export const CLICK_SOUNDS: Record<string, SoundRecipe> = {
  /** Metallic gold coin flip, crisp water plop, and shimmering 16-bit JRPG wishing harp. */
  "coin-wish": (k) => {
    // Coin spin flick.
    k.tone(2489, 0, 0.09, "triangle", 0.045, 2794);
    k.tone(3322, 0.08, 0.12, "sine", 0.032, 3136);
    // Water splash plop at coin landing (~0.56s).
    k.tone(420, 0.54, 0.08, "sine", 0.055, 860);
    k.noise(0.55, 0.14, 0.035, 2200);
    // Shimmering Starlight harp arpeggio.
    const harp = [587.33, 739.99, 880, 1174.66, 1479.98, 1760];
    harp.forEach((f, i) => {
      k.tone(f, 0.62 + i * 0.055, 0.55, "triangle", 0.034 - i * 0.003);
      k.tone(f * 2, 0.64 + i * 0.055, 0.22, "sine", 0.01);
    });
  },
  /** Harmonic Phantasy Star crystal resonance: pure major-9th bell shimmer. */
  "crystal-chime": (k) => {
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach((f, i) => {
      k.tone(f, i * 0.045, 1.15 - i * 0.08, "sine", 0.032 - i * 0.003);
      k.tone(f * 1.5, i * 0.045 + 0.02, 0.55, "sine", 0.012);
    });
    k.swell(0.04, 1.0, 0.028, 1100, 2600, 2.4);
  },
  /** Jovial brass shop counter bell + double gold coin clink. */
  "merchant-bell": (k) => {
    k.tone(1975.53, 0, 0.28, "sine", 0.045);
    k.tone(2959.96, 0.02, 0.18, "sine", 0.02);
    k.tone(2637.02, 0.18, 0.14, "triangle", 0.035, 2550);
    k.tone(3135.96, 0.3, 0.18, "triangle", 0.03, 3050);
  },
  ...CRITTER_SOUNDS,
};

// ------------------------------------------------------------------ state

let boundLayout: Layout | null = null;
let wishState: { t0: number; from: Point; g: Gathering | null } | null = null;
const crystalPulses = new Map<number, { t0: number }>();
const merchantChats = new Map<string, { t0: number; line: string }>();

function bind(L: Layout): void {
  if (L === boundLayout) return;
  boundLayout = L;
  wishState = null;
  crystalPulses.clear();
  merchantChats.clear();
}

/** Read-only query so `live.ts` can animate a clicked merchant waving enthusiastically. */
export function merchantWaveState(id: string, t: number): { active: boolean; elapsed: number } {
  const key = id.startsWith("merchant-") ? id : `merchant-${id}`;
  const st = merchantChats.get(key);
  if (!st) return { active: false, elapsed: 0 };
  const elapsed = t - st.t0;
  if (elapsed < 0 || elapsed > 4.2) return { active: false, elapsed: 0 };
  return { active: true, elapsed };
}

/** Read-only check so `live.ts` knows if any merchant chat bubble is open. */
export function hasActiveMerchantChat(t: number): boolean {
  for (const st of merchantChats.values()) {
    const k = t - st.t0;
    if (k >= 0 && k <= 4.2) return true;
  }
  return false;
}

// ------------------------------------------------------------------ geometry & clickables

/** Strictly clamp a rect inside `(0..L.W, 0..L.H)` and reject slivers. */
function clampOnPanel(L: Layout, r: Rect): Rect | null {
  const x0 = Math.max(1, Math.min(L.W - 2, Math.round(r.x)));
  const y0 = Math.max(1, Math.min(L.H - 2, Math.round(r.y)));
  const x1 = Math.max(x0, Math.min(L.W - 1, Math.round(r.x + r.w)));
  const y1 = Math.max(y0, Math.min(L.H - 1, Math.round(r.y + r.h)));
  if (x1 - x0 < 6 || y1 - y0 < 6) return null;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

const merchantClickId = (m: GuildMerchant): string => (m.id.startsWith("merchant-") ? m.id : `merchant-${m.id}`);

export function guildClickables(L: Layout): SceneryClickable[] {
  bind(L);
  const plan = planOf(L);
  if (!plan) return [];
  const out: SceneryClickable[] = [];
  const seen = new Set<string>();
  const add = (id: string, raw: Rect, hover: string) => {
    if (seen.has(id)) return;
    const rect = clampOnPanel(L, raw);
    if (!rect) return;
    seen.add(id);
    out.push({ id, rect, hover });
  };

  // 1. Central Starlight Wishing Fountain.
  const f = plan.fountain;
  add(
    "fountain",
    { x: f.x - f.rx - 2, y: f.y - f.ry - 20, w: f.rx * 2 + 4, h: f.ry * 2 + 22 },
    "Starlight Wishing Fountain · toss a gold coin",
  );

  // 2. Up to 2 Aether Crystal Pylons.
  const maxCrystals = Math.min(2, plan.crystals.length);
  for (let i = 0; i < maxCrystals; i++) {
    const cr = plan.crystals[i]!;
    const h = cr.tall ? 23 : 18;
    add(`crystal-${i}`, { x: cr.x - 7, y: cr.y - h + 3, w: 14, h }, "Aether Crystal Pylon · resonate");
  }

  // 3. Every on-panel bazaar merchant.
  for (const m of plan.merchants) {
    add(merchantClickId(m), { x: m.x - 9, y: m.y - 25, w: 18, h: 27 }, MERCHANT_HOVER[m.role]);
  }

  // 4. Boco the Chocobo, the Moogle Tent & the Moogles.
  for (const c of critterClickables(L)) add(c.id, c.rect, c.hover);

  return out;
}

// ------------------------------------------------------------------ click handlers

const inWalledRoom = (L: Layout, x: number, y: number): boolean =>
  L.rooms.some((r) => r.walls && x >= r.rect.x - 3 && x <= r.rect.x + r.rect.w + 3 && y >= r.rect.y - 3 && y <= r.rect.y + r.rect.h + 3);

function fountainGatherSpots(L: Layout, plan: GuildPlan): GatherSpot[] {
  const f = plan.fountain;
  const hy = L.net.halls.reduce((best, h) => (Math.abs(h - f.y) < Math.abs(best - f.y) ? h : best), L.net.halls[0]!);
  // Put the center spot on the same side as the nearest hallway so nobody walks across the basin.
  const centerY = hy < f.y ? f.y - f.ry - 9 : f.y + f.ry + 10;
  const centerFacing: GatherSpot["facing"] = hy < f.y ? "front" : "back";
  const candidates: { x: number; y: number; facing: GatherSpot["facing"] }[] = [
    { x: f.x - f.rx - 9, y: f.y + 4, facing: "right" },
    { x: f.x + f.rx + 9, y: f.y + 4, facing: "left" },
    { x: f.x, y: centerY, facing: centerFacing },
  ];
  const segHitsWall = (x: number, y0: number, y1: number): boolean => {
    const lo = Math.min(y0, y1);
    const hi = Math.max(y0, y1);
    return L.rooms.some(
      (r) => r.walls && x >= r.rect.x - 3 && x <= r.rect.x + r.rect.w + 3 && hi >= r.rect.y - 2 && lo <= r.rect.y + r.rect.h + 2,
    );
  };
  const spots: GatherSpot[] = [];
  for (const c of candidates) {
    const x = Math.round(Math.max(10, Math.min(L.W - 10, c.x)));
    const y = Math.round(Math.max(plan.wallD + 8, Math.min(L.H - 10, c.y)));
    if (inWalledRoom(L, x, y) || segHitsWall(x, hy, y)) continue;
    // Stay strictly outside the fountain basin ellipse itself.
    const dx = (x - f.x) / (f.rx + 5);
    const dy = (y - f.y) / (f.ry + 5);
    if (dx * dx + dy * dy < 0.95) continue;
    spots.push({
      x,
      y,
      facing: c.facing,
      pose: "stand",
      activity: "making a wish at the Starlight Fountain",
      path: [
        { x, y: hy, c: true },
        { x, y },
      ],
    });
  }
  return spots;
}

function remarkNear(act: SceneryActions, x: number, y: number, lines: readonly string[], delay = 0.65, radius = 130): void {
  const who = act.near(x, y, radius)[0];
  if (who) act.say(who.id, pick(lines), 2.8, delay);
}

export function clickGuild(id: string, act: SceneryActions): string | null {
  bind(act.L);
  const plan = planOf(act.L);
  if (!plan) return null;

  if (id === "fountain") {
    const f = plan.fountain;
    // Launch coin from click point (or rim edge) on a graceful curved arc into the basin.
    const fromX = act.at.x > 0 ? Math.max(f.x - f.rx - 18, Math.min(f.x + f.rx + 18, act.at.x)) : f.x - f.rx - 10;
    const fromY = act.at.y > 0 ? Math.max(f.y - 10, Math.min(f.y + f.ry + 14, act.at.y)) : f.y + f.ry + 8;
    const busy = wishState?.g && !wishState.g.done;
    let g: Gathering | null = busy ? wishState!.g : null;
    if (!g) {
      const spots = fountainGatherSpots(act.L, plan);
      if (spots.length > 0) {
        const cues: GatherCue[] = [
          { at: 0.45, who: 0, say: pick(WISH_LINES), seconds: 2.8 },
          { at: 2.2, who: 1, say: pick(WISH_LINES), seconds: 2.8, sound: "coin-wish" },
          { at: 4.1, who: 2, say: pick(WISH_LINES), seconds: 2.6 },
        ];
        g = act.gather(spots, 8.5, cues, 1);
      }
    }
    wishState = { t0: act.t, from: { x: fromX, y: fromY }, g };
    if (!g) remarkNear(act, f.x, f.y, WISH_LINES, 0.75, 140);
    return "coin-wish";
  }

  if (id.startsWith("crystal-")) {
    const idx = Number(id.slice("crystal-".length));
    const cr = Number.isInteger(idx) ? plan.crystals[idx] : undefined;
    if (!cr) return null;
    crystalPulses.set(idx, { t0: act.t });
    remarkNear(act, cr.x, cr.y, CRYSTAL_LINES, 0.6, 145);
    return "crystal-chime";
  }

  if (id.startsWith("merchant-")) {
    const m = plan.merchants.find((q) => merchantClickId(q) === id);
    if (!m) return null;
    const prev = merchantChats.get(id)?.line;
    const pool = MERCHANT_WARES[m.role];
    const choices = pool.filter((l) => l !== prev);
    merchantChats.set(id, { t0: act.t, line: pick(choices.length > 0 ? choices : pool) });
    return "merchant-bell";
  }

  if (id === "chocobo" || id === "moogle-tent" || id.startsWith("moogle-")) return clickCritter(id, act);

  return null;
}

// ------------------------------------------------------------------ live drawing

function drawFountainWish(ctx: Ctx, f: GuildPlan["fountain"], from: Point, k: number): void {
  const FLIGHT = 0.56;
  hiRes(ctx, (c) => {
    if (k < FLIGHT) {
      // Parabolic gold coin arc (Arcs principle + easeOutCubic horizontal travel).
      const u = k / FLIGHT;
      const hx = from.x + (f.x - from.x) * easeOutCubic(u);
      const hy = from.y + (f.y - 2 - from.y) * u - 4 * u * (1 - u) * 26;
      const cx = Math.round(hx * 2);
      const cy = Math.round(hy * 2);
      const spin = Math.floor(k * 26) % 3;
      const cw = spin === 1 ? 2 : 4;
      c.fillStyle = OUTLINE;
      c.fillRect(cx - Math.floor(cw / 2) - 1, cy - 3, cw + 2, 6);
      c.fillStyle = P.goldMid;
      c.fillRect(cx - Math.floor(cw / 2), cy - 2, cw, 4);
      c.fillStyle = P.goldHi;
      c.fillRect(cx - Math.floor(cw / 2), cy - 2, Math.max(1, cw - 1), 2);
      // Trailing sparkle dust along the coin arc.
      if (u > 0.12) {
        const pu = u - 0.1;
        const px = Math.round((from.x + (f.x - from.x) * easeOutCubic(pu)) * 2);
        const py = Math.round((from.y + (f.y - 2 - from.y) * pu - 4 * pu * (1 - pu) * 26) * 2);
        c.fillStyle = P.emberGlint;
        c.fillRect(px, py, 2, 2);
      }
      return;
    }

    // Coin hit the water: staggered concentric golden-turquoise splash rings + ballistic droplets!
    const sk = k - FLIGHT;
    for (let ring = 0; ring < 2; ring++) {
      const rk = sk - ring * 0.14;
      if (rk < 0 || rk > 1.25) continue;
      const u = rk / 1.25;
      const e = easeOutQuart(u);
      const rx = (3 + e * (f.rx - 2)) * 2;
      const ry = (1.8 + e * (f.ry - 1.5)) * 2;
      const alpha = (1 - u) * (ring === 0 ? 0.9 : 0.65);
      c.fillStyle = ring === 0 ? `rgba(255,241,168,${alpha.toFixed(3)})` : `rgba(140,247,255,${alpha.toFixed(3)})`;
      const steps = 28;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        c.fillRect(Math.round(f.x * 2 + Math.cos(a) * rx), Math.round(f.y * 2 + Math.sin(a) * ry), 2, 2);
      }
    }

    // Ballistic golden-water droplets arcing outward.
    if (sk < 0.72) {
      const du = sk / 0.72;
      for (let i = 0; i < 7; i++) {
        const angle = -Math.PI * 0.88 + (i / 6) * Math.PI * 0.76;
        const spread = 8 + (i % 3) * 4;
        const dx = Math.cos(angle) * spread * easeOutCubic(du);
        const dy = -Math.sin(Math.abs(angle)) * 12 * (1 - (2 * du - 1) ** 2) + du * 4;
        c.fillStyle = i % 2 === 0 ? P.waterGlint : P.goldHi;
        c.globalAlpha = Math.max(0, 1 - du);
        c.fillRect(Math.round((f.x + dx) * 2), Math.round((f.y - 3 + dy) * 2), 2, 2);
      }
      c.globalAlpha = 1;
    }

    // Brief Starlight crystal surge flash above the spire.
    if (sk < 0.9) {
      const flash = Math.sin((sk / 0.9) * Math.PI);
      const sy = Math.round((f.y - 17) * 2);
      const sx = Math.round(f.x * 2);
      const arm = Math.round(4 + flash * 10);
      c.fillStyle = `rgba(232,255,255,${(0.85 * flash).toFixed(3)})`;
      c.fillRect(sx - arm, sy, arm * 2 + 1, 2);
      c.fillRect(sx, sy - arm, 2, arm * 2 + 1);
      c.fillStyle = `rgba(255,241,168,${(0.7 * flash).toFixed(3)})`;
      c.fillRect(sx - 2, sy - 2, 5, 5);
    }
  });
}

function drawCrystalResonance(ctx: Ctx, cr: GuildCrystal, k: number): void {
  const ramp = CRYSTALS[cr.tone];
  const cy = cr.y - (cr.tall ? 10 : 7);
  hiRes(ctx, (c) => {
    // Two staggered harmonic rings (lead at 0ms, harmonic echo at 160ms).
    for (let ring = 0; ring < 2; ring++) {
      const rk = k - ring * 0.16;
      if (rk < 0 || rk > 1.55) continue;
      const u = rk / 1.55;
      const e = easeOutQuart(u);
      const rx = (5 + e * 28) * 2;
      const ry = (3 + e * 14) * 2;
      const alpha = (1 - u) * (ring === 0 ? 0.88 : 0.58);
      c.fillStyle = `rgba(${ramp.glowRgb},${alpha.toFixed(3)})`;
      const steps = 36;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        c.fillRect(Math.round(cr.x * 2 + Math.cos(a) * rx), Math.round(cy * 2 + Math.sin(a) * ry), 2, 2);
      }
    }

    // Rising levitating diamond motes on gently detuned spiral paths.
    for (let i = 0; i < 6; i++) {
      const mk = k - i * 0.08;
      if (mk < 0 || mk > 1.5) continue;
      const u = mk / 1.5;
      const mx = cr.x + Math.sin(u * 5.2 + i * 1.45) * (6 + i * 1.1);
      const my = cy - easeOutCubic(u) * (16 + (i % 3) * 5);
      c.globalAlpha = Math.sin(u * Math.PI) * 0.95;
      c.fillStyle = i % 2 === 0 ? ramp.glint : ramp.hi;
      c.fillRect(Math.round(mx * 2), Math.round(my * 2), 2, 2);
      if (i % 2 === 0) {
        c.fillRect(Math.round(mx * 2) - 1, Math.round(my * 2) + 1, 4, 1);
      }
    }
    c.globalAlpha = 1;
  });
}

/** Crisp RPG parchment-and-indigo speech bubble with easeOutBack entrance pop. */
function drawGuildBubble(ctx: Ctx, L: Layout, cx: number, bottom: number, text: string, k: number, duration: number): void {
  const enter = k < 0.24 ? easeOutBack(k / 0.24) : 1;
  const exit = k > duration - 0.35 ? Math.max(0, (duration - k) / 0.35) : 1;
  const alpha = Math.min(1, k * 6, exit);
  if (alpha <= 0.02) return;
  const lift = Math.round((1 - enter) * 6);
  const w = pixelTextWidth(text) + 8;
  const x = Math.round(Math.max(3, Math.min(L.W - w - 3, cx - w / 2)));
  const y = Math.round(Math.max(3, bottom - 12 + lift));
  const tailX = Math.round(Math.max(x + 4, Math.min(x + w - 5, cx)));

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x - 1, y - 1, w + 2, 11);
  ctx.fillStyle = P.goldMid;
  ctx.fillRect(x, y, w, 9);
  ctx.fillStyle = P.parchHi;
  ctx.fillRect(x + 1, y + 1, w - 2, 7);
  // Speech pointer tail.
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(tailX - 1, y + 10, 3, 1);
  ctx.fillRect(tailX, y + 11, 1, 1);
  ctx.fillStyle = P.parchHi;
  ctx.fillRect(tailX - 1, y + 9, 3, 1);
  drawPixelText(ctx, text, x + 4, y + 2, P.indigoDeep);
  ctx.restore();
}

export function clickDecor(ctx: Ctx, L: Layout, info: PaintInfo): Drawable[] {
  bind(L);
  const plan = planOf(L);
  if (!plan) return [];
  const t = info.t;
  const out: Drawable[] = [];

  // Fountain coin arc & splash rings.
  if (wishState) {
    const k = t - wishState.t0;
    const gDone = !wishState.g || wishState.g.done;
    if (k > 2.4 && gDone) {
      wishState = null;
    } else if (k >= 0 && k < 2.3) {
      const from = wishState.from;
      out.push({
        z: plan.fountain.y + plan.fountain.ry + 1.2,
        draw: () => drawFountainWish(ctx, plan.fountain, from, k),
      });
    }
  }

  // Crystal pylon harmonic resonance rings.
  for (const [idx, st] of crystalPulses) {
    const k = t - st.t0;
    const cr = plan.crystals[idx];
    if (!cr || k < 0 || k > 2.1) {
      crystalPulses.delete(idx);
      continue;
    }
    out.push({
      z: cr.y + 1.5,
      draw: () => drawCrystalResonance(ctx, cr, k),
    });
  }

  return out;
}

export function clickOverlay(ctx: Ctx, L: Layout, info: PaintInfo): void {
  if (L !== boundLayout) return;
  const plan = planOf(L);
  if (!plan) return;
  const t = info.t;

  // Merchant speech bubbles & golden coin sparkle pops.
  for (const [id, st] of merchantChats) {
    const k = t - st.t0;
    if (k < 0 || k > 4.2) {
      merchantChats.delete(id);
      continue;
    }
    const m = plan.merchants.find((q) => merchantClickId(q) === id);
    if (!m) continue;
    drawGuildBubble(ctx, L, m.x, m.y - 26, st.line, k, 4.2);

    // Quick golden sparkle burst beside their waving hand in the first 0.7s.
    if (k < 0.75) {
      const u = k / 0.75;
      hiRes(ctx, (c) => {
        for (let i = 0; i < 4; i++) {
          const a = -Math.PI * 0.8 + i * 0.65;
          const dist = easeOutQuart(u) * 11;
          const sx = Math.round((m.x + 8 + Math.cos(a) * dist) * 2);
          const sy = Math.round((m.y - 18 + Math.sin(a) * dist) * 2);
          c.globalAlpha = 1 - u;
          c.fillStyle = i % 2 === 0 ? P.goldHi : P.crystalGlint;
          c.fillRect(sx, sy, 2, 2);
        }
        c.globalAlpha = 1;
      });
    }
  }
}

export function clickLights(L: Layout, info: PaintInfo): Light[] {
  if (L !== boundLayout) return [];
  const plan = planOf(L);
  if (!plan) return [];
  const t = info.t;
  const out: Light[] = [];

  // Fountain wish crystal surge light.
  if (wishState) {
    const sk = t - wishState.t0 - 0.56;
    if (sk >= 0 && sk < 1.8) {
      const flare = Math.sin(Math.min(1, sk / 0.25) * (Math.PI / 2)) * Math.max(0, 1 - sk / 1.8);
      const f = plan.fountain;
      out.push([f.x, f.y - 10, f.rx + 32 + 18 * flare, 0.75 * flare, "#7ff4ff", 0.55 * flare]);
    }
  }

  // Crystal resonance pulse blooms.
  for (const [idx, st] of crystalPulses) {
    const k = t - st.t0;
    const cr = plan.crystals[idx];
    if (!cr || k < 0 || k > 2.0) continue;
    const flare = (1 - k / 2.0) * (0.75 + 0.25 * Math.sin(k * 9.5));
    const color = cr.tone === "violet" ? "#be8cff" : cr.tone === "magenta" ? "#ff92e2" : "#70f0ff";
    out.push([cr.x, cr.y - 9, 28 + 24 * easeOutQuart(k / 2.0), 0.75 * flare, color, 0.55 * flare]);
  }

  // Subtle warm lantern cheer around any actively chatting merchant.
  for (const [id, st] of merchantChats) {
    const k = t - st.t0;
    if (k < 0 || k > 4.2) continue;
    const m = plan.merchants.find((q) => merchantClickId(q) === id);
    if (!m) continue;
    const glow = Math.min(1, k * 4, (4.2 - k) * 2);
    out.push([m.x, m.y - 14, 28, 0.45 * glow, "#ffe090", 0.35 * glow]);
  }

  return out;
}
