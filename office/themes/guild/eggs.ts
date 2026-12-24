// Starlight Bazaar: three hidden Easter eggs (`secret: true`, strictly within
// panel bounds across every layout size):
//   1. `egg-mimic`: a gilded treasure chest tucked near a quiet plaza corner.
//      Click it and its lid snaps open with a friendly cartoon wink, bursting
//      gold coins & ruby gems on curved ballistic arcs to a retro RPG chest fanfare!
//   2. `egg-sprite`: a tiny glowing Phantasy Star starlight wisp near the Aether
//      Vault. Clicking sends it zipping on a smooth Lissajous figure-eight loop
//      trailing sparkling cyan-magenta stardust!
//   3. `egg-beacon`: an ornate brass Airship Signal Bell / Spire Lamp along the
//      northern stone arcade. Clicking tolls the sky-bell, swings the brass lamp,
//      and sends a radiant golden-cyan flare beam skyward!

import type { Layout, Point, Rect } from "../../layout.ts";
import type { Drawable, PaintInfo, PoseOf, SceneryActions, SceneryClickable, SoundRecipe } from "../../theme.ts";
import { bevelRect, draw2x, hiRes, OUTLINE, P, sprite2x } from "./kit.ts";
import { planOf, type GuildPlan } from "./plan.ts";

type Ctx = CanvasRenderingContext2D;

const NEVER = -1e9;
const MIMIC_DUR = 4.6;
const SPRITE_DUR = 5.4;
const BEACON_DUR = 4.4;

const EGG = {
  mimicAt: NEVER,
  mimicPos: null as Point | null,
  spriteAt: NEVER,
  beaconAt: NEVER,
  beaconPos: null as Point | null,
  autoAt: NEVER,
};

const since = (at: number, t: number, len: number): number => (t - at >= 0 && t - at < len ? t - at : -1);
const easeOutQuart = (u: number): number => 1 - (1 - Math.max(0, Math.min(1, u))) ** 4;
const easeInOutCubic = (u: number): number => {
  const x = Math.max(0, Math.min(1, u));
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
};
const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)]!;

const MIMIC_LINES = ["Ha! A friendly Mimic!", "Wait — did that chest just wink?!", "Free gil!", "No bite, all sparkle!"] as const;
const SPRITE_LINES = ["Did you see that starlight wisp?!", "A good omen for the quest!", "Catch it — pure aether!"] as const;
const BEACON_LINES = ["Airship inbound!", "Clear the sky-dock!", "Fresh cargo from the High Citadel!", "All hail the sky-fleet!"] as const;

// ------------------------------------------------------------------ safe placement across all 8 sizes

const overlaps = (a: Rect, b: Rect, pad = 0): boolean =>
  a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;

function clampRect(L: Layout, r: Rect): Rect {
  const x = Math.max(2, Math.min(L.W - r.w - 2, Math.round(r.x)));
  const y = Math.max(2, Math.min(L.H - r.h - 2, Math.round(r.y)));
  return { x, y, w: Math.min(r.w, L.W - x - 1), h: Math.min(r.h, L.H - y - 1) };
}

