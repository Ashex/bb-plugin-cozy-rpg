// Starlight Bazaar: living 32-bit animations, central Starlight Aether Fountain,
// striped market stall canopies & hanging shop crests, animated bazaar merchants,
// Phantasy Star crystal pylons, plaza lantern posts, squeeze-in bazaar nooks,
// northern arcade starlight lantern & pennant garlands, drifting dusk fireflies,
// night firelight & crystal illumination, and the Enchanted Star-Carp & Koi Basin.

import { ANCHOR_X, ANCHOR_Y, type CharPose, type Look } from "../../characters.ts";
import type { Facing, Layout, Point, Rect } from "../../layout.ts";
import type { Drawable, Light, PaintInfo, WallLightsInfo } from "../../theme.ts";
import { clamp, drawPixelText, pixelTextWidth } from "../../themekit.ts";
import { clickDecor, clickLights, clickOverlay, hasActiveMerchantChat, merchantWaveState } from "./clicks.ts";
import { critterDecor, critterLights, critterOverlay } from "./critters.ts";
import { eggDecor, eggOverlay } from "./eggs.ts";
import { guildFigure } from "./figures.ts";
import { AWNINGS, bevelRect, CRYSTALS, crystalShard, draw2x, Grid, hiRes, markRes, OUTLINE, P, RES, sprite2x, type AwningTone, type CrystalTone } from "./kit.ts";
import { planOf, type GuildCrystal, type GuildMerchant, type GuildNook, type GuildPlan, type GuildStall, type StallKind } from "./plan.ts";

type Ctx = CanvasRenderingContext2D;

const easeOutQuart = (u: number): number => 1 - (1 - Math.max(0, Math.min(1, u))) ** 4;
const smoothstep = (u: number): number => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

/** Organic flicker driven by two detuned sines (non-integer frequency ratio). */
const flameFlicker = (t: number, phase: number): number =>
  0.78 + 0.14 * Math.sin(t * 6.7 + phase) + 0.08 * Math.sin(t * 14.3 + phase * 2.13);

// ------------------------------------------------------------------ crisp integer-pixel plotters (no anti-aliased vector strokes)

/** Filled integer-pixel ellipse plotted via horizontal 1px scanlines inside `hiRes`. */
function fillPixelEllipse(c: Ctx, cx: number, cy: number, rx: number, ry: number): void {
  const icx = Math.round(cx);
  const icy = Math.round(cy);
  const irx = Math.round(rx);
  const iry = Math.round(ry);
  if (irx <= 0 || iry <= 0) return;
  const rxAdj = irx + 0.35;
  const ryAdj = iry + 0.35;
  for (let dy = -iry; dy <= iry; dy++) {
    const ny = dy / ryAdj;
    const inside = 1 - ny * ny;
    if (inside < 0) continue;
    const hw = Math.floor(rxAdj * Math.sqrt(inside));
    c.fillRect(icx - hw, icy + dy, hw * 2 + 1, 1);
  }
}

/** Crisp integer-pixel ellipse ring with zero gaps and zero double-painted alpha pixels. */
function strokePixelEllipse(c: Ctx, cx: number, cy: number, rx: number, ry: number, thickness = 1): void {
  const icx = Math.round(cx);
  const icy = Math.round(cy);
  const irx = Math.round(rx);
  const iry = Math.round(ry);
  const th = Math.max(1, Math.round(thickness));
  if (irx <= 0 || iry <= 0) return;
  const rxOut = irx + 0.35;
  const ryOut = iry + 0.35;
  const rxIn = irx - th;
  const ryIn = iry - th;
  const rxInAdj = rxIn + 0.35;
  const ryInAdj = ryIn + 0.35;

  for (let dy = -iry; dy <= iry; dy++) {
    const nyOut = dy / ryOut;
    const inOut = 1 - nyOut * nyOut;
    if (inOut < 0) continue;
    const outerHw = Math.floor(rxOut * Math.sqrt(inOut));

    let innerHw = -1;
    if (rxIn > 0 && ryIn > 0 && Math.abs(dy) <= ryIn) {
      const nyIn = dy / ryInAdj;
      const inIn = 1 - nyIn * nyIn;
      if (inIn >= 0) innerHw = Math.floor(rxInAdj * Math.sqrt(inIn));
    }

    const edgeIn = Math.min(innerHw, outerHw - th);
    if (edgeIn < 0) {
      c.fillRect(icx - outerHw, icy + dy, outerHw * 2 + 1, 1);
    } else {
      const spanW = outerHw - edgeIn;
      c.fillRect(icx - outerHw, icy + dy, spanW, 1);
      c.fillRect(icx + edgeIn + 1, icy + dy, spanW, 1);
    }
  }
}

/** Crisp integer Bresenham line plotted with 1×1 `fillRect` cells (no anti-aliasing). */
function drawPixelLine(c: Ctx, x0: number, y0: number, x1: number, y1: number, skipFirst = false): void {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = -Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx + dy;
  let first = true;
  for (;;) {
    if (!(first && skipFirst)) c.fillRect(ix0, iy0, 1, 1);
    first = false;
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      ix0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      iy0 += sy;
    }
  }
}

/** Closed crisp integer-pixel polygon outline without double-plotting shared vertices. */
function drawPixelPolygon(c: Ctx, pts: readonly [number, number][]): void {
  const n = pts.length;
  if (n < 2) return;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = pts[i]!;
    const [x1, y1] = pts[(i + 1) % n]!;
    drawPixelLine(c, x0, y0, x1, y1, true);
  }
}

// ------------------------------------------------------------------ 2× cached sprites

const BASIN_CACHE_MAX = 12;
const basinCache = new Map<string, HTMLCanvasElement>();

/** Carved octagonal sandstone & lapis lazuli Starlight Fountain basin (2×, bounded cache). */
function fountainBasinSprite(rx: number, ry: number): HTMLCanvasElement {
  const key = `${rx}|${ry}`;
  const hit = basinCache.get(key);
  if (hit) {
    basinCache.delete(key);
    basinCache.set(key, hit);
    return hit;
  }
  const w = Math.max(1, Math.round((rx * 2 + 8) * RES));
  const h = Math.max(1, Math.round((ry * 2 + 10) * RES));
  const g = new Grid(w, h);
  const cx = Math.floor(w / 2);
  const cy = Math.floor(h / 2) + 1;
  const rx2 = rx * 2;
  const ry2 = ry * 2;
  // Stepped stone foundation shadow skirt.
  g.ellipse(cx, cy + 4, rx2 + 4, ry2 + 3, P.stoneDk);
  g.ellipse(cx, cy + 2, rx2 + 4, ry2 + 2, P.stoneLo);
  // Sunlit carved limestone rim.
  g.ellipse(cx, cy, rx2 + 4, ry2 + 2, P.stoneMid);
  g.ellipse(cx, cy - 1, rx2 + 2, ry2 + 1, P.stoneHi);
  // Royal lapis lazuli inlaid inner collar.
  g.ellipse(cx, cy, rx2, ry2, P.sapphireLo);
  g.ellipse(cx, cy + 1, rx2 - 2, ry2 - 1, P.waterDk);
  // Brass cardinal studs along the limestone parapet.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sx = Math.round(cx + Math.cos(a) * (rx2 + 2));
    const sy = Math.round(cy + Math.sin(a) * (ry2 + 1));
    g.rect(sx - 1, sy - 1, 2, 2, P.goldMid).set(sx - 1, sy - 1, P.goldHi);
  }
  g.outline(OUTLINE);
  const canvas = markRes(g.toCanvas(), RES);
  basinCache.set(key, canvas);
  while (basinCache.size > BASIN_CACHE_MAX) {
    const oldest = basinCache.keys().next().value;
    if (oldest !== undefined) basinCache.delete(oldest);
  }
  return canvas;
}

const MEDALLION_CACHE_MAX = 12;
const medallionCache = new Map<string, HTMLCanvasElement>();

/**
 * Pre-baked 2× Carved Stone Compass-Rose / Guild Star Mosaic Medallion inlaid flush
 * into the wide lower-center plaza cobble field (flat floor masonry, walkable).
 */
