// Starlight Bazaar (guild): 32-bit Phantasy Star × Final Fantasy horizon vista,
// sky palette, open Grand Market Portal courtyard view, and easing casement shutters.

import type { Rect } from "../../layout.ts";
import type { OutsideInfo, PaintInfo, SkyColors } from "../../theme.ts";
import { clamp, makeCanvas } from "../../themekit.ts";
import { draw2x, h2, hiRes, markRes, mix, P, RES } from "./kit.ts";

type Ctx = CanvasRenderingContext2D;

const mod = (a: number, m: number): number => ((a % m) + m) % m;

/** Ease-out quart (fast responsive opening with graceful physical settle). */
const easeOutQuart = (x: number): number => 1 - Math.pow(1 - clamp(x, 0, 1), 4);

/** Detuned-sine organic wave (non-integer frequency ratios, never mechanical). */
const organicWave = (t: number, f1: number, f2: number, p1 = 0, p2 = 0): number =>
  Math.sin(t * f1 + p1) + 0.4 * Math.sin(t * f2 + p2);

const pxRect = (c: Ctx, x: number, y: number, w: number, h: number, color: string): void => {
  if (w <= 0 || h <= 0) return;
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

// ------------------------------------------------------------------ 1. JRPG Sky Palette

const GUILD_SKY_KEYS: readonly [number, string, string][] = [
  [0, "#0b0b28", "#1f1d52"],       // Deep starlit indigo-sapphire midnight
  [4.8, "#141442", "#312b6e"],     // Pre-dawn astral indigo
  [6.3, "#4e4494", "#ffad7a"],     // Rose-apricot JRPG dawn
  [7.8, "#2686d8", "#9aeff5"],     // Morning Phantasy Star cerulean-aqua
  [12.0, "#1f7ed6", "#90ecf6"],    // High noon vibrant cerulean-aqua
  [16.4, "#298be0", "#a6f2f4"],    // Late afternoon luminous aqua
  [18.1, "#4d4b9c", "#ffbb66"],    // Final Fantasy golden hour
  [19.2, "#2f1e68", "#e86e8e"],    // Dramatic golden-violet twilight sunset
  [20.4, "#171446", "#4b3478"],    // Twilight indigo fade
  [21.6, "#0d0d30", "#24225c"],    // Deep starlit sapphire night
  [24.0, "#0b0b28", "#1f1d52"],
];

/**
 * Rich 16/32-bit JRPG sky tones: vibrant Phantasy Star cerulean-aqua daylight,
 * dramatic Final Fantasy golden-violet twilight sunset, and deep starlit
 * indigo-sapphire night while preserving `classic.night` 0..1 progression.
 */
export function guildSky(hour: number, classic: SkyColors): SkyColors {
  const h = mod(hour, 24);
  for (let i = 0; i < GUILD_SKY_KEYS.length - 1; i++) {
    const [h0, t0, b0] = GUILD_SKY_KEYS[i]!;
    const [h1, t1, b1] = GUILD_SKY_KEYS[i + 1]!;
    if (h >= h0 && h <= h1) {
      const k = (h - h0) / Math.max(0.0001, h1 - h0);
      return {
        top: mix(t0, t1, k),
        bottom: mix(b0, b1, k),
        night: classic.night,
      };
    }
  }
  return { top: "#2488d8", bottom: "#9aeff5", night: classic.night };
}

// ------------------------------------------------------------------ 2. 32-bit Horizon Vista

type VistaMood = "day" | "dusk" | "night";

interface VistaPal {
  farMtn: string;
  farMtnLit: string;
  nearMtn: string;
  nearMtnLit: string;
  mist: string;
  rock: string;
  rockLit: string;
  rockDk: string;
  ivoryHi: string;
  ivoryMid: string;
  ivoryShade: string;
  goldHi: string;
  goldMid: string;
  goldLo: string;
  hillHi: string;
  hillMid: string;
  hillLo: string;
  pineHi: string;
  pineLo: string;
  roofA: string;
  roofB: string;
  roofC: string;
  wall: string;
  wallShade: string;
  winGlow: string;
  lit: boolean;
}

const VISTA_PAL: Record<VistaMood, VistaPal> = {
  day: {
    farMtn: "#7a89c2",
    farMtnLit: "#a6b7e6",
    nearMtn: "#556199",
    nearMtnLit: "#90a4d6",
    mist: "rgba(182,236,248,0.22)",
    rock: "#5c6082",
    rockLit: "#878cb0",
    rockDk: "#363858",
    ivoryHi: "#fff9eb",
    ivoryMid: "#ebdcb8",
    ivoryShade: "#9d92b0",
    goldHi: P.goldHi,
    goldMid: P.goldMid,
    goldLo: P.goldLo,
    hillHi: "#6ec472",
    hillMid: "#43995f",
    hillLo: "#2a694e",
    pineHi: "#2d754e",
    pineLo: "#1b4a3d",
    roofA: P.terraMid,
    roofB: P.slateMid,
    roofC: P.crimsonMid,
    wall: P.parchMid,
    wallShade: P.stoneLo,
    winGlow: "#3d4a6e",
    lit: false,
  },
  dusk: {
    farMtn: "#64488a",
    farMtnLit: "#ad749c",
    nearMtn: "#432c6b",
    nearMtnLit: "#8f5988",
    mist: "rgba(242,158,136,0.2)",
    rock: "#483666",
    rockLit: "#7c5885",
    rockDk: "#271b45",
    ivoryHi: "#ffe2bd",
    ivoryMid: "#d9a99c",
    ivoryShade: "#6f5382",
    goldHi: "#ffe28a",
    goldMid: "#e39c38",
    goldLo: "#9c5628",
    hillHi: "#5e6e58",
    hillMid: "#394d4c",
    hillLo: "#233242",
    pineHi: "#284040",
    pineLo: "#172636",
    roofA: "#a3473c",
    roofB: "#49446e",
    roofC: "#8a2944",
    wall: "#cca692",
    wallShade: "#755b6e",
    winGlow: P.emberHi,
    lit: true,
  },
  night: {
    farMtn: "#242354",
    farMtnLit: "#3a3a78",
    nearMtn: "#181740",
    nearMtnLit: "#2d2f63",
    mist: "rgba(72,90,158,0.18)",
    rock: "#25244d",
    rockLit: "#424378",
    rockDk: "#141230",
    ivoryHi: "#b4c4e6",
    ivoryMid: "#7d8cb8",
    ivoryShade: "#3f4673",
    goldHi: "#e6c675",
    goldMid: "#a8833e",
    goldLo: "#634828",
    hillHi: "#27474f",
    hillMid: "#1a3342",
    hillLo: "#122136",
    pineHi: "#18363c",
    pineLo: "#10212e",
    roofA: "#4c2c3c",
    roofB: "#292a4c",
    roofC: "#4a1f3c",
    wall: "#535478",
    wallShade: "#2f3154",
    winGlow: P.emberGlint,
    lit: true,
  },
};

interface CitadelAnchor {
  cx: number;
  spireTopY: number;
  isMain: boolean;
  bannerOffsets: [number, number][];
}

/** Deterministic anchor for the Floating Aether Citadel / Sky-Spire in 2× window-local pixels. */
function citadelAnchor(w2: number, h2: number, index: number): CitadelAnchor {
  const isMain = index % 2 === 0;
  // Offset clearly into the left or right glass pane so the slim center mullion never bisects the spire!
  const cx = Math.round(w2 * (isMain ? 0.34 : 0.67));
  const spireTopY = Math.round(h2 * (isMain ? 0.25 : 0.34));
  const bannerOffsets: [number, number][] = isMain
    ? [
        [cx - 12, spireTopY + 9],
        [cx + 12, spireTopY + 11],
      ]
    : [[cx + 7, spireTopY + 8]];
  return { cx, spireTopY, isMain, bannerOffsets };
}

const VISTA_CACHE_MAX = 16;
const vistaCache = new Map<string, HTMLCanvasElement>();

/** Bake static 2× vista layers (mountains, floating ivory-gold citadel, pine foothills & village rooftops) per window & mood. */
function bakedVista2x(win: Rect, index: number, mood: VistaMood): HTMLCanvasElement {
  const key = `vista2x|${win.x}|${win.w}|${win.h}|${index}|${mood}`;
  const hit = vistaCache.get(key);
  if (hit) {
    vistaCache.delete(key);
    vistaCache.set(key, hit);
    return hit;
  }
  const w2 = Math.max(4, Math.round(win.w * RES));
  const h2p = Math.max(4, Math.round(win.h * RES));
  const pal = VISTA_PAL[mood];
  const canvas = makeCanvas(w2, h2p, (c) => {
      // 1. Distant misty violet-blue mountain range (far atmospheric ridge).
      const farBase = Math.round(h2p * 0.62);
      for (let x = 0; x < w2; x++) {
        const gx = x + win.x * 2 + index * 37;
        const ridge =
          Math.sin(gx * 0.045) * 9 +
          Math.sin(gx * 0.115 + 1.4) * 5 +
          Math.sin(gx * 0.23 + 0.5) * 2;
        const top = Math.round(farBase - 14 - ridge);
        const slope = Math.cos(gx * 0.045) * 0.4 + Math.cos(gx * 0.115 + 1.4) * 0.6;
        pxRect(c, x, top, 1, h2p - top, slope > 0.05 ? pal.farMtnLit : pal.farMtn);
        if (slope > 0.32) pxRect(c, x, top, 1, 2, mix(pal.farMtnLit, pal.ivoryHi, 0.35));
      }

      // Soft misty atmospheric haze between mountain layers.
      pxRect(c, 0, Math.round(h2p * 0.46), w2, Math.round(h2p * 0.22), pal.mist);

      // 2. Closer alpine range with sunlit left crags.
      const nearBase = Math.round(h2p * 0.72);
      for (let x = 0; x < w2; x++) {
        const gx = x + win.x * 2 + index * 61;
        const ridge =
          Math.sin(gx * 0.068 + 2.1) * 8 +
          Math.sin(gx * 0.165 + 0.7) * 4 +
          Math.abs(Math.sin(gx * 0.032)) * 5;
        const top = Math.round(nearBase - 12 - ridge);
        const slope = Math.cos(gx * 0.068 + 2.1);
        pxRect(c, x, top, 1, h2p - top, slope > 0.08 ? pal.nearMtnLit : pal.nearMtn);
      }

      // 3. Ivory-and-gold Citadel / Floating Aether Spire suspended over the mountain saddle.
      const anc = citadelAnchor(w2, h2p, index);
      const { cx, spireTopY, isMain } = anc;
      const baseY = spireTopY + (isMain ? 24 : 18);

      if (isMain) {
        // Floating sky-island crag under the Citadel with glowing cyan aether rock veins.
        for (let dy = 0; dy < 12; dy++) {
          const half = Math.max(1, Math.round((1 - dy / 12) * 16 + Math.sin(dy * 1.4) * 1.6));
          pxRect(c, cx - half, baseY + dy, half * 2, 1, dy < 3 ? pal.rockLit : dy < 7 ? pal.rock : pal.rockDk);
          if (dy >= 3 && dy <= 8 && (dy & 1) === 0) {
            pxRect(c, cx - Math.floor(half * 0.4), baseY + dy, 2, 1, P.crystalMid);
            pxRect(c, cx + Math.floor(half * 0.2), baseY + dy + 1, 1, 1, P.crystalHi);
          }
        }
        // Flanking ivory citadel walls & arched flying buttresses.
        pxRect(c, cx - 15, baseY - 9, 30, 9, pal.ivoryMid);
        pxRect(c, cx - 15, baseY - 9, 8, 9, pal.ivoryHi);
        pxRect(c, cx + 6, baseY - 9, 9, 9, pal.ivoryShade);
        // Crenellations & gilded cornice trim.
        pxRect(c, cx - 16, baseY - 10, 32, 2, pal.goldMid);
        pxRect(c, cx - 16, baseY - 10, 14, 1, pal.goldHi);
        // Twin side turrets with gilded domes.
        for (const [tx, th] of [[cx - 14, 16], [cx + 10, 14]] as const) {
          pxRect(c, tx, baseY - th, 5, th, pal.ivoryMid);
          pxRect(c, tx, baseY - th, 2, th, pal.ivoryHi);
          pxRect(c, tx + 4, baseY - th, 1, th, pal.ivoryShade);
          pxRect(c, tx, baseY - th - 3, 5, 3, pal.goldMid);
          pxRect(c, tx + 1, baseY - th - 5, 3, 2, pal.goldHi);
          pxRect(c, tx + 2, baseY - th - 7, 1, 2, pal.goldHi);
        }
        // Central grand ivory Aether Spire tower.
        pxRect(c, cx - 6, baseY - 21, 12, 21, pal.ivoryMid);
        pxRect(c, cx - 6, baseY - 21, 4, 21, pal.ivoryHi);
        pxRect(c, cx + 2, baseY - 21, 4, 21, pal.ivoryShade);
        pxRect(c, cx - 7, baseY - 14, 14, 2, pal.goldMid);
        pxRect(c, cx - 4, baseY - 25, 8, 5, pal.goldMid);
        pxRect(c, cx - 4, baseY - 25, 3, 4, pal.goldHi);
        // Citadel windows (dark arches by day, glowing warm gold at dusk/night).
        const winCoords: [number, number][] = [
          [cx - 3, baseY - 18],
          [cx + 1, baseY - 18],
          [cx - 2, baseY - 11],
          [cx + 1, baseY - 11],
          [cx - 12, baseY - 12],
          [cx + 11, baseY - 10],
          [cx - 8, baseY - 6],
          [cx + 5, baseY - 6],
        ];
        for (const [wx, wy] of winCoords) {
          pxRect(c, wx, wy, 2, 3, pal.winGlow);
        }
      } else {
        // Companion Floating Aether Relay Spire on odd windows.
        for (let dy = 0; dy < 9; dy++) {
          const half = Math.max(1, Math.round((1 - dy / 9) * 10));
          pxRect(c, cx - half, baseY + dy, half * 2, 1, dy < 3 ? pal.rockLit : pal.rockDk);
          if (dy === 4) pxRect(c, cx - 1, baseY + dy, 2, 1, P.crystalHi);
        }
        pxRect(c, cx - 8, baseY - 8, 16, 8, pal.ivoryMid);
        pxRect(c, cx - 8, baseY - 8, 5, 8, pal.ivoryHi);
        pxRect(c, cx + 3, baseY - 8, 5, 8, pal.ivoryShade);
        pxRect(c, cx - 4, baseY - 17, 8, 17, pal.ivoryMid);
        pxRect(c, cx - 4, baseY - 17, 3, 17, pal.ivoryHi);
        pxRect(c, cx + 1, baseY - 17, 3, 17, pal.ivoryShade);
        pxRect(c, cx - 5, baseY - 10, 10, 2, pal.goldMid);
        pxRect(c, cx - 3, baseY - 20, 6, 3, pal.goldHi);
        pxRect(c, cx - 1, baseY - 14, 2, 3, pal.winGlow);
        pxRect(c, cx - 6, baseY - 5, 2, 2, pal.winGlow);
        pxRect(c, cx + 4, baseY - 5, 2, 2, pal.winGlow);
      }

      // 4. Midground pine-crested rolling foothills.
      const hillBase = Math.round(h2p * 0.8);
      const hillTops: number[] = [];
      for (let x = 0; x < w2; x++) {
        const gx = x + win.x * 2 + index * 29;
        const hy = Math.round(hillBase - Math.sin(gx * 0.055) * 4 - Math.sin(gx * 0.13 + 0.9) * 2.5);
        hillTops.push(hy);
        pxRect(c, x, hy, 1, h2p - hy, pal.hillMid);
        pxRect(c, x, hy, 1, 2, pal.hillHi);
        pxRect(c, x, hy + 7, 1, h2p - (hy + 7), pal.hillLo);
      }
      // Crisp 2× pine tree silhouettes along the foothill ridge.
      for (let x = 3; x < w2 - 3; x += 7) {
        const k = h2(x + win.x * 3, index * 11 + 5);
        if (k < 0.35) continue;
        const ty = hillTops[x] ?? hillBase;
        const th = 7 + Math.floor(k * 5);
        pxRect(c, x, ty - th, 1, th + 1, pal.pineLo);
        for (let b = 1; b < th; b += 2) {
          const bw = Math.min(4, Math.floor(b * 0.65) + 1);
          pxRect(c, x - bw, ty - th + b, bw + 1, 2, pal.pineHi);
          pxRect(c, x + 1, ty - th + b, bw, 2, pal.pineLo);
        }
      }

      // 5. Terraced bazaar village rooftops nestled along the foreground horizon.
      let vx = -((win.x * 3 + index * 11) % 14);
      let hi = 0;
      const roofs = [pal.roofA, pal.roofB, pal.roofC];
      while (vx < w2) {
        const bw = 16 + Math.floor(h2(hi + index * 17, 4) * 14);
        const bh = 11 + Math.floor(h2(hi + index * 19, 9) * 8);
        const top = h2p - bh;
        const roof = roofs[(hi + index) % roofs.length]!;
        const gableH = 6;
        // Plaster house walls.
        pxRect(c, vx + 1, top + gableH, bw - 2, bh - gableH + 2, pal.wall);
        pxRect(c, vx + Math.floor(bw * 0.62), top + gableH, Math.ceil(bw * 0.38) - 1, bh - gableH + 2, pal.wallShade);
        // Pitched terracotta / slate roof.
        for (let ry = 0; ry < gableH; ry++) {
          const inset = Math.max(0, gableH - 1 - ry);
          pxRect(c, vx + inset, top + ry, bw - inset * 2, 1, ry === 0 ? mix(roof, pal.ivoryHi, 0.25) : roof);
          if ((ry & 1) === 1 && bw - inset * 2 > 4) {
            pxRect(c, vx + inset + 2, top + ry, bw - inset * 2 - 4, 1, mix(roof, P.outline, 0.18));
          }
        }
        // Tiny brick chimney.
        if (h2(hi + index * 7, 13) > 0.35) {
          const chX = vx + 4 + Math.floor(h2(hi, 21) * Math.max(2, bw - 10));
          pxRect(c, chX, top - 3, 3, 5, pal.rock);
          pxRect(c, chX - 1, top - 4, 5, 2, pal.rockDk);
        }
        // Warm golden lit village windows after dusk (subtle slate panes by day).
        const winY = top + gableH + 2;
        for (let wx = vx + 3; wx + 3 < vx + bw - 2; wx += 6) {
          if (pal.lit && h2(wx, hi + 5) < 0.22) {
            pxRect(c, wx, winY, 3, 3, pal.rockDk);
          } else {
            pxRect(c, wx, winY, 3, 3, pal.winGlow);
            if (pal.lit) pxRect(c, wx, winY, 1, 1, P.emberGlint);
          }
        }
        vx += bw - 2;
        hi++;
      }
    });
  const tagged = markRes(canvas, RES);
  vistaCache.set(key, tagged);
  while (vistaCache.size > VISTA_CACHE_MAX) {
    const oldest = vistaCache.keys().next().value;
    if (oldest !== undefined) vistaCache.delete(oldest);
  }
  return tagged;
}

/** Draw the Phantasy Star pastel ringed planet & twin crescent moon high in the twilight/night sky. */
function drawCelestialAccent(c: Ctx, win: Rect, index: number, night: number): void {
  const alpha = clamp((night - 0.25) / 0.45, 0, 1);
  if (alpha <= 0.02) return;
  const x0 = Math.round(win.x * 2);
  const y0 = Math.round(win.y * 2);
  const w2 = Math.round(win.w * 2);
  const h2p = Math.round(win.h * 2);

  // Place in the opposite upper pane from the Citadel spire, well inside the clear glass opening.
  const isMain = index % 2 === 0;
  const px = x0 + Math.round(w2 * (isMain ? 0.68 : 0.3));
  const py = y0 + Math.round(h2p * 0.26);
  const r = Math.min(7, Math.max(4, Math.floor(Math.min(w2, h2p) * 0.09)));

  c.save();
  c.globalAlpha = alpha * 0.9;

  // Back arc of the tilted pastel planetary ring.
  for (let i = -r - 6; i <= r + 6; i++) {
    const t = i / (r + 6);
    const rx = px + i;
    const ry = Math.round(py + i * 0.28 - Math.sqrt(Math.max(0, 1 - t * t)) * 2.4);
    if (Math.hypot(rx - px, ry - py) > r - 0.5) {
      pxRect(c, rx, ry, 1, 1, "#c8d6ff");
    }
  }

  // Pastel banded gas planet orb (lavender-periwinkle & rose-cyan lit crescent, deep indigo night side).
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r + 0.5) continue;
      const lit = dx * 0.8 + dy * 0.45 < r * 0.22;
      const band = (dy + r) % 4;
      const col = !lit
        ? "#3d3975"
        : band === 0
          ? "#e2d4ff"
          : band === 1
            ? "#9ce2fa"
            : band === 2
              ? "#c7b8f8"
              : "#f2c2e8";
      pxRect(c, px + dx, py + dy, 1, 1, col);
    }
  }

  // Front arc of the tilted pastel ring crossing in front of the orb.
  for (let i = -r - 6; i <= r + 6; i++) {
    const t = i / (r + 6);
    const rx = px + i;
    const ry = Math.round(py + i * 0.28 + Math.sqrt(Math.max(0, 1 - t * t)) * 2.4);
    pxRect(c, rx, ry, 1, 1, (i & 1) === 0 ? "#f6dcff" : "#a8eaff");
  }

  // Twin miniature crescent moon nestled in the same pane above the ringed planet, clear of center mullion & arch corners.
  const mx = px + (isMain ? -7 : 7);
  const my = py - 8;
  const mr = 3;
  for (let dy = -mr; dy <= mr; dy++) {
    for (let dx = -mr; dx <= mr; dx++) {
      if (dx * dx + dy * dy > mr * mr) continue;
      if ((dx - 1.4) * (dx - 1.4) + (dy + 0.3) * (dy + 0.3) <= (mr - 0.3) * (mr - 0.3)) continue;
      pxRect(c, mx + dx, my + dy, 1, 1, dx < 0 ? "#fff0cc" : "#c8f2ff");
    }
  }

  c.restore();
}