/** Position of the gilded Mimic chest (`12×10` logical) tucked quietly near a plaza/stall corner. */
function mimicRect(L: Layout, plan: GuildPlan): Rect {
  const f = plan.fountain;
  const fBox: Rect = { x: f.x - f.rx - 4, y: f.y - f.ry - 4, w: f.rx * 2 + 8, h: f.ry * 2 + 8 };
  const walled = L.rooms.filter((r) => r.walls).map((r) => r.rect);
  const pl = plan.plaza;
  const w = 12;
  const h = 10;

  const candidates: Point[] = [
    { x: pl.x + 6, y: pl.y + pl.h - 14 },
    { x: pl.x + pl.w - 18, y: pl.y + pl.h - 14 },
    { x: pl.x + 6, y: pl.y + 10 },
    { x: pl.x + pl.w - 18, y: pl.y + 10 },
    { x: L.waiting.x + 6, y: L.waiting.y + L.waiting.h - 14 },
  ];

  const isClean = (r: Rect): boolean => {
    if (r.x < 4 || r.y < plan.wallD + 4 || r.x + r.w > L.W - 4 || r.y + r.h > L.H - 4) return false;
    if (overlaps(r, fBox, 2)) return false;
    if (walled.some((wr) => overlaps(r, wr, 2))) return false;
    if (L.pokeables.some((p) => overlaps(r, p.rect, 2))) return false;
    if (plan.merchants.some((m) => overlaps(r, { x: m.x - 10, y: m.y - 24, w: 20, h: 26 }, 2))) return false;
    return true;
  };

  for (const pt of candidates) {
    const r = { x: Math.round(pt.x), y: Math.round(pt.y), w, h };
    if (isClean(r)) return r;
  }
  return clampRect(L, { x: pl.x + 6, y: pl.y + pl.h - 14, w, h });
}

/** Home position of the tiny glowing Phantasy Star starlight wisp near the Aether Vault. */
function spriteHome(L: Layout, plan: GuildPlan): Point {
  if (plan.server) {
    const s = plan.server;
    const x = Math.max(12, Math.min(L.W - 14, s.x + s.w - 8));
    const y = Math.max(plan.wallD + 8, Math.min(L.H - 14, s.y + 8));
    return { x, y };
  }
  if (plan.crystals[0]) {
    const c = plan.crystals[0];
    return { x: Math.max(12, Math.min(L.W - 14, c.x + 8)), y: Math.max(plan.wallD + 8, Math.min(L.H - 14, c.y - 12)) };
  }
  return {
    x: Math.max(14, Math.min(L.W - 14, plan.plaza.x + Math.round(plan.plaza.w * 0.72))),
    y: Math.max(plan.wallD + 12, Math.min(L.H - 14, plan.plaza.y + 18)),
  };
}

/** Mounted position of the brass Airship Signal Bell / Spire Lamp (`10×14` logical) along the north arcade. */
function beaconRect(L: Layout, plan: GuildPlan): Rect {
  const w = 10;
  const h = 14;
  const wall = L.wall;
  const avoid: Rect[] = [
    wall.door,
    wall.pinboard,
    wall.calendar,
    wall.status,
    wall.legendNote,
    ...wall.windows,
    { x: wall.clock.x - wall.clock.r - 3, y: wall.clock.y - wall.clock.r - 3, w: wall.clock.r * 2 + 6, h: wall.clock.r * 2 + 6 },
    ...L.pokeables.map((p) => p.rect),
  ];

  // Scan segments right-to-left (preferring the regal eastern/central arcade frieze).
  for (let si = L.segments.length - 1; si >= 0; si--) {
    const sg = L.segments[si]!;
    const y = Math.max(6, Math.min(sg.depth - h - 6, 14));
    for (let x = sg.x1 - w - 8; x >= sg.x0 + 8; x -= 8) {
      const r: Rect = { x: Math.round(x), y: Math.round(y), w, h };
      if (!avoid.some((a) => overlaps(r, a, 2))) return r;
    }
  }
  // Safe fallback tucked cleanly near the top-right cornice.
  return clampRect(L, { x: L.W - 22, y: Math.max(6, Math.min(plan.wallD - h - 4, 12)), w, h });
}

// ------------------------------------------------------------------ 2× sprites

/** Closed gilded treasure chest (12×10 logical -> 24×20 at 2×). */
const chestClosedSprite = () =>
  sprite2x("egg-chest-closed", 12, 10, (g) => {
    // Mahogany chest body & arched lid.
    bevelRect(g, 2, 7, 20, 11, P.mahogMid, P.mahogHi, P.mahogDk);
    bevelRect(g, 2, 3, 20, 5, P.oakMid, P.oakHi, P.oakLo);
    // Gilded brass corner bands & straps.
    g.rect(2, 3, 3, 15, P.goldMid).vline(2, 3, 15, P.goldHi).vline(4, 3, 15, P.goldLo);
    g.rect(19, 3, 3, 15, P.goldMid).vline(19, 3, 15, P.goldHi).vline(21, 3, 15, P.goldLo);
    g.hline(2, 7, 20, P.goldDk);
    g.hline(3, 8, 18, P.goldMid);
    // Gleaming brass padlock centered on the lip.
    g.rect(10, 6, 4, 5, P.goldMid);
    g.rect(10, 6, 3, 2, P.goldHi);
    g.rect(11, 8, 2, 2, P.indigoDeep);
  });