function plazaMedallionSprite(rx: number, ry: number): HTMLCanvasElement {
  const key = `${rx}|${ry}`;
  const hit = medallionCache.get(key);
  if (hit) {
    medallionCache.delete(key);
    medallionCache.set(key, hit);
    return hit;
  }
  const rx2 = rx * 2;
  const ry2 = ry * 2;
  const w = rx2 * 2 + 4;
  const h = ry2 * 2 + 4;
  const cx = rx2 + 2;
  const cy = ry2 + 2;
  const g = new Grid(w, h);
  const twoPi = Math.PI * 2;

  for (let py = 0; py < h; py++) {
    const dy = py - cy;
    for (let px = 0; px < w; px++) {
      const dx = px - cx;
      const ex = dx / rx2;
      const ey = dy / ry2;
      const rEll = Math.hypot(ex, ey);
      const rOct = Math.max(Math.abs(ex), Math.abs(ey), (Math.abs(ex) + Math.abs(ey)) * 0.72);
      const d = rEll * 0.68 + rOct * 0.32;
      if (d > 1.03) continue;

      const ang = (Math.atan2(dy / ry2, dx / rx2) + twoPi) % twoPi;
      const sectorF = (ang / twoPi) * 16;
      const sector = Math.floor(sectorF);
      const frac = sectorF - sector;
      const litTopLeft = dx + dy * 1.35 < 0;

      // Outer recessed mortar perimeter seam.
      if (d > 0.97) {
        g.set(px, py, P.cobbleGrout);
        continue;
      }
      // Dressed radial sandstone curb ring (16 bevelled flagstones).
      if (d > 0.8) {
        if (d > 0.93) g.set(px, py, litTopLeft ? P.stoneHi : P.stoneDk);
        else if (frac < 0.07) g.set(px, py, P.mortar);
        else g.set(px, py, (sector & 1) === 0 ? P.stoneMid : P.cobbleA);
        continue;
      }
      // Inlaid brass-gold hairline framing ring.
      if (d > 0.74) {
        g.set(px, py, litTopLeft ? P.goldHi : d > 0.77 ? P.goldLo : P.goldMid);
        continue;
      }
      // Recessed mortar bevel into the weathered slate-and-lapis mosaic disc.
      if (d > 0.7) {
        g.set(px, py, P.cobbleGrout);
        continue;
      }
      // Calm, grounded architectural slate & royal lapis radial mosaic floor.
      if (Math.abs(d - 0.46) < 0.03) {
        g.set(px, py, P.goldLo);
      } else if (frac < 0.06 && d > 0.46) {
        g.set(px, py, P.slateDk);
      } else {
        g.set(px, py, (sector & 1) === 0 ? P.slateLo : P.sapphireDk);
      }
    }
  }

  // Intercardinal carved stone/bronze compass rays (NE, SE, SW, NW).
  const diagX = Math.round(rx2 * 0.56);
  const diagY = Math.round(ry2 * 0.56);
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    g.line(cx, cy, cx + sx * diagX, cy + sy * diagY, P.goldLo);
    g.line(cx + sx, cy, cx + sx * Math.max(1, diagX - 2), cy + sy * Math.max(1, diagY - 1), P.stoneMid);
    g.line(cx, cy + sy, cx + sx * Math.max(1, diagX - 2), cy + sy * Math.max(1, diagY - 1), P.goldMid);
  }

  // Cardinal 4-point beveled Guild Star needles (N, S, E, W).
  const cardX = Math.round(rx2 * 0.74);
  const cardY = Math.round(ry2 * 0.74);
  const halfBaseX = Math.max(3, Math.round(ry2 * 0.22));
  const halfBaseY = Math.max(3, Math.round(rx2 * 0.14));
  for (let i = 1; i <= cardY; i++) {
    const hw = Math.max(0, Math.round((1 - i / cardY) * halfBaseY));
    for (let d = -hw; d <= hw; d++) {
      g.set(cx + d, cy - i, d < 0 ? P.stoneHi : d === 0 ? P.goldHi : P.goldLo);
      g.set(cx + d, cy + i, d < 0 ? P.goldMid : d === 0 ? P.goldLo : P.stoneDk);
    }
  }
  for (let i = 1; i <= cardX; i++) {
    const hh = Math.max(0, Math.round((1 - i / cardX) * halfBaseX));
    for (let d = -hh; d <= hh; d++) {
      g.set(cx - i, cy + d, d < 0 ? P.stoneHi : d === 0 ? P.goldHi : P.goldLo);
      g.set(cx + i, cy + d, d < 0 ? P.goldMid : d === 0 ? P.goldLo : P.stoneDk);
    }
  }

  // Center inlaid gilded bezel & astral lapis-cyan Guild Star keystone.
  g.ellipse(cx, cy, Math.max(4, Math.round(rx2 * 0.14)), Math.max(3, Math.round(ry2 * 0.16)), P.goldLo);
  g.ellipse(cx, cy, Math.max(3, Math.round(rx2 * 0.1)), Math.max(2, Math.round(ry2 * 0.12)), P.goldHi);
  g.ellipse(cx, cy, Math.max(2, Math.round(rx2 * 0.07)), Math.max(1.5, Math.round(ry2 * 0.08)), P.sapphireMid);
  g.set(cx, cy, P.crystalMid).set(cx - 1, cy - 1, P.crystalHi);

  // 8 subtle brass diamond studs around the sandstone curb.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * twoPi;
    const sx = Math.round(cx + Math.cos(a) * rx2 * 0.87);
    const sy = Math.round(cy + Math.sin(a) * ry2 * 0.87);
    g.set(sx, sy - 1, P.goldHi);
    g.set(sx - 1, sy, P.goldMid);
    g.set(sx, sy, i % 2 === 0 ? P.stoneHi : P.goldHi);
    g.set(sx + 1, sy, P.goldLo);
    g.set(sx, sy + 1, P.goldDk);
  }

  const canvas = markRes(g.toCanvas(), RES);
  medallionCache.set(key, canvas);
  while (medallionCache.size > MEDALLION_CACHE_MAX) {
    const oldest = medallionCache.keys().next().value;
    if (oldest !== undefined) medallionCache.delete(oldest);
  }
  return canvas;
}

/** Central carved stone & brass fountain spire pedestal (12×18 logical -> 24×36 at 2×). */
const fountainSpireSprite = () =>
  sprite2x("fountain-spire", 12, 18, (g) => {
    // Tiered octagonal base resting in the water.
    bevelRect(g, 4, 28, 16, 6, P.stoneMid, P.stoneHi, P.stoneDk);
    bevelRect(g, 6, 22, 12, 6, P.stoneMid, P.stoneHi, P.stoneLo);
    // Carved column shaft with lapis band.
    bevelRect(g, 9, 10, 6, 13, P.stoneMid, P.stoneHi, P.stoneLo);
    g.rect(9, 15, 6, 3, P.sapphireMid).hline(9, 15, 6, P.sapphireHi);
    // Upper stone lotus bowl with 4 gilded water spouts.
    bevelRect(g, 3, 6, 18, 5, P.stoneHi, P.linenHi, P.stoneLo);
    g.rect(4, 9, 16, 2, P.stoneDk);
    g.rect(5, 7, 14, 2, P.waterHi);
    // Brass lip spouts.
    g.rect(2, 7, 2, 2, P.goldHi).rect(20, 7, 2, 2, P.goldHi);
    g.rect(11, 5, 2, 2, P.goldHi).rect(11, 10, 2, 2, P.goldMid);
  });

/** Levitating faceted Phantasy Star Aether Crystal (10×14 logical -> 20×28 at 2×). */
const floatingCrystalSprite = () =>
  sprite2x("fountain-crystal", 10, 14, (g) => {
    const r = CRYSTALS.cyan;
    crystalShard(g, 10, 14, 6.2, 10.5, r.hi, r.mid, r.lo, r.glint);
    // Subtle gold orbital collar accents near the waist.
    g.set(4, 14, P.goldHi).set(16, 14, P.goldHi);
  });

/** Faceted Phantasy Star crystal pylon on an octagonal carved pedestal (2×). */
function crystalPylonSprite(tone: CrystalTone, tall: boolean): HTMLCanvasElement {
  const lh = tall ? 22 : 17;
  return sprite2x(`pylon-${tone}-${tall ? "tall" : "std"}`, 12, lh, (g, w, h) => {
    const r = CRYSTALS[tone];
    const cx = Math.floor(w / 2);
    // Carved stone & magitek pedestal base.
    bevelRect(g, 4, h - 10, 16, 8, P.slateMid, P.slateHi, P.slateDk);
    bevelRect(g, 6, h - 13, 12, 4, P.stoneMid, P.stoneHi, P.stoneLo);
    g.hline(6, h - 10, 12, P.goldMid).hline(7, h - 10, 10, P.goldHi);
    // Side companion shards flanking the main spire.
    crystalShard(g, cx - 5, h - 17, 3, tall ? 7 : 5.5, r.hi, r.mid, r.lo, r.glint);
    crystalShard(g, cx + 5, h - 16, 2.8, tall ? 6.5 : 5, r.hi, r.mid, r.lo, r.glint);
    // Tall central Phantasy Star crystal spire.
    crystalShard(g, cx, h - (tall ? 23 : 19), 4.8, tall ? 13 : 9.5, r.hi, r.mid, r.lo, r.glint);
  });
}

/** Wrought-iron & hammered brass plaza street-lantern post (10×32 logical -> 20×64 at 2×). */
const lanternPostSprite = (lit: boolean) =>
  sprite2x(`lantern-post-${lit ? 1 : 0}`, 10, 32, (g) => {
    // Fluted cast-iron base & pedestal.
    bevelRect(g, 5, 56, 10, 6, P.magitekMid, P.magitekHi, P.magitekDk);
    bevelRect(g, 7, 50, 6, 7, P.magitekMid, P.magitekHi, P.magitekDk);
    g.hline(6, 56, 8, P.goldMid);
    // Slender wrought-iron post with brass ring collars.
    g.rect(9, 16, 3, 35, P.magitekLo).vline(9, 16, 35, P.magitekHi);
    g.rect(8, 22, 5, 2, P.goldMid).rect(8, 42, 5, 2, P.goldMid);
    // Scrolled top bracket & ornate brass lantern housing.
    g.rect(6, 4, 9, 3, P.goldMid).hline(7, 4, 7, P.goldHi);
    g.rect(9, 1, 3, 3, P.goldHi); // spire tip
    g.rect(5, 7, 11, 10, P.magitekLo);
    g.rect(6, 8, 9, 8, lit ? P.emberMid : P.slateLo);
    if (lit) {
      g.rect(7, 9, 7, 6, P.emberHi);
      g.rect(9, 10, 3, 4, P.emberGlint);
    } else {
      g.rect(7, 9, 2, 6, P.silverMid);
    }
    // Iron cage bars.
    g.vline(10, 7, 10, P.magitekDk);
    g.rect(5, 17, 11, 2, P.goldLo);
  });

