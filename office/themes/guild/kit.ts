// Starlight Bazaar (guild): shared 32-bit Phantasy Star × Final Fantasy
// palette and 2× sprite/drawing helpers. All 2× sprites are built on a Grid at
// twice the office's native resolution and tagged with markRes(canvas, 2) so
// every pixel lands 1:1 on the SUPERSAMPLE=2 scene canvas.

import { cached, drawScaled, Grid, markRes, mix, rect, resOf } from "../../themekit.ts";

export { drawScaled, Grid, markRes, mix, rect, rect as fill, resOf };

/** Deep midnight indigo-plum outline (never pure #000000). */
export const OUTLINE = "#181028";

/** Native pixel multiplier for Starlight Bazaar's 32-bit sprites and backdrop. */
export const RES = 2;

/**
 * Cohesive 32-bit JRPG marketplace palette: Final Fantasy sunlit limestone,
 * guild oak, and jewel-toned striped canopies paired with Phantasy Star
 * astral-cyan aether crystals, cobalt-indigo shadows, and magitek silver-gold.
 * Every ramp is hue-shifted (warm sunlit highlights -> deep violet-plum shade).
 */
export const P = {
  // Outlines & deep astral shadows
  outline: OUTLINE,
  shadow: "#24193c",
  indigoDeep: "#14102a",
  indigoNight: "#1f1840",

  // Sandstone / ashlar masonry & sunlit plaza cobbles
  stoneHi: "#f6ecd2",
  stoneMid: "#dfd0ad",
  stoneLo: "#b5a392",
  stoneDk: "#7d6f7a",
  mortar: "#52465c",

  cobbleHi: "#e8d9bb",
  cobbleA: "#d3c1a2",
  cobbleB: "#c4b098",
  cobbleLo: "#9a8985",
  cobbleGrout: "#5c4f66",

  // Astral slate & roof masonry
  slateHi: "#7a799e",
  slateMid: "#57557a",
  slateLo: "#3b375c",
  slateDk: "#252042",

  // Timber: guild oak, dark mahogany & aged parchment
  oakHi: "#e5b070",
  oakMid: "#bd7d45",
  oakLo: "#89502d",
  oakDk: "#532c24",

  mahogHi: "#a35b43",
  mahogMid: "#783c32",
  mahogLo: "#52252a",
  mahogDk: "#331622",

  parchHi: "#fbf1d4",
  parchMid: "#ebd8aa",
  parchLo: "#c8b083",
  parchDk: "#8f755a",

  // Merchant canopy & banner fabrics
  crimsonHi: "#f26b6e",
  crimsonMid: "#c93549",
  crimsonLo: "#8e1f3a",
  crimsonDk: "#56122c",

  sapphireHi: "#66a8f5",
  sapphireMid: "#2e64c8",
  sapphireLo: "#1e3d8f",
  sapphireDk: "#16245c",

  emeraldHi: "#6ce0a0",
  emeraldMid: "#2ca36e",
  emeraldLo: "#1c6e54",
  emeraldDk: "#14423f",

  goldFabricHi: "#ffe57d",
  goldFabricMid: "#e3ab35",
  goldFabricLo: "#ad7222",
  goldFabricDk: "#6e421c",

  linenHi: "#fff9eb",
  linenMid: "#f0e3c8",
  linenLo: "#cbb99e",
  linenDk: "#928078",

  plumHi: "#b47ef0",
  plumMid: "#7a44b8",
  plumLo: "#4e277f",
  plumDk: "#2f1754",

  // Phantasy Star aether crystals & magitek metalwork
  crystalGlint: "#e8ffff",
  crystalHi: "#8cf7ff",
  crystalMid: "#36c9e8",
  crystalLo: "#1c7eb8",
  crystalDk: "#1a4278",

  arcaneGlint: "#f4d9ff",
  arcaneHi: "#c88aff",
  arcaneMid: "#8d4de8",
  arcaneLo: "#5828a3",
  arcaneDk: "#331766",

  magentaHi: "#ff9ce6",
  magentaMid: "#df4fb8",
  magentaLo: "#96287d",
  magentaDk: "#54154f",

  silverHi: "#eef6ff",
  silverMid: "#bcc8dc",
  silverLo: "#7f8da8",
  silverDk: "#4a5370",

  goldHi: "#fff1a8",
  goldMid: "#f0be42",
  goldLo: "#bd8324",
  goldDk: "#78491b",

  magitekHi: "#6f7a9c",
  magitekMid: "#474f6e",
  magitekLo: "#2d324d",
  magitekDk: "#1d1f36",

  // Tavern, hearth & apothecary warmth
  terraHi: "#eb9368",
  terraMid: "#c7623e",
  terraLo: "#913d2c",
  terraDk: "#5c2322",

  copperHi: "#f5b076",
  copperMid: "#d47942",
  copperLo: "#964a28",
  copperDk: "#59281d",

  emberGlint: "#fff7c7",
  emberHi: "#ffd66b",
  emberMid: "#ff9d3b",
  emberLo: "#d95b26",
  emberDk: "#8f2c1f",

  potionRubyHi: "#ff8c9e",
  potionRuby: "#e33457",
  potionRubyLo: "#8f1938",

  potionEmeraldHi: "#94ffba",
  potionEmerald: "#2ec46d",
  potionEmeraldLo: "#167349",

  potionSapphireHi: "#94dcff",
  potionSapphire: "#2c8cf0",
  potionSapphireLo: "#184b9e",

  potionAmberHi: "#ffe68c",
  potionAmber: "#eba028",
  potionAmberLo: "#995816",

  // Botanical greens, moonblossoms & fountain water
  leafGlint: "#b8f285",
  leafHi: "#75cf61",
  leafMid: "#3e994f",
  leafLo: "#256643",
  leafDk: "#193f34",

  mossHi: "#82bd66",
  mossMid: "#528a4c",
  mossLo: "#315c3e",

  blossomHi: "#ffe8f7",
  blossomMid: "#f5a6dc",
  blossomLo: "#ba65a8",
  blossomGlow: "#b8efff",

  waterGlint: "#d9ffff",
  waterHi: "#70e3eb",
  waterMid: "#2ea8c4",
  waterLo: "#1d6e96",
  waterDk: "#164069",
} as const;