/** Open friendly winking Mimic chest (12×12 logical -> 24×24 at 2×). */
const chestWinkSprite = () =>
  sprite2x("egg-chest-wink", 12, 12, (g) => {
    // Lid popped wide open at top.
    bevelRect(g, 2, 1, 20, 6, P.oakMid, P.oakHi, P.oakLo);
    g.rect(2, 1, 3, 6, P.goldMid).rect(19, 1, 3, 6, P.goldMid);
    // Dark playful mouth interior + gold coins piled inside.
    g.rect(3, 7, 18, 7, P.indigoDeep);
    // Left bright sparkling golden eye & right cheeky cartoon wink!
    g.rect(6, 8, 3, 3, P.goldHi).set(7, 9, OUTLINE).set(6, 8, "#ffffff");
    g.hline(14, 9, 4, P.goldHi).set(15, 8, P.goldHi).set(16, 8, P.goldHi);
    // Little cheerful grin & sparkling gold coins peeking at the lip.
    g.hline(9, 12, 6, P.potionRubyHi);
    g.set(4, 13, P.goldHi).set(5, 12, P.goldMid).set(18, 12, P.goldHi).set(19, 13, P.potionRuby);
    // Lower chest box.
    bevelRect(g, 2, 14, 20, 8, P.mahogMid, P.mahogHi, P.mahogDk);
    g.rect(2, 14, 3, 8, P.goldMid).rect(19, 14, 3, 8, P.goldMid);
    g.rect(10, 14, 4, 3, P.goldHi);
  });

/** Ornate brass Airship Signal Bell / Spire Lamp (10×14 logical -> 20×28 at 2×). */
const beaconSprite = (lit: boolean) =>
  sprite2x(`egg-beacon-${lit ? 1 : 0}`, 10, 14, (g) => {
    // Wall bracket & copper finial spire.
    g.rect(9, 1, 2, 4, P.goldHi);
    g.rect(7, 4, 6, 2, P.copperMid).hline(7, 4, 6, P.copperHi);
    // Brass canopy cap.
    g.rect(5, 6, 10, 3, P.goldMid).hline(6, 6, 8, P.goldHi);
    // Lantern glass chamber (sapphire dusk tint idle, radiant gold-cyan when lit!).
    g.rect(6, 9, 8, 9, P.goldLo);
    g.rect(7, 9, 6, 8, lit ? P.emberGlint : P.sapphireMid);
    g.rect(8, 10, 4, 6, lit ? "#ffffff" : P.crystalHi);
    g.vline(9, 9, 8, P.goldDk); // brass mullion
    // Hanging brass signal bell skirt & clapper.
    g.rect(5, 18, 10, 3, P.goldMid).hline(5, 18, 10, P.goldHi);
    g.rect(4, 21, 12, 3, P.goldLo).hline(5, 21, 10, P.goldMid);
    g.rect(9, 24, 2, 3, P.goldHi);
  });

// ------------------------------------------------------------------ clickables & click logic

export function eggClickables(L: Layout): SceneryClickable[] {
  const plan = planOf(L);
  if (!plan) return [];
  const mimic = mimicRect(L, plan);
  const wisp = spriteHome(L, plan);
  const wispBox = clampRect(L, { x: wisp.x - 6, y: wisp.y - 7, w: 12, h: 14 });
  const beacon = beaconRect(L, plan);

  return [
    {
      id: "egg-mimic",
      rect: mimic,
      hover: "Gilded treasure chest · surely just loot, not a Mimic…",
      secret: true,
    },
    {
      id: "egg-sprite",
      rect: wispBox,
      hover: "A tiny starlight wisp · humming with astral mischief",
      secret: true,
    },
    {
      id: "egg-beacon",
      rect: beacon,
      hover: "Airship Signal Beacon · ring for the sky-fleet",
      secret: true,
    },
  ];
}