/** Hanging guild shop crest sign per stall kind (10×10 logical -> 20×20 at 2×). */
function shopSignSprite(kind: StallKind): HTMLCanvasElement {
  return sprite2x(`shop-sign-${kind}`, 10, 10, (g) => {
    // Iron hanging rings & carved oak shield plaque.
    g.rect(5, 1, 2, 2, P.magitekHi).rect(13, 1, 2, 2, P.magitekHi);
    bevelRect(g, 2, 3, 16, 14, P.oakLo, P.oakHi, P.oakDk);
    g.rect(4, 5, 12, 10, P.indigoNight);
    switch (kind) {
      case "alchemy":
        // Glowing ruby potion flask.
        g.rect(9, 6, 2, 2, P.parchMid);
        g.ellipse(10, 11, 3.2, 2.8, P.potionRuby);
        g.rect(8, 10, 2, 2, P.potionRubyHi);
        g.set(8, 10, "#ffffff");
        break;
      case "blades":
        // Crossed silver short-swords.
        g.line(6, 6, 13, 13, P.silverHi).line(13, 6, 6, 13, P.silverMid);
        g.rect(6, 12, 2, 2, P.goldHi).rect(12, 12, 2, 2, P.goldHi);
        break;
      case "runes":
        // Phantasy Star 4-point cyan astral rune.
        g.vline(10, 6, 8, P.crystalHi).hline(6, 10, 8, P.crystalHi);
        g.rect(9, 9, 2, 2, P.crystalGlint);
        break;
      case "curios":
        // Golden compass star medallion.
        g.ellipse(10, 10, 3.5, 3.5, P.goldMid);
        g.ellipse(10, 10, 2.2, 2.2, P.sapphireMid);
        g.vline(10, 7, 6, P.goldHi).hline(7, 10, 6, P.goldHi);
        break;
    }
  });
}

/** Squeeze-in plaza oak bench (22×12 logical -> 44×24 at 2×) and turned stool (12×10 logical -> 24×20 at 2×). */
const nookBenchSprite = () =>
  sprite2x("nook-bench", 22, 12, (g) => {
    bevelRect(g, 3, 2, 38, 6, P.oakMid, P.oakHi, P.oakLo);
    bevelRect(g, 2, 10, 40, 6, P.oakHi, P.linenMid, P.oakMid);
    g.rect(3, 16, 4, 6, P.oakDk).rect(37, 16, 4, 6, P.oakDk);
    g.rect(2, 2, 2, 18, P.magitekLo).rect(40, 2, 2, 18, P.magitekLo);
    g.set(3, 11, P.goldHi).set(40, 11, P.goldHi);
  });

const nookStoolSprite = () =>
  sprite2x("nook-stool", 12, 10, (g) => {
    g.ellipse(12, 6, 9, 4, P.oakLo);
    g.ellipse(12, 5, 8.5, 3.5, P.oakHi);
    g.ellipse(12, 5, 6, 2, P.crimsonMid);
    g.rect(6, 9, 3, 9, P.oakLo).rect(15, 9, 3, 9, P.oakLo);
    g.rect(7, 14, 10, 2, P.goldMid);
  });

// ------------------------------------------------------------------ Aether Vault & ground shadows (underlay)

export function guildUnderlay(ctx: Ctx, L: Layout, info: PaintInfo): void {
  const plan = planOf(L);
  if (!plan) return;
  const t = info.t;
  const f = plan.fountain;

  // 1. Wide Plaza Composition: 2× Carved Stone Compass-Rose / Guild Star Mosaic Medallion
  // inlaid flat into the lower-center open cobble field below the fountain (100% walkable).
  if (!L.portrait && L.eventArea.y >= f.y + f.ry + 4) {
    const topY = Math.max(L.eventArea.y + 2, f.y + f.ry + 11);
    const botY = L.eventArea.y + L.eventArea.h - 2;
    const availH = botY - topY;
    const availW = L.eventArea.w - 12;
    if (availH >= 24 && availW >= 56) {
      const mrx = clamp(Math.floor(Math.min(availW * 0.32, availH * 0.72)), 16, 34);
      const mry = clamp(Math.floor(Math.min(availH * 0.44, mrx * 0.58)), 10, 20);
      const qrx = Math.max(16, Math.round(mrx / 2) * 2);
      const qry = Math.max(10, Math.round(mry / 2) * 2);
      const mcx = Math.round(L.eventArea.x + L.eventArea.w / 2);
      const mcy = Math.round((topY + botY) / 2);
      draw2x(ctx, plazaMedallionSprite(qrx, qry), mcx - qrx - 1, mcy - qry - 1);
    }
  }

  // 2. Crisp 2× integer-pixel indigo-plum ground shadows under fountain, stalls, crystals & lantern posts.
  hiRes(ctx, (c) => {
    c.fillStyle = "rgba(24,16,40,0.22)";
    fillPixelEllipse(c, Math.round(f.x * 2), Math.round((f.y + 4) * 2), Math.round((f.rx + 5) * 2), Math.round((f.ry + 3.5) * 2));

    for (const st of plan.stalls) {
      const sy2 = Math.round((st.y + 15) * 2);
      c.fillRect(Math.round(st.x * 2), sy2, 8, 4);
      c.fillRect(Math.round((st.x + st.w - 4) * 2), sy2, 8, 4);
    }
    for (const cr of plan.crystals) {
      fillPixelEllipse(c, Math.round(cr.x * 2), Math.round((cr.y + 1) * 2), 12, 5);
    }
    for (const lp of plan.lanternPosts) {
      fillPixelEllipse(c, Math.round(lp.x * 2), Math.round((lp.y + 1) * 2), 9, 4);
    }
  });

  // 3. Inside the Aether Crystal Vault (`plan.server`): rotating & breathing
  // Phantasy Star geometric rune circle plotted strictly with integer pixels (zero AA strokes).
  if (plan.server) {
    const s = plan.server;
    const cx = s.x + s.w / 2;
    const cy = s.y + s.h * 0.56;
    const rad = Math.max(8, Math.min(s.w * 0.36, s.h * 0.38, 22));
    const pulse = 0.6 + 0.25 * Math.sin(t * 1.4) + 0.15 * Math.sin(t * 3.1);
    const boost = 1 + info.night * 0.45;
    const aOuter = Math.min(0.95, 0.42 * pulse * boost);
    const aInner = Math.min(0.95, 0.52 * pulse * boost);

    hiRes(ctx, (c) => {
      const cx2 = Math.round(cx * 2);
      const cy2 = Math.round(cy * 2);
      const rx2 = Math.round(rad * 2);
      const ry2 = Math.round(rad * 1.15);

      // Outer inscribed astral ring + subtle inner guide ring.
      c.fillStyle = `rgba(140,247,255,${aOuter.toFixed(3)})`;
      strokePixelEllipse(c, cx2, cy2, rx2, ry2, 1);
      if (rx2 > 14 && ry2 > 8) {
        c.fillStyle = `rgba(140,247,255,${(aOuter * 0.45).toFixed(3)})`;
        strokePixelEllipse(c, cx2, cy2, rx2 - 3, ry2 - 2, 1);
      }

      // Counter-rotating 8-point Phantasy Star outer polygon (2 overlaid squares).
      const rotA = t * 0.22;
      c.fillStyle = `rgba(190,136,255,${aInner.toFixed(3)})`;
      for (let q = 0; q < 2; q++) {
        const pts: [number, number][] = [];
        for (let i = 0; i < 4; i++) {
          const ang = rotA + q * (Math.PI / 4) + (i * Math.PI) / 2;
          pts.push([Math.round(cx2 + Math.cos(ang) * rx2 * 0.88), Math.round(cy2 + Math.sin(ang) * ry2 * 0.88)]);
        }
        drawPixelPolygon(c, pts);
      }

      // Inner counter-rotating cyan diamond star.
      const rotB = -t * 0.37;
      c.fillStyle = `rgba(120,244,255,${Math.min(1, aInner * 1.15).toFixed(3)})`;
      const innerPts: [number, number][] = [];
      for (let i = 0; i < 4; i++) {
        const ang = rotB + (i * Math.PI) / 2;
        innerPts.push([Math.round(cx2 + Math.cos(ang) * rx2 * 0.48), Math.round(cy2 + Math.sin(ang) * ry2 * 0.48)]);
      }
      drawPixelPolygon(c, innerPts);

      // 8 glowing rune nodes orbiting the perimeter.
      for (let i = 0; i < 8; i++) {
        const ang = rotA + (i * Math.PI) / 4;
        const nx = Math.round(cx2 + Math.cos(ang) * rx2);
        const ny = Math.round(cy2 + Math.sin(ang) * ry2);
        const nodeBright = 0.55 + 0.45 * Math.sin(t * 2.7 + i * 1.3);
        c.fillStyle = i % 2 === 0
          ? `rgba(232,255,255,${(nodeBright * pulse).toFixed(3)})`
          : `rgba(244,217,255,${(nodeBright * pulse).toFixed(3)})`;
        c.fillRect(nx - 1, ny - 1, 3, 3);
      }
    });
  }
}