/** Draw a 32-bit gliding Final Fantasy airship at 2× pixel coordinates `(cx, cy)`. */
function drawAirship2x(c: Ctx, cx: number, cy: number, dir: 1 | -1, t: number, night: number, mini = false): void {
  const x = Math.round(cx);
  const y = Math.round(cy);

  if (mini) {
    // Distant background sky-skiff silhouette cruising on a higher lane.
    const hull = night > 0.5 ? "#575580" : "#8f6a66";
    const sail = night > 0.5 ? "#8b98c4" : "#f6ecd2";
    pxRect(c, x - 5, y, 10, 2, hull);
    pxRect(c, x - 3, y - 3, 6, 2, sail);
    pxRect(c, x - 1, y - 4, 2, 1, sail);
    if (night > 0.3) pxRect(c, x + dir * 4, y, 1, 1, P.emberGlint);
    return;
  }

  const dusk = (col: string) => (night > 0.1 ? mix(col, P.indigoNight, night * 0.45) : col);
  const shimmer = Math.sin(t * 4.2 + cx * 0.05) > 0.15;

  // Buoyant ribbed dirigible / sky-sail canopy floating above the hull.
  pxRect(c, x - 11, y - 12, 22, 7, P.outline);
  pxRect(c, x - 10, y - 11, 20, 5, dusk(P.linenMid));
  pxRect(c, x - 9, y - 11, 18, 2, dusk(shimmer ? P.linenHi : P.parchHi));
  pxRect(c, x - 9, y - 7, 18, 1, dusk(P.linenLo));
  // Crimson & gold heraldic bands across the airship balloon/canopy.
  pxRect(c, x - 5, y - 11, 3, 5, dusk(P.crimsonMid));
  pxRect(c, x + 2, y - 11, 3, 5, dusk(P.crimsonMid));
  pxRect(c, x - 10, y - 9, 20, 1, dusk(P.goldMid));
  // Rigging lines down to the galleon deck.
  pxRect(c, x - 6, y - 5, 1, 4, dusk(P.oakLo));
  pxRect(c, x, y - 5, 1, 4, dusk(P.oakLo));
  pxRect(c, x + 6, y - 5, 1, 4, dusk(P.oakLo));

  // Sleek mahogany-and-brass sky-galleon hull.
  pxRect(c, x - 10, y - 2, 20, 6, P.outline);
  pxRect(c, x - 9, y - 1, 18, 4, dusk(P.mahogMid));
  pxRect(c, x - 9, y - 1, 18, 1, dusk(P.oakHi));
  pxRect(c, x - 7, y + 2, 14, 1, dusk(P.mahogDk));
  // Gilded trim keel & prow figurehead pointing in travel direction.
  pxRect(c, x - 8, y + 1, 16, 1, dusk(P.goldMid));
  const prowX = dir > 0 ? x + 9 : x - 13;
  pxRect(c, prowX, y - 2, 4, 2, dusk(P.goldHi));
  pxRect(c, prowX + (dir > 0 ? 3 : 0), y - 3, 1, 2, dusk(P.goldHi));

  // Cabin portholes (glow warm amber at twilight/night).
  const portCol = night > 0.25 ? P.emberGlint : P.crystalHi;
  pxRect(c, x - 4, y, 2, 1, portCol);
  pxRect(c, x, y, 2, 1, portCol);
  pxRect(c, x + 4, y, 2, 1, portCol);

  // Spinning stern propeller / aether rotor + subtle cyan thruster wake.
  const sternX = dir > 0 ? x - 12 : x + 10;
  const spin = Math.floor(t * 18) % 3;
  pxRect(c, sternX, y - 1, 2, 2, dusk(P.silverMid));
  const bladeH = spin === 0 ? 7 : spin === 1 ? 5 : 3;
  pxRect(c, sternX + (dir > 0 ? -1 : 2), y - Math.floor(bladeH / 2), 1, bladeH, spin === 0 ? P.silverHi : P.crystalHi);
  // Shimmering aether wake trail.
  const wakeX = sternX + (dir > 0 ? -4 : 4);
  pxRect(c, wakeX, y, 2, 1, "rgba(140,247,255,0.65)");
  pxRect(c, wakeX + (dir > 0 ? -3 : 3), y + (spin === 1 ? -1 : 0), 2, 1, "rgba(140,247,255,0.32)");

  // Glowing navigation lantern under the bow at twilight & night.
  if (night > 0.2) {
    const lanX = dir > 0 ? x + 10 : x - 11;
    const lanY = y + 1;
    const pulse = 0.72 + 0.28 * organicWave(t, 4.1, 9.7);
    c.save();
    c.globalAlpha = clamp(night * 1.1, 0, 1) * pulse * 0.55;
    pxRect(c, lanX - 3, lanY - 3, 7, 7, P.emberMid);
    c.globalAlpha = clamp(night * 1.1, 0, 1);
    pxRect(c, lanX - 1, lanY - 1, 3, 3, P.emberHi);
    pxRect(c, lanX, lanY, 1, 1, P.emberGlint);
    c.restore();
  }
}