function busy(t: number): boolean {
  return since(EGG.mimicAt, t, MIMIC_DUR) >= 0 || since(EGG.spriteAt, t, SPRITE_DUR) >= 0 || since(EGG.beaconAt, t, BEACON_DUR) >= 0;
}

function chatter(act: SceneryActions, x: number, y: number, r: number, lines: readonly string[], delay = 0.6): void {
  const who = act.near(x, y, r)[0];
  if (who) act.say(who.id, pick(lines), 2.7, delay);
}

export function eggClick(id: string, act: SceneryActions): string | null {
  const plan = planOf(act.L);
  if (!plan) return null;
  const t = act.t;

  switch (id) {
    case "egg-mimic": {
      if (since(EGG.mimicAt, t, MIMIC_DUR) >= 0) return null;
      EGG.mimicAt = t;
      const r = mimicRect(act.L, plan);
      EGG.mimicPos = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
      chatter(act, EGG.mimicPos.x, EGG.mimicPos.y, 140, MIMIC_LINES, 0.7);
      return "guild-mimic";
    }
    case "egg-sprite": {
      if (since(EGG.spriteAt, t, SPRITE_DUR) >= 0) return null;
      EGG.spriteAt = t;
      const p = spriteHome(act.L, plan);
      chatter(act, p.x, p.y, 160, SPRITE_LINES, 0.9);
      return "guild-wisp";
    }
    case "egg-beacon": {
      if (since(EGG.beaconAt, t, BEACON_DUR) >= 0) return null;
      EGG.beaconAt = t;
      const r = beaconRect(act.L, plan);
      EGG.beaconPos = { x: r.x + r.w / 2, y: r.y + 42 };
      chatter(act, EGG.beaconPos.x, EGG.beaconPos.y, 220, BEACON_LINES, 0.65);
      return "guild-beacon";
    }
    default:
      return null;
  }
}

/** Subtle, rare ambient Easter egg moment (never disruptive, at most once every 35+ minutes). */
export function eggTick(act: SceneryActions): void {
  if (busy(act.t) || act.t - EGG.autoAt < 2100 || Math.random() > 1 / 8400) return;
  const list = eggClickables(act.L);
  if (list.length === 0) return;
  EGG.autoAt = act.t;
  const sound = eggClick(pick(list).id, act);
  if (sound) act.play(sound);
}

/** Subtle delighted reaction if a nearby idle adventurer witnesses an active mimic or beacon flare. */
export function eggPose(p: PoseOf, info: PaintInfo): { pose: PoseOf["pose"]; expr: "happy" } | null {
  if (p.kind !== "agent" || p.spot === "desk" || p.pose !== "stand") return null;
  const mk = since(EGG.mimicAt, info.t, 2.4);
  if (mk >= 0.25 && EGG.mimicPos && Math.hypot(p.x - EGG.mimicPos.x, p.y - EGG.mimicPos.y) <= 110) {
    return { pose: "stand", expr: "happy" };
  }
  const bk = since(EGG.beaconAt, info.t, 2.2);
  if (bk >= 0.2 && EGG.beaconPos && Math.hypot(p.x - EGG.beaconPos.x, p.y - EGG.beaconPos.y) <= 150) {
    return { pose: "stand", expr: "happy" };
  }
  return null;
}

// ------------------------------------------------------------------ drawing