// ------------------------------------------------------------------ Central Starlight Fountain

function drawStarlightFountain(ctx: Ctx, f: GuildPlan["fountain"], info: PaintInfo): void {
  const t = info.t;
  const frozen = info.weather === "snow";
  const basin = fountainBasinSprite(f.rx, f.ry);
  draw2x(ctx, basin, f.x - f.rx - 4, f.y - f.ry - 5);

  // Shimmering 2× turquoise water surface + staggered concentric integer-pixel ripple rings.
  hiRes(ctx, (c) => {
    const cx = Math.round(f.x * 2);
    const cy = Math.round(f.y * 2);
    const wx = Math.round((f.rx - 2) * 2);
    const wy = Math.round((f.ry - 1.5) * 2);
    c.fillStyle = frozen ? "#cceef7" : P.waterMid;
    fillPixelEllipse(c, cx, cy + 1, wx, wy);
    c.fillStyle = frozen ? "#e8fbff" : P.waterHi;
    fillPixelEllipse(c, cx - 2, cy, Math.round(wx * 0.72), Math.round(wy * 0.65));

    if (!frozen) {
      // 3 staggered concentric easeOutQuart crisp pixel ripple rings.
      for (let i = 0; i < 3; i++) {
        const u = (t * 0.42 + i / 3) % 1;
        const e = easeOutQuart(u);
        const alpha = (1 - u) * 0.72;
        c.fillStyle = `rgba(217,255,255,${alpha.toFixed(3)})`;
        strokePixelEllipse(c, cx, cy + 1, Math.round(4 + e * (wx - 5)), Math.round(2 + e * (wy - 3)), 1);
      }
    }
  });

  // Carved stone spire pedestal rising from the center of the water.
  draw2x(ctx, fountainSpireSprite(), f.x - 6, f.y - 16);

  // 4 gracefully arcing parabolic water jets (staggered phases, never in lockstep!).
  if (!frozen) {
    const jets: readonly [number, number, number][] = [
      [-1, -0.45, 0.0],
      [1, -0.45, 0.27],
      [-0.85, 0.55, 0.53],
      [0.85, 0.55, 0.79],
    ];
    hiRes(ctx, (c) => {
      for (const [dx, dy, phase] of jets) {
        for (let b = 0; b < 4; b++) {
          const u = (t * 1.15 + phase + b * 0.25) % 1;
          const jx = f.x + dx * (3 + u * (f.rx * 0.62));
          const jy = f.y - 12 + dy * u * (f.ry * 0.62) - 4 * u * (1 - u) * 6.5 + u * u * 12;
          c.fillStyle = b % 2 === 0 ? P.waterGlint : P.waterHi;
          c.fillRect(Math.round(jx * 2), Math.round(jy * 2), 2, 2);
        }
        // Subtle foaming landing splash pixel.
        const lx = Math.round((f.x + dx * (3 + f.rx * 0.62)) * 2);
        const ly = Math.round((f.y + dy * f.ry * 0.62) * 2);
        const foam = Math.sin(t * 7.5 + phase * 9) > 0;
        c.fillStyle = foam ? P.waterGlint : P.waterHi;
        c.fillRect(lx - 2, ly, 4, 2);
      }
    });
  }

  // Levitating faceted Phantasy Star Aether Crystal hovering above the spire on detuned sines!
  const bob = Math.round((Math.sin(t * 1.9) * 1.8 + 0.35 * Math.sin(t * 4.3) * 1.8) * 2) / 2;
  const cryX = f.x - 5;
  const cryY = f.y - 29 + bob;
  draw2x(ctx, floatingCrystalSprite(), cryX, cryY);

  // Orbiting cyan-gold sparkle droplets & periodic specular glint across the levitating crystal.
  hiRes(ctx, (c) => {
    for (let i = 0; i < 4; i++) {
      const ang = t * 1.45 + i * (Math.PI / 2);
      const sx = Math.round((f.x + Math.cos(ang) * 7.5) * 2);
      const sy = Math.round((f.y - 22 + bob + Math.sin(ang) * 3.2) * 2);
      const tw = 0.45 + 0.55 * Math.sin(t * 4.8 + i * 1.9);
      c.fillStyle = i % 2 === 0
        ? `rgba(232,255,255,${tw.toFixed(3)})`
        : `rgba(255,241,168,${tw.toFixed(3)})`;
      c.fillRect(sx, sy, 2, 2);
    }
    const sweep = (t * 0.65) % 2.4;
    if (sweep < 0.45) {
      const sy = Math.round((cryY + 3 + (sweep / 0.45) * 8) * 2);
      c.fillStyle = "#ffffff";
      c.fillRect(Math.round((f.x - 1) * 2), sy, 3, 2);
    }
  });
}

// ------------------------------------------------------------------ Striped Market Stall Canopies

/**
 * Draw one 32-bit striped market stall canopy framing the top edge of `stall`
 * (`y = stall.y - 7..stall.y + 3`, `z = stall.y + 4`) — keeping seated adventurers'
 * faces/heads completely clear below while adding rich striped awnings, oak posts,
 * gentle wind-rippling scalloped valances, and a tiny swinging guild shop crest!
 */
function drawMarketStall(ctx: Ctx, stall: GuildStall, t: number): void {
  const ramp = AWNINGS[stall.color];
  const phase = stall.x * 0.13 + stall.y * 0.07;
  const topY = stall.y - 7;

  hiRes(ctx, (c) => {
    const x0 = Math.round(stall.x * 2);
    const y0 = Math.round(topY * 2);
    const w2 = Math.round(stall.w * 2);

    // Slender oak stall corner posts framing the bay edges (clear of desks/chairs/characters).
    const postH = 44;
    for (const px of [x0 + 1, x0 + w2 - 5]) {
      c.fillStyle = OUTLINE;
      c.fillRect(px - 1, y0 + 8, 6, postH + 1);
      c.fillStyle = P.oakMid;
      c.fillRect(px, y0 + 8, 4, postH);
      c.fillStyle = P.oakHi;
      c.fillRect(px, y0 + 8, 1, postH);
      c.fillStyle = P.oakDk;
      c.fillRect(px + 3, y0 + 8, 1, postH);
      c.fillStyle = P.goldMid;
      c.fillRect(px, y0 + 18, 4, 2);
    }

    // Timber ridge lintel beam + brass finials.
    c.fillStyle = OUTLINE;
    c.fillRect(x0 - 1, y0 - 1, w2 + 2, 19);
    c.fillStyle = P.oakLo;
    c.fillRect(x0, y0, w2, 3);
    c.fillStyle = P.oakHi;
    c.fillRect(x0, y0, w2, 1);
    c.fillStyle = P.goldHi;
    c.fillRect(x0, y0 - 2, 3, 3);
    c.fillRect(x0 + w2 - 3, y0 - 2, 3, 3);

    // Alternating jewel-tone & linen-cream angled awning stripes + animated scalloped valance!
    const stripeW = 8; // 4 logical px per stripe
    const count = Math.ceil(w2 / stripeW);
    for (let i = 0; i < count; i++) {
      const sx = x0 + i * stripeW;
      const sw = Math.min(stripeW, x0 + w2 - sx);
      if (sw <= 0) continue;
      const isColor = i % 2 === 0;
      // Organic wind ripple on each scallop (detuned sines staggered across scallops & stalls).
      const ripple = Math.round(
        Math.sin(t * 2.6 + phase + i * 0.72) * 0.75 + Math.sin(t * 5.9 + phase * 1.4 + i * 1.35) * 0.4,
      );

      // Sloped awning roof strip.
      c.fillStyle = isColor ? ramp.hi : ramp.stripeHi;
      c.fillRect(sx, y0 + 3, sw, 3);
      c.fillStyle = isColor ? ramp.mid : ramp.stripeMid;
      c.fillRect(sx, y0 + 6, sw, 6);
      c.fillStyle = isColor ? ramp.lo : ramp.stripeLo;
      c.fillRect(sx, y0 + 12, sw, 3);

      // Scalloped bottom valance hem gently fluttering in the breeze.
      const valH = Math.max(2, 4 + ripple);
      c.fillStyle = OUTLINE;
      c.fillRect(sx, y0 + 15, sw, valH + 1);
      c.fillStyle = isColor ? ramp.mid : ramp.stripeMid;
      c.fillRect(sx + 1, y0 + 14, Math.max(1, sw - 2), valH);
      c.fillStyle = isColor ? ramp.dk : ramp.stripeLo;
      c.fillRect(sx + 1, y0 + 14 + valH - 1, Math.max(1, sw - 2), 1);
    }
  });

  // Tiny swinging guild shop crest sign hung neatly from the left corner post (snapped to 2× pixel grid).
  const swing = Math.round((Math.sin(t * 2.1 + phase) * 0.55 + Math.sin(t * 4.7 + phase) * 0.25) * 2) / 2;
  draw2x(ctx, shopSignSprite(stall.kind), stall.x + 2 + swing, stall.y - 1);
}