/** Rich 2× 32-bit vista outside every arched colonnade window. */
export function guildOutside(ctx: Ctx, win: Rect, index: number, info: OutsideInfo): void {
  const { night, t, weather } = info;
  const x0 = Math.round(win.x * 2);
  const y0 = Math.round(win.y * 2);
  const w2 = Math.round(win.w * 2);
  const h2p = Math.round(win.h * 2);

  // 1. Phantasy Star ringed planet & twin crescent moon at twilight / night (drawn behind mountains).
  if (night > 0.25 && weather !== "storm" && weather !== "fog") {
    hiRes(ctx, (c) => drawCelestialAccent(c, win, index, night));
  }

  // 2. Smoothly cross-fade cached 2× static vista layers across day -> dusk -> night.
  const duskW = clamp(1 - Math.abs(night - 0.45) / 0.4, 0, 1);
  const nightW = clamp((night - 0.55) / 0.35, 0, 1);
  draw2x(ctx, bakedVista2x(win, index, "day"), win.x, win.y);
  if (duskW > 0.02) {
    ctx.save();
    ctx.globalAlpha = duskW;
    draw2x(ctx, bakedVista2x(win, index, "dusk"), win.x, win.y);
    ctx.restore();
  }
  if (nightW > 0.02) {
    ctx.save();
    ctx.globalAlpha = nightW;
    draw2x(ctx, bakedVista2x(win, index, "night"), win.x, win.y);
    ctx.restore();
  }

  // 3. Live 2× animations: floating crystal crown pulse, fluttering banners, gliding airships & chimney wisps.
  hiRes(ctx, (c) => {
    const anc = citadelAnchor(w2, h2p, index);
    const acx = x0 + anc.cx;
    const acy = y0 + anc.spireTopY;

    // Floating cyan crystal crown above the Citadel spire with organic bob & pulse.
    const bob = Math.round(organicWave(t, 1.35, 2.91, index * 1.3) * 1.1);
    const glowPulse = 0.55 + 0.3 * Math.sin(t * 2.1 + index) + 0.15 * Math.sin(t * 3.73);
    c.save();
    c.globalAlpha = (0.28 + night * 0.32) * glowPulse;
    pxRect(c, acx - 5, acy - 6 + bob, 10, 10, P.crystalHi);
    c.globalAlpha = 0.95;
    // Faceted 2× floating crystal diamond.
    pxRect(c, acx - 1, acy - 5 + bob, 2, 8, P.crystalMid);
    pxRect(c, acx - 2, acy - 3 + bob, 4, 4, P.crystalMid);
    pxRect(c, acx - 1, acy - 4 + bob, 1, 4, P.crystalHi);
    pxRect(c, acx, acy - 3 + bob, 1, 2, P.crystalGlint);
    pxRect(c, acx + 1, acy - 1 + bob, 1, 2, P.crystalLo);
    c.restore();

    // Fluttering tiny crimson banners streaming from the citadel turrets.
    for (const [bi, [bx, by]] of anc.bannerOffsets.entries()) {
      const wave = Math.round(organicWave(t, 3.8, 7.1, bi * 2.1 + index) * 0.9);
      const bCol = night > 0.6 ? mix(P.crimsonMid, P.indigoNight, 0.4) : P.crimsonHi;
      const bTip = night > 0.6 ? P.crimsonLo : P.crimsonMid;
      pxRect(c, x0 + bx, y0 + by - 3, 1, 4, P.goldHi);
      pxRect(c, x0 + bx + 1, y0 + by - 3, 2, 2, bCol);
      pxRect(c, x0 + bx + 3, y0 + by - 3 + wave, 2, 1, bTip);
    }

    // Gliding Final Fantasy Airship cruising across the window horizon on organic detuned-sine drift.
    const wins = info.windows.length > 0 ? info.windows : [win];
    const minX = Math.min(...wins.map((w) => w.x));
    const maxX = Math.max(...wins.map((w) => w.x + w.w));
    const win0 = wins[0]!;
    const span = Math.max(130, Math.min(280, maxX - minX + 52));
    // Phase anchored so the flagship airship is gracefully visible in window 0 around t ≈ 2.5s.
    const ship0Offset = win0.x + win0.w * 0.44 - (minX - 24);
    const ship0NativeX = minX - 24 + mod((t - 2.5) * 6.5 + ship0Offset, span) + Math.sin(t * 0.37) * 1.8;
    const ship0X = ship0NativeX * 2;
    const drift0 = organicWave(t, 0.45, 1.13);
    const ship0Y = y0 + Math.round(h2p * 0.33 + drift0 * 3.2);
    if (ship0X > x0 - 28 && ship0X < x0 + w2 + 28) {
      drawAirship2x(c, ship0X, ship0Y, 1, t, night, false);
    }

    // Distant tiny sky-skiff sailing counter-course on an upper parallax lane.
    const skiffSpan = Math.max(150, span + 36);
    const skiffNativeX = maxX + 20 - mod(t * 3.8 + 42, skiffSpan);
    const skiffX = skiffNativeX * 2;
    const skiffY = y0 + Math.round(h2p * 0.21 + organicWave(t, 0.31, 0.79, 1.7, 0.5) * 2.2);
    if (skiffX > x0 - 14 && skiffX < x0 + w2 + 14) {
      drawAirship2x(c, skiffX, skiffY, -1, t, night, true);
    }

    // Gentle snow crest highlight on village roofs or soft fog veil when weather calls for it.
    if (weather === "snow") {
      pxRect(c, x0, y0 + h2p - 12, w2, 2, "rgba(238,246,255,0.65)");
    } else if (weather === "fog") {
      pxRect(c, x0, y0 + Math.round(h2p * 0.35), w2, Math.round(h2p * 0.65), "rgba(218,226,242,0.34)");
    }
  });
}