function drawMimicChest(ctx: Ctx, r: Rect, k: number): void {
  if (k < 0) {
    draw2x(ctx, chestClosedSprite(), r.x, r.y);
    return;
  }
  // Brief anticipation shake (0..0.14s) before popping open with a winking grin.
  if (k < 0.14) {
    const shake = Math.sin(k * 75) * 1.2;
    draw2x(ctx, chestClosedSprite(), r.x + shake, r.y);
    return;
  }
  const openK = k - 0.14;
  const pop = openK < 0.2 ? Math.sin((openK / 0.2) * Math.PI) * -2 : 0;
  draw2x(ctx, chestWinkSprite(), r.x, r.y - 2 + pop);

  // Sparkling gold coins & ruby gems bursting upward on staggered parabolic arcs!
  const cx = r.x + r.w / 2;
  const cy = r.y + 2;
  hiRes(ctx, (c) => {
    for (let i = 0; i < 8; i++) {
      const ck = openK - i * 0.055;
      if (ck < 0 || ck > 1.35) continue;
      const u = ck / 1.35;
      const spread = (i - 3.5) * 4.4;
      const peak = 16 + (i % 3) * 5;
      // Primary parabolic arc + gentle single bounce settle on the cobbles.
      let arcY: number;
      if (u < 0.72) {
        const p = u / 0.72;
        arcY = -4 * p * (1 - p) * peak + p * 6;
      } else {
        const p = (u - 0.72) / 0.28;
        arcY = 6 - 4 * p * (1 - p) * 4.5;
      }
      const gx = Math.round((cx + spread * easeOutQuart(u)) * 2);
      const gy = Math.round((cy + arcY) * 2);
      c.globalAlpha = u > 0.8 ? (1 - u) * 5 : 1;
      const isRuby = i === 2 || i === 6;
      c.fillStyle = OUTLINE;
      c.fillRect(gx - 2, gy - 2, 5, 5);
      c.fillStyle = isRuby ? P.potionRuby : P.goldMid;
      c.fillRect(gx - 1, gy - 1, 3, 3);
      c.fillStyle = isRuby ? P.potionRubyHi : P.goldHi;
      c.fillRect(gx - 1, gy - 1, 2, 1);
    }
    c.globalAlpha = 1;
  });
}

/** Lissajous position of the starlight wisp during flight (`0 <= u <= 1`). */
function wispPosAt(L: Layout, home: Point, u: number): Point {
  const s = easeInOutCubic(u);
  const env = Math.sin(s * Math.PI);
  const ampX = Math.max(26, Math.min(68, L.W * 0.11));
  const ampY = Math.max(18, Math.min(38, L.H * 0.085));
  const centerX = Math.max(ampX + 10, Math.min(L.W - ampX - 10, home.x > L.W * 0.6 ? home.x - ampX * 0.7 : home.x + ampX * 0.7));
  const centerY = Math.max(ampY + 20, Math.min(L.H - ampY - 12, home.y));
  const x = home.x * (1 - env) + (centerX + Math.sin(s * Math.PI * 4) * ampX) * env;
  const y = home.y * (1 - env) + (centerY + Math.sin(s * Math.PI * 2) * ampY) * env;
  return { x, y };
}

function drawWispBody(ctx: Ctx, x: number, y: number, t: number, excited: boolean): void {
  const flap = Math.sin(t * (excited ? 22 : 11)) * 1.4;
  hiRes(ctx, (c) => {
    const px = Math.round(x * 2);
    const py = Math.round(y * 2);
    // Soft cyan-magenta halo.
    c.fillStyle = excited ? "rgba(255,156,230,0.38)" : "rgba(140,247,255,0.28)";
    c.fillRect(px - 5, py - 5, 11, 11);
    // Tiny diamond crystal wings fluttering smoothly.
    const wy = Math.round(flap);
    c.fillStyle = P.magentaHi;
    c.fillRect(px - 5, py - 2 + wy, 3, 2);
    c.fillRect(px + 3, py - 2 - wy, 3, 2);
    // Luminous starlight diamond core.
    c.fillStyle = P.crystalMid;
    c.fillRect(px - 2, py - 3, 5, 7);
    c.fillRect(px - 3, py - 2, 7, 5);
    c.fillStyle = P.crystalHi;
    c.fillRect(px - 1, py - 2, 3, 5);
    c.fillRect(px - 2, py - 1, 5, 3);
    c.fillStyle = P.crystalGlint;
    c.fillRect(px - 1, py - 1, 3, 3);
  });
}