export type AwningTone = "crimson" | "sapphire" | "emerald" | "gold";
export type CrystalTone = "cyan" | "violet" | "magenta";

export interface AwningRamp {
  hi: string;
  mid: string;
  lo: string;
  dk: string;
  stripeHi: string;
  stripeMid: string;
  stripeLo: string;
}

/** Striped market awning color ramps keyed by stall color. */
export const AWNINGS: Record<AwningTone, AwningRamp> = {
  crimson: {
    hi: P.crimsonHi,
    mid: P.crimsonMid,
    lo: P.crimsonLo,
    dk: P.crimsonDk,
    stripeHi: P.linenHi,
    stripeMid: P.linenMid,
    stripeLo: P.linenLo,
  },
  sapphire: {
    hi: P.sapphireHi,
    mid: P.sapphireMid,
    lo: P.sapphireLo,
    dk: P.sapphireDk,
    stripeHi: P.linenHi,
    stripeMid: P.linenMid,
    stripeLo: P.linenLo,
  },
  emerald: {
    hi: P.emeraldHi,
    mid: P.emeraldMid,
    lo: P.emeraldLo,
    dk: P.emeraldDk,
    stripeHi: P.linenHi,
    stripeMid: P.linenMid,
    stripeLo: P.linenLo,
  },
  gold: {
    hi: P.goldFabricHi,
    mid: P.goldFabricMid,
    lo: P.goldFabricLo,
    dk: P.goldFabricDk,
    stripeHi: P.linenHi,
    stripeMid: P.linenMid,
    stripeLo: P.linenLo,
  },
};

export interface CrystalRamp {
  glint: string;
  hi: string;
  mid: string;
  lo: string;
  dk: string;
  glowRgb: string;
}

/** Phantasy Star aether crystal color ramps keyed by tone. */
export const CRYSTALS: Record<CrystalTone, CrystalRamp> = {
  cyan: {
    glint: P.crystalGlint,
    hi: P.crystalHi,
    mid: P.crystalMid,
    lo: P.crystalLo,
    dk: P.crystalDk,
    glowRgb: "80,232,255",
  },
  violet: {
    glint: P.arcaneGlint,
    hi: P.arcaneHi,
    mid: P.arcaneMid,
    lo: P.arcaneLo,
    dk: P.arcaneDk,
    glowRgb: "168,108,255",
  },
  magenta: {
    glint: P.blossomHi,
    hi: P.magentaHi,
    mid: P.magentaMid,
    lo: P.magentaLo,
    dk: P.magentaDk,
    glowRgb: "240,104,210",
  },
};

/** Build and cache a 2× (32-bit) Grid sprite from logical dimensions `lw × lh`. */
export function sprite2x(
  key: string,
  lw: number,
  lh: number,
  draw: (g: Grid, w: number, h: number) => void,
  outline = true,
): HTMLCanvasElement {
  return cached(`guild|2x|${key}`, () => {
    const w = Math.max(1, Math.round(lw * RES));
    const h = Math.max(1, Math.round(lh * RES));
    const g = new Grid(w, h);
    draw(g, w, h);
    if (outline) g.outline(OUTLINE);
    return markRes(g.toCanvas(), RES);
  });
}