// ------------------------------------------------------------------ Animated Bazaar Merchants

const MERCHANT_LOOKS: Record<GuildMerchant["role"], Look> = {
  apothecary: {
    key: "guild-merch-apoth",
    skin: "#e7b08a",
    hair: "#5a3228",
    hairStyle: "bun",
    shirt: P.emeraldMid,
    pants: P.oakDk,
    accessory: "glasses",
    accent: P.goldMid,
  },
  smith: {
    key: "guild-merch-smith",
    skin: "#c98a5e",
    hair: "#3b2a22",
    hairStyle: "crop",
    shirt: P.crimsonMid,
    pants: P.magitekLo,
    accessory: "none",
    accent: P.goldHi,
  },
  herald: {
    key: "guild-merch-herald",
    skin: "#f6c7a4",
    hair: "#3e4e8c",
    hairStyle: "bob",
    shirt: P.sapphireMid,
    pants: P.indigoNight,
    accessory: "none",
    accent: P.goldHi,
  },
};

const AMBIENT_CALLS: Record<GuildMerchant["role"], readonly string[]> = {
  apothecary: ["Fresh elixirs!", "Ether on tap!"],
  smith: ["Finest wares!", "Mythril polish!"],
  herald: ["New quests!", "Starlight tidings!"],
};

interface MerchantFrame {
  x: number;
  facing: Facing;
  pose: CharPose;
  happy: boolean;
  holdingItem: boolean;
}

function merchantFrameAt(m: GuildMerchant, idx: number, t: number): MerchantFrame {
  const wave = merchantWaveState(m.id, t);
  if (wave.active) {
    return {
      x: m.x,
      facing: "front",
      pose: Math.floor(wave.elapsed * 4) % 2 === 0 ? "raise" : "cheer",
      happy: true,
      holdingItem: false,
    };
  }

  // Smooth counter patrol when `x0` / `x1` patrol bounds are present (never linear ping-pong!).
  const phase = idx * 4.7;
  let x = m.x;
  let facing: Facing = m.facing;
  let pose: CharPose = "stand";
  let holdingItem = false;

  if (m.x0 !== undefined && m.x1 !== undefined) {
    // Gentle compact counter patrol centered around m.x so the merchant stays within their clickable stall hitbox.
    const lo = Math.max(m.x0, m.x - 8);
    const hi = Math.min(m.x1, m.x + 8);
    if (hi - lo >= 6) {
      const cycle = (t + phase) % 16;
      if (cycle < 4.5) {
        x = lo;
        pose = Math.floor(t * 2.4) % 3 === 0 ? "cup" : "stand";
        holdingItem = true;
      } else if (cycle < 7.2) {
        const u = smoothstep((cycle - 4.5) / 2.7);
        x = lo + (hi - lo) * u;
        facing = "right";
        pose = (`walk${Math.floor(t * 5) % 4}` as CharPose);
      } else if (cycle < 12) {
        x = hi;
        pose = cycle < 9.5 ? "cup" : "stand";
        holdingItem = true;
      } else if (cycle < 14.7) {
        const u = smoothstep((cycle - 12) / 2.7);
        x = hi - (hi - lo) * u;
        facing = "left";
        pose = (`walk${Math.floor(t * 5) % 4}` as CharPose);
      } else {
        x = lo;
        pose = "stand";
      }
      return { x: Math.round(x), facing, pose, happy: false, holdingItem };
    }
  }
  // Staggered idle craft loop: breathing, examining wares, waving gently.
  const cycle = (t + phase) % 11;
  if (cycle < 4.5) {
    pose = "stand";
    holdingItem = true;
  } else if (cycle < 7.5) {
    pose = "cup";
    holdingItem = true;
  } else if (cycle < 9.0) {
    pose = "raise";
  } else {
    pose = "stand";
  }

  return { x: Math.round(x), facing, pose, happy: pose === "raise", holdingItem };
}

/** Blit a 2× (40×56) 32-bit bazaar merchant figure onto the 20×28 logical footprint. */
function drawMerchantSprite(ctx: Ctx, look: Look, fr: MerchantFrame, blink: boolean, x: number, y: number): void {
  const spr = guildFigure({
    look,
    facing: fr.facing,
    pose: fr.pose,
    expr: blink ? "blink" : fr.happy ? "happy" : "open",
  });
  draw2x(ctx, spr, x, y);
}

function drawBazaarMerchant(ctx: Ctx, m: GuildMerchant, idx: number, t: number): void {
  const fr = merchantFrameAt(m, idx, t);
  const look = MERCHANT_LOOKS[m.role];
  const blink = Math.floor(t * 1.4 + idx * 3.1) % 10 === 0;
  const x = fr.x - ANCHOR_X;
  const y = m.y - ANCHOR_Y;
  drawMerchantSprite(ctx, look, fr, blink, x, y);

  // Crisp 2× merchant apron, brass collar clasp & sparkling wares in hand.
  hiRes(ctx, (c) => {
    const ox = Math.round(x * 2);
    const oy = Math.round(y * 2);
    if (fr.facing === "front") {
      // Ornate merchant apron & gilded trim.
      const apronColor = m.role === "apothecary" ? P.linenMid : m.role === "herald" ? P.goldFabricMid : P.oakMid;
      c.fillStyle = apronColor;
      c.fillRect(ox + 13, oy + 31, 14, 10);
      c.fillStyle = P.goldHi;
      c.fillRect(ox + 13, oy + 31, 14, 2);
      c.fillRect(ox + 18, oy + 29, 4, 2);
    }
    if (fr.holdingItem && fr.facing === "front") {
      // Glowing emerald potion / sparkling ruby gem / sealed guild scroll held out.
      const bob = Math.round(Math.sin(t * 3.2 + idx * 2.1) * 1);
      if (m.role === "apothecary") {
        c.fillStyle = OUTLINE;
        c.fillRect(ox + 26, oy + 31 + bob, 6, 8);
        c.fillStyle = P.potionEmerald;
        c.fillRect(ox + 27, oy + 33 + bob, 4, 5);
        c.fillStyle = P.potionEmeraldHi;
        c.fillRect(ox + 27, oy + 33 + bob, 2, 2);
      } else if (m.role === "smith") {
        c.fillStyle = OUTLINE;
        c.fillRect(ox + 26, oy + 32 + bob, 6, 6);
        c.fillStyle = P.goldMid;
        c.fillRect(ox + 27, oy + 33 + bob, 4, 4);
        c.fillStyle = P.crystalGlint;
        c.fillRect(ox + 28, oy + 33 + bob, 2, 2);
      } else {
        c.fillStyle = OUTLINE;
        c.fillRect(ox + 25, oy + 31 + bob, 8, 7);
        c.fillStyle = P.parchHi;
        c.fillRect(ox + 26, oy + 32 + bob, 6, 5);
        c.fillStyle = P.crimsonMid;
        c.fillRect(ox + 28, oy + 34 + bob, 2, 2);
      }
    }
  });
}

// ------------------------------------------------------------------ Crystal Pylons & Lantern Posts

function drawCrystalPylon(ctx: Ctx, cr: GuildCrystal, idx: number, info: PaintInfo): void {
  const tall = cr.tall === true;
  const h = tall ? 22 : 17;
  const spr = crystalPylonSprite(cr.tone, tall);
  draw2x(ctx, spr, cr.x - 6, cr.y - h + 3);

  // Periodic specular glint sweep + subtle breathing aura ring staggered per pylon.
  const t = info.t;
  const ramp = CRYSTALS[cr.tone];
  const sweep = (t * 0.55 + idx * 0.93) % 3.2;
  const pulse = 0.55 + 0.3 * Math.sin(t * 1.8 + idx * 2.2) + 0.15 * Math.sin(t * 4.1 + idx);

  hiRes(ctx, (c) => {
    // Soft aether halo around the crystal tip.
    const cy = Math.round((cr.y - h + 8) * 2);
    const cx = Math.round(cr.x * 2);
    c.fillStyle = `rgba(${ramp.glowRgb},${((0.16 + info.night * 0.24) * pulse).toFixed(3)})`;
    c.fillRect(cx - 5, cy - 6, 11, 13);

    if (sweep < 0.42) {
      const sy = Math.round((cr.y - h + 4 + (sweep / 0.42) * (h - 9)) * 2);
      c.fillStyle = "#ffffff";
      c.fillRect(cx - 2, sy, 4, 2);
    }
  });
}

function drawLanternPost(ctx: Ctx, pt: Point, idx: number, info: PaintInfo): void {
  const lit = info.night > 0.18;
  draw2x(ctx, lanternPostSprite(lit), pt.x - 5, pt.y - 30);
  if (!lit) return;
  const k = flameFlicker(info.t, idx * 2.31);
  hiRes(ctx, (c) => {
    const cx = Math.round(pt.x * 2);
    const cy = Math.round((pt.y - 24) * 2);
    c.fillStyle = `rgba(255,214,107,${(0.32 * k * info.night).toFixed(3)})`;
    c.fillRect(cx - 6, cy - 5, 13, 13);
    c.fillStyle = P.emberGlint;
    c.fillRect(cx - 1, cy - 1 + (k > 0.88 ? 0 : 1), 3, 3);
  });
}