export function eggDecor(ctx: Ctx, L: Layout, info: PaintInfo): Drawable[] {
  const plan = planOf(L);
  if (!plan) return [];
  const t = info.t;
  const out: Drawable[] = [];

  // 1. Gilded Mimic chest in plaza corner.
  const mimic = mimicRect(L, plan);
  const mk = since(EGG.mimicAt, t, MIMIC_DUR);
  out.push({
    z: mimic.y + mimic.h,
    draw: () => drawMimicChest(ctx, mimic, mk),
  });

  // 2. Idle starlight wisp near Aether Vault (moves to overlay while zipping across the bazaar).
  const sk = since(EGG.spriteAt, t, SPRITE_DUR);
  if (sk < 0) {
    const home = spriteHome(L, plan);
    const bobX = Math.sin(t * 1.35) * 1.4 + Math.sin(t * 3.1) * 0.5;
    const bobY = Math.sin(t * 2.15) * 1.8 + Math.sin(t * 4.75) * 0.6;
    out.push({
      z: home.y + 4,
      draw: () => drawWispBody(ctx, home.x + bobX, home.y + bobY, t, false),
    });
  }

  // 3. Brass Airship Signal Bell / Spire Lamp on the northern arcade.
  const beacon = beaconRect(L, plan);
  const bk = since(EGG.beaconAt, t, BEACON_DUR);
  out.push({
    z: 2,
    draw: () => {
      const lit = bk >= 0 && bk < 3.6;
      const spr = beaconSprite(lit);
      if (bk >= 0 && bk < 3.2) {
        // Damped harmonic bell swing around mounting bracket.
        const sway = Math.sin(bk * 15) * Math.exp(-bk * 1.35) * 0.16;
        ctx.save();
        ctx.translate(beacon.x + beacon.w / 2, beacon.y + 2);
        ctx.rotate(sway);
        draw2x(ctx, spr, -beacon.w / 2, -2);
        ctx.restore();
      } else {
        draw2x(ctx, spr, beacon.x, beacon.y);
      }
    },
  });

  return out;
}