// ------------------------------------------------------------------ 3. Open Grand Market Portal

/** Grand Market Portal swung open onto a sunlit/moonlit archway courtyard with warm torchlight at night. */
export function guildDoorOpen(ctx: Ctx, door: Rect, info: PaintInfo): boolean {
  const { night, t } = info;
  const x0 = Math.round(door.x * 2);
  const y0 = Math.round(door.y * 2);
  const w2 = Math.round(door.w * 2);
  const h2p = Math.round(door.h * 2);

  hiRes(ctx, (c) => {
    // Deep portal frame interior.
    pxRect(c, x0, y0, w2, h2p, P.outline);

    const ix = x0 + 2;
    const iy = y0 + 2;
    const iw = Math.max(4, w2 - 4);
    const ih = Math.max(6, h2p - 2);
    const skyH = Math.round(ih * 0.44);
    const courtY = iy + skyH;

    // 1. Courtyard sky strip through the open archway.
    const skyTop = night > 0.55 ? "#141340" : night > 0.2 ? "#4a387d" : "#2e96e4";
    const skyBot = night > 0.55 ? "#2e2b6b" : night > 0.2 ? "#f09472" : "#a8f2f6";
    for (let b = 0; b < 4; b++) {
      const sy = iy + Math.floor((b * skyH) / 4);
      const sh = Math.ceil(skyH / 4) + 1;
      pxRect(c, ix, sy, iw, sh, mix(skyTop, skyBot, b / 3));
    }
    // Twinkling courtyard stars at night.
    if (night > 0.45) {
      pxRect(c, ix + Math.floor(iw * 0.3), iy + 4, 1, 1, P.parchHi);
      pxRect(c, ix + Math.floor(iw * 0.68), iy + 7, 1, 1, P.crystalGlint);
    }

    // 2. Distant courtyard arcade wall & terracotta roof eave.
    const arcY = courtY - 10;
    pxRect(c, ix, arcY, iw, 4, night > 0.5 ? P.terraDk : P.terraMid);
    pxRect(c, ix, arcY + 4, iw, 10, night > 0.5 ? P.stoneDk : P.stoneMid);
    pxRect(c, ix + Math.floor(iw * 0.28), arcY + 7, Math.max(6, Math.floor(iw * 0.44)), 7, P.indigoNight);

    // 3. Sunlit or moonlit cobblestone courtyard floor.
    const floorCol = night > 0.55 ? P.slateLo : night > 0.25 ? P.stoneLo : P.cobbleHi;
    const floorSeam = night > 0.55 ? P.slateDk : P.cobbleLo;
    pxRect(c, ix, courtY + 2, iw, ih - skyH - 2, floorCol);
    for (let cy = courtY + 6; cy < iy + ih; cy += 6) {
      pxRect(c, ix, cy, iw, 1, floorSeam);
    }

    // 4. Warm golden torchlight glowing in the outer courtyard & spilling inward at dusk/night!
    if (night > 0.18) {
      const flicker = 0.78 + 0.14 * Math.sin(t * 6.3) + 0.08 * Math.sin(t * 11.7);
      const glowA = clamp((night - 0.15) / 0.55, 0, 1) * flicker;
      // Glowing wall torch sconce inside the courtyard archway.
      const tx = ix + Math.floor(iw * 0.5);
      const ty = arcY + 9;
      pxRect(c, tx - 1, ty, 2, 4, P.mahogDk);
      pxRect(c, tx - 2, ty - 3, 4, 3, P.emberMid);
      pxRect(c, tx - 1, ty - 4, 2, 3, P.emberHi);
      pxRect(c, tx, ty - 3, 1, 1, P.emberGlint);

      // Soft warm golden light spill across the courtyard threshold & onto the bazaar floor.
      c.save();
      c.globalAlpha = glowA * 0.42;
      pxRect(c, ix + 2, courtY, iw - 4, ih - skyH + 6, P.emberMid);
      c.globalAlpha = glowA * 0.36;
      pxRect(c, x0 + 4, y0 + h2p - 2, w2 - 8, 12, P.emberHi);
      c.globalAlpha = glowA * 0.2;
      pxRect(c, x0 - 2, y0 + h2p + 4, w2 + 4, 10, P.goldMid);
      c.restore();
    } else {
      // Soft sunlit courtyard light spill onto the threshold by day.
      c.save();
      c.globalAlpha = 0.22;
      pxRect(c, x0 + 4, y0 + h2p - 2, w2 - 8, 10, P.parchHi);
      c.restore();
    }

    // 5. Heavy oak double-leaves swung open inward on left & right edges (3/4 foreshortened view).
    const leafW = Math.min(9, Math.max(5, Math.floor(w2 * 0.2)));
    for (const side of [0, 1] as const) {
      const lx = side === 0 ? x0 - 2 : x0 + w2 - leafW + 2;
      pxRect(c, lx - 1, y0, leafW + 2, h2p + 2, P.outline);
      pxRect(c, lx, y0 + 1, leafW, h2p, P.oakMid);
      pxRect(c, lx + (side === 0 ? 0 : leafW - 1), y0 + 1, 1, h2p, P.oakHi);
      pxRect(c, lx + (side === 0 ? leafW - 1 : 0), y0 + 1, 1, h2p, P.oakDk);
      // Foreshortened wrought-iron strap bands & gold knocker glint.
      pxRect(c, lx, y0 + 11, leafW, 3, P.magitekLo);
      pxRect(c, lx, y0 + h2p - 14, leafW, 3, P.magitekLo);
      pxRect(c, lx + Math.floor(leafW / 2), y0 + Math.floor(h2p * 0.46), 2, 3, P.goldHi);
    }
  });

  return true;
}