function drawBazaarNook(ctx: Ctx, nook: GuildNook): void {
  if (nook.seat === "bench") draw2x(ctx, nookBenchSprite(), nook.x - 11, nook.y - 9);
  else draw2x(ctx, nookStoolSprite(), nook.x - 6, nook.y - 8);
}

// ------------------------------------------------------------------ exported decor hook

export function guildDecor(ctx: Ctx, L: Layout, info: PaintInfo): Drawable[] {
  const plan = planOf(L);
  if (!plan) return [];
  const out: Drawable[] = [];

  // 1. Central Starlight Aether Fountain.
  out.push({
    z: plan.fountain.y + plan.fountain.ry,
    draw: () => drawStarlightFountain(ctx, plan.fountain, info),
  });

  // 2. Striped 32-bit Market Stall Canopies & hanging shop crests (z = stall.y + 4, behind seated heads).
  for (const stall of plan.stalls) {
    out.push({
      z: stall.y + 4,
      draw: () => drawMarketStall(ctx, stall, info.t),
    });
  }

  // 3. Animated Bazaar Merchants.
  plan.merchants.forEach((m, i) => {
    out.push({
      z: m.y + 0.4,
      draw: () => drawBazaarMerchant(ctx, m, i, info.t),
    });
  });

  // 4. Phantasy Star Crystal Pylons.
  plan.crystals.forEach((cr, i) => {
    out.push({
      z: cr.y + 0.5,
      draw: () => drawCrystalPylon(ctx, cr, i, info),
    });
  });

  // 5. Wrought-iron & brass plaza lantern posts.
  plan.lanternPosts.forEach((pt, i) => {
    out.push({
      z: pt.y + 0.5,
      draw: () => drawLanternPost(ctx, pt, i, info),
    });
  });

  // 6. Squeeze-in bazaar nooks (benches & stools for overflow threads).
  for (const nook of plan.nooks) {
    out.push({
      z: nook.y - 1,
      draw: () => drawBazaarNook(ctx, nook),
    });
  }

  // 7. Boco the Chocobo, the Moogle Tent & the Moogles.
  out.push(...critterDecor(ctx, L, info));

  // 8. Interactive clickables & hidden Easter eggs.
  out.push(...clickDecor(ctx, L, info));
  out.push(...eggDecor(ctx, L, info));

  return out;
}

// ------------------------------------------------------------------ Northern Arcade Starlight Lanterns & Pennants

interface ArcadeLantern {
  x: number;
  y: number;
}

interface ArcadePennant {
  x: number;
  y: number;
  tone: AwningTone;
}

const GARLAND_CACHE_MAX = 12;
type GarlandData = { cord: Point[]; lanterns: ArcadeLantern[]; pennants: ArcadePennant[] };
const garlandCache = new Map<string, GarlandData>();

function arcadeGarland(L: Layout): GarlandData {
  const key = `${L.W}|${L.segments.map((s) => `${s.x0}-${s.x1}`).join(",")}`;
  const hit = garlandCache.get(key);
  if (hit) {
    garlandCache.delete(key);
    garlandCache.set(key, hit);
    return hit;
  }
  const cord: Point[] = [];
  const lanterns: ArcadeLantern[] = [];
  const pennants: ArcadePennant[] = [];
  const tones: readonly AwningTone[] = ["crimson", "sapphire", "emerald", "gold"];
  let pIdx = 0;

  for (const seg of L.segments) {
    for (let x0 = seg.x0 + 6; x0 < seg.x1 - 6; x0 += 88) {
      const x1 = Math.min(seg.x1 - 6, x0 + 88);
      if (x1 - x0 < 24) continue;
      for (let x = x0; x < x1; x++) {
        const u = (x - x0) / (x1 - x0);
        const y = 2 + Math.round(Math.sin(u * Math.PI) * 4.5);
        cord.push({ x, y });
        const offset = x - x0;
        if (offset % 22 === 11) {
          lanterns.push({ x, y: y + 1 });
        } else if (offset % 22 === 4 || offset % 22 === 18) {
          pennants.push({ x, y: y + 1, tone: tones[pIdx++ % tones.length]! });
        }
      }
    }
  }
  const built: GarlandData = { cord, lanterns, pennants };
  garlandCache.set(key, built);
  while (garlandCache.size > GARLAND_CACHE_MAX) {
    const oldest = garlandCache.keys().next().value;
    if (oldest !== undefined) garlandCache.delete(oldest);
  }
  return built;
}