/**
 * Build and cache a 2× (32-bit) Grid sprite matching a classic sprite's logical
 * footprint (`classic().width × classic().height` at native scale).
 */
export function sized2x(
  key: string,
  classic: () => HTMLCanvasElement,
  draw: (g: Grid, w: number, h: number) => void,
  outline = true,
): HTMLCanvasElement {
  return cached(`guild|2x|${key}`, () => {
    const ref = classic();
    const k = resOf(ref);
    const w = Math.max(1, Math.round((ref.width / k) * RES));
    const h = Math.max(1, Math.round((ref.height / k) * RES));
    const g = new Grid(w, h);
    draw(g, w, h);
    if (outline) g.outline(OUTLINE);
    return markRes(g.toCanvas(), RES);
  });
}

/** Deterministic 0..1 hash of two integers for masonry, cobbles, and wear. */
export function h2(a: number, b: number): number {
  return (((Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) >>> 0) % 10007) / 10007;
}

/** Crisp 32-bit bevelled rectangle: base fill with 1px top/left highlight and bottom/right shade. */
export function bevelRect(
  g: Grid,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  hi: string,
  lo: string,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (rw <= 0 || rh <= 0) return;
  g.rect(rx, ry, rw, rh, base);
  if (rw >= 2 && rh >= 2) {
    g.hline(rx, ry, rw - 1, hi);
    g.vline(rx, ry, rh - 1, hi);
    g.hline(rx + 1, ry + rh - 1, rw - 1, lo);
    g.vline(rx + rw - 1, ry + 1, rh - 1, lo);
  }
}

/** Subtle 16/32-bit 1px checkerboard dither rectangle alternating `a` and `b`. */
export function ditherRect(
  g: Grid,
  x: number,
  y: number,
  w: number,
  h: number,
  a: string,
  b: string,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  for (let j = 0; j < rh; j++) {
    for (let i = 0; i < rw; i++) {
      g.set(rx + i, ry + j, ((rx + i + ry + j) & 1) === 0 ? a : b);
    }
  }
}

/**
 * Faceted Phantasy Star aether crystal shard centered at `(cx, cy)` with half-size
 * `(rx, ry)`: lit upper-left bevel (`hi`), mid body (`mid`), shadowed lower-right
 * bevel (`lo`), and a crisp specular ridge spark (`glint`).
 */
export function crystalShard(
  g: Grid,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  hi: string,
  mid: string,
  lo: string,
  glint?: string,
): void {
  if (rx <= 0 || ry <= 0) return;
  const spec = glint ?? mix(hi, "#ffffff", 0.55);
  const y0 = Math.floor(cy - ry);
  const y1 = Math.ceil(cy + ry);
  const x0 = Math.floor(cx - rx);
  const x1 = Math.ceil(cx + rx);
  for (let y = y0; y <= y1; y++) {
    const ny = (y - cy) / ry;
    if (ny < -1 || ny > 1) continue;
    let hw: number;
    if (ny < -0.25) {
      hw = rx * (1 - (-0.25 - ny) / 0.75);
    } else if (ny <= 0.45) {
      hw = rx * (1 - (ny + 0.25) * 0.12);
    } else {
      hw = rx * 0.916 * (1 - (ny - 0.45) / 0.55);
    }
    if (hw < 0.25) continue;
    const ridgeX = cx - rx * 0.15 + ny * rx * 0.1;
    for (let x = x0; x <= x1; x++) {
      if (Math.abs(x - cx) > hw + 0.2) continue;
      let color: string;
      if (x > ridgeX + rx * 0.24 || ny > 0.48) color = lo;
      else if (x < ridgeX - 0.25 && ny < 0.35) color = hi;
      else color = mid;
      if (Math.abs(x - ridgeX) <= 0.65 && ny >= -0.68 && ny <= -0.04) color = spec;
      g.set(x, y, color);
    }
  }
}

/** Draw a 2× (or 1×) sprite at native office coordinates `(x, y)` respecting `resOf`. */
export function draw2x(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, x: number, y: number): void {
  drawScaled(ctx, canvas, x, y);
}

/**
 * Paint directly at 2× pixel coordinates onto a 2× backdrop/SUPERSAMPLE canvas:
 * scales the context by 0.5 so pixel `(px, py)` lands 1:1 on the 2× surface.
 */
export function hiRes(ctx: CanvasRenderingContext2D, draw: (ctx: CanvasRenderingContext2D) => void): void {
  ctx.save();
  ctx.scale(0.5, 0.5);
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  ctx.restore();
}

/** Theme-scoped memo cache wrapper (`guild|<key>`). */
export function memo<T>(key: string, build: () => T): T {
  return cached(`guild|${key}`, build);
}