// ------------------------------------------------------------------ 4. Open Casement Shutters & Breeze Trails

/** Wooden/brass casement shutters easing open (ease-out quart) with drifting blossom petals / starlight trails. */
export function guildOpenWindow(ctx: Ctx, win: Rect, k: number, info: PaintInfo): boolean {
  const ek = easeOutQuart(k);
  if (ek <= 0.01) return true;

  const { night, t, weather } = info;
  const gx0 = Math.round((win.x + 4) * 2);
  const gy0 = Math.round((win.y + 3) * 2);
  const gw = Math.max(8, Math.round((win.w - 7) * 2));
  const gh = Math.max(8, Math.round((win.h - 5) * 2));

  hiRes(ctx, (c) => {
    // 1. Twin carved oak & brass casement shutters pivoting gracefully open on left & right jambs.
    const maxSwing = Math.min(14, Math.floor(gw * 0.28));
    const leafW = Math.max(2, Math.round(maxSwing * ek));
    const shutterTop = gy0 + 4;
    const shutterH = Math.max(8, gh - 5);

    for (const side of [0, 1] as const) {
      const lx = side === 0 ? gx0 - 1 : gx0 + gw - leafW + 1;
      // Subtle cast shadow onto glass opening as shutter pivots.
      pxRect(c, lx + (side === 0 ? leafW : -2), shutterTop + 2, 2, shutterH - 2, "rgba(24,16,40,0.22)");
      // Carved oak & brass casement frame.
      pxRect(c, lx - 1, shutterTop - 1, leafW + 2, shutterH + 2, P.outline);
      pxRect(c, lx, shutterTop, leafW, shutterH, P.oakMid);
      pxRect(c, lx, shutterTop, leafW, 2, P.oakHi);
      pxRect(c, lx, shutterTop + shutterH - 2, leafW, 2, P.mahogLo);
      // Translucent sunlit/moonlit leaded glass inset inside the pivoting shutter leaf.
      if (leafW >= 5) {
        pxRect(c, lx + 2, shutterTop + 3, leafW - 4, shutterH - 6, night > 0.45 ? "rgba(140,247,255,0.28)" : "rgba(255,249,235,0.42)");
        pxRect(c, lx + 2, shutterTop + Math.floor(shutterH * 0.45), leafW - 4, 1, P.goldMid);
      }
      // Brass pivot hinges on jamb side.
      const hingeX = side === 0 ? lx : lx + leafW - 2;
      pxRect(c, hingeX, shutterTop + 4, 2, 2, P.goldHi);
      pxRect(c, hingeX, shutterTop + shutterH - 6, 2, 2, P.goldHi);
    }

    // 2. Curved ribbon breeze arcs drifting inward and down from the open casement.
    c.save();
    for (let i = 0; i < 3; i++) {
      const prog = mod(t * 0.58 + i / 3, 1);
      const fade = Math.sin(prog * Math.PI) * ek;
      if (fade <= 0.03) continue;
      const baseX = gx0 + Math.round(gw * (0.24 + i * 0.26));
      const bx = baseX + Math.round(organicWave(t, 1.9, 3.7, i * 2.1, i) * 5 + prog * 10);
      const by = gy0 + Math.round(gh * 0.35 + prog * (gh + 26));
      c.globalAlpha = fade * (night > 0.45 ? 0.55 : 0.48);
      const trailCol = night > 0.45 ? P.crystalHi : P.linenHi;
      pxRect(c, bx, by, 5, 1, trailCol);
      pxRect(c, bx + 4, by + 1, 4, 1, trailCol);
      pxRect(c, bx + 7, by + 2, 3, 1, night > 0.45 ? P.blossomGlow : P.parchHi);
    }
    c.restore();

    // 3. Drifting moonblossom petals (day) or twinkling starlight motes (night).
    const count = 6;
    const dayColors =
      weather === "snow"
        ? ["#ffffff", P.silverHi, P.crystalGlint]
        : [P.blossomHi, P.blossomMid, P.blossomGlow, P.leafGlint];
    const nightColors = [P.crystalGlint, P.crystalHi, P.goldHi, P.arcaneHi];

    for (let i = 0; i < count; i++) {
      const speed = 0.36 + h2(i, 7) * 0.24;
      const prog = mod(t * speed + h2(i, 19), 1);
      const fade = Math.sin(prog * Math.PI) * ek;
      if (fade <= 0.04) continue;

      const startX = gx0 + 6 + Math.floor(h2(i, 31) * Math.max(4, gw - 12));
      const sway = organicWave(t, 2.2, 4.9, i * 1.7, i * 3.1) * (4 + prog * 5);
      const px = Math.round(startX + sway + prog * 6);
      const py = Math.round(gy0 + 8 + prog * (gh + 42));

      c.save();
      c.globalAlpha = fade;
      if (night >= 0.45) {
        const col = nightColors[i % nightColors.length]!;
        const twinkle = Math.sin(t * 7.5 + i * 2.3) > 0.25;
        pxRect(c, px, py, 2, 2, col);
        if (twinkle) {
          pxRect(c, px - 1, py, 4, 1, P.crystalGlint);
          pxRect(c, px, py - 1, 1, 4, P.crystalGlint);
        }
      } else {
        const col = dayColors[i % dayColors.length]!;
        const flip = Math.sin(t * 5.2 + i * 1.9) > 0;
        pxRect(c, px, py, flip ? 3 : 2, 2, col);
        pxRect(c, px + (flip ? 2 : 1), py + 1, 1, 1, weather === "snow" ? "#ffffff" : P.blossomHi);
      }
      c.restore();
    }
  });

  return true;
}