export function guildWallLights(ctx: Ctx, L: Layout, info: WallLightsInfo, glow: boolean): void {
  const { cord, lanterns, pennants } = arcadeGarland(L);
  const t = info.t;
  const night = info.party ? Math.max(info.night, 0.72) : info.night;
  const lit = night > 0.18 || info.party;
  const isDead = (l: ArcadeLantern) =>
    info.brokenBulbX !== null && Math.abs(l.x - info.brokenBulbX) <= 12 && Math.floor(t * 9) % 7 !== 0;

  if (!glow) {
    // Draped iron garland cord, fluttering triangular guild pennants & brass lanterns.
    ctx.fillStyle = P.magitekDk;
    for (const pt of cord) ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 1, 1);

    hiRes(ctx, (c) => {
      // Fluttering pennant flags staggered via detuned sines (exact integer 2× coords).
      pennants.forEach((p, i) => {
        const flutter = Math.round(Math.sin(t * 3.1 + i * 1.45) * 1.1 + Math.sin(t * 6.8 + i * 2.7) * 0.45);
        const midShift = Math.round(flutter * 0.5);
        const ramp = AWNINGS[p.tone];
        const px = Math.round(p.x * 2);
        const py = Math.round(p.y * 2);
        c.fillStyle = OUTLINE;
        c.fillRect(px - 3, py, 7, 2);
        c.fillStyle = ramp.hi;
        c.fillRect(px - 2, py + 1, 5, 2);
        c.fillStyle = ramp.mid;
        c.fillRect(px - 1 + midShift, py + 3, 4, 2);
        c.fillStyle = ramp.lo;
        c.fillRect(px + flutter, py + 5, 2, 2);
      });

      // Ornate Starlight Brass Lanterns.
      lanterns.forEach((l, i) => {
        const dead = isDead(l);
        const k = flameFlicker(t, i * 2.13);
        const lx = Math.round(l.x * 2);
        const ly = Math.round(l.y * 2);
        c.fillStyle = P.magitekLo;
        c.fillRect(lx, ly - 1, 2, 3); // chain link
        c.fillStyle = P.goldMid;
        c.fillRect(lx - 3, ly + 2, 8, 2); // brass cap
        c.fillStyle = OUTLINE;
        c.fillRect(lx - 3, ly + 4, 8, 7); // lantern cage
        c.fillStyle = dead ? P.slateDk : lit ? P.emberMid : P.slateMid;
        c.fillRect(lx - 2, ly + 5, 6, 5);
        if (lit && !dead) {
          c.fillStyle = P.emberHi;
          c.fillRect(lx - 1, ly + 5, 4, 4);
          c.fillStyle = P.emberGlint;
          c.fillRect(lx, ly + 5 + (k > 0.86 ? 0 : 1), 2, 2);
        }
        c.fillStyle = P.goldLo;
        c.fillRect(lx - 2, ly + 10, 6, 2); // brass finial base
      });
    });
    return;
  }

  // Glow pass (after night darkness): warm golden-amber lantern halos + festive party shimmer.
  if (!lit) return;
  const partyColors = ["255,204,112", "124,242,255", "242,138,224", "134,242,174"] as const;
  lanterns.forEach((l, i) => {
    if (isDead(l)) return;
    const k = info.party
      ? (i + Math.floor(t * 5)) % 3 === 0
        ? 1.0
        : 0.45
      : flameFlicker(t, i * 2.13);
    const rgb = info.party ? partyColors[i % partyColors.length]! : "255,196,104";
    const g = ctx.createRadialGradient(l.x + 0.5, l.y + 4, 0, l.x + 0.5, l.y + 4, 11);
    g.addColorStop(0, `rgba(${rgb},${(0.54 * k * night).toFixed(3)})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(l.x - 11, l.y - 7, 23, 23);
    ctx.fillStyle = P.emberGlint;
    ctx.fillRect(l.x, l.y + 3, 1, 2);
  });
}

// ------------------------------------------------------------------ Overlay (Starlight motes & ambient callouts)

export function guildOverlay(ctx: Ctx, L: Layout, info: PaintInfo): void {
  const plan = planOf(L);
  if (!plan) return;
  const t = info.t;

  // Drifting Starlight Aether Motes / Golden Fireflies on smooth detuned-sine curved paths.
  const count = Math.max(10, Math.min(18, Math.round(L.W / 54)));
  const night = info.night;
  hiRes(ctx, (c) => {
    for (let i = 0; i < count; i++) {
      const seed = i * 1.73 + 0.4;
      const baseX = ((i * 97 + t * (2.6 + (i % 4) * 0.7)) % (L.W + 24)) - 12;
      const driftX = Math.sin(t * 0.52 + seed * 2.1) * 11 + Math.sin(t * 1.23 + seed) * 4;
      const bandTop = plan.wallD + 8;
      const bandH = Math.max(40, L.H - bandTop - 14);
      const baseY = bandTop + (((i * 71) % 100) / 100) * bandH;
      const driftY = Math.sin(t * 0.77 + seed * 1.7) * 9 + Math.cos(t * 1.61 + seed * 0.9) * 3.5;

      const x = Math.round((baseX + driftX) * 2);
      const y = Math.round((baseY + driftY) * 2);
      const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.85 + seed * 3.1));

      if (night > 0.22) {
        // Warm golden fireflies & soft cyan-violet starlight motes glowing at dusk/night.
        const a = pulse * Math.min(0.8, 0.25 + night * 0.55);
        const rgb = i % 3 === 0 ? "140,247,255" : i % 5 === 0 ? "214,158,255" : "255,222,120";
        c.fillStyle = `rgba(${rgb},${(a * 0.35).toFixed(3)})`;
        c.fillRect(x - 2, y - 2, 6, 6);
        c.fillStyle = `rgba(${rgb},${a.toFixed(3)})`;
        c.fillRect(x, y, 2, 2);
      } else {
        // Whisper-soft sunlit dust motes by day (never cluttered).
        const a = pulse * 0.19;
        c.fillStyle = `rgba(255,244,200,${a.toFixed(3)})`;
        c.fillRect(x, y, 2, 2);
      }
    }
  });

  // Occasional brief ambient merchant callout (suppressed whenever any merchant was clicked).
  if (plan.merchants.length > 0 && !hasActiveMerchantChat(t)) {
    const slot = Math.floor(t / 19);
    const local = t % 19;
    const DUR = 2.6;
    if (local > 2.0 && local < 2.0 + DUR) {
      const idx = slot % plan.merchants.length;
      const m = plan.merchants[idx]!;
      const fr = merchantFrameAt(m, idx, t);
      const lines = AMBIENT_CALLS[m.role];
      const text = lines[Math.floor(slot / plan.merchants.length) % lines.length]!;
      const elapsed = local - 2.0;
      const fadeIn = elapsed < 0.22 ? easeOutQuart(elapsed / 0.22) : 1;
      const fadeOut = elapsed > DUR - 0.22 ? easeOutQuart((DUR - elapsed) / 0.22) : 1;
      const alpha = Math.min(fadeIn, fadeOut);
      if (alpha > 0.02) {
        const lift = elapsed < 0.22 ? Math.round((1 - fadeIn) * 3) : 0;
        const w = pixelTextWidth(text) + 8;
        const bx = Math.round(Math.max(3, Math.min(L.W - w - 3, fr.x - w / 2)));
        // Anchor bubble bottom cleanly at m.y - 28 (with downward pointer tail right above merchant head).
        const by = Math.round(Math.max(3, m.y - 28 - 9 + lift));
        const tailX = Math.round(Math.max(bx + 4, Math.min(bx + w - 5, fr.x)));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(bx - 1, by - 1, w + 2, 11);
        ctx.fillStyle = P.goldMid;
        ctx.fillRect(bx, by, w, 9);
        ctx.fillStyle = P.parchHi;
        ctx.fillRect(bx + 1, by + 1, w - 2, 7);
        // Downward pointer tail grounding the callout to the merchant's head.
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(tailX - 1, by + 10, 3, 1);
        ctx.fillRect(tailX, by + 11, 1, 1);
        ctx.fillStyle = P.parchHi;
        ctx.fillRect(tailX - 1, by + 9, 3, 1);
        drawPixelText(ctx, text, bx + 4, by + 2, P.indigoDeep);
        ctx.restore();
      }
    }
  }

  critterOverlay(ctx, L, info);
  clickOverlay(ctx, L, info);
  eggOverlay(ctx, L, info);
}

// ------------------------------------------------------------------ Dusk & Night Lighting

export function guildLights(L: Layout, info: PaintInfo): Light[] {
  const extra = [...clickLights(L, info), ...critterLights(L, info)];
  const dusk = smoothstep((info.night - 0.1) / 0.35);
  if (dusk <= 0.01) return extra;
  const plan = planOf(L);
  if (!plan) return extra;

  const t = info.t;
  const out: Light[] = [];

  // 1. Northern arcade Starlight Brass Lanterns (strided cleanly to <= 8 pools).
  const { lanterns } = arcadeGarland(L);
  const lStep = Math.max(1, Math.ceil(lanterns.length / 8));
  const lRad = lStep > 1 ? 36 : 30;
  for (let i = 0; i < lanterns.length; i += lStep) {
    const l = lanterns[i]!;
    const k = flameFlicker(t, i * 2.13);
    out.push([l.x, l.y + 8, lRad, 0.54 * k * dusk, "#ffb85c", 0.34 * k * dusk]);
  }

  // 2. Plaza street-lantern posts (capped at 6).
  plan.lanternPosts.slice(0, 6).forEach((pt, i) => {
    const k = flameFlicker(t, i * 2.31 + 1.1);
    out.push([pt.x, pt.y - 22, 46, 0.72 * k * dusk, "#ffc86b", 0.42 * k * dusk]);
  });

  // 3. Craft Stalls: warm amber-gold candle & scrying pools every same-row stall pair (capped at 8).
  let stallLights = 0;
  for (let si = 0; si < plan.stalls.length && stallLights < 8; ) {
    const a = plan.stalls[si]!;
    const b = plan.stalls[si + 1];
    const paired = b !== undefined && Math.abs(b.y - a.y) < 4 && Math.abs(b.x - (a.x + a.w)) <= 8;
    const lx = paired ? (a.x + b.x + b.w) * 0.5 : a.x + a.w * 0.5;
    const ly = a.y + a.h * 0.45;
    const k = flameFlicker(t, stallLights * 1.97 + 0.7);
    out.push([lx, ly, paired ? 50 : 40, 0.66 * k * dusk, "#ffc872", 0.28 * k * dusk]);
    stallLights++;
    si += paired ? 2 : 1;
  }

  // 4. Apothecary Tavern: warm hearth-oven & copper alembic glow.
  const tav = plan.tavern;
  const tavK = flameFlicker(t, 3.17);
  if (tav.w >= 140) {
    out.push([tav.x + tav.w * 0.3, tav.y + 18, 52, 0.72 * tavK * dusk, "#ffb860", 0.34 * tavK * dusk]);
    const hearthK = flameFlicker(t, 5.41);
    out.push([tav.x + tav.w * 0.72, tav.y + Math.min(34, tav.h * 0.5), 44, 0.62 * hearthK * dusk, "#ffa854", 0.26 * hearthK * dusk]);
  } else {
    out.push([
      tav.x + tav.w * 0.48,
      tav.y + Math.min(24, tav.h * 0.45),
      clamp(tav.w * 0.46, 44, 60),
      0.7 * tavK * dusk,
      "#ffb860",
      0.32 * tavK * dusk,
    ]);
  }

  // 5. War-Table Pavilion: warm brass map-table lamp glow.
  const wr = plan.warRoom;
  const wrK = 0.88 + 0.08 * Math.sin(t * 2.4 + 0.8) + 0.04 * Math.sin(t * 5.7);
  out.push([
    wr.x + wr.w * 0.48,
    wr.y + wr.h * 0.56,
    clamp(Math.min(wr.w, wr.h) * 0.48, 44, 62),
    0.66 * wrK * dusk,
    "#ffd07a",
    0.28 * wrK * dusk,
  ]);

  // 6. Herald Alcove: cozy reception lantern glow.
  const wait = L.waiting;
  const waitK = flameFlicker(t, 4.13);
  out.push([
    wait.x + wait.w * 0.48,
    wait.y + Math.min(38, wait.h * 0.45),
    clamp(wait.w * 0.38, 44, 60),
    0.64 * waitK * dusk,
    "#ffc672",
    0.28 * waitK * dusk,
  ]);
  if (wait.w >= 170) {
    const bellK = flameFlicker(t, 6.29);
    out.push([wait.x + wait.w - 22, wait.y + 18, 36, 0.58 * bellK * dusk, "#ffd484", 0.24 * bellK * dusk]);
  }

  // 7. Guildmaster Pavilion: warm golden brazier & command desk glow.
  const bp = plan.bossPavilion;
  const bpK = flameFlicker(t, 2.71);
  out.push([
    bp.x + bp.w * 0.52,
    bp.y + bp.h * 0.42,
    clamp(Math.min(bp.w, bp.h) * 0.52, 46, 64),
    0.72 * bpK * dusk,
    "#ffce70",
    0.32 * bpK * dusk,
  ]);

  // 8. Central Starlight Aether Fountain cyan-turquoise bloom.
  const f = plan.fountain;
  const fPulse = 0.82 + 0.12 * Math.sin(t * 1.9) + 0.06 * Math.sin(t * 4.3);
  out.push([f.x, f.y - 10, f.rx + 30, 0.7 * fPulse * dusk, "#68ecff", 0.42 * fPulse * dusk]);

  // 9. Phantasy Star Crystal Pylons (capped at 4).
  plan.crystals.slice(0, 4).forEach((cr, i) => {
    const k = 0.75 + 0.17 * Math.sin(t * 1.7 + i * 2.1) + 0.08 * Math.sin(t * 3.9 + i);
    const col = cr.tone === "violet" ? "#b47eff" : cr.tone === "magenta" ? "#f582db" : "#64e8ff";
    out.push([cr.x, cr.y - (cr.tall ? 12 : 9), cr.tall ? 34 : 26, 0.62 * k * dusk, col, 0.38 * k * dusk]);
  });

  // 10. Aether Crystal Vault violet-cyan arcane core.
  if (plan.server) {
    const s = plan.server;
    const k = 0.72 + 0.18 * Math.sin(t * 1.4) + 0.1 * Math.sin(t * 3.1);
    out.push([s.x + s.w / 2, s.y + s.h * 0.55, Math.max(38, s.w * 0.52), 0.66 * k * dusk, "#9c7aff", 0.38 * k * dusk]);
  }

  return extra.length > 0 ? [...out, ...extra] : out;
}

// ------------------------------------------------------------------ Enchanted Star-Carp & Koi Basin

type KoiFish = { x: number; y: number; dir: 1 | -1; color: string; phase: number };
type FishTankInfo = PaintInfo & { fish: KoiFish[]; feeding: boolean };

/**
 * Bespoke 32-bit (2×) Enchanted Star-Carp & Koi Basin inside `tank`:
 * carved sandstone & brass rim, emerald-turquoise water with shimmering
 * caustic shafts, glowing sapphire/amber pebble bed, swaying reeds, floating
 * lily pads with pink moonblossoms, subtle surface ripples, and 2× koi &
 * star-carp swimming with tail-swish motion (splashing excitedly when fed!).
 */
export function guildFishTank(ctx: Ctx, tank: Rect, info: FishTankInfo): boolean {
  const { x, y, w, h } = tank;
  const t = info.t;

  hiRes(ctx, (c) => {
    const x2 = Math.round(x * 2);
    const y2 = Math.round(y * 2);
    const w2 = Math.round(w * 2);
    const h2 = Math.round(h * 2);

    // Carved limestone & brass basin rim.
    c.fillStyle = OUTLINE;
    c.fillRect(x2 - 2, y2 - 2, w2 + 4, h2 + 4);
    c.fillStyle = P.stoneMid;
    c.fillRect(x2 - 1, y2 - 1, w2 + 2, 3);
    c.fillStyle = P.goldMid;
    c.fillRect(x2, y2 - 1, w2, 1);

    // Deep translucent emerald-turquoise water strata.
    c.fillStyle = P.waterDk;
    c.fillRect(x2, y2 + 2, w2, h2 - 2);
    c.fillStyle = P.waterLo;
    c.fillRect(x2, y2 + 2, w2, Math.max(4, Math.floor(h2 * 0.62)));
    c.fillStyle = P.waterMid;
    c.fillRect(x2, y2 + 2, w2, Math.max(4, Math.floor(h2 * 0.34)));
    c.fillStyle = P.waterHi;
    c.fillRect(x2, y2 + 2, w2, 2);

    // Soft caustic light shafts drifting gently across the water.
    for (let i = 0; i < 3; i++) {
      const sx = x2 + 6 + ((i * Math.floor(w2 / 3) + Math.round(Math.sin(t * 0.9 + i * 2.1) * 4)) % Math.max(8, w2 - 12));
      c.fillStyle = "rgba(176,255,248,0.13)";
      c.fillRect(sx, y2 + 4, 5, h2 - 10);
      c.fillRect(sx + 1, y2 + 4, 2, h2 - 12);
    }

    // Glowing pebble bed along the basin floor.
    const bedY = y2 + h2 - 5;
    c.fillStyle = P.stoneDk;
    c.fillRect(x2, bedY, w2, 5);
    const pebbles = [P.stoneMid, P.cobbleHi, P.crystalMid, P.goldMid, P.stoneLo] as const;
    for (let px = 2; px < w2 - 4; px += 6) {
      const col = pebbles[(px / 6) % pebbles.length]!;
      c.fillStyle = col;
      c.fillRect(x2 + px, bedY + ((px % 12 === 0) ? 0 : 1), 4, 3);
      if (col === P.crystalMid) {
        c.fillStyle = P.crystalGlint;
        c.fillRect(x2 + px + 1, bedY + 1, 2, 1);
      }
    }

    // Swaying emerald water reeds (detuned sine sway).
    const reedXs = [5, 11, w2 - 8, w2 - 14];
    for (const [ri, rx] of reedXs.entries()) {
      const rh = ri % 2 === 0 ? Math.min(20, h2 - 10) : Math.min(14, h2 - 12);
      for (let j = 0; j < rh; j++) {
        const sway = Math.round(
          (Math.sin(t * 1.45 + j * 0.25 + ri * 1.7) * 0.7 + Math.sin(t * 3.1 + j * 0.15 + ri) * 0.3) * (j / rh) * 3,
        );
        c.fillStyle = j % 4 === 0 ? P.leafHi : P.leafMid;
        c.fillRect(x2 + rx + sway, bedY - 1 - j, 2, 1);
      }
    }

    // Floating lily pads with tiny pink moonblossoms near the surface.
    const pads = [Math.round(w2 * 0.22), Math.round(w2 * 0.74)];
    pads.forEach((px, pi) => {
      const bob = Math.round(Math.sin(t * 1.6 + pi * 2.7) * 0.8);
      const py = y2 + 4 + bob;
      c.fillStyle = P.leafLo;
      c.fillRect(x2 + px - 5, py + 1, 11, 3);
      c.fillStyle = P.leafHi;
      c.fillRect(x2 + px - 4, py, 9, 2);
      // Tiny pink moonblossom flower perched on the pad.
      c.fillStyle = P.blossomMid;
      c.fillRect(x2 + px - 1, py - 2, 4, 2);
      c.fillStyle = P.blossomHi;
      c.fillRect(x2 + px, py - 3, 2, 2);
    });

    // Subtle animated surface ripples.
    for (let i = 0; i < 2; i++) {
      const ru = (t * 0.55 + i * 0.5) % 1;
      const rw = Math.round(3 + easeOutQuart(ru) * 9);
      const rx = x2 + Math.round(w2 * (i === 0 ? 0.42 : 0.64));
      c.fillStyle = `rgba(217,255,255,${((1 - ru) * 0.6).toFixed(3)})`;
      c.fillRect(rx - Math.floor(rw / 2), y2 + 5 + i * 2, rw, 1);
    }

    // Feeding time: enchanted golden starlight flakes drifting down & excited splash ripples!
    if (info.feeding) {
      for (let i = 0; i < 8; i++) {
        const drop = (t * 14 + i * 5) % Math.max(8, h2 - 12);
        const fx = x2 + 6 + ((i * 9) % Math.max(8, w2 - 12)) + Math.round(Math.sin(t * 4 + i) * 1.5);
        c.fillStyle = i % 2 === 0 ? P.goldHi : P.emberGlint;
        c.fillRect(fx, Math.round(y2 + 4 + drop), 2, 2);
      }
      // Excited surface splash droplets.
      for (let i = 0; i < 4; i++) {
        const su = (t * 2.4 + i * 0.25) % 1;
        const sx = x2 + Math.round(w2 * (0.25 + i * 0.16));
        const sy = Math.round(y2 + 3 - 4 * su * (1 - su) * 5);
        c.fillStyle = P.waterGlint;
        c.fillRect(sx, sy, 2, 2);
      }
    }

    // Graceful 2× koi & star-carp swimming with lively tail-swish motion.
    info.fish.forEach((f, fi) => {
      const fx = Math.round(f.x * 2);
      const fy = Math.round(f.y * 2) + (info.feeding ? Math.round(Math.sin(t * 12 + fi * 2) * 1.2) : 0);
      const swish = Math.round(Math.sin(f.phase * (info.feeding ? 16 : 9) + fi) * 1.4);
      const body = fi % 3 === 0 ? P.emberMid : fi % 3 === 1 ? P.linenHi : P.crystalHi;
      const spot = fi % 3 === 0 ? P.linenHi : fi % 3 === 1 ? P.crimsonMid : P.goldHi;
      const tailX = f.dir > 0 ? fx - 3 : fx + 6;
      const headX = f.dir > 0 ? fx + 4 : fx;

      // Split koi tail fanning gently.
      c.fillStyle = body;
      c.fillRect(tailX, fy - 1 + swish, 3, 2);
      c.fillRect(tailX, fy + 2 + swish, 3, 2);
      // Plump 2× koi torso & calico marking.
      c.fillStyle = body;
      c.fillRect(fx, fy, 6, 4);
      c.fillStyle = spot;
      c.fillRect(fx + 2, fy + 1, 2, 2);
      // Dorsal shimmer & crisp eye.
      c.fillStyle = "#ffffff";
      c.fillRect(fx + 1, fy, 3, 1);
      c.fillStyle = OUTLINE;
      c.fillRect(headX + (f.dir > 0 ? 1 : 0), fy + 1, 1, 1);
    });

    // Subtle glass sheen along the left edge.
    c.fillStyle = "rgba(255,255,255,0.22)";
    c.fillRect(x2 + 3, y2 + 5, 2, Math.max(4, h2 - 14));
  });

  return true;
}