export function eggOverlay(ctx: Ctx, L: Layout, info: PaintInfo): void {
  const plan = planOf(L);
  if (!plan) return;
  const t = info.t;

  // Starlight wisp zooming on a smooth Lissajous figure-eight with cyan-magenta stardust trail!
  const sk = since(EGG.spriteAt, t, SPRITE_DUR);
  if (sk >= 0) {
    const home = spriteHome(L, plan);
    const u = sk / SPRITE_DUR;
    const pos = wispPosAt(L, home, u);

    hiRes(ctx, (c) => {
      for (let i = 1; i <= 14; i++) {
        const tu = u - i * 0.015;
        if (tu < 0) continue;
        const tp = wispPosAt(L, home, tu);
        const fade = (1 - i / 15) * Math.sin(Math.min(1, tu * 6) * (Math.PI / 2));
        const jitterX = Math.sin(i * 3.1 + t * 5) * 1.6;
        const jitterY = Math.cos(i * 2.3 + t * 4) * 1.6;
        c.globalAlpha = Math.max(0, fade * 0.9);
        c.fillStyle = i % 3 === 0 ? P.goldHi : i % 2 === 0 ? P.magentaHi : P.crystalHi;
        const sz = i < 5 ? 3 : 2;
        c.fillRect(Math.round((tp.x + jitterX) * 2), Math.round((tp.y + jitterY) * 2), sz, sz);
      }
      c.globalAlpha = 1;
    });
    drawWispBody(ctx, pos.x, pos.y, t, true);
  }

  // Airship Signal Beacon warm golden flare beam rising upward!
  const bk = since(EGG.beaconAt, t, BEACON_DUR);
  if (bk >= 0 && bk < 3.6) {
    const beacon = beaconRect(L, plan);
    const cx = beacon.x + beacon.w / 2;
    const cy = beacon.y + 6;
    const rise = easeOutQuart(Math.min(1, bk / 0.55));
    const fade = bk < 0.2 ? bk / 0.2 : Math.max(0, 1 - (bk - 0.5) / 3.1);
    const beamH = Math.max(24, cy + 28) * rise;
    const grad = ctx.createLinearGradient(cx, cy, cx, cy - beamH);
    grad.addColorStop(0, `rgba(255,241,168,${(0.72 * fade).toFixed(3)})`);
    grad.addColorStop(0.5, `rgba(255,196,92,${(0.38 * fade).toFixed(3)})`);
    grad.addColorStop(1, "rgba(140,247,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 5, Math.max(0, cy - beamH), 10, beamH);

    // Drifting golden flare star sparks.
    hiRes(ctx, (c) => {
      for (let i = 0; i < 6; i++) {
        const pk = bk - i * 0.14;
        if (pk < 0 || pk > 1.8) continue;
        const u = pk / 1.8;
        const sx = Math.round((cx + Math.sin(u * 4.5 + i * 1.9) * 8) * 2);
        const sy = Math.round((cy - easeOutQuart(u) * 30) * 2);
        c.globalAlpha = Math.sin(u * Math.PI) * fade;
        c.fillStyle = i % 2 === 0 ? P.emberGlint : P.crystalGlint;
        c.fillRect(sx - 1, sy, 4, 2);
        c.fillRect(sx, sy - 1, 2, 4);
      }
      c.globalAlpha = 1;
    });
  }
}

// ------------------------------------------------------------------ Web Audio synth recipes

export const EGG_SOUNDS: Record<string, SoundRecipe> = {
  /** Wooden latch pop + retro 16-bit JRPG treasure chest fanfare + coin jingle. */
  "guild-mimic": (k) => {
    k.noise(0, 0.04, 0.06, 1400);
    // Iconic rising 4-step RPG chest fanfare (C5-E5-G5-C6).
    const fanfare: [number, number, number][] = [
      [523.25, 0.14, 0.11],
      [659.25, 0.25, 0.11],
      [783.99, 0.36, 0.11],
      [1046.5, 0.48, 0.45],
    ];
    for (const [f, s, d] of fanfare) {
      k.tone(f, s, d, "square", 0.028);
      k.tone(f * 0.5, s, d, "triangle", 0.032);
    }
    // Cascading gold coins.
    for (let i = 0; i < 5; i++) {
      k.tone(2400 + i * 190, 0.65 + i * 0.09, 0.14, "triangle", 0.026, 2200 + i * 190);
    }
  },
  /** Shimmering Phantasy Star crystal-wisp fluttering glissando. */
  "guild-wisp": (k) => {
    const scale = [783.99, 987.77, 1174.66, 1567.98, 1318.51, 1760, 2093, 1567.98];
    scale.forEach((f, i) => {
      k.tone(f, i * 0.09, 0.34, "sine", 0.03);
      k.tone(f * 1.5, i * 0.09 + 0.02, 0.16, "triangle", 0.012);
    });
    k.swell(0.1, 1.4, 0.025, 1400, 3200, 2.6);
  },
  /** Resonant brass sky-bell toll + warm triumphant airship horn chord. */
  "guild-beacon": (k) => {
    // Sky-bell strike & overtone.
    k.tone(1174.66, 0, 0.85, "sine", 0.055);
    k.tone(2349.32, 0, 0.45, "sine", 0.022);
    k.tone(1760, 0.36, 0.75, "sine", 0.045);
    // Warm airship brass fifth chord swell.
    k.tone(293.66, 0.45, 1.2, "sawtooth", 0.016);
    k.tone(440, 0.48, 1.15, "triangle", 0.028);
    k.tone(587.33, 0.52, 1.1, "triangle", 0.022);
  },
};
