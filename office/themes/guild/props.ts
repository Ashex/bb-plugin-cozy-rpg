// Starlight Bazaar (guild): 32-bit (2×) JRPG marketplace furniture, hero magitek
// relics, apothecary counters, war-table furnishings, and fantasy botanicals.
// Every sprite is built at 2× pixel density via `sized2x` / `sprite2x` so its
// logical footprint and live-overlay anchor coordinates match classic Cozy HQ 1:1.

import type { Layout, PlantPlacement, PropPlacement } from "../../layout.ts";
import { bevelRect, crystalShard, ditherRect, Grid, h2, mix, OUTLINE, P, RES, sized2x } from "./kit.ts";

// ------------------------------------------------------------------ 32-bit micro-detail helpers

/** Horizontal or vertical 32-bit wood planking with subtle grain & specular ticks. */
function woodPlanks(g: Grid, x: number, y: number, w: number, h: number, hi: string, mid: string, lo: string, step = 6, horizontal = true): void {
  bevelRect(g, x, y, w, h, mid, hi, lo);
  if (horizontal) {
    for (let py = y + step; py < y + h - 1; py += step) {
      g.hline(x + 1, py, w - 2, lo);
      if (py + 1 < y + h - 1) g.hline(x + 1, py + 1, w - 2, hi);
    }
    for (let py = y + 2; py < y + h - 2; py += 3) {
      for (let px = x + 3; px < x + w - 5; px += 7) {
        const v = h2(px, py);
        if (v > 0.72) g.rect(px, py, 3, 1, hi);
        else if (v < 0.22) g.rect(px, py, 3, 1, lo);
      }
    }
  } else {
    for (let px = x + step; px < x + w - 1; px += step) {
      g.vline(px, y + 1, h - 2, lo);
      if (px + 1 < x + w - 1) g.vline(px + 1, y + 1, h - 2, hi);
    }
  }
}

/** Dressed ashlar limestone/sandstone blocks with mortar seams and top-left bevels. */
function stoneBlocks(g: Grid, x: number, y: number, w: number, h: number, rowH = 8): void {
  g.rect(x, y, w, h, P.mortar);
  let row = 0;
  for (let py = y; py < y + h; py += rowH, row++) {
    const bh = Math.min(rowH - 1, y + h - py);
    if (bh <= 0) break;
    const offset = (row % 2) * 8;
    for (let px = x - offset; px < x + w; px += 16) {
      const bx0 = Math.max(x, px);
      const bx1 = Math.min(x + w, px + 15);
      const bw = bx1 - bx0;
      if (bw <= 1) continue;
      const v = h2(bx0, row + 17);
      const base = v > 0.68 ? P.stoneHi : v < 0.28 ? P.stoneLo : P.stoneMid;
      bevelRect(g, bx0, py, bw, bh, base, P.stoneHi, P.stoneDk);
    }
  }
}

/** Diamond-tufted velvet upholstery field with recessed buttons & top sheen. */
function tuftedVelvet(g: Grid, x: number, y: number, w: number, h: number, hi: string, mid: string, lo: string, dk: string): void {
  bevelRect(g, x, y, w, h, mid, hi, lo);
  if (h >= 6) g.hline(x + 2, y + 1, w - 4, hi);
  if (h >= 8) g.hline(x + 2, y + h - 2, w - 4, dk);
  let row = 0;
  for (let py = y + 4; py < y + h - 3; py += 6, row++) {
    for (let px = x + 5 + (row % 2) * 5; px < x + w - 4; px += 10) {
      g.set(px, py, dk);
      g.set(px + 1, py, lo);
      g.set(px - 1, py - 1, hi);
    }
  }
}

/** Crisp hammered brass/gold nailhead studs along a horizontal run. */
function goldStuds(g: Grid, x0: number, y: number, x1: number, step = 6): void {
  for (let x = x0; x <= x1; x += step) {
    g.set(x, y, P.goldHi).set(x + 1, y + 1, P.goldLo);
  }
}

/** Jewel-toned apothecary potion flask with cork stopper and specular gleam. */
function potionBottle(g: Grid, x: number, y: number, bw: number, bh: number, hi: string, mid: string, lo: string): void {
  const cx = x + Math.floor(bw / 2);
  // Cork & glass neck.
  g.rect(cx - 1, y, 2, 2, P.oakHi);
  g.rect(cx - 1, y + 2, 2, 2, P.silverHi);
  // Rounded flask body.
  g.rrect(x, y + 4, bw, Math.max(4, bh - 4), mid, 1);
  g.rect(x + 1, y + 5, Math.max(1, bw - 2), 2, hi);
  g.hline(x + 1, y + bh - 1, Math.max(1, bw - 2), lo);
  g.vline(x + bw - 1, y + 5, Math.max(1, bh - 6), lo);
  g.set(x + 1, y + 5, P.crystalGlint);
}

/** Small hammered-gold goblet or spiced tea chalice. */
function goblet(g: Grid, x: number, y: number): void {
  g.rect(x, y, 5, 4, P.goldMid);
  g.rect(x, y, 4, 1, P.goldHi);
  g.rect(x + 1, y + 1, 3, 1, P.crimsonMid);
  g.rect(x + 2, y + 4, 1, 2, P.goldLo);
  g.rect(x + 1, y + 6, 3, 1, P.goldDk);
}

/** Warm ivory candle in a brass holder with a flickering ember flame. */
function candleFlame(g: Grid, x: number, y: number): void {
  g.set(x + 1, y, P.emberGlint);
  g.rect(x, y + 1, 3, 2, P.emberHi);
  g.set(x + 1, y + 1, P.emberGlint);
  g.rect(x, y + 3, 3, 5, P.linenHi);
  g.vline(x + 2, y + 3, 5, P.linenLo);
  g.rect(x - 1, y + 8, 5, 2, P.goldMid).hline(x - 1, y + 8, 4, P.goldHi);
}

/** Rolled parchment scroll tied with a crimson ribbon and wax seal. */
function scrollTube(g: Grid, x: number, y: number, len: number, vertical: boolean, paper: string = P.parchHi): void {
  const shade = paper === P.parchHi ? P.parchLo : P.crystalLo;
  if (vertical) {
    g.rect(x, y, 5, len, paper);
    g.vline(x + 4, y, len, shade);
    g.rect(x, y, 5, 2, P.parchMid).set(x + 2, y + 1, P.parchDk);
    const mid = y + Math.floor(len / 2);
    g.rect(x, mid, 5, 2, P.crimsonMid).set(x + 2, mid, P.goldHi);
  } else {
    g.rect(x, y, len, 5, paper);
    g.hline(x, y + 4, len, shade);
    g.rect(x, y, 2, 5, P.parchMid).set(x + 1, y + 2, P.parchDk);
    const mid = x + Math.floor(len / 2);
    g.rect(mid, y, 2, 5, P.crimsonMid).set(mid, y + 2, P.goldHi);
  }
}

/** Book row packed tightly on a shelf between `x0..x1` resting on `bottomY`. */
function bookRow(g: Grid, x0: number, x1: number, bottomY: number, maxH: number, seed: number): void {
  const spines: readonly [string, string, string][] = [
    [P.crimsonHi, P.crimsonMid, P.crimsonLo],
    [P.sapphireHi, P.sapphireMid, P.sapphireLo],
    [P.emeraldHi, P.emeraldMid, P.emeraldLo],
    [P.plumHi, P.plumMid, P.plumLo],
    [P.goldFabricHi, P.goldFabricMid, P.goldFabricLo],
    [P.terraHi, P.terraMid, P.terraLo],
    [P.linenHi, P.linenMid, P.linenLo],
  ];
  let x = x0;
  let i = 0;
  while (x + 4 <= x1) {
    const r = h2(seed * 31 + i, bottomY);
    const bw = r > 0.65 ? 5 : 4;
    if (x + bw > x1) break;
    const bh = Math.max(7, maxH - Math.floor(h2(i + 3, seed * 17) * 5));
    const [hi, mid, lo] = spines[(i * 3 + seed) % spines.length]!;
    const top = bottomY - bh;
    g.rect(x, top, bw, bh, mid);
    g.vline(x, top, bh, hi);
    g.vline(x + bw - 1, top, bh, lo);
    g.hline(x, top, bw, P.parchHi);
    // Gold spine bands.
    g.hline(x + 1, top + 2, bw - 2, P.goldMid);
    if (bh >= 10) g.hline(x + 1, bottomY - 3, bw - 2, P.goldLo);
    x += bw + (r < 0.14 ? 2 : 0);
    i++;
  }
}

// ------------------------------------------------------------------ 1. Scrying & Hearth Lounge

function scryingMirrorTv(p: PropPlacement, L: Layout, classic: () => HTMLCanvasElement): HTMLCanvasElement {
  const tw = p.w ?? 120;
  const th = L.tv.h;
  const standing = p.z > 0;
  return sized2x(`tv-${tw}-${th}-${standing ? 1 : 0}`, classic, (g, w, h) => {
    const fw = tw * RES;
    const fh = th * RES; // exact frame size matching classic tvSprite

    // Ornate carved sandstone, lapis-lazuli, and hammered-gold mirror frame.
    bevelRect(g, 2, 2, fw, fh, P.stoneMid, P.stoneHi, P.stoneDk);
    // Lapis-lazuli inner inlay band.
    g.rect(4, 4, fw - 4, fh - 4, P.sapphireLo);
    g.hline(4, 4, fw - 4, P.sapphireMid);
    // Gilded filigree rim right around the recessed scrying window (6, 6, (tw-4)*2, (th-4)*2).
    g.rect(5, 5, fw - 6, fh - 6, P.goldMid);
    g.hline(5, 5, fw - 6, P.goldHi);
    g.vline(5, 5, fh - 6, P.goldHi);
    g.hline(5, fh - 2, fw - 6, P.goldLo);
    g.vline(fw, 5, fh - 6, P.goldLo);

    // Recessed dark scrying glass aligned strictly with L.tvScreen (logical 4..tw-4, 4..th-4 -> 2× 8..2*tw-8, 8..2*th-8).
    g.rect(6, 6, fw - 8, fh - 8, P.indigoDeep);

    // Corner starlight crystal gems & top crest medallion.
    const corners: readonly [number, number][] = [
      [4, 4],
      [fw - 2, 4],
      [4, fh - 2],
      [fw - 2, fh - 2],
    ];
    for (const [cx, cy] of corners) {
      g.rect(cx - 1, cy - 1, 4, 4, P.goldMid);
      g.rect(cx, cy, 2, 2, P.crystalMid).set(cx, cy, P.crystalGlint);
    }
    const midX = 2 + Math.floor(fw / 2);
    g.rect(midX - 8, 1, 16, 4, P.goldMid);
    g.hline(midX - 7, 1, 14, P.goldHi);
    g.rect(midX - 2, 1, 4, 3, P.arcaneHi).set(midX - 1, 1, P.arcaneGlint);

    // Subtle glowing green/cyan rune indicator on lower-right frame.
    g.rect(fw - 7, fh - 2, 3, 2, P.emeraldHi).set(fw - 7, fh - 2, P.crystalGlint);

    if (standing) {
      // Standing mirror: carved gilded neck & bevelled oak/mahogany credenza pedestal.
      const neckY = fh + 2;
      bevelRect(g, midX - 8, neckY, 16, 8, P.goldMid, P.goldHi, P.goldDk);
      g.rect(midX - 3, neckY + 2, 6, 4, P.sapphireMid);

      const cabX = 16;
      const cabW = w - 32;
      const cabY = fh + 10;
      const cabH = h - cabY - 5;
      // Stone slab top of pedestal credenza.
      bevelRect(g, cabX - 2, cabY, cabW + 4, 5, P.stoneMid, P.stoneHi, P.stoneLo);
      // Carved mahogany credenza body with 3 gilded drawers.
      woodPlanks(g, cabX, cabY + 5, cabW, Math.max(10, cabH - 5), P.mahogHi, P.mahogMid, P.mahogDk, 8);
      const nDrawers = 3;
      const dw = Math.floor((cabW - 14) / nDrawers);
      for (let i = 0; i < nDrawers; i++) {
        const dx = cabX + 5 + i * (dw + 2);
        const dy = cabY + 8;
        const dh = Math.max(6, cabH - 12);
        bevelRect(g, dx, dy, dw, dh, P.mahogLo, P.mahogHi, P.mahogDk);
        g.rect(dx + Math.floor(dw / 2) - 3, dy + Math.floor(dh / 2) - 1, 6, 2, P.goldMid).set(
          dx + Math.floor(dw / 2) - 2,
          dy + Math.floor(dh / 2) - 1,
          P.goldHi,
        );
      }
      // Carved lion-paw brass feet.
      g.rect(cabX + 4, h - 5, 7, 4, P.goldLo).hline(cabX + 5, h - 5, 5, P.goldHi);
      g.rect(cabX + cabW - 11, h - 5, 7, 4, P.goldLo).hline(cabX + cabW - 10, h - 5, 5, P.goldHi);
    } else {
      // Wall-mounted gilded corbel bracket below the mirror.
      bevelRect(g, midX - 14, fh + 2, 28, Math.max(2, h - fh - 3), P.goldMid, P.goldHi, P.goldDk);
      g.set(midX, fh + 3, P.crystalHi);
    }
  });
}

function tavernSettee(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 84×28 logical -> 168×56 2×: plush crimson-velvet tavern settee with tufted back,
  // gilded oak arms, embroidered gold-and-sapphire throw blanket, and carved claw feet.
  return sized2x("couch", classic, (g, w, h) => {
    const r = w - 2;
    // Upper tufted crimson backrest (seen from top-front/3/4 perspective).
    g.rrect(14, 2, r - 26, 30, P.oakMid, 6);
    g.hline(20, 2, r - 38, P.oakHi);
    g.hline(20, 3, r - 38, P.goldMid);
    tuftedVelvet(g, 18, 5, r - 34, 25, P.crimsonHi, P.crimsonMid, P.crimsonLo, P.crimsonDk);

    // Three plush seat cushions visible along the front-lower half.
    const seatY = 26;
    const seatH = 19;
    bevelRect(g, 12, seatY, r - 22, seatH, P.crimsonMid, P.crimsonHi, P.crimsonDk);
    const c1 = Math.round(w / 3);
    const c2 = Math.round((2 * w) / 3);
    for (const sx of [c1, c2]) {
      g.vline(sx, 7, 36, P.crimsonDk);
      g.vline(sx + 1, 7, 36, P.crimsonHi);
    }

    // Embroidered sapphire-and-gold throw blanket draped over the right seat cushion.
    const tx = r - 48;
    g.rect(tx, 6, 26, 37, P.sapphireMid);
    g.vline(tx, 6, 37, P.goldMid);
    g.vline(tx + 25, 6, 37, P.goldLo);
    g.rect(tx + 2, 7, 22, 3, P.sapphireHi);
    for (let y = 12; y < 40; y += 6) {
      g.hline(tx + 2, y, 22, P.goldMid);
      for (let x = tx + 4; x < tx + 22; x += 6) g.set(x, y + 2, P.goldHi);
    }
    // Fringed blanket tassels hanging over the front apron.
    for (let x = tx + 1; x < tx + 25; x += 3) g.rect(x, 43, 2, 4, P.goldHi);

    // Throw pillow tucked on the left seat.
    g.rrect(22, 16, 18, 12, P.goldFabricMid, 3);
    g.rect(25, 17, 12, 3, P.goldFabricHi);
    g.hline(25, 22, 12, P.goldFabricLo);
    g.set(30, 21, P.crimsonMid).set(31, 21, P.crimsonHi);

    // Carved gilded oak skirt rail & brass nailhead studs.
    bevelRect(g, 6, 44, r - 10, 5, P.mahogMid, P.oakHi, P.mahogDk);
    goldStuds(g, 10, 45, r - 10, 8);

    // Rolled crimson-velvet arms with carved gilded oak scroll fronts.
    for (const ax of [2, r - 18]) {
      g.rrect(ax, 10, 18, 36, P.crimsonMid, 4);
      g.rect(ax + 2, 11, 14, 5, P.crimsonHi);
      g.vline(ax + 1, 14, 30, P.crimsonHi);
      g.vline(ax + 16, 14, 30, P.crimsonDk);
      // Carved oak armrest scroll plate.
      bevelRect(g, ax + 3, 28, 12, 16, P.oakMid, P.oakHi, P.oakDk);
      g.rect(ax + 6, 32, 6, 6, P.goldMid).set(ax + 7, 33, P.goldHi);
    }

    // Carved claw feet.
    for (const fx of [8, Math.floor(w / 2) - 4, r - 14]) {
      g.rect(fx, h - 7, 8, 5, P.mahogLo);
      g.hline(fx + 1, h - 7, 5, P.goldMid);
      g.hline(fx, h - 3, 8, P.mahogDk);
    }
  });
}

function mosaicCoffeeTable(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 38×14 logical -> 76×28 2×: carved oak & lapis-gold mosaic low table with
  // rolled quest map, glowing crystal lantern, and two brass goblets.
  return sized2x("coffee-table", classic, (g, w, h) => {
    const r = w - 2;
    // Tabletop rim + lapis/sandstone mosaic inlay.
    bevelRect(g, 2, 2, r - 2, 14, P.oakMid, P.oakHi, P.oakLo);
    g.rect(5, 4, r - 8, 10, P.stoneMid);
    for (let x = 6; x < r - 4; x += 6) {
      g.rect(x, 5, 4, 4, (x / 6) % 2 === 0 ? P.sapphireMid : P.goldFabricMid);
      g.set(x, 5, P.linenHi);
      g.rect(x + 2, 9, 4, 4, (x / 6) % 2 === 0 ? P.goldFabricLo : P.sapphireLo);
    }
    // Carved oak apron & splayed legs.
    bevelRect(g, 2, 16, r - 2, 4, P.mahogMid, P.oakMid, P.mahogDk);
    goldStuds(g, 6, 17, r - 6, 10);
    g.rect(6, 20, 5, h - 22, P.mahogLo).vline(6, 20, h - 22, P.oakMid);
    g.rect(r - 9, 20, 5, h - 22, P.mahogLo).vline(r - 9, 20, h - 22, P.oakMid);

    // Unrolled quest map parchment on the left.
    g.rect(9, 4, 20, 10, P.parchHi);
    g.hline(9, 13, 20, P.parchLo);
    g.line(12, 7, 25, 11, P.crimsonMid);
    g.rect(14, 6, 4, 3, P.emeraldMid);
    g.set(24, 10, P.crimsonHi).set(25, 11, P.crimsonHi);
    scrollTube(g, 7, 3, 12, true);

    // Glowing cyan crystal table lantern in the center.
    const lx = Math.floor(w / 2);
    g.rect(lx - 4, 10, 8, 3, P.goldMid).hline(lx - 3, 10, 6, P.goldHi);
    crystalShard(g, lx, 6, 3, 4, P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);

    // Two gleaming brass goblets on the right.
    goblet(g, r - 21, 6);
    goblet(g, r - 12, 5);
  });
}

function bardHarpsichord(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 32×32 logical -> 64×64 2×: Enchanted Bard Harpsichord / Pipe Organ with
  // mahogany casing, brass organ pipes, ivory & ebony keys, candle sconces & sheet scroll.
  return sized2x("piano", classic, (g, w, h) => {
    const r = w - 2;
    // Mahogany upper case with carved pediment cornice.
    woodPlanks(g, 2, 4, r - 2, 34, P.mahogHi, P.mahogMid, P.mahogDk, 8);
    bevelRect(g, 1, 2, r, 4, P.goldMid, P.goldHi, P.goldDk);

    // Recessed organ pipe gallery (gleaming brass/silver pipes behind arches).
    g.rect(7, 8, r - 12, 16, P.mahogDk);
    for (let px = 9; px < r - 8; px += 4) {
      const dist = Math.abs(px + 1 - Math.floor(w / 2));
      const top = 9 + Math.min(4, Math.floor(dist / 6));
      g.rect(px, top, 3, 23 - top, P.goldMid);
      g.vline(px, top, 23 - top, P.goldHi);
      g.vline(px + 2, top, 23 - top, P.goldLo);
    }

    // Open parchment sheet music scroll on center music desk.
    const mx = Math.floor(w / 2) - 10;
    bevelRect(g, mx, 15, 20, 12, P.parchHi, P.linenHi, P.parchLo);
    for (const ny of [18, 21, 24]) {
      g.hline(mx + 2, ny, 16, P.parchDk);
      g.set(mx + 4 + (ny % 3) * 3, ny - 1, P.indigoDeep);
      g.set(mx + 12 - (ny % 2) * 3, ny - 1, P.indigoDeep);
    }

    // Twin gilded candle sconces flanking the upper case.
    candleFlame(g, 6, 1);
    candleFlame(g, r - 8, 1);

    // Ivory & ebony keyboard deck (y = 28..38).
    g.rect(3, 28, r - 4, 2, P.mahogDk);
    g.rect(4, 30, r - 6, 9, P.linenHi);
    g.hline(4, 38, r - 6, P.linenLo);
    for (let kx = 6; kx < r - 4; kx += 4) {
      g.vline(kx + 2, 30, 9, P.stoneLo);
      if (((kx - 6) / 4) % 7 !== 2 && ((kx - 6) / 4) % 7 !== 6) {
        g.rect(kx, 30, 2, 5, P.indigoDeep);
      }
    }

    // Carved lower keybed skirt & gold trim.
    bevelRect(g, 2, 39, r - 2, 7, P.mahogMid, P.mahogHi, P.mahogDk);
    g.hline(5, 42, r - 8, P.goldMid);

    // Turned mahogany legs & brass pedal lyre.
    for (const lx of [5, r - 10]) {
      bevelRect(g, lx, 46, 6, h - 48, P.mahogMid, P.mahogHi, P.mahogDk);
      g.rect(lx, h - 4, 6, 2, P.goldMid);
    }
    // Foot pedal crosspiece.
    g.rect(16, h - 10, r - 30, 5, P.mahogDk);
    for (const px of [Math.floor(w / 2) - 5, Math.floor(w / 2), Math.floor(w / 2) + 5]) {
      g.rect(px - 1, h - 8, 2, 4, P.goldHi);
    }
  });
}

function koiFountainPlinth(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 42×22 logical -> 84×44 2×: Carved stone & brass Koi Fountain Plinth
  // directly underneath L.fishtank (water & fish animate live above it).
  return sized2x("fishtank-stand", classic, (g, w, h) => {
    const r = w - 2;
    // Broad sandstone & gilded top ledge supporting the aquarium basin.
    bevelRect(g, 1, 1, r, 6, P.stoneHi, P.linenHi, P.stoneLo);
    g.hline(2, 6, r - 2, P.goldMid);

    // Dressed ashlar masonry body.
    stoneBlocks(g, 3, 7, r - 4, h - 13, 8);

    // Recessed glowing turquoise rune inlay panel across the center front.
    bevelRect(g, 9, 13, r - 16, 18, P.slateDk, P.goldMid, P.goldLo);
    g.rect(11, 15, r - 20, 14, P.indigoDeep);
    // Glowing turquoise water-wave runes carved across the stone tablet.
    for (let x = 14; x < r - 12; x += 8) {
      g.hline(x, 19, 5, P.waterMid);
      g.set(x + 2, 18, P.waterHi);
      g.hline(x + 2, 24, 5, P.crystalLo);
      g.set(x + 4, 23, P.crystalHi);
    }
    // Center faceted water crystal medallion.
    crystalShard(g, Math.floor(w / 2), 22, 4, 5, P.crystalHi, P.waterHi, P.waterLo, P.crystalGlint);

    // Stepped stone & brass base plinth with carved feet.
    bevelRect(g, 2, h - 7, r - 2, 4, P.stoneLo, P.stoneMid, P.mortar);
    for (const fx of [4, r - 10]) {
      g.rect(fx, h - 4, 7, 3, P.goldLo).hline(fx + 1, h - 4, 5, P.goldHi);
    }
  });
}

function silkFloorCushion(classic: () => HTMLCanvasElement, sapphire: boolean): HTMLCanvasElement {
  // 26×16 logical -> 52×32 2×: Embroidered Silk Bazaar Floor Cushion with pleated
  // shading, gold brocade border, central star stitch, and 4 corner tassels.
  const hi = sapphire ? P.sapphireHi : P.magentaHi;
  const mid = sapphire ? P.sapphireMid : P.plumMid;
  const lo = sapphire ? P.sapphireLo : P.plumLo;
  const dk = sapphire ? P.sapphireDk : P.plumDk;
  return sized2x(sapphire ? "beanbag-blue" : "beanbag-pink", classic, (g, w, h) => {
    const cx = w / 2;
    const cy = h / 2 + 1;

    // Corner gold silk tassels poking out at all 4 corners.
    for (const [tx, ty] of [
      [4, 10],
      [w - 8, 10],
      [4, h - 9],
      [w - 8, h - 9],
    ] as const) {
      g.rect(tx, ty, 4, 4, P.goldMid);
      g.set(tx, ty, P.goldHi).set(tx + 3, ty + 3, P.goldLo);
    }

    // Plush puffed silk cushion silhouette.
    g.ellipse(cx, cy + 1, 21, 11, dk);
    g.ellipse(cx, cy, 20.5, 10.2, lo);
    g.ellipse(cx, cy - 1.5, 18.5, 8.2, mid);
    g.ellipse(cx - 2, cy - 3.5, 13, 5, hi);

    // Pleated radial silk folds converging on the central gold button.
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.line(
        Math.round(cx + Math.cos(a) * 4),
        Math.round(cy - 1 + Math.sin(a) * 2),
        Math.round(cx + Math.cos(a) * 16),
        Math.round(cy - 1 + Math.sin(a) * 7),
        i % 2 === 0 ? lo : hi,
      );
    }

    // Gold embroidered central star & button.
    g.ellipse(cx, cy - 1, 6, 3.2, P.goldMid);
    g.ellipse(cx, cy - 1.4, 4, 2, mid);
    g.rect(cx - 2, cy - 2, 4, 2, P.goldHi).set(cx, cy - 1, P.crystalGlint);
  });
}

function guildWingbackFront(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 28×26 logical -> 56×52 2×: Wingback Guild Velvet Armchair (amber-gold & emerald/crimson).
  return sized2x("armchair", classic, (g, w, h) => {
    const r = w - 2;
    // Tall winged backrest in carved oak frame.
    g.rrect(8, 2, r - 14, 30, P.oakMid, 6);
    g.hline(14, 2, r - 26, P.oakHi);
    g.rect(Math.floor(w / 2) - 4, 1, 8, 3, P.goldMid).hline(Math.floor(w / 2) - 3, 1, 6, P.goldHi);
    tuftedVelvet(g, 11, 5, r - 20, 25, P.goldFabricHi, P.goldFabricMid, P.goldFabricLo, P.goldFabricDk);

    // Sculpted side wings & rolled oak-trimmed armrests.
    for (const ax of [2, r - 12]) {
      g.rrect(ax, 14, 12, 28, P.goldFabricMid, 3);
      g.rect(ax + 1, 15, 10, 4, P.goldFabricHi);
      g.vline(ax + 1, 17, 23, P.goldFabricHi);
      g.vline(ax + 10, 17, 23, P.goldFabricDk);
      // Carved oak face plate with gold stud.
      bevelRect(g, ax + 2, 24, 8, 16, P.oakMid, P.oakHi, P.oakDk);
      g.set(ax + 5, 28, P.goldHi).set(ax + 5, 34, P.goldHi);
    }

    // Plush seat cushion & front carved apron.
    bevelRect(g, 12, 28, r - 22, 13, P.goldFabricMid, P.goldFabricHi, P.goldFabricLo);
    g.hline(14, 29, r - 26, P.goldHi);
    bevelRect(g, 8, 41, r - 14, 4, P.mahogMid, P.oakMid, P.mahogDk);
    goldStuds(g, 12, 42, r - 12, 7);

    // Turned carved oak feet.
    g.rect(8, h - 7, 5, 5, P.mahogLo).vline(8, h - 7, 5, P.oakMid);
    g.rect(r - 11, h - 7, 5, 5, P.mahogLo).vline(r - 11, h - 7, 5, P.oakMid);
  });
}

function wingbackSide(classic: () => HTMLCanvasElement, left: boolean): HTMLCanvasElement {
  // 18×20 logical -> 36×40 2×: Wingback Guild Velvet Armchair seen from the side.
  return sized2x(left ? "waiting-armchair-left" : "waiting-armchair", classic, (g, w, h) => {
    const sub = new Grid(w, h);
    // Tall tufted crimson wingback on left (facing right).
    sub.rrect(2, 2, 12, 30, P.oakMid, 3);
    sub.rect(4, 4, 8, 25, P.crimsonMid);
    sub.vline(4, 5, 23, P.crimsonHi);
    sub.vline(11, 5, 23, P.crimsonDk);
    sub.rect(3, 2, 9, 2, P.goldMid);
    // Deep velvet seat cushion.
    bevelRect(sub, 10, 18, 22, 12, P.crimsonMid, P.crimsonHi, P.crimsonLo);
    sub.hline(11, 19, 19, P.crimsonHi);
    // Rolled front armrest facing right.
    sub.rrect(24, 14, 10, 17, P.crimsonLo, 2);
    sub.rect(25, 15, 8, 3, P.crimsonHi);
    bevelRect(sub, 27, 20, 6, 10, P.oakMid, P.oakHi, P.oakDk);
    sub.set(29, 23, P.goldHi).set(29, 27, P.goldHi);
    // Oak base rail & turned legs.
    bevelRect(sub, 2, 30, 32, 4, P.mahogMid, P.oakMid, P.mahogDk);
    goldStuds(sub, 6, 31, 29, 6);
    sub.rect(4, 34, 4, h - 35, P.mahogLo).vline(4, 34, h - 35, P.oakMid);
    sub.rect(28, 34, 4, h - 35, P.mahogLo).vline(28, 34, h - 35, P.oakMid);
    g.stamp(sub, 0, 0, left);
  });
}

// ------------------------------------------------------------------ 2. Apothecary & Tavern (kitchen)

function apothecaryCounter(p: PropPlacement, classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // (bw + 2)×36 logical -> w×72 2×: Marble-topped carved oak tavern & apothecary counter,
  // hammered copper kettle at logical x+34 (2× x=68), stone basin & faucet, and a
  // glowing brick Hearth Oven at the right end (aligned with microwave at logical w-24).
  const bw = p.w ?? 100;
  return sized2x(`kitchen-counter-${bw}`, classic, (g, w, h) => {
    const r = w - 2;
    const topY = 20; // logical y=10

    // Veined cream-sandstone marble slab top (y = 20..34).
    bevelRect(g, 2, topY, r - 2, 14, P.stoneHi, P.linenHi, P.stoneLo);
    // Subtle marble veining.
    for (let x = 8; x < r - 8; x += 18) {
      g.line(x, topY + 3, x + 7, topY + 9, P.stoneMid);
      g.set(x + 3, topY + 6, P.stoneLo);
    }
    g.hline(2, topY + 13, r - 2, P.goldMid);

    // Carved oak & mahogany apothecary front cabinet (y = 34..68).
    woodPlanks(g, 2, topY + 14, r - 2, h - topY - 16, P.oakHi, P.oakMid, P.oakDk, 10);
    // Inset arched cabinet panels & open potion cubby shelf.
    for (let x = 8; x < r - 22; x += 40) {
      const pw = Math.min(34, r - 6 - x);
      if (pw < 18) break;
      if (x === 48 && bw >= 80) {
        // Recessed apothecary potion display cubby!
        bevelRect(g, x, topY + 19, pw, 22, P.mahogDk, P.oakLo, P.mahogDk);
        g.hline(x + 2, topY + 30, pw - 4, P.oakMid);
        potionBottle(g, x + 4, topY + 21, 6, 9, P.potionRubyHi, P.potionRuby, P.potionRubyLo);
        potionBottle(g, x + 13, topY + 21, 6, 9, P.potionEmeraldHi, P.potionEmerald, P.potionEmeraldLo);
        potionBottle(g, x + 22, topY + 21, 6, 9, P.potionSapphireHi, P.potionSapphire, P.potionSapphireLo);
        potionBottle(g, x + 7, topY + 32, 6, 8, P.potionAmberHi, P.potionAmber, P.potionAmberLo);
        potionBottle(g, x + 18, topY + 32, 6, 8, P.arcaneHi, P.arcaneMid, P.arcaneLo);
      } else {
        bevelRect(g, x, topY + 19, pw, 22, P.oakLo, P.oakHi, P.oakDk);
        g.rect(x + 3, topY + 22, pw - 6, 16, P.oakMid);
        g.hline(x + 3, topY + 22, pw - 6, P.oakHi);
        g.rect(x + Math.floor(pw / 2) - 2, topY + 29, 4, 3, P.goldMid).set(x + Math.floor(pw / 2) - 1, topY + 29, P.goldHi);
      }
    }
    // Hammered brass foot rail along the bottom.
    g.hline(4, h - 6, r - 6, P.goldHi);
    g.hline(4, h - 5, r - 6, P.goldLo);

    // Hammered Copper Kettle positioned cleanly around logical x=31..40, y=5..15 -> 2× x=62..80, y=10..30
    // (live kettle indicator glows at logical x+34, y+13 -> 2× x=68, y=26, steam rises above!).
    g.rrect(62, 12, 18, 17, P.copperMid, 5);
    g.rrect(64, 14, 11, 11, P.copperHi, 3);
    g.rect(65, 15, 4, 4, P.emberGlint);
    g.hline(64, 27, 14, P.copperDk);
    // Copper lid knob, arched handle & curved pouring spout.
    g.rect(67, 8, 8, 4, P.copperLo).hline(68, 8, 6, P.copperHi);
    g.rect(70, 6, 2, 2, P.goldHi);
    g.line(63, 14, 65, 9, P.mahogDk).line(78, 14, 76, 9, P.mahogDk);
    g.line(80, 21, 84, 15, P.copperMid).line(80, 20, 83, 15, P.copperHi);

    // Carved stone Apothecary Basin & brass pump faucet (when bw >= 80).
    if (bw >= 80) {
      bevelRect(g, 86, topY + 2, 30, 10, P.stoneLo, P.stoneMid, P.mortar);
      g.rect(88, topY + 4, 26, 6, P.waterLo);
      g.hline(89, topY + 5, 16, P.waterHi);
      // Curved brass pump spout.
      g.rect(99, topY - 9, 4, 12, P.goldMid).vline(99, topY - 9, 12, P.goldHi);
      g.rect(99, topY - 9, 8, 3, P.goldHi).rect(105, topY - 7, 2, 3, P.goldLo);
    }

    // Domed Stone-and-Brick Tavern Hearth Oven at the right end (bw >= 100).
    // Live hearth firelight draws inside the arched firebox at 2× (w - 52, 4, 26, 20)!
    if (bw >= 100) {
      const ox = w - 58;
      const fx = w - 52; // 26px wide arched firebox opening (w - 52 .. w - 27)
      // Curved domed terracotta-brick vault (steps inward along top so it NEVER reads like a microwave!)
      g.rrect(ox, 5, 42, 23, P.terraMid, 4);
      g.rrect(ox + 3, 2, 36, 10, P.terraMid, 4);
      g.rrect(ox + 7, 1, 28, 5, P.terraHi, 2);
      // Warm brick courses across the dome
      for (let by = 6; by < 25; by += 5) {
        g.hline(ox + 2, by, 38, P.terraDk);
        for (let bx = ox + 4 + ((by / 5) % 2) * 5; bx < ox + 38; bx += 10) {
          g.vline(bx, by - 4, 4, P.terraLo);
        }
      }

      // Alternating sandstone & terracotta arch voussoirs curving over the firebox!
      for (let i = 0; i < 10; i++) {
        const vx = fx - 3 + i * 3;
        const archDip = i === 0 || i === 9 ? 5 : i === 1 || i === 8 ? 3 : i === 2 || i === 7 ? 2 : 1;
        const col = i % 2 === 0 ? P.stoneHi : P.terraHi;
        const lo = i % 2 === 0 ? P.stoneLo : P.terraLo;
        g.rect(vx, 1 + archDip, 3, 4, col);
        g.hline(vx, 4 + archDip, 3, lo);
      }
      // Stone arch jambs flanking left & right of firebox
      bevelRect(g, fx - 3, 7, 4, 18, P.stoneMid, P.stoneHi, P.stoneDk);
      bevelRect(g, fx + 25, 7, 4, 18, P.stoneMid, P.stoneHi, P.stoneDk);

      // Deep arched firebox chamber (aligned cleanly to 2× (w - 52, 4, 26, 20))
      g.rect(fx + 3, 4, 20, 2, P.indigoDeep);
      g.rect(fx + 1, 6, 24, 18, P.indigoDeep);
      // Warm smoldering hearth embers along the brick oven floor
      g.rect(fx + 2, 20, 22, 4, P.emberDk);
      g.rect(fx + 4, 21, 18, 2, P.emberLo);
      g.rect(fx + 7, 21, 10, 1, P.emberMid);
      g.set(fx + 11, 21, P.emberHi);
      // Dark wrought-iron hearth grate door bars & brass latch ring
      g.hline(fx + 3, 8, 20, P.slateDk);
      g.hline(fx + 2, 16, 22, P.slateDk);
      for (const gx of [fx + 6, fx + 13, fx + 20]) {
        g.vline(gx, 6, 17, P.magitekLo);
        g.set(gx, 8, P.silverLo);
      }
      g.rect(fx + 22, 14, 3, 3, P.goldMid).set(fx + 23, 14, P.goldHi);

      // Projecting dressed sandstone hearth sill below firebox
      bevelRect(g, ox - 1, 24, 44, 4, P.stoneHi, P.linenHi, P.stoneDk);

      // Tiny hammered-copper chimney flue & conical cap + firewood nook on the right cheek!
      const cx = w - 21;
      g.rect(cx + 2, 3, 6, 10, P.copperMid);
      g.vline(cx + 2, 3, 10, P.copperHi);
      g.vline(cx + 7, 3, 10, P.copperDk);
      // Conical copper chimney cap
      g.hline(cx, 3, 10, P.copperLo);
      g.hline(cx + 1, 2, 8, P.copperHi);
      g.hline(cx + 3, 1, 4, P.emberGlint);
      // Mini arched hearth firewood log cubby nestled beside the oven
      bevelRect(g, cx, 14, 10, 11, P.stoneLo, P.stoneHi, P.mortar);
      g.rect(cx + 2, 16, 6, 8, P.mahogDk);
      g.rect(cx + 2, 20, 3, 3, P.oakMid).set(cx + 3, 21, P.oakHi);
      g.rect(cx + 5, 20, 3, 3, P.oakLo).set(cx + 6, 21, P.oakHi);
      g.rect(cx + 3, 17, 4, 3, P.oakMid).set(cx + 4, 18, P.oakHi);
    }

    // Spiced tea tankard & glowing tonic vial on the counter.
    const mugX = bw >= 80 ? 122 : 44;
    if (mugX + 10 < (bw >= 100 ? w - 58 : r - 6)) {
      goblet(g, mugX, topY - 5);
      potionBottle(g, mugX + 9, topY - 7, 6, 9, P.potionEmeraldHi, P.potionEmerald, P.potionEmeraldLo);
    }
  });
}

function alembicBrewer(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 26×30 logical -> 52×60 2×: Copper Alchemist Alembic Brewer.
  // Live indicator at logical (10..15, 10) -> 2× (20..31, 20..21).
  // Live brew stream at logical (9, 18..20) & froth (8..10, 20) -> 2× (18..19, 36..41) & (16..21, 40..41).
  return sized2x("espresso", classic, (g, w, h) => {
    const r = w - 2;
    // Bubbling glass alembic globe & warming chalice on top (y = 1..11).
    g.ellipse(16, 6, 6, 5, P.crystalMid);
    g.ellipse(15, 5, 4, 3, P.crystalHi);
    g.set(13, 4, P.crystalGlint);
    g.rect(14, 9, 4, 3, P.goldMid);
    // Secondary warming herb flask on right.
    potionBottle(g, 31, 2, 7, 10, P.potionAmberHi, P.potionAmber, P.potionAmberLo);

    // Hammered copper boiler dome & coiled brass alembic pipes.
    bevelRect(g, 6, 11, r - 10, 6, P.copperMid, P.copperHi, P.copperDk);
    g.hline(8, 12, r - 14, P.emberHi);
    // Main riveted copper & dark-iron alchemical chassis (y = 16..46).
    bevelRect(g, 4, 16, r - 6, 30, P.copperMid, P.copperHi, P.copperDk);
    g.vline(6, 17, 28, P.emberHi);
    g.vline(r - 4, 17, 28, P.copperDk);

    // Coiled copper steam pipe hugging the right flank.
    g.rect(r - 3, 18, 3, 20, P.goldMid);
    g.vline(r - 3, 18, 20, P.goldHi);
    for (let cy = 20; cy < 36; cy += 4) g.hline(r - 3, cy, 3, P.copperDk);

    // Brass pressure dials & dark runic gauge bar at 2× (18..34, 18..24) (contains live x=20..31, y=20..21!).
    g.ellipse(11, 21, 4, 4, P.goldMid);
    g.ellipse(11, 21, 2.5, 2.5, P.parchHi);
    g.line(11, 21, 13, 19, P.crimsonMid);
    bevelRect(g, 18, 18, 16, 6, P.indigoDeep, P.goldLo, P.goldHi);
    g.ellipse(41, 21, 4, 4, P.goldMid);
    g.ellipse(41, 21, 2.5, 2.5, P.parchHi);
    g.line(41, 21, 39, 19, P.sapphireMid);

    // Twin brass extraction spouts aligned directly above 2× x=18..19 and x=32..33.
    for (const sx of [14, 30]) {
      bevelRect(g, sx, 26, 9, 5, P.goldMid, P.goldHi, P.goldDk);
      g.rect(sx + 3, 31, 3, 3, P.copperDk);
      g.rect(sx - 3, 28, 4, 2, P.mahogDk);
    }

    // Recessed dark stone brew alcove (y = 32..45) with waiting ceramic chalice at x=14..23, y=39..45!
    g.rect(10, 32, r - 18, 13, P.indigoNight);
    g.hline(10, 32, r - 18, P.indigoDeep);
    // Waiting porcelain-and-gold chalice directly beneath the live pouring stream at x=18..19!
    g.rect(15, 39, 8, 6, P.linenHi);
    g.vline(22, 39, 6, P.linenLo);
    g.hline(15, 42, 8, P.goldMid);
    g.rect(23, 40, 2, 3, P.linenMid);

    // Hammered brass drip grate & carved oak base plinth.
    bevelRect(g, 6, 45, r - 10, 4, P.goldLo, P.goldHi, P.goldDk);
    for (let gx = 9; gx < r - 7; gx += 4) g.vline(gx, 46, 2, P.indigoDeep);
    bevelRect(g, 3, 49, r - 4, h - 51, P.mahogMid, P.oakHi, P.mahogDk);
  });
}

function frostLarder(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 20×34 logical -> 40×68 2×: Carved Dark-Oak & Hammered-Iron Frost-Crystal
  // Provision Larder with arched timber panels, recessed sapphire frost-crystal
  // medallion lock, and carved corner pilasters (ZERO office fridge handle or sticky notes!).
  return sized2x("fridge", classic, (g, w, h) => {
    const r = w - 2;
    const cx = Math.floor(w / 2);

    // Carved dark-oak & mahogany larder cupboard body
    woodPlanks(g, 3, 6, r - 4, h - 10, P.oakMid, P.oakLo, P.oakDk, 7, false);

    // Carved overhanging oak crown cornice with hammered-iron trim (y = 2..8)
    bevelRect(g, 1, 2, r, 5, P.mahogMid, P.oakHi, P.mahogDk);
    g.hline(2, 6, r - 2, P.slateMid);
    g.hline(4, 2, r - 6, P.goldMid);

    // Carved corner pilasters on left & right flanks with iron corner clasps
    for (const px of [2, r - 5]) {
      bevelRect(g, px, 7, 5, h - 13, P.mahogMid, P.oakHi, P.mahogDk);
      g.vline(px + 2, 9, h - 17, P.oakDk);
      // Hammered-iron corner clasps top & bottom
      g.rect(px, 8, 5, 3, P.slateMid).hline(px, 8, 4, P.silverHi);
      g.rect(px, h - 10, 5, 3, P.slateMid).hline(px, h - 10, 4, P.silverHi);
    }

    // Upper & lower arched carved timber door panels (with subtle frosty cyan rime!)
    const drawArchedPanel = (py: number, ph: number) => {
      g.rrect(8, py, w - 16, ph, P.oakDk, 4);
      g.rrect(10, py + 2, w - 20, ph - 4, P.oakLo, 3);
      g.rrect(12, py + 4, w - 24, ph - 8, P.oakMid, 2);
      g.hline(14, py + 2, w - 28, P.oakHi);
      // Subtle frost crystal mist gleaming inside the carved arch seam
      g.hline(14, py + 4, w - 28, P.crystalHi);
      g.set(12, py + 6, P.crystalMid).set(w - 13, py + 6, P.crystalMid);
    };
    drawArchedPanel(10, 21);
    drawArchedPanel(42, 16);

    // Hammered-iron decorative hinge straps along the left door edge
    for (const hy of [15, 48]) {
      g.rect(5, hy, 9, 3, P.slateMid);
      g.hline(5, hy, 8, P.silverHi);
      g.hline(5, hy + 2, 9, P.slateDk);
      g.set(7, hy + 1, P.crystalGlint).set(12, hy + 1, P.silverHi);
    }

    // Centered recessed Sapphire Frost-Crystal Medallion Lock at waist (cx = 20, cy = 36)
    bevelRect(g, 8, 33, w - 16, 7, P.slateMid, P.silverHi, P.slateDk);
    g.rrect(cx - 6, 31, 12, 11, P.slateDk, 2);
    g.rrect(cx - 5, 32, 10, 9, P.silverMid, 2);
    g.rrect(cx - 4, 33, 8, 7, P.indigoDeep, 1);
    crystalShard(g, cx, 36, 3, 4, P.crystalHi, P.potionSapphire, P.sapphireLo, P.crystalGlint);
    // Flanking iron rivets
    g.set(10, 36, P.silverHi).set(w - 11, 36, P.silverHi);

    // Stepped carved plinth base & iron-shod corner feet
    bevelRect(g, 2, h - 7, r - 2, 4, P.mahogMid, P.oakMid, P.mahogDk);
    g.rect(4, h - 4, 6, 3, P.slateDk).hline(5, h - 4, 4, P.silverMid);
    g.rect(r - 8, h - 4, 6, 3, P.slateDk).hline(r - 7, h - 4, 4, P.silverMid);
  });
}

function elixirAutomaton(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 24×44 logical -> 48×88 2×: Gilded Apothecary Elixir & Curio Showcase with
  // scalloped brass canopy header, arched wood mullions over glowing faceted
  // potion bottles, and ornate claw feet (ZERO vending keypad or coin strip!).
  return sized2x("vending", classic, (g, w, h) => {
    const r = w - 2;
    const cx = Math.floor(w / 2);

    // Carved walnut & mahogany apothecary showcase body
    bevelRect(g, 3, 10, r - 4, h - 18, P.mahogMid, P.mahogHi, P.mahogDk);

    // Scalloped hammered-brass & crimson-velvet canopy header (y = 1..11)
    g.rrect(2, 2, r - 2, 7, P.goldMid, 2);
    g.hline(4, 2, r - 6, P.goldHi);
    g.rect(5, 4, r - 8, 4, P.crimsonMid);
    g.hline(6, 4, r - 10, P.crimsonHi);
    // Hanging scalloped brass-and-crimson valance tabs along y = 8..11
    for (let sx = 4; sx < r - 4; sx += 6) {
      g.rect(sx, 8, 5, 3, P.goldMid);
      g.rect(sx + 1, 8, 3, 2, P.crimsonLo);
      g.hline(sx + 1, 10, 3, P.goldHi);
    }
    // Corner brass crown finials & central faceted crystal crest
    g.rect(2, 1, 3, 3, P.goldHi).rect(r - 3, 1, 3, 3, P.goldHi);
    crystalShard(g, cx, 5, 3, 4, P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);

    // Full-width recessed velvet-backed arched curio vitrine (x = 6..41, y = 12..66)
    g.rect(6, 12, w - 12, 54, P.indigoDeep);
    g.hline(6, 12, w - 12, P.goldMid);
    g.vline(6, 12, 54, P.goldMid);
    g.vline(w - 7, 12, 54, P.goldLo);

    // Four brass-trimmed oak shelves brimming with glowing faceted apothecary flasks!
    const flasks: readonly [string, string, string][] = [
      [P.potionRubyHi, P.potionRuby, P.potionRubyLo],
      [P.potionEmeraldHi, P.potionEmerald, P.potionEmeraldLo],
      [P.potionSapphireHi, P.potionSapphire, P.potionSapphireLo],
      [P.potionAmberHi, P.potionAmber, P.potionAmberLo],
      [P.arcaneHi, P.arcaneMid, P.arcaneLo],
      [P.crystalHi, P.crystalMid, P.crystalLo],
    ];
    for (let row = 0; row < 4; row++) {
      const sy = 14 + row * 13;
      for (let col = 0; col < 4; col++) {
        const [hi, mid, lo] = flasks[(row * 4 + col) % flasks.length]!;
        potionBottle(g, 8 + col * 8, sy, 6, 9, hi, mid, lo);
      }
      // Brass-rimmed oak display shelf
      g.rect(6, sy + 10, w - 12, 2, P.oakLo);
      g.hline(6, sy + 10, w - 12, P.goldHi);
    }

    // Arched carved wood & gilded mullions framing 3 tall apothecary glass bays
    for (const mx of [18, 29]) {
      g.vline(mx, 12, 54, P.oakMid);
      g.vline(mx + 1, 12, 54, P.goldLo);
    }
    // Arched carved wood spandrels crowning each of the 3 bays at top (y = 12..16)
    for (const [bx0, bw] of [
      [6, 12],
      [19, 10],
      [30, 12],
    ] as const) {
      g.rect(bx0, 12, 2, 3, P.oakMid).rect(bx0 + bw - 2, 12, 2, 3, P.oakMid);
      g.set(bx0 + 2, 12, P.goldHi).set(bx0 + bw - 3, 12, P.goldHi);
    }
    // Delicate diagonal crystal glass glint
    for (let i = 0; i < 10; i++) {
      g.set(9 + i * 2, 15 + i * 3, P.crystalGlint);
    }

    // Carved lower apothecary cabinet (y = 67..81): spice drawers flanking velvet retrieval alcove
    bevelRect(g, 4, 67, r - 6, 14, P.oakMid, P.oakHi, P.oakDk);
    for (const dx of [6, w - 14]) {
      bevelRect(g, dx, 70, 8, 9, P.mahogMid, P.oakHi, P.mahogDk);
      g.rect(dx + 3, 74, 2, 2, P.goldHi);
    }
    // Central arched gilded elixir retrieval bay (aligned with dropping potion!)
    g.rrect(16, 69, 16, 11, P.goldMid, 2);
    g.rrect(18, 71, 12, 8, P.indigoDeep, 1);
    g.hline(19, 78, 10, P.crimsonLo);
    g.hline(18, 69, 12, P.goldHi);

    // Ornate carved lion-claw feet & scalloped open apron arch at bottom (y = 81..86)
    g.hline(6, 81, w - 12, P.goldLo);
    g.rect(4, 81, 9, 5, P.mahogLo).hline(5, 81, 7, P.goldHi).rect(3, 84, 10, 2, P.goldMid);
    g.rect(w - 13, 81, 9, 5, P.mahogLo)
      .hline(w - 12, 81, 7, P.goldHi)
      .rect(w - 13, 84, 10, 2, P.goldMid);
  });
}

function barterIsland(p: PropPlacement, classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // (bw + 2)×26 logical -> w×52 2×: Carved oak tasting & barter counter with
  // woven cloth runner, golden bread loaf, wax-rinded cheese wheel, and potion vials.
  const bw = p.w ?? 72;
  return sized2x(`kitchen-island-${bw}`, classic, (g, w, h) => {
    const r = w - 2;
    // Carved guild-oak top plank surface (y = 2..26).
    woodPlanks(g, 2, 2, r - 2, 24, P.oakHi, P.oakMid, P.oakLo, 6);

    // Embroidered cream & crimson cloth runner across center.
    const rx = Math.floor(w / 2) - 18;
    g.rect(rx, 2, 36, 26, P.linenMid);
    g.vline(rx, 2, 26, P.crimsonMid).vline(rx + 35, 2, 26, P.crimsonLo);
    g.vline(rx + 2, 2, 26, P.goldMid).vline(rx + 33, 2, 26, P.goldLo);
    g.rect(rx + 3, 3, 30, 3, P.linenHi);

    // Carved stone/oak paneled counter front (y = 26..48).
    bevelRect(g, 2, 26, r - 2, h - 28, P.mahogMid, P.oakHi, P.mahogDk);
    for (let x = 8; x < r - 14; x += 26) {
      const pw = Math.min(20, r - 6 - x);
      if (pw < 10) break;
      bevelRect(g, x, 31, pw, 12, P.mahogLo, P.mahogHi, P.mahogDk);
      g.set(x + Math.floor(pw / 2), 36, P.goldHi);
    }
    // Draped runner overhang on the front.
    g.rect(rx, 26, 36, 10, P.linenLo);
    g.rect(rx + 2, 26, 32, 7, P.linenMid);
    g.hline(rx + 2, 35, 32, P.goldMid);

    // Tasting goods on the counter top:
    // Left: crusty artisan bread loaf & wooden trencher.
    g.rrect(8, 7, 22, 13, P.oakLo, 2);
    g.rrect(10, 8, 17, 10, P.goldFabricMid, 4);
    g.rect(12, 9, 12, 3, P.goldFabricHi);
    for (const sx of [14, 19, 23]) g.line(sx, 9, sx - 2, 13, P.terraLo);

    // Center: glowing ruby & emerald tasting potion vials + brass goblets!
    potionBottle(g, rx + 5, 5, 6, 10, P.potionRubyHi, P.potionRuby, P.potionRubyLo);
    potionBottle(g, rx + 13, 6, 6, 10, P.potionEmeraldHi, P.potionEmerald, P.potionEmeraldLo);
    goblet(g, rx + 23, 8);

    // Right: wax-rinded golden cheese wheel (with a wedge cut!) & herbal fruit bowl.
    const cx = r - 24;
    if (cx > rx + 36) {
      g.ellipse(cx, 13, 10, 6, P.goldFabricLo);
      g.ellipse(cx, 11, 10, 5.5, P.goldFabricHi);
      g.rect(cx, 11, 9, 3, P.emberMid); // cut wedge face
      g.set(cx - 4, 10, P.emberGlint);
    }
  });
}

function tavernBarstool(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 12×10 logical -> 24×20 2×: Turned oak tavern barstool with crimson velvet cushion & brass footrest ring.
  return sized2x("stool", classic, (g, w, h) => {
    const cx = Math.floor(w / 2);
    // Plush crimson velvet cushion seat.
    g.ellipse(cx, 5, 9, 4, P.crimsonLo);
    g.ellipse(cx, 4, 8.5, 3.2, P.crimsonMid);
    g.ellipse(cx - 1, 3, 5.5, 1.8, P.crimsonHi);
    // Gold brass nailheads around rim.
    for (let x = 5; x <= w - 6; x += 4) g.set(x, 6, P.goldHi);
    // Turned oak legs.
    g.rect(5, 9, 3, h - 10, P.oakLo).vline(5, 9, h - 10, P.oakHi);
    g.rect(w - 8, 9, 3, h - 10, P.oakLo).vline(w - 6, 9, h - 10, P.oakDk);
    g.rect(cx - 1, 9, 2, h - 11, P.oakMid);
    // Gleaming brass footrest ring.
    g.hline(5, 14, w - 10, P.goldMid);
    g.hline(6, 13, w - 12, P.goldHi);
  });
}

function aleKegCooler(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 17×36 logical -> 34×72 2×: Banded Oak Ale & Springwater Keg on a timber
  // trestle stand with hammered iron hoops, brass tap, and stacked pewter tankards.
  return sized2x("cooler", classic, (g, w, h) => {
    const cx = Math.floor(w / 2);
    // Stacked pewter tankards resting on top of the keg (y = 2..14).
    bevelRect(g, cx - 8, 4, 7, 10, P.silverMid, P.silverHi, P.silverDk);
    g.rect(cx - 1, 6, 2, 5, P.silverLo);
    bevelRect(g, cx + 2, 5, 7, 9, P.silverMid, P.silverHi, P.silverDk);
    g.rect(cx + 9, 7, 2, 4, P.silverLo);

    // Rounded banded oak barrel (y = 14..48).
    g.rrect(4, 14, w - 8, 34, P.oakMid, 6);
    g.rect(6, 15, w - 12, 3, P.oakHi);
    // Vertical barrel staves with cylindrical top-left lighting.
    for (let sx = 7; sx < w - 6; sx += 4) {
      const col = sx < cx - 3 ? P.oakHi : sx > cx + 4 ? P.oakDk : P.oakLo;
      g.vline(sx, 16, 30, col);
    }
    // Hammered iron barrel hoops with specular rivets.
    for (const hy of [19, 31, 42]) {
      bevelRect(g, 3, hy, w - 6, 4, P.slateMid, P.silverHi, P.slateDk);
      for (let rx = 6; rx < w - 6; rx += 6) g.set(rx, hy + 1, P.silverHi);
    }

    // Gleaming brass tap & tiny glowing water/ale droplet at center front!
    bevelRect(g, cx - 3, 35, 6, 5, P.goldMid, P.goldHi, P.goldDk);
    g.rect(cx - 1, 40, 2, 4, P.goldLo);
    g.set(cx, 45, P.waterHi);

    // Timber trestle stand below the keg (y = 48..70).
    bevelRect(g, 3, 48, w - 6, 5, P.mahogMid, P.oakHi, P.mahogDk);
    for (const lx of [5, w - 10]) {
      bevelRect(g, lx, 53, 5, h - 55, P.mahogMid, P.oakMid, P.mahogDk);
    }
    // Cross-stretcher shelf holding a waiting mug.
    bevelRect(g, 8, 61, w - 16, 3, P.mahogLo, P.oakMid, P.mahogDk);
    g.rect(cx - 3, 55, 6, 6, P.silverMid).vline(cx - 3, 55, 6, P.silverHi);
  });
}

// ------------------------------------------------------------------ 3. War-Table Cartographer Pavilion (meeting)

function guildQuestBoard(p: PropPlacement, classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // (bw + 2)×46 logical -> w×92 2×: Grand Guild Quest & Strategy Board.
  // Live strokes clip strictly to logical (3..bw-1, 3..33) -> 2× (6..w-7, 6..66).
  const bw = p.w ?? 80;
  return sized2x(`whiteboard-${bw}`, classic, (g, w, h) => {
    const r = w - 2;
    // Carved timber easel frame (y = 2..70).
    bevelRect(g, 2, 2, r - 2, 68, P.oakMid, P.oakHi, P.oakDk);
    // Gilded inner molding right around the parchment field.
    g.rect(5, 5, r - 8, 62, P.goldMid);
    g.hline(5, 5, r - 8, P.goldHi);
    g.hline(5, 66, r - 8, P.goldLo);

    // Clean warm sunlit parchment field across exact 2× (6, 6, w - 12, 60) so live ink reads crisply!
    g.rect(6, 6, w - 12, 60, P.parchHi);
    // Subtle aged parchment vignette strictly along the outer 2px border.
    g.hline(6, 6, w - 12, P.parchMid);
    g.hline(6, 65, w - 12, P.parchMid);
    g.vline(6, 6, 60, P.parchMid);
    g.vline(w - 7, 6, 60, P.parchMid);

    // Gilded guild crest medallion crowning the top frame center & brass corner mounts.
    const cx = Math.floor(w / 2);
    bevelRect(g, cx - 10, 1, 20, 5, P.goldMid, P.goldHi, P.goldDk);
    g.rect(cx - 2, 2, 4, 3, P.crimsonMid).set(cx - 1, 2, P.crimsonHi);
    for (const [bx, by] of [
      [2, 2],
      [r - 5, 2],
      [2, 65],
      [r - 5, 65],
    ] as const) {
      g.rect(bx, by, 5, 5, P.goldMid).set(bx, by, P.goldHi);
    }

    // Carved oak & brass ledger tray (y = 70..75) with ink pots, wax seals & feathered quill.
    bevelRect(g, 1, 70, r, 5, P.mahogMid, P.oakHi, P.mahogDk);
    g.rect(16, 67, 8, 3, P.crimsonMid).set(18, 67, P.crimsonHi);
    g.rect(30, 67, 8, 3, P.sapphireMid).set(32, 67, P.sapphireHi);
    g.rect(44, 67, 8, 3, P.emeraldMid).set(46, 67, P.emeraldHi);
    g.rect(r - 22, 66, 12, 4, P.parchHi).set(r - 16, 67, P.crimsonMid);

    // Sturdy carved oak trestle legs & lower stretcher (y = 75..90).
    for (const lx of [7, r - 12]) {
      bevelRect(g, lx, 75, 6, h - 77, P.mahogMid, P.oakMid, P.mahogDk);
      g.rect(lx - 1, h - 4, 8, 2, P.goldLo);
    }
    bevelRect(g, 13, h - 10, r - 24, 3, P.mahogLo, P.oakMid, P.mahogDk);
  });
}

function cartographerTable(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 68×30 logical -> 136×60 2×: Carved Mahogany Cartographer Strategy Table
  // with unrolled realm map, brass compass divider, and glowing crystal campaign markers.
  return sized2x("meeting-table", classic, (g, w, h) => {
    const r = w - 2;
    // Heavy mahogany tabletop (y = 2..40).
    woodPlanks(g, 2, 2, r - 2, 38, P.mahogHi, P.mahogMid, P.mahogLo, 8);
    // Gold inlay border around perimeter.
    g.hline(5, 5, r - 8, P.goldMid);
    g.hline(5, 36, r - 8, P.goldLo);
    g.vline(5, 5, 32, P.goldMid);
    g.vline(r - 4, 5, 32, P.goldLo);

    // Large unrolled illuminated realm map pinned across the center!
    const mx = 22;
    const mw = w - 44;
    bevelRect(g, mx, 8, mw, 26, P.parchHi, P.linenHi, P.parchLo);
    // Stylized coastline, azure sea bay, emerald forest & golden compass rose.
    g.rect(mx + 4, 11, 24, 19, P.waterMid);
    g.rect(mx + 6, 13, 18, 13, P.waterHi);
    g.rrect(mx + 22, 11, mw - 28, 20, P.parchMid, 3);
    g.rect(mx + 30, 14, 16, 8, P.mossHi);
    g.rect(mx + 50, 17, 14, 9, P.mossMid);
    // Red trade route dotted line.
    for (let x = mx + 24; x < mx + mw - 12; x += 5) {
      g.rect(x, 22 - Math.round(Math.sin(x * 0.1) * 3), 2, 1, P.crimsonMid);
    }
    // Tiny glowing crystal campaign markers on the map!
    crystalShard(g, mx + 36, 16, 2, 3, P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);
    crystalShard(g, mx + 60, 20, 2, 3, P.arcaneHi, P.arcaneMid, P.arcaneLo, P.arcaneGlint);

    // Brass compass divider on the left edge & chalice/quill pot on the right.
    g.line(12, 12, 8, 24, P.goldHi).line(12, 12, 16, 24, P.goldMid);
    g.ellipse(12, 12, 2, 2, P.goldHi);
    goblet(g, r - 15, 13);
    scrollTube(g, r - 17, 24, 11, false);

    // Thick carved apron & lion-claw plinth legs (y = 40..58).
    bevelRect(g, 2, 40, r - 2, 7, P.mahogLo, P.mahogHi, P.mahogDk);
    goldStuds(g, 8, 43, r - 8, 14);
    for (const lx of [6, r - 14]) {
      bevelRect(g, lx, 47, 9, h - 49, P.mahogMid, P.mahogHi, P.mahogDk);
      g.rect(lx - 1, h - 4, 11, 2, P.goldMid);
    }
  });
}

function guildOakChair(classic: () => HTMLCanvasElement, back: boolean, key: string, royal = false): HTMLCanvasElement {
  // 16×32 logical -> 32×64 2×: Carved High-Back Guild Oak Chair with studded velvet cushion.
  // Matches WOODEN_CHAIR_FRONT (bbox y=9..31 -> 2× y=18..62) and WOODEN_CHAIR_BACK (bbox y=15..31 -> 2× y=30..62).
  const hi = royal ? P.crimsonHi : P.sapphireHi;
  const mid = royal ? P.crimsonMid : P.sapphireMid;
  const lo = royal ? P.crimsonLo : P.sapphireLo;
  const dk = royal ? P.crimsonDk : P.sapphireDk;
  return sized2x(key, classic, (g, w, h) => {
    if (!back) {
      // Front view: tall carved crest backrest y=18..38, velvet cushion y=38..50, legs y=50..62.
      bevelRect(g, 5, 18, w - 10, 20, P.oakMid, P.oakHi, P.oakDk);
      g.rect(9, 16, w - 18, 3, P.oakHi).rect(13, 17, 6, 2, P.goldMid);
      // Studded velvet back inset.
      bevelRect(g, 8, 21, w - 16, 14, mid, hi, dk);
      g.set(16, 27, P.goldHi);
      // Cushion seat.
      bevelRect(g, 4, 38, w - 8, 12, P.oakMid, P.oakHi, P.oakLo);
      bevelRect(g, 6, 39, w - 12, 8, mid, hi, lo);
      // Front apron & turned legs.
      bevelRect(g, 4, 49, w - 8, 4, P.mahogMid, P.oakMid, P.mahogDk);
      for (const lx of [5, w - 9]) {
        bevelRect(g, lx, 53, 4, h - 55, P.mahogMid, P.oakHi, P.mahogDk);
      }
      g.hline(9, 57, w - 18, P.mahogLo);
    } else {
      // Back view: tall carved backrest y=30..53, turned legs y=53..62.
      bevelRect(g, 5, 30, w - 10, 23, P.oakMid, P.oakHi, P.oakDk);
      g.rect(9, 28, w - 18, 3, P.oakHi).rect(13, 29, 6, 2, P.goldMid);
      bevelRect(g, 8, 33, w - 16, 16, mid, hi, dk);
      goldStuds(g, 9, 34, w - 10, 6);
      goldStuds(g, 9, 47, w - 10, 6);
      g.rect(4, 52, w - 8, 3, P.mahogDk);
      for (const lx of [5, w - 9]) {
        bevelRect(g, lx, 55, 4, h - 57, P.mahogMid, P.oakHi, P.mahogDk);
      }
    }
  });
}

function scrollBasket(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 18×28 logical -> 36×56 2×: Brass-Banded Scroll & Blueprint Basket stuffed with
  // wax-sealed parchment rolls and glowing cyan crystal scroll-rods.
  return sized2x("plan-rolls", classic, (g, w, h) => {
    // Protruding scrolls & cyan aether chart-rods (y = 2..32).
    scrollTube(g, 6, 3, 28, true, P.parchHi);
    scrollTube(g, 13, 7, 24, true, P.crystalHi);
    scrollTube(g, 20, 2, 29, true, P.parchMid);
    scrollTube(g, 26, 9, 22, true, P.arcaneHi);
    // Glowing cyan crystal rod tip peeking out.
    crystalShard(g, 15, 6, 2, 3, P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);

    // Woven wicker & brass-banded basket body (y = 28..54).
    bevelRect(g, 4, 28, w - 8, h - 30, P.oakMid, P.oakHi, P.oakDk);
    // Woven horizontal wicker ribs.
    for (let y = 32; y < h - 5; y += 5) {
      g.hline(5, y, w - 10, P.oakLo);
      for (let x = 6 + ((y / 5) % 2) * 3; x < w - 6; x += 6) {
        g.rect(x, y - 3, 3, 2, P.oakHi);
      }
    }
    // Hammered brass rim & bottom band.
    bevelRect(g, 3, 27, w - 6, 4, P.goldMid, P.goldHi, P.goldDk);
    bevelRect(g, 4, h - 6, w - 8, 4, P.goldLo, P.goldMid, P.goldDk);
  });
}

function ornatePartitionFront(p: PropPlacement, L: Layout, classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // w×11 logical -> 2*w×22 2×: Ornate front partition matching room.walls:
  // "wood" -> carved guild mahogany balustrade with doorway gap;
  // "glass" -> carved magitek-silver crystal lattice rail with archway gap.
  const room = L.rooms.find((r) => r.walls && r.rect.x === p.x && r.rect.w === p.w && r.rect.y + r.rect.h - 10 === p.y);
  const gap = room?.doorSide === "bottom" && room.doorX !== undefined ? room.doorX - room.rect.x : -1;
  const wood = room?.walls === "wood";
  const bw = p.w ?? 100;
  const gap0 = gap >= 0 ? (gap - 9) * RES : -1;
  const gap1 = gap >= 0 ? (gap + 9) * RES : -1;

  return sized2x(
    `glass-front-${bw}-${gap}-${wood ? 1 : 0}`,
    classic,
    (g, w, h) => {
      const inGap = (x: number) => gap >= 0 && x >= gap0 && x < gap1;

      if (wood) {
        // Carved Guildmaster mahogany & gold balustrade rail.
        for (let x = 0; x < w; x++) {
          if (inGap(x)) continue;
          g.set(x, 0, OUTLINE);
          g.set(x, 1, P.oakHi);
          g.set(x, 2, P.mahogHi);
          g.set(x, 3, P.mahogMid);
          g.set(x, 4, P.goldMid);
          for (let y = 5; y < 17; y++) {
            g.set(x, y, x % 8 < 4 ? P.mahogLo : "#33162288");
          }
          g.set(x, 17, P.goldLo);
          g.set(x, 18, P.mahogMid);
          g.set(x, 19, P.mahogDk);
          g.set(x, 20, P.mahogDk);
          g.set(x, 21, OUTLINE);
        }
        // Turned balusters & gilded newel posts.
        for (let x = 8; x < w - 4; x += 24) {
          if (inGap(x) || inGap(x + 3)) continue;
          bevelRect(g, x, 1, 4, h - 2, P.mahogMid, P.oakHi, P.mahogDk);
          g.rect(x + 1, 2, 2, 2, P.goldHi);
        }
        // Finial posts framing the doorway opening.
        if (gap >= 0) {
          for (const px of [gap0 - 4, gap1]) {
            if (px < 0 || px + 4 > w) continue;
            bevelRect(g, px, 0, 4, h - 1, P.goldMid, P.goldHi, P.goldDk);
            g.rect(px + 1, 1, 2, 2, P.crimsonHi);
          }
        }
      } else {
        // Carved Timber-and-Crystal Gothic Bazaar Archway Rail with leaded diamond
        // crystal panes and gilded posts (exact doorway gap alignment preserved!).
        for (let x = 0; x < w; x++) {
          if (inGap(x)) continue;
          // Carved oak & hammered-gold crest top rail (y = 0..4)
          g.set(x, 0, OUTLINE);
          g.set(x, 1, P.oakHi);
          g.set(x, 2, P.oakMid);
          g.set(x, 3, P.goldMid);
          g.set(x, 4, P.oakDk);
          // Translucent leaded diamond crystal panes (y = 5..16)
          for (let y = 5; y <= 16; y++) {
            const diagA = (x + y) % 8 === 0;
            const diagB = (x - y + 64) % 8 === 0;
            if (diagA || diagB) {
              g.set(x, y, y < 9 ? P.goldHi : P.goldMid);
            } else {
              const sparkle = (x + y) % 8 === 2 && y === 7;
              g.set(x, y, sparkle ? "#e8ffffcc" : y < 10 ? "#9ceeff88" : "#56bce868");
            }
          }
          // Carved timber-and-gold base sill (y = 17..21)
          g.set(x, 17, P.goldLo);
          g.set(x, 18, P.oakHi);
          g.set(x, 19, P.oakMid);
          g.set(x, 20, P.oakDk);
          g.set(x, 21, OUTLINE);
        }

        // Gilded gothic timber posts & pointed tracery spandrels every 28px
        for (let x = 10; x < w - 6; x += 28) {
          if (inGap(x) || inGap(x + 3)) continue;
          bevelRect(g, x, 1, 4, h - 2, P.oakMid, P.oakHi, P.oakDk);
          g.rect(x + 1, 2, 2, 2, P.goldHi);
          g.rect(x + 1, 8, 2, 4, P.crystalHi).set(x + 1, 8, P.crystalGlint);
          g.hline(x, 17, 4, P.goldMid);
          // Miniature pointed gothic arch spandrels hugging left & right of each post
          if (x - 2 >= 0 && !inGap(x - 2)) g.rect(x - 2, 5, 2, 2, P.oakLo).set(x - 1, 5, P.goldHi);
          if (x + 4 < w && !inGap(x + 5)) g.rect(x + 4, 5, 2, 2, P.oakLo).set(x + 4, 5, P.goldHi);
        }

        // Ornate Gothic Bazaar Archway Pillars flanking the exact doorway gap!
        if (gap >= 0) {
          for (const px of [gap0 - 5, gap1]) {
            if (px < 0 || px + 5 > w) continue;
            bevelRect(g, px, 0, 5, h - 1, P.oakMid, P.oakHi, P.oakDk);
            g.hline(px, 1, 5, P.goldHi);
            g.hline(px, 18, 5, P.goldMid);
            // Glowing crystal lantern finial embedded in each archway pillar
            g.rect(px + 1, 3, 3, 5, P.crystalMid);
            g.rect(px + 1, 3, 2, 2, P.crystalHi);
            g.set(px + 1, 3, P.crystalGlint);
          }
        }
      }
    },
    false,
  );
}

// ------------------------------------------------------------------ 4. Herald Waiting Alcove & Archive

function heraldReceptionDesk(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 36×22 logical -> 72×44 2×: Herald Marble & Oak Desk with open ledger tome,
  // feathered quill, wax seal, and gleaming brass service bell!
  return sized2x("reception", classic, (g, w, h) => {
    const r = w - 2;
    // Veined cream-sandstone marble desk counter top (y = 12..24).
    bevelRect(g, 2, 12, r - 2, 12, P.stoneHi, P.linenHi, P.stoneLo);
    g.line(12, 15, 22, 20, P.stoneMid).line(44, 14, 54, 19, P.stoneMid);
    g.hline(2, 23, r - 2, P.goldMid);

    // Carved guild-oak paneled front with emerald-and-gold herald banner inset (y = 24..42).
    woodPlanks(g, 2, 24, r - 2, h - 26, P.oakHi, P.oakMid, P.oakDk, 8);
    bevelRect(g, 8, 27, r - 14, 11, P.mahogLo, P.goldMid, P.mahogDk);
    // Centered crimson & gold herald crest plaque.
    const cx = Math.floor(w / 2);
    g.rect(cx - 8, 28, 16, 9, P.sapphireMid);
    g.hline(cx - 8, 28, 16, P.goldHi);
    crystalShard(g, cx, 32, 3, 3, P.goldHi, P.goldMid, P.goldLo, P.linenHi);

    // Shiny Brass Service Bell on the left (matching classic bell position ~logical x=9, y=4 -> 2× x=18, y=8).
    g.ellipse(18, 10, 6, 4, P.goldMid);
    g.ellipse(17, 9, 4, 2.5, P.goldHi);
    g.set(16, 8, P.linenHi);
    g.rect(11, 12, 14, 2, P.goldLo);
    g.rect(17, 5, 2, 2, P.goldHi);

    // Open Herald Ledger Tome, feathered quill & crimson wax seal on the right!
    bevelRect(g, 38, 4, 24, 14, P.mahogMid, P.mahogHi, P.mahogDk);
    g.rect(40, 5, 9, 12, P.parchHi);
    g.rect(51, 5, 9, 12, P.parchMid);
    g.vline(50, 5, 12, P.goldLo);
    for (const ly of [7, 10, 13]) {
      g.hline(41, ly, 7, P.parchDk);
      g.hline(52, ly, 6, P.parchDk);
    }
    // Red wax seal & white feathered quill pen.
    g.rect(56, 13, 3, 3, P.crimsonMid).set(56, 13, P.crimsonHi);
    g.line(58, 11, 65, 2, P.linenHi).line(59, 10, 64, 3, P.goldHi);
  });
}

function bazaarSetteeFront(classic: () => HTMLCanvasElement, key: string): HTMLCanvasElement {
  // Waiting sofa (w+2)×22 or sofa-front 32×16 logical.
  return sized2x(key, classic, (g, w, h) => {
    const r = w - 2;
    const tall = h >= 38;
    const backH = tall ? 20 : 14;
    // Carved gilded oak backrest frame + tufted sapphire-velvet upholstery.
    g.rrect(5, 2, r - 8, backH, P.oakMid, 4);
    g.hline(9, 2, r - 16, P.oakHi);
    tuftedVelvet(g, 8, 4, r - 14, backH - 3, P.sapphireHi, P.sapphireMid, P.sapphireLo, P.sapphireDk);

    // Rolled arms.
    const armY = tall ? 11 : 6;
    const armH = h - armY - 6;
    for (const ax of [2, r - 10]) {
      g.rrect(ax, armY, 10, armH, P.sapphireMid, 2);
      g.rect(ax + 1, armY + 1, 8, 3, P.sapphireHi);
      g.rect(ax + 2, armY + 4, 6, Math.max(4, armH - 6), P.oakMid);
    }

    // Twin seat cushions & carved oak front rail.
    const seatY = tall ? 19 : 14;
    const seatH = h - seatY - 7;
    bevelRect(g, 11, seatY, r - 20, seatH, P.sapphireMid, P.sapphireHi, P.sapphireLo);
    g.vline(Math.floor(w / 2), seatY + 1, seatH - 2, P.sapphireDk);
    bevelRect(g, 4, h - 8, r - 6, 4, P.mahogMid, P.oakHi, P.mahogDk);
    goldStuds(g, 8, h - 7, r - 8, 8);
    // Turned feet.
    g.rect(6, h - 4, 5, 3, P.mahogDk).rect(r - 9, h - 4, 5, 3, P.mahogDk);
  });
}

function bazaarSetteeBack(classic: () => HTMLCanvasElement, key: string): HTMLCanvasElement {
  // Waiting-sofa-back (w+2)×16 or sofa-back 32×16 logical.
  return sized2x(key, classic, (g, w, h) => {
    const r = w - 2;
    const topY = 3;
    // Carved oak & gilded crest rail seen from behind.
    bevelRect(g, 2, topY, r - 2, h - topY - 6, P.oakMid, P.oakHi, P.oakDk);
    tuftedVelvet(g, 5, topY + 3, r - 8, h - topY - 12, P.sapphireHi, P.sapphireMid, P.sapphireLo, P.sapphireDk);
    goldStuds(g, 7, topY + 4, r - 7, 8);
    bevelRect(g, 2, h - 7, r - 2, 3, P.mahogMid, P.oakMid, P.mahogDk);
    g.rect(5, h - 4, 5, 3, P.mahogDk).rect(r - 8, h - 4, 5, 3, P.mahogDk);
  });
}

function waitingVelvetChair(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 16×16 logical -> 32×32 2×: Carved guild oak & emerald velvet lounge chair.
  return sized2x("waiting-chair", classic, (g, w, h) => {
    g.rrect(5, 1, w - 10, 14, P.oakMid, 3);
    g.hline(8, 1, w - 16, P.oakHi);
    g.rect(13, 1, 6, 2, P.goldMid).set(15, 1, P.goldHi);
    bevelRect(g, 8, 4, w - 16, 10, P.emeraldMid, P.emeraldHi, P.emeraldDk);
    bevelRect(g, 4, 14, w - 8, 11, P.emeraldMid, P.emeraldHi, P.emeraldLo);
    g.hline(5, 14, w - 10, P.goldMid);
    bevelRect(g, 5, 25, w - 10, 2, P.mahogMid, P.oakMid, P.mahogDk);
    g.rect(6, 27, 4, h - 28, P.mahogLo).rect(w - 10, 27, 4, h - 28, P.mahogLo);
  });
}

function plazaBench(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 36×16 logical -> 72×32 2×: Carved Stone & Guild Oak Plaza Bench with crimson runner & gilded arms.
  return sized2x("bench", classic, (g, w, h) => {
    const r = w - 2;
    // Carved timber back slats with brass rosettes.
    for (const sy of [2, 9]) {
      bevelRect(g, 5, sy, r - 8, 5, P.oakMid, P.oakHi, P.oakLo);
      goldStuds(g, 10, sy + 2, r - 10, 14);
    }
    // Wrought-iron & gilded bench posts.
    for (const px of [7, r - 9]) g.rect(px, 4, 4, 14, P.slateMid).vline(px, 4, 14, P.silverHi);
    // Plank seat with embroidered crimson seat pad.
    bevelRect(g, 2, 16, r - 2, 7, P.oakMid, P.oakHi, P.oakDk);
    bevelRect(g, 10, 16, r - 18, 5, P.crimsonMid, P.crimsonHi, P.crimsonLo);
    g.hline(10, 16, r - 18, P.goldMid);
    // Carved stone pedestal feet at both ends.
    for (const lx of [5, r - 11]) {
      bevelRect(g, lx, 23, 8, h - 25, P.stoneMid, P.stoneHi, P.stoneDk);
    }
  });
}

function inlaidTable(classic: () => HTMLCanvasElement, key: string, kind: "lounge" | "side" | "library"): HTMLCanvasElement {
  // Inlaid octagonal/bevelled oak & brass side, lounge, and library tables with candelabrum or stacked tomes.
  return sized2x(key, classic, (g, w, h) => {
    const r = w - 2;
    if (kind === "lounge") {
      // 28×12 logical -> 56×24 2×: inlaid octagonal brass & oak low table.
      const cx = Math.floor(w / 2);
      g.ellipse(cx, 9, 24, 8, P.oakLo);
      g.ellipse(cx, 8, 23, 7, P.oakMid);
      g.ellipse(cx, 7.5, 19, 5.2, P.goldMid);
      g.ellipse(cx, 7.5, 17, 4.2, P.mahogMid);
      // Stacked spellbook, scroll & tiny brass candelabrum.
      g.rect(10, 5, 12, 6, P.sapphireMid).hline(10, 5, 12, P.goldHi).hline(11, 10, 10, P.parchHi);
      g.rect(24, 7, 10, 4, P.parchHi).set(29, 8, P.crimsonMid);
      candleFlame(g, 37, 1);
      // Carved pedestal foot.
      bevelRect(g, cx - 4, 16, 8, h - 18, P.mahogMid, P.oakHi, P.mahogDk);
      g.rect(cx - 8, h - 4, 16, 2, P.goldLo);
    } else if (kind === "side") {
      // 18×14 logical -> 36×28 2×: inlaid oak & brass side table with stacked tomes & glowing vial.
      g.rrect(2, 2, r - 2, 14, P.oakMid, 3);
      g.hline(5, 2, r - 8, P.oakHi);
      g.rect(5, 5, r - 8, 8, P.mahogMid);
      g.hline(5, 5, r - 8, P.goldMid);
      // Stacked tomes + tiny emerald crystal vial.
      bevelRect(g, 7, 4, 12, 7, P.crimsonMid, P.crimsonHi, P.crimsonLo);
      g.hline(8, 10, 10, P.parchHi);
      potionBottle(g, 22, 3, 6, 9, P.potionSapphireHi, P.potionSapphire, P.potionSapphireLo);
      // Legs.
      bevelRect(g, 2, 16, r - 2, 3, P.mahogLo, P.oakMid, P.mahogDk);
      g.rect(5, 19, 4, h - 21, P.mahogLo).rect(r - 7, 19, 4, h - 21, P.mahogLo);
    } else {
      // 32×32 logical -> 64×64 2× (bbox y=12..60 matching PA COFFEE_TABLE):
      // Grand octagonal inlaid archive reading table with brass candelabrum & leather tomes.
      g.rrect(4, 12, w - 8, 38, P.oakMid, 6);
      g.hline(10, 12, w - 20, P.oakHi);
      g.rrect(8, 16, w - 16, 30, P.goldMid, 4);
      g.rrect(10, 18, w - 20, 26, P.mahogMid, 3);
      // Open grimoire on top-left & stacked leather volumes bottom-right.
      bevelRect(g, 14, 21, 18, 12, P.parchHi, P.linenHi, P.parchLo);
      g.vline(23, 21, 12, P.goldLo);
      g.hline(16, 24, 5, P.crimsonMid).hline(25, 24, 5, P.parchDk).hline(25, 28, 5, P.parchDk);
      bevelRect(g, 36, 32, 14, 9, P.emeraldMid, P.emeraldHi, P.emeraldDk);
      g.hline(37, 40, 12, P.parchHi);
      // Glowing brass candelabrum in center-top.
      candleFlame(g, 41, 15);
      // Apron & sturdy legs.
      bevelRect(g, 6, 50, w - 12, 5, P.mahogLo, P.oakMid, P.mahogDk);
      g.rect(10, 55, 6, 6, P.mahogDk).rect(w - 16, 55, 6, 6, P.mahogDk);
    }
  });
}

// ------------------------------------------------------------------ 5. Guildmaster Command Pavilion (boss)

function guildmasterDesk(p: PropPlacement, classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // (bw + 2)×30 logical -> w×60 2×: Regal Guildmaster Throne-Desk with massive carved
  // mahogany frame, crimson-gold velvet runner, clean flat leather writing blotter
  // (so live papers appear cleanly on top!), brass inkwell, quill & gilded herald emblem.
  const bw = p.w ?? 60;
  return sized2x(`boss-desk-${bw}`, classic, (g, w, h) => {
    const r = w - 2;
    const cx = Math.floor(w / 2);

    // Massive carved mahogany top (y = 2..26).
    woodPlanks(g, 2, 2, r - 2, 24, P.mahogHi, P.mahogMid, P.mahogLo, 6);
    // Hammered-gold edge molding.
    g.hline(3, 3, r - 4, P.goldMid);
    g.hline(3, 24, r - 4, P.goldLo);

    // Rich crimson-gold velvet runner & dark-leather flat blotter across the center
    // (clean & flat at 2× y=6..24 for live guest review papers).
    const blotW = Math.min(r - 36, 56);
    const blotX = cx - Math.floor(blotW / 2);
    g.rect(blotX - 4, 2, blotW + 8, 24, P.crimsonMid);
    g.vline(blotX - 4, 2, 24, P.goldHi).vline(blotX + blotW + 3, 2, 24, P.goldLo);
    bevelRect(g, blotX, 5, blotW, 18, P.indigoNight, P.slateLo, P.indigoDeep);

    // Left corner: wax-sealed dispatch scroll & brass guild signet.
    scrollTube(g, 8, 9, 14, false);
    g.rect(10, 17, 6, 4, P.goldMid).set(12, 18, P.goldHi);

    // Right corner: gleaming brass inkwell, feathered quill & spiced goblet.
    bevelRect(g, r - 18, 7, 7, 7, P.goldMid, P.goldHi, P.goldDk);
    g.rect(r - 16, 9, 3, 3, P.indigoDeep);
    g.line(r - 14, 8, r - 8, 1, P.linenHi).line(r - 13, 8, r - 9, 2, P.goldHi);
    goblet(g, r - 10, 14);

    // Massive carved mahogany front pedestal facade (y = 26..56).
    bevelRect(g, 2, 26, r - 2, h - 28, P.mahogLo, P.mahogHi, P.mahogDk);
    // Flanking carved drawer pilasters.
    for (const px of [5, r - 21]) {
      bevelRect(g, px, 30, 18, 22, P.mahogMid, P.mahogHi, P.mahogDk);
      g.hline(px + 2, 37, 14, P.mahogDk);
      g.hline(px + 2, 44, 14, P.mahogDk);
      g.rect(px + 7, 33, 4, 2, P.goldHi);
      g.rect(px + 7, 40, 4, 2, P.goldHi);
      g.rect(px + 7, 47, 4, 2, P.goldHi);
    }
    // Center royal crimson banner & Guildmaster starlight crest plaque!
    g.rect(cx - 14, 26, 28, 24, P.crimsonLo);
    g.rect(cx - 12, 26, 24, 21, P.crimsonMid);
    g.vline(cx - 14, 26, 24, P.goldMid).vline(cx + 13, 26, 24, P.goldLo);
    bevelRect(g, cx - 8, 32, 16, 10, P.goldMid, P.goldHi, P.goldDk);
    crystalShard(g, cx, 37, 3, 4, P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);
    // Gold fringe along the bottom of the runner.
    for (let fx = cx - 12; fx < cx + 12; fx += 3) g.rect(fx, 49, 2, 3, P.goldHi);

    // Lion-paw brass plinth feet.
    g.rect(4, h - 4, 12, 3, P.goldLo).hline(5, h - 4, 10, P.goldHi);
    g.rect(r - 14, h - 4, 12, 3, P.goldLo).hline(r - 13, h - 4, 10, P.goldHi);
  });
}

function guildmasterChair(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 22×26 logical -> 44×52 2×: High-Back Royal Velvet & Gilded Oak Guildmaster Throne Chair.
  return sized2x("boss-chair", classic, (g, w, h) => {
    const cx = Math.floor(w / 2);
    // Carved gilded oak throne crest & royal crimson-plum tufted backrest.
    g.rrect(5, 4, w - 10, 34, P.oakMid, 6);
    g.hline(11, 4, w - 22, P.goldHi);
    // Crown finial at apex.
    g.rrect(cx - 7, 1, 14, 6, P.goldMid, 2);
    g.hline(cx - 5, 1, 10, P.goldHi);
    crystalShard(g, cx, 4, 2, 3, P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);

    tuftedVelvet(g, 9, 8, w - 18, 28, P.plumHi, P.crimsonMid, P.crimsonLo, P.crimsonDk);
    // Gold embroidered border around backrest cushion.
    g.hline(10, 8, w - 20, P.goldMid);
    g.hline(10, 35, w - 20, P.goldLo);

    // Carved gilded oak armrests with velvet pads.
    for (const ax of [2, w - 9]) {
      bevelRect(g, ax, 22, 7, 18, P.oakMid, P.oakHi, P.oakDk);
      g.rect(ax + 1, 22, 5, 4, P.crimsonHi);
      g.set(ax + 3, 28, P.goldHi);
    }

    // Carved seat base & turned gilded legs.
    bevelRect(g, 6, 37, w - 12, 5, P.mahogMid, P.oakHi, P.mahogDk);
    bevelRect(g, cx - 3, 42, 6, 6, P.goldLo, P.goldHi, P.goldDk);
    bevelRect(g, 10, 47, w - 20, 3, P.goldMid, P.goldHi, P.goldDk);
    g.rect(10, h - 3, 4, 2, P.mahogDk).rect(w - 14, h - 3, 4, 2, P.mahogDk);
  });
}

function familiarCushion(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 26×14 logical -> 52×28 2×: Plush Embroidered Emerald-and-Gold Familiar Cushion with braided cord trim.
  return sized2x("dog-bed", classic, (g, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    // Outer plush emerald bolster rim.
    g.ellipse(cx, cy + 1, 23, 11, P.emeraldDk);
    g.ellipse(cx, cy, 22.5, 10.2, P.emeraldMid);
    g.ellipse(cx - 1, cy - 1.5, 20, 8.2, P.emeraldHi);
    // Braided gold cord piping ring.
    for (let a = 0; a < 48; a++) {
      const ang = (a / 48) * Math.PI * 2;
      const px = Math.round(cx + Math.cos(ang) * 18);
      const py = Math.round(cy + Math.sin(ang) * 7.5);
      g.set(px, py, a % 2 === 0 ? P.goldHi : P.goldLo);
    }
    // Cozy recessed cream-velvet inner pillow with tiny embroidered starlight paw/sparkle.
    g.ellipse(cx, cy + 1, 15.5, 6.2, P.linenLo);
    g.ellipse(cx, cy, 14.5, 5.2, P.linenMid);
    g.ellipse(cx - 1, cy - 1, 10, 3.2, P.linenHi);
    // Tiny embroidered gold star motif.
    g.set(cx, cy, P.goldMid)
      .set(cx - 1, cy, P.goldHi)
      .set(cx + 1, cy, P.goldHi)
      .set(cx, cy - 1, P.goldHi)
      .set(cx, cy + 1, P.goldLo);
  });
}

function starlightBrazierLamp(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 16×52 logical -> 32×104 2×: Tall Brass & Starlight-Crystal Floor Brazier Lamp.
  return sized2x("lamp", classic, (g, w, h) => {
    const cx = Math.floor(w / 2);

    // Ornate gilded brazier crown & finial (y = 2..24).
    g.rect(cx - 2, 2, 4, 3, P.goldHi);
    // Faceted glowing starlight crystal lantern head!
    crystalShard(g, cx, 13, 8, 9, P.emberGlint, P.emberHi, P.emberMid, "#ffffff");
    // Open hammered-brass lantern ribs cradling the crystal.
    g.hline(6, 6, w - 12, P.goldHi);
    g.hline(5, 21, w - 10, P.goldMid);
    g.hline(5, 22, w - 10, P.goldDk);
    g.vline(7, 7, 14, P.goldLo);
    g.vline(w - 8, 7, 14, P.goldLo);
    g.set(cx, 13, P.crystalGlint);

    // Fluted brass stand column with decorative ring collars (y = 23..94).
    g.rect(cx - 4, 23, 8, 3, P.goldMid).hline(cx - 3, 23, 6, P.goldHi);
    g.rect(cx - 2, 26, 4, h - 35, P.goldMid);
    g.vline(cx - 2, 26, h - 35, P.goldHi);
    g.vline(cx + 1, 26, h - 35, P.goldDk);
    for (const ry of [42, 66, 84]) {
      g.rect(cx - 4, ry, 8, 3, P.goldMid).hline(cx - 3, ry, 6, P.goldHi);
    }

    // Broad stepped hammered-brass & lapis tripod base (y = 92..102).
    bevelRect(g, 7, h - 11, w - 14, 4, P.goldMid, P.goldHi, P.goldDk);
    bevelRect(g, 4, h - 7, w - 8, 5, P.goldLo, P.goldMid, P.goldDk);
    g.rect(cx - 3, h - 6, 6, 2, P.sapphireMid);
  });
}

function grimoireBookcase(classic: () => HTMLCanvasElement, variant: "tall" | "library" | "low"): HTMLCanvasElement {
  // bookshelf: 38×36 -> 76×72; library-shelf: 32×32 -> 64×64 (flat top for live globe!); low-shelf: 32×16 -> 64×32.
  return sized2x(`shelf-${variant}`, classic, (g, w, h) => {
    const r = w - 2;
    if (variant === "low") {
      // Low carved relic credenza (y = 4..30).
      bevelRect(g, 2, 6, r - 2, h - 8, P.oakMid, P.oakHi, P.oakDk);
      g.rect(5, 10, r - 8, h - 15, P.mahogDk);
      bookRow(g, 7, Math.floor(w * 0.62), h - 6, h - 17, 11);
      // Glowing crystal orb & potion vial on right shelf cubby.
      potionBottle(g, Math.floor(w * 0.66), h - 16, 6, 10, P.potionSapphireHi, P.potionSapphire, P.potionSapphireLo);
      crystalShard(g, r - 10, h - 11, 3, 4, P.arcaneHi, P.arcaneMid, P.arcaneLo, P.arcaneGlint);
      bevelRect(g, 1, 4, r, 4, P.oakHi, P.parchMid, P.oakLo);
      return;
    }

    if (variant === "library") {
      // 32×32 -> 64×64: FLAT oak crown right at y = 1 so the live spinning globe at p.y - 1 sits flush on top!
      bevelRect(g, 2, 1, r - 2, h - 3, P.oakMid, P.oakHi, P.oakDk);
      bevelRect(g, 1, 1, r, 4, P.oakHi, P.parchMid, P.oakLo);
      g.hline(2, 4, r - 2, P.goldMid);
      // Three packed grimoire shelves down to y = 58.
      const shelfYs = [8, 25, 42];
      shelfYs.forEach((sy, idx) => {
        const sh = 14;
        g.rect(5, sy, r - 8, sh, P.mahogDk);
        if (idx === 1) {
          bookRow(g, 6, r - 20, sy + sh, sh - 1, idx + 4);
          // Glowing crystal orb & emerald elixir on middle shelf.
          crystalShard(g, r - 14, sy + 7, 3, 4, P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);
          potionBottle(g, r - 10, sy + 3, 5, 10, P.potionEmeraldHi, P.potionEmerald, P.potionEmeraldLo);
        } else {
          bookRow(g, 6, r - 4, sy + sh, sh - 1, idx + 7);
        }
        bevelRect(g, 4, sy + sh, r - 6, 3, P.oakMid, P.oakHi, P.oakDk);
      });
      // Carved plinth base.
      bevelRect(g, 2, h - 6, r - 2, 4, P.mahogMid, P.oakLo, P.mahogDk);
      return;
    }

    // Tall ornate bookshelf (38×36 -> 76×72): crown shelf with glowing crystal orb,
    // brass astrolabe & tiny herb pot above y=12, two packed grimoire tiers below.
    bevelRect(g, 2, 12, r - 2, h - 14, P.oakMid, P.oakHi, P.oakDk);
    bevelRect(g, 1, 11, r, 4, P.oakHi, P.parchMid, P.oakLo);
    g.hline(2, 14, r - 2, P.goldMid);

    // Top-shelf relics (y = 1..11): potted moonblossom herb, glowing crystal orb & potion jar.
    bevelRect(g, 10, 5, 9, 6, P.terraMid, P.terraHi, P.terraDk);
    g.ellipse(14, 3, 5, 3, P.leafMid);
    g.set(12, 2, P.leafGlint).set(16, 2, P.blossomHi);
    // Glowing cyan crystal orb on a brass ring stand.
    g.rect(51, 9, 8, 2, P.goldMid);
    g.ellipse(55, 5, 5, 4.5, P.crystalLo);
    g.ellipse(54, 4, 3.5, 3, P.crystalHi);
    g.set(53, 3, P.crystalGlint);
    // Stacked scrolls & ruby potion jar in middle top.
    scrollTube(g, 26, 6, 16, false);
    potionBottle(g, 43, 2, 6, 9, P.potionRubyHi, P.potionRuby, P.potionRubyLo);

    // Two deep shelves packed with jewel-toned grimoires.
    for (const [idx, sy] of [17, 42].entries()) {
      const sh = 21;
      g.rect(6, sy, r - 10, sh, P.mahogDk);
      bookRow(g, 8, r - 6, sy + sh, sh - 2, idx * 5 + 3);
      bevelRect(g, 4, sy + sh, r - 6, 4, P.oakMid, P.oakHi, P.oakDk);
    }
    bevelRect(g, 2, h - 5, r - 2, 3, P.mahogDk, P.mahogLo, P.mahogDk);
  });
}

function runicPuttingMat(p: PropPlacement, classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // bw×14 logical -> w×28 2×: Enchanted Moss-Turf Lawn-Bowls / Runic Putting Mat.
  // Live cup & flag at logical (bw - 11, 7) -> 2× (w - 22, 14); ball starts at logical x+16 (2× x=32).
  const bw = p.w ?? 80;
  return sized2x(`putting-green-${bw}`, classic, (g, w, h) => {
    // Carved golden-limestone border frame.
    g.rrect(2, 2, w - 4, h - 4, P.stoneLo, 4);
    g.rrect(2, 2, w - 4, h - 5, P.stoneHi, 4);
    g.hline(6, 2, w - 12, P.goldMid);
    g.hline(6, h - 3, w - 12, P.goldLo);

    // Lush striped enchanted moss-turf field.
    g.rrect(5, 4, w - 10, h - 8, P.mossMid, 2);
    for (let x = 9; x < w - 12; x += 16) {
      g.rect(x, 5, 8, h - 10, P.mossHi);
    }
    g.hline(7, 4, w - 14, P.leafHi);
    g.hline(7, h - 5, w - 14, P.mossLo);

    // Starting gold rune tee line (around logical x=9..10 -> 2× x=18..20).
    g.rect(18, 7, 2, h - 14, P.goldHi);
    g.set(22, Math.floor(h / 2), P.crystalHi);
    // Subtle inlaid golden distance dots along the centerline.
    for (let x = 42; x < w - 34; x += 18) {
      g.rect(x, Math.floor(h / 2) - 1, 2, 2, P.goldFabricHi);
    }

    // Sunken stone-rimmed cup centered cleanly at 2× (w - 22, 14)!
    g.ellipse(w - 22, 14, 6, 4, P.goldMid);
    g.ellipse(w - 22, 14, 4.5, 3, P.indigoDeep);
    g.hline(w - 26, 17, 9, P.leafGlint);
  });
}

function alchemistPendulum(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 16×11 logical -> 32×22 2×: Alchemist Brass-and-Crystal Pendulum Frame.
  // Live end balls swing from logical x=3 and x=11, y=2..7 -> 2× x=6..9 and x=22..25, y=4..15!
  // Interior stays transparent so the desk & swinging live orbs read cleanly.
  return sized2x(
    "cradle",
    classic,
    (g, w, h) => {
      const air = "#010203";
      g.rect(4, 4, w - 8, 12, air);
      // Slender hammered-brass arched frame.
      g.rect(2, 2, w - 4, 2, P.goldHi);
      g.hline(2, 3, w - 4, P.goldMid);
      g.rect(2, 4, 2, 12, P.goldMid).vline(2, 4, 12, P.goldHi);
      g.rect(w - 4, 4, 2, 12, P.goldMid).vline(w - 3, 4, 12, P.goldDk);
      // Carved mahogany & brass plinth base.
      bevelRect(g, 2, 16, w - 4, h - 18, P.mahogMid, P.oakHi, P.mahogDk);
      g.hline(4, 16, w - 8, P.goldMid);
      // Three central gleaming crystal/silver orbs at logical x=5, 7, 9 -> 2× x=10..13, 14..17, 18..21!
      for (const ox of [10, 14, 18]) {
        g.vline(ox + 1, 4, 8, P.goldLo);
        g.rect(ox, 12, 4, 4, P.crystalMid);
        g.set(ox, 12, P.crystalGlint)
          .set(ox + 1, 12, P.crystalHi)
          .set(ox + 3, 15, P.crystalDk);
      }
      g.outline(OUTLINE, { skip: [air, P.goldLo] });
      for (let y = 4; y < 16; y++) {
        for (let x = 4; x < w - 4; x++) {
          if (g.get(x, y) === air) g.set(x, y, null);
        }
      }
    },
    false,
  );
}

function scrollTossHoop(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 16×30 logical -> 32×60 2×: Wrought-Iron Scroll-Toss Brazier Basket.
  // Live crumpled parchment ball drops through rim center at logical (8, 11) -> 2× (16, 22)!
  return sized2x("hoop", classic, (g, w, h) => {
    const cx = Math.floor(w / 2); // 16
    // Wrought-iron upright post behind backboard.
    bevelRect(g, cx - 2, 16, 4, 22, P.slateMid, P.silverMid, P.slateDk);

    // Heraldic carved oak & crimson-gold backboard shield (y = 2..19).
    bevelRect(g, 4, 2, w - 8, 16, P.parchHi, P.linenHi, P.parchLo);
    g.hline(4, 2, w - 8, P.goldMid);
    g.hline(4, 17, w - 8, P.goldLo);
    g.vline(4, 2, 16, P.goldMid);
    g.vline(w - 5, 2, 16, P.goldLo);
    // Target heraldic crimson square on backboard.
    bevelRect(g, 10, 6, 12, 8, P.crimsonMid, P.crimsonHi, P.crimsonDk);
    g.rect(12, 8, 8, 4, P.parchHi);

    // Forged wrought-iron & gold hoop rim centered right at (16, 22) + gold-cord net!
    g.rect(9, 20, 14, 2, P.goldHi);
    g.rect(8, 21, 2, 3, P.goldMid).rect(22, 21, 2, 3, P.goldMid);
    g.rect(10, 22, 12, 2, P.indigoDeep);
    g.rect(9, 24, 14, 2, P.copperMid);
    // Woven gold-cord net hanging underneath (y = 26..32).
    for (let ny = 26; ny < 32; ny += 2) {
      const inset = (ny - 26) / 2;
      for (let nx = 10 + inset; nx < 22 - inset; nx += 3) {
        g.rect(nx, ny, 2, 1, P.linenHi).set(nx + 1, ny + 1, P.goldMid);
      }
    }

    // Woven wicker & wrought-iron scroll waste brazier basket below (y = 36..58).
    bevelRect(g, 4, 36, w - 8, h - 38, P.oakMid, P.oakHi, P.oakDk);
    g.rect(6, 36, w - 12, 4, P.indigoDeep);
    bevelRect(g, 3, 39, w - 6, 3, P.slateMid, P.silverHi, P.slateDk);
    for (let x = 7; x < w - 6; x += 4) g.vline(x, 42, h - 46, P.oakDk);
    bevelRect(g, 4, h - 6, w - 8, 3, P.slateMid, P.silverMid, P.slateDk);
  });
}

// ------------------------------------------------------------------ 6. Aether Crystal Vault (server) — Phantasy Star Magitek!

function aetherConduitPillar(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 16×33 logical -> 32×66 2×: Phantasy Star Aether Conduit Pillar.
  // Live blinking LEDs draw at logical x=10..12, y=5,9,13,17,21,25,29 -> 2× x=20..25, y=10..60!
  return sized2x("server-rack", classic, (g, w, h) => {
    const r = w - 2;
    // Brushed magitek slate & silver-gold pillar casing.
    bevelRect(g, 2, 2, r - 2, h - 4, P.magitekMid, P.silverHi, P.magitekDk);
    // Gold-silver bevelled top cap.
    bevelRect(g, 2, 2, r - 2, 4, P.silverMid, P.silverHi, P.silverDk);
    g.hline(4, 5, r - 6, P.goldMid);

    // Seven vertically stacked aether crystal bays matching the exact LED row pitch (8px at 2×)!
    for (let row = 0; row < 7; row++) {
      const y = 7 + row * 8;
      // Bay housing.
      bevelRect(g, 4, y, r - 6, 7, P.magitekLo, P.magitekHi, P.magitekDk);
      // Left glowing cyan/violet crystal cell behind silver containment bars.
      const cyan = row % 3 !== 1;
      g.rect(6, y + 2, 11, 3, cyan ? P.crystalDk : P.arcaneDk);
      g.rect(7, y + 2, 9, 2, cyan ? P.crystalMid : P.arcaneMid);
      g.hline(8, y + 2, 5, cyan ? P.crystalHi : P.arcaneHi);
      g.set(9, y + 2, cyan ? P.crystalGlint : P.arcaneGlint);
      g.vline(11, y + 1, 5, P.silverLo);
      // Right recessed dark obsidian readout column (2× x=19..26, y=rowY+2..rowY+5)
      // directly behind the 3 live blinking crystal LEDs at x=20..25!
      g.rect(19, y + 2, 8, 4, P.indigoDeep);
      g.hline(19, y + 1, 8, P.magitekDk);
    }

    // Gold conduit base plinth.
    bevelRect(g, 2, h - 4, r - 2, 3, P.goldLo, P.goldMid, P.goldDk);
  });
}

function starlightCoreMonolith(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 20×33 logical -> 40×66 2×: Grand Starlight Core Monolith (Phantasy Star mainframe).
  // Live breathing energy band + "AI" at logical (2..18, 2..7) -> 2× (4..36, 4..14).
  // Live orbiting turbine sparks around 2× centers (13, 19/31/43/55) & (25, 19/31/43/55),
  // status gems at 2× (30, 20/32/44/56).
  return sized2x("ai-rack", classic, (g, w, h) => {
    const r = w - 2;
    // Cobalt-silver & hammered-gold monolithic Phantasy Star mainframe frame.
    bevelRect(g, 2, 2, r - 2, h - 4, P.magitekLo, P.silverHi, P.magitekDk);
    g.vline(3, 3, h - 6, P.silverMid);
    g.vline(r - 2, 3, h - 6, P.magitekDk);

    // Crown harmonic resonance chamber framing 2× (4..36, 4..14) for the live breathing energy bar!
    bevelRect(g, 3, 3, r - 4, 12, P.arcaneDk, P.goldHi, P.goldLo);
    g.rect(4, 4, r - 6, 10, P.indigoDeep);
    // Subtle corner crystal filigree inside the top bezel.
    g.set(4, 4, P.arcaneHi)
      .set(r - 3, 4, P.arcaneHi)
      .set(4, 13, P.crystalHi)
      .set(r - 3, 13, P.crystalHi);

    // Four tiered magitek aether-turbine modules aligned with live fan centers (13, y+3) & (25, y+3)!
    for (let row = 0; row < 4; row++) {
      const y = 16 + row * 12;
      bevelRect(g, 4, y, r - 6, 10, P.magitekMid, P.silverMid, P.magitekDk);
      g.hline(5, y, r - 8, P.goldMid);
      // Twin dark circular rune-turbine wells centered at (13, y+3) and (25, y+3).
      for (const cx of [13, 25]) {
        g.ellipse(cx, y + 3, 4, 3.6, P.silverLo);
        g.ellipse(cx, y + 3, 3, 2.6, P.indigoDeep);
        g.set(cx, y + 3, P.arcaneMid);
      }
      // Faceted center crystal prism spine between the twin turbines.
      crystalShard(g, 19, y + 4, 2, 3, P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);
      // Dark socket at (29..32, y+3..y+6) framing the live status spark at (30..31, y+4..y+5).
      g.rect(29, y + 3, 4, 4, P.indigoDeep);
    }

    // Stepped gilded magitek base with cyan energy trim.
    bevelRect(g, 2, h - 4, r - 2, 3, P.goldMid, P.goldHi, P.goldDk);
    g.hline(8, h - 3, w - 16, P.crystalHi);
  });
}

// ------------------------------------------------------------------ 7. Bazaar Carnival Nook (games) & Utilities

function runeShrineArcade(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 26×48 logical -> 52×96 2×: Crystal-Ball Magitek Rune-Shrine Cabinet.
  // Live game screen (20×14 logical) draws at sprite-local logical (3, 10) -> 2× (6, 20, 40, 28)!
  return sized2x("arcade", classic, (g, w, h) => {
    const r = w - 2;
    const cx = Math.floor(w / 2);

    // Carved lapis-sapphire & hammered-gold temple cabinet silhouette.
    bevelRect(g, 3, 4, r - 4, h - 6, P.sapphireLo, P.sapphireHi, P.sapphireDk);
    // Gold temple cornice marquee (y = 2..17) crowned with a glowing cyan crystal finial!
    bevelRect(g, 2, 3, r - 2, 14, P.goldMid, P.goldHi, P.goldDk);
    g.rect(5, 6, r - 8, 8, P.plumLo);
    g.hline(6, 6, r - 10, P.plumHi);
    //Glowing rune marquee pips + center crystal finial.
    for (const rx of [9, 15, w - 16, w - 10]) {
      g.rect(rx, 8, 3, 4, P.crystalMid).set(rx, 8, P.crystalGlint);
    }
    crystalShard(g, cx, 7, 4, 6, P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);

    // Recessed gold-framed screen bezel enclosing exact 2× (6, 20, 40, 28)!
    bevelRect(g, 4, 18, 44, 32, P.goldMid, P.goldHi, P.goldDk);
    g.rect(6, 20, 40, 28, P.indigoDeep);

    // Sloped crimson-velvet & brass rune control deck (y = 50..63).
    bevelRect(g, 2, 50, r - 2, 13, P.mahogMid, P.oakHi, P.mahogDk);
    g.rect(4, 52, r - 6, 8, P.crimsonLo);
    g.hline(5, 52, r - 8, P.goldHi);
    // Glowing ruby/sapphire/emerald control rune orbs + brass crystal joystick!
    g.ellipse(13, 56, 2.5, 2.2, P.potionRuby);
    g.set(12, 55, P.potionRubyHi);
    g.ellipse(20, 57, 2.5, 2.2, P.potionSapphire);
    g.set(19, 56, P.potionSapphireHi);
    g.ellipse(27, 56, 2.5, 2.2, P.potionEmerald);
    g.set(26, 55, P.potionEmeraldHi);
    // Brass crystal lever joystick on right.
    g.rect(35, 52, 3, 6, P.silverMid);
    g.ellipse(36, 51, 3, 2.5, P.goldHi);
    g.set(35, 50, P.crystalGlint);

    // Carved temple altar lower cabinet (y = 63..92) with coin offering slot & gold runes.
    bevelRect(g, 4, 63, r - 6, h - 66, P.sapphireLo, P.sapphireMid, P.sapphireDk);
    bevelRect(g, 9, 67, r - 16, 21, P.sapphireDk, P.goldMid, P.goldLo);
    // Glowing brass offering coin slot.
    bevelRect(g, 16, 72, 20, 8, P.goldMid, P.goldHi, P.goldDk);
    g.rect(19, 75, 4, 2, P.emberHi).rect(29, 75, 4, 2, P.emberHi);
    g.rect(4, h - 5, r - 6, 3, P.goldLo);
  });
}

function tournamentPaddleTable(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 76×26 logical -> 152×52 2×: Enchanted Guild Tournament Paddle Table
  // with inlaid emerald felt, golden rune court lines, woven silk net & carved oak legs.
  return sized2x("pingpong", classic, (g, w, h) => {
    const r = w - 2;
    const nx = Math.floor(w / 2);

    // Carved oak outer rim enclosing lush emerald tournament felt (y = 2..28).
    bevelRect(g, 2, 2, r - 2, 26, P.oakMid, P.oakHi, P.oakDk);
    g.rect(5, 4, r - 8, 22, P.emeraldMid);
    ditherRect(g, 5, 4, r - 8, 22, P.emeraldMid, mix(P.emeraldMid, P.emeraldLo, 0.25));
    // Crisp golden-ivory court boundary & center rune line.
    g.hline(6, 5, r - 10, P.goldHi);
    g.hline(6, 24, r - 10, P.goldHi);
    g.vline(6, 5, 20, P.goldHi);
    g.vline(r - 5, 5, 20, P.goldHi);
    g.hline(7, 14, r - 12, P.linenHi);
    // Subtle gold corner rune diamonds.
    for (const [rx, ry] of [
      [11, 9],
      [r - 12, 9],
      [11, 20],
      [r - 12, 20],
    ] as const) {
      g.set(rx, ry, P.goldHi);
    }

    // Mahogany apron skirt with brass trim (y = 28..35).
    bevelRect(g, 2, 28, r - 2, 7, P.mahogMid, P.oakHi, P.mahogDk);
    g.hline(4, 31, r - 6, P.goldMid);

    // Woven silk & gold-capped tournament net down the center (x = nx - 1 .. nx + 1, y = 1..30).
    g.rect(nx - 2, 1, 5, 3, P.goldMid).hline(nx - 1, 1, 3, P.goldHi);
    for (let y = 4; y < 29; y++) {
      g.set(nx, y, y % 2 === 0 ? P.linenHi : P.goldMid);
      g.set(nx - 1, y, y % 2 === 1 ? P.linenMid : P.emeraldLo);
      g.set(nx + 1, y, y % 2 === 1 ? P.linenMid : P.emeraldLo);
    }
    g.rect(nx - 2, 28, 5, 3, P.goldLo);

    // Sturdy carved trestle legs (y = 35..50).
    for (const lx of [8, r - 14]) {
      bevelRect(g, lx, 35, 6, h - 37, P.mahogMid, P.oakMid, P.mahogDk);
      g.rect(lx, h - 4, 6, 2, P.goldMid);
    }
    for (const lx of [nx - 16, nx + 11]) {
      bevelRect(g, lx, 35, 5, h - 41, P.mahogLo, P.mahogMid, P.mahogDk);
    }
  });
}

function bazaarArcheryTarget(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 20×34 logical -> 40×68 2×: Straw-and-Timber Bazaar Archery Target on oak tripod easel.
  // Live darts land inside concentric target centered at logical (9.5, 9.5) -> 2× (19, 19)!
  return sized2x("dartboard", classic, (g, w, h) => {
    const cx = 19;
    const cy = 19;

    // Carved oak tripod easel legs behind and below target (y = 34..66).
    g.line(cx, 32, 7, h - 3, P.oakLo).line(cx - 1, 32, 6, h - 3, P.oakHi);
    g.line(cx, 32, w - 8, h - 3, P.oakLo).line(cx + 1, 32, w - 7, h - 3, P.oakDk);
    bevelRect(g, cx - 2, 34, 4, h - 38, P.oakMid, P.oakHi, P.oakDk);
    bevelRect(g, 10, 52, w - 20, 4, P.mahogMid, P.oakHi, P.mahogDk);

    // Woven golden-straw boss & rope binding outer ring.
    g.ellipse(cx, cy, 17, 17, P.oakLo);
    g.ellipse(cx, cy, 16, 16, P.goldFabricMid);
    g.ellipse(cx - 1, cy - 1, 15, 15, P.parchMid);
    // Concentric crimson, parchment-ivory, sapphire & golden bullseye rings!
    g.ellipse(cx, cy, 13.5, 13.5, P.crimsonMid);
    g.ellipse(cx, cy, 10.5, 10.5, P.parchHi);
    g.ellipse(cx, cy, 7.5, 7.5, P.sapphireMid);
    g.ellipse(cx, cy, 4.5, 4.5, P.crimsonHi);
    g.ellipse(cx, cy, 2.2, 2.2, P.goldHi);
    g.set(cx - 1, cy - 1, P.linenHi);
  });
}

function festivalTossBoard(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 16×22 logical -> 32×44 2×: Painted Festival Ring-Toss / Beanbag Board with heraldic chevrons.
  return sized2x("cornhole", classic, (g, w, h) => {
    // Bevelled guild-oak frame.
    bevelRect(g, 2, 2, w - 4, h - 4, P.oakMid, P.oakHi, P.oakDk);
    // Painted royal sapphire field with crimson-and-gold heraldic chevrons.
    bevelRect(g, 5, 5, w - 10, h - 10, P.sapphireMid, P.sapphireHi, P.sapphireDk);
    for (let i = 0; i < 6; i++) {
      g.hline(7 + i, 26 + i, w - 14 - i * 2, P.crimsonMid);
      g.hline(7 + i, 31 + i, w - 14 - i * 2, P.goldMid);
    }
    // Gilded target hole matching classic ellipse (7.5, 7) -> 2× (15, 14).
    g.ellipse(15, 14, 6, 6, P.goldMid);
    g.ellipse(15, 14, 4.5, 4.5, P.indigoDeep);
    // Brass corner brackets.
    for (const [bx, by] of [
      [3, 3],
      [w - 6, 3],
      [3, h - 6],
      [w - 6, h - 6],
    ] as const) {
      g.rect(bx, by, 3, 3, P.goldHi);
    }
  });
}

function clockworkScribePress(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 30×26 logical -> 60×52 2×: Clockwork Scribe Loom / Enchanted Scroll Press
  // with carved walnut side frames, toothed brass flywheel gear, inked parchment
  // roller, and gold finial bar (NOT an office laser printer!).
  // Live illuminated scroll emerges from top roller at 2× (14..45, 4).
  return sized2x("printer", classic, (g, w, h) => {
    const r = w - 2;

    // Gold finial bar crowning the loom uprights (y = 2..4) with turned brass orbs
    g.rect(7, 2, r - 12, 3, P.goldMid);
    g.hline(8, 2, r - 14, P.goldHi);
    g.hline(8, 4, r - 14, P.goldLo);
    g.rrect(5, 1, 5, 5, P.goldMid, 1).set(6, 2, P.goldHi);
    g.rrect(r - 8, 1, 5, 5, P.goldMid, 1).set(r - 7, 2, P.goldHi);

    // Twin sculpted dark-walnut side cheek frames (x = 4..11 and x = 48..55, y = 5..49)
    for (const fx of [4, w - 12]) {
      bevelRect(g, fx, 5, 8, h - 8, P.mahogMid, P.mahogHi, P.mahogDk);
      g.vline(fx + 2, 7, h - 14, P.oakHi);
      g.vline(fx + 6, 7, h - 14, P.mahogDk);
      // Curved carved timber claw feet
      g.rect(fx - 1, h - 6, 10, 4, P.mahogLo).hline(fx, h - 6, 8, P.goldMid);
    }

    // Engraved copper & inked parchment press roller spanning the loom at 2× (12..47, 5..11)
    g.rect(12, 5, 36, 2, P.indigoDeep);
    g.rect(14, 4, 32, 2, P.parchHi);
    bevelRect(g, 12, 7, 36, 5, P.copperMid, P.copperHi, P.copperDk);
    g.hline(14, 8, 32, P.emberHi);

    // Open loom interior: taut illuminated parchment sheet draped over brass tension rollers!
    g.rect(12, 12, 36, 22, P.mahogDk);
    g.rect(15, 12, 30, 20, P.parchHi);
    g.vline(15, 12, 20, P.goldMid);
    g.vline(44, 12, 20, P.goldLo);
    // Illuminated crimson & indigo calligraphy runes freshly impressed on the web
    for (const ly of [15, 19, 27]) {
      g.rect(18, ly, 3, 2, P.crimsonMid);
      g.hline(22, ly, 18, P.mahogLo);
      g.hline(22, ly + 1, 13, P.parchDk);
    }
    // Mid brass press-beam & crimson ink pad bar across y = 22..25
    bevelRect(g, 11, 22, 38, 4, P.goldMid, P.goldHi, P.goldDk);
    g.hline(14, 24, 32, P.crimsonMid);

    // Lower open walnut scroll-rack holding neatly rolled wax-sealed scrolls (y = 33..46)
    bevelRect(g, 11, 32, 38, 3, P.oakMid, P.oakHi, P.oakDk);
    g.rect(12, 35, 36, 11, P.indigoDeep);
    scrollTube(g, 14, 36, 15, false, P.parchHi);
    scrollTube(g, 31, 36, 15, false, P.parchMid);
    scrollTube(g, 18, 41, 24, false, P.parchHi);
    bevelRect(g, 10, 46, 40, 3, P.mahogMid, P.oakHi, P.mahogDk);

    // Prominent toothed brass flywheel gear & wooden hand-crank on the left walnut cheek!
    const gx = 9;
    const gy = 22;
    g.ellipse(gx, gy, 6.2, 6.2, P.goldLo);
    g.ellipse(gx, gy, 5.2, 5.2, P.goldMid);
    g.ellipse(gx, gy, 3.2, 3.2, P.mahogDk);
    // Gear spokes & notched outer brass teeth
    g.hline(gx - 5, gy, 11, P.goldHi);
    g.vline(gx, gy - 5, 11, P.goldHi);
    for (const [tx, ty] of [
      [gx, gy - 7],
      [gx, gy + 6],
      [gx - 7, gy],
      [gx + 6, gy],
      [gx - 5, gy - 5],
      [gx + 4, gy - 5],
      [gx - 5, gy + 4],
      [gx + 4, gy + 4],
    ] as const) {
      g.rect(tx, ty, 2, 2, P.goldHi);
    }
    g.rect(gx - 1, gy - 1, 2, 2, P.silverHi);
    // Turned wood crank handle on left
    g.rect(1, gy - 1, 4, 3, P.oakMid).hline(1, gy - 1, 3, P.oakHi);

    // Meshed secondary brass escapement cog on the right walnut cheek
    const rx = w - 10;
    const ry = 18;
    g.ellipse(rx, ry, 4.2, 4.2, P.goldMid);
    g.ellipse(rx, ry, 2.2, 2.2, P.mahogDk);
    g.set(rx, ry - 5, P.goldHi)
      .set(rx, ry + 5, P.goldHi)
      .set(rx - 5, ry, P.goldHi)
      .set(rx + 5, ry, P.goldHi);
    g.set(rx, ry, P.silverHi);
  });
}

function wickerScrollBin(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // 16×16 logical -> 32×32 2× (bbox x=6..25, y=4..29): Woven Wicker & Iron-Banded Scroll Waste Basket.
  return sized2x("bin", classic, (g) => {
    // Open woven basket rim & crumpled parchment peeking inside.
    g.ellipse(16, 8, 9, 4, P.oakLo);
    g.ellipse(16, 8, 7, 2.8, P.mahogDk);
    g.rect(12, 6, 4, 3, P.parchHi).rect(17, 7, 4, 2, P.parchMid);

    // Tapered woven wicker body (y = 9..28).
    for (let y = 9; y <= 28; y++) {
      const inset = Math.floor((y - 9) / 6);
      const x0 = 7 + inset;
      const bw = 18 - inset * 2;
      for (let x = x0; x < x0 + bw; x++) {
        const weave = ((x >> 1) + (y >> 1)) & 1;
        g.set(x, y, x < x0 + 3 ? P.oakHi : x >= x0 + bw - 3 ? P.oakDk : weave ? P.oakMid : P.oakLo);
      }
    }
    // Hammered iron hoops around rim and base.
    bevelRect(g, 6, 10, 20, 3, P.slateMid, P.silverHi, P.slateDk);
    bevelRect(g, 9, 25, 14, 3, P.slateMid, P.silverMid, P.slateDk);
  });
}

function bazaarPlanterTrough(p: PropPlacement, classic: () => HTMLCanvasElement): HTMLCanvasElement {
  // bw×20 logical -> w×40 2×: Carved Sandstone Bazaar Planter Trough overflowing
  // with lush emerald ferns and glowing moonblossoms!
  const bw = p.w ?? 48;
  return sized2x(`planter-${bw}`, classic, (g, w, h) => {
    // Carved sandstone & gold-trimmed planter trough (y = 22..38).
    stoneBlocks(g, 2, 23, w - 4, h - 25, 7);
    bevelRect(g, 1, 21, w - 2, 4, P.stoneHi, P.linenHi, P.stoneLo);
    g.hline(3, 25, w - 6, P.goldMid);
    // Rich dark loam along top opening.
    g.rect(4, 19, w - 8, 3, P.mahogDk);

    // Lush overflowing emerald ferns, leaf fronds & glowing pastel moonblossoms (y = 3..23)!
    for (let x = 5; x < w - 7; x += 6) {
      const fh = 8 + Math.floor(h2(x, bw) * 9);
      const top = 20 - fh;
      g.rrect(x, top, 7, fh + 2, P.leafLo, 2);
      g.rrect(x + 1, top + 1, 5, Math.max(4, fh - 2), P.leafMid, 1);
      g.rect(x + 1, top + 1, 3, 3, P.leafHi);
      g.set(x + 2, top + 1, P.leafGlint);
      // Trailing ivy tips spilling over the stone lip.
      if (h2(x + 11, 3) > 0.52) {
        g.rect(x + 2, 22, 3, 5, P.leafMid).set(x + 3, 26, P.leafHi);
      }
      // Glowing moonblossoms dotted along the greenery!
      if (h2(x + 5, 19) > 0.45) {
        const bx = x + 3;
        const by = top + 2 + Math.floor(h2(x, 7) * 5);
        const glow = h2(x, 29) > 0.5;
        g.rect(bx - 1, by, 4, 3, glow ? P.blossomMid : P.blossomGlow);
        g.set(bx, by, glow ? P.blossomHi : P.crystalGlint);
        g.set(bx + 1, by + 1, P.goldHi);
      }
    }
  });
}

// ------------------------------------------------------------------ 8. Plants (guildPlant)

function ornatePot(g: Grid, x: number, y: number, w: number, h: number, style: "terra" | "lapis" | "gold" | "bronze"): void {
  const [hi, mid, lo, dk, trim] =
    style === "lapis"
      ? [P.sapphireHi, P.sapphireMid, P.sapphireLo, P.sapphireDk, P.goldHi]
      : style === "gold"
        ? [P.stoneHi, P.stoneMid, P.stoneLo, P.stoneDk, P.goldMid]
        : style === "bronze"
          ? [P.copperHi, P.copperMid, P.copperLo, P.copperDk, P.goldHi]
          : [P.terraHi, P.terraMid, P.terraLo, P.terraDk, P.goldMid];

  // Flared ceramic lip.
  bevelRect(g, x, y, w, 4, mid, hi, dk);
  g.hline(x + 1, y + 3, w - 2, trim);
  // Tapered pot body with spherical specular shading.
  for (let py = y + 4; py < y + h; py++) {
    const t = (py - y - 4) / Math.max(1, h - 4);
    const inset = Math.round(t * Math.max(2, Math.floor(w * 0.14)));
    const rx0 = x + 1 + inset;
    const rw = Math.max(4, w - 2 - inset * 2);
    g.hline(rx0, py, rw, mid);
    g.hline(rx0, py, Math.max(2, Math.floor(rw * 0.3)), hi);
    g.hline(rx0 + rw - Math.max(2, Math.floor(rw * 0.25)), py, Math.max(2, Math.floor(rw * 0.25)), lo);
  }
  // Decorative glaze band & base foot.
  const midY = y + Math.floor(h * 0.55);
  g.hline(x + 3, midY, w - 6, trim);
  g.hline(x + 4, y + h - 1, w - 8, dk);
}

function moonBlossom(g: Grid, cx: number, cy: number, cyan = false): void {
  const petal = cyan ? P.crystalHi : P.blossomMid;
  const hi = cyan ? P.crystalGlint : P.blossomHi;
  g.rect(cx - 2, cy - 1, 5, 3, petal);
  g.rect(cx - 1, cy - 2, 3, 5, petal);
  g.set(cx - 1, cy - 1, hi).set(cx, cy - 2, hi);
  g.set(cx, cy, P.goldHi);
}

/**
 * 32-bit bespoke fantasy botanicals in carved terracotta, glazed lapis, and bronze pots.
 * Matches exact classic Pixel Agents dimensions at 2× pixel density.
 */
export function guildPlant(sprite: PlantPlacement["sprite"], classic: () => HTMLCanvasElement): HTMLCanvasElement | null {
  switch (sprite) {
    case "PLANT":
      // 16×32 -> 32×64 2×: Flowering Moonblossom Bush in a glazed lapis-and-gold urn.
      return sized2x("plant-moonblossom", classic, (g, w, h) => {
        const cx = Math.floor(w / 2);
        // Woody stems.
        g.vline(cx - 1, 24, 20, P.leafDk).vline(cx + 1, 22, 22, P.leafLo);
        // Layered lush emerald leaf clusters.
        const blobs: readonly [number, number, number, number][] = [
          [cx, 12, 9, 7],
          [cx - 7, 20, 8, 6],
          [cx + 7, 19, 8, 6],
          [cx - 5, 30, 8, 6],
          [cx + 6, 31, 8, 6],
          [cx, 25, 10, 7],
        ];
        for (const [bx, by, rx, ry] of blobs) {
          g.ellipse(bx, by + 1, rx, ry, P.leafLo);
          g.ellipse(bx, by, rx - 1, ry - 1, P.leafMid);
          g.ellipse(bx - 2, by - 2, Math.max(2, rx - 4), Math.max(2, ry - 3), P.leafHi);
          g.set(bx - 3, by - 3, P.leafGlint);
        }
        // Luminous pastel moonblossoms!
        moonBlossom(g, cx - 5, 14, false);
        moonBlossom(g, cx + 6, 17, true);
        moonBlossom(g, cx - 1, 26, false);
        moonBlossom(g, cx + 5, 32, true);
        // Glazed lapis & gold ceramic urn.
        ornatePot(g, 6, 42, w - 12, h - 44, "lapis");
      });

    case "PLANT_2":
      // 16×32 -> 32×64 2×: Glowing Aether-Fern Pot in carved terracotta with brass rim.
      return sized2x("plant-aetherfern", classic, (g, w, h) => {
        const cx = Math.floor(w / 2);
        // Arching emerald fern fronds radiating outward.
        const fronds: readonly [number, number][] = [
          [-11, -24],
          [-7, -30],
          [0, -33],
          [7, -29],
          [11, -23],
          [-12, -14],
          [12, -13],
        ];
        for (const [dx, dy] of fronds) {
          const steps = 10;
          for (let s = 1; s <= steps; s++) {
            const t = s / steps;
            const fx = Math.round(cx + dx * t);
            const fy = Math.round(43 + dy * Math.sin(t * Math.PI * 0.55));
            const size = s > 7 ? 2 : 3;
            g.rect(fx - 1, fy - 1, size, size, s > 6 ? P.leafHi : s > 3 ? P.leafMid : P.leafLo);
            if (s === steps) {
              // Shimmering cyan aether spore bud at each frond tip!
              g.rect(fx, fy - 1, 2, 2, P.crystalHi).set(fx, fy - 1, P.crystalGlint);
            }
          }
        }
        ornatePot(g, 6, 42, w - 12, h - 44, "terra");
      });

    case "LARGE_PLANT":
      // 32×48 -> 64×96 2×: Golden Citrus / Bazaar Herb Tree in a banded terracotta & gold amphora pot!
      return sized2x("plant-large", classic, (g, w, h) => {
        const cx = Math.floor(w / 2);
        // Gnarled oak trunk & forked branches (y = 32..68).
        g.rect(cx - 4, 38, 8, 30, P.oakLo);
        g.vline(cx - 4, 38, 30, P.oakHi);
        g.vline(cx - 3, 38, 30, P.oakMid);
        g.vline(cx + 3, 38, 30, P.oakDk);
        g.line(cx - 2, 48, cx - 14, 34, P.oakLo).line(cx - 3, 47, cx - 15, 33, P.oakHi);
        g.line(cx + 2, 44, cx + 15, 30, P.oakLo).line(cx + 1, 43, cx + 14, 29, P.oakMid);

        // Dense sunlit layered emerald canopy (y = 8..52).
        const crown: readonly [number, number, number, number][] = [
          [cx, 18, 16, 11],
          [cx - 14, 28, 13, 10],
          [cx + 14, 26, 13, 10],
          [cx - 16, 40, 11, 9],
          [cx + 16, 39, 11, 9],
          [cx, 32, 17, 11],
          [cx - 4, 43, 12, 8],
          [cx + 6, 42, 11, 8],
        ];
        for (const [bx, by, rx, ry] of crown) {
          g.ellipse(bx, by + 2, rx, ry, P.leafDk);
          g.ellipse(bx, by + 1, rx - 1, ry - 1, P.leafLo);
          g.ellipse(bx, by - 1, rx - 2, ry - 2, P.leafMid);
          g.ellipse(bx - 3, by - 3, Math.max(3, rx - 6), Math.max(2, ry - 5), P.leafHi);
          g.set(bx - 4, by - 4, P.leafGlint);
        }
        // Golden bazaar star-citrus fruits & moonblossoms nestled in the foliage!
        for (const [fx, fy] of [
          [cx - 12, 24],
          [cx + 5, 17],
          [cx + 15, 32],
          [cx - 6, 37],
          [cx + 9, 41],
          [cx - 17, 38],
        ] as const) {
          g.ellipse(fx, fy, 3, 3, P.goldFabricMid);
          g.set(fx - 1, fy - 1, P.goldHi);
          g.set(fx + 1, fy + 1, P.terraMid);
        }
        moonBlossom(g, cx - 2, 13, true);
        moonBlossom(g, cx + 13, 21, false);
        moonBlossom(g, cx - 14, 33, false);

        // Grand banded terracotta & gold amphora pot (y = 66..93).
        ornatePot(g, 14, 66, w - 28, h - 69, "terra");
        // Amphora side handles.
        g.rect(11, 71, 4, 9, P.goldMid).rect(12, 73, 2, 5, null);
        g.rect(w - 15, 71, 4, 9, P.goldLo).rect(w - 14, 73, 2, 5, null);
      });

    case "CACTUS":
      // 16×32 -> 32×64 2×: Crystal-Tipped Sunspire Aloe / Starlight Succulent in a cobalt-gold pot.
      return sized2x("plant-cactus", classic, (g, w, h) => {
        const cx = Math.floor(w / 2);
        // Sculpted ribbed desert cactus/succulent arms.
        g.rrect(cx - 5, 11, 10, 34, P.emeraldLo, 4);
        g.rrect(cx - 4, 12, 6, 32, P.emeraldMid, 3);
        g.vline(cx - 3, 14, 28, P.leafHi);
        // Left & right upright arms.
        g.rrect(3, 18, 7, 15, P.emeraldMid, 3);
        g.rect(8, 28, 6, 5, P.emeraldLo);
        g.vline(5, 19, 12, P.leafHi);
        g.rrect(w - 10, 14, 7, 14, P.emeraldMid, 3);
        g.rect(w - 14, 23, 6, 5, P.emeraldLo);
        g.vline(w - 8, 15, 11, P.leafHi);
        // Tiny golden spines & shimmering crystal dew dots.
        for (let y = 16; y < 40; y += 5) {
          g.set(cx - 4, y, P.goldHi).set(cx + 3, y + 2, P.crystalHi);
        }
        // Magenta-rose crown blossom at the summit!
        moonBlossom(g, cx, 9, false);
        moonBlossom(g, 6, 16, true);
        ornatePot(g, 6, 44, w - 12, h - 46, "lapis");
      });

    case "POT":
      // 16×16 -> 32×32 2×: Compact Moonblossom Herb Crock.
      return sized2x("plant-pot", classic, (g, w, h) => {
        const cx = Math.floor(w / 2);
        // Rosemary & herb rosette.
        g.ellipse(cx, 12, 9, 5, P.leafLo);
        g.ellipse(cx, 10, 8, 4.5, P.leafMid);
        g.ellipse(cx - 2, 9, 5, 3, P.leafHi);
        g.set(cx - 4, 8, P.leafGlint);
        moonBlossom(g, cx + 3, 9, false);
        moonBlossom(g, cx - 4, 11, true);
        ornatePot(g, 6, 16, w - 12, h - 18, "terra");
      });

    case "HANGING_PLANT":
      // 16×32 -> 32×64 2×: Hanging Ivy & Starlight Vine Basket in hammered bronze.
      return sized2x("plant-hanging", classic, (g, w) => {
        const cx = Math.floor(w / 2);
        // Brass hanging ring & suspension chains.
        g.rect(cx - 2, 1, 4, 3, P.goldHi);
        g.line(cx, 3, 7, 19, P.goldMid);
        g.line(cx, 3, w - 8, 19, P.goldLo);
        g.vline(cx, 3, 16, P.goldHi);

        // Lush foliage mound crowning the bronze bowl.
        g.ellipse(cx, 18, 11, 5, P.leafLo);
        g.ellipse(cx, 17, 9, 4, P.leafMid);
        g.ellipse(cx - 2, 16, 6, 2.5, P.leafHi);

        // Hammered bronze planter bowl.
        ornatePot(g, 6, 19, w - 12, 12, "bronze");

        // Trailing ivy vines & luminous cyan starlight tendrils!
        const vines: readonly [number, number][] = [
          [6, 30],
          [11, 36],
          [16, 28],
          [21, 34],
          [25, 24],
        ];
        for (const [vx, len] of vines) {
          for (let i = 0; i < len; i++) {
            const sway = Math.round(Math.sin(i * 0.35 + vx) * 1.4);
            const vy = 22 + i;
            if (vy >= g.h - 2) break;
            g.rect(vx + sway, vy, 2, 2, i % 4 === 0 ? P.leafHi : i % 2 === 0 ? P.leafMid : P.leafLo);
            if (i > 6 && i % 9 === 0) {
              g.rect(vx + sway + 1, vy, 2, 2, (vx + i) % 2 === 0 ? P.blossomHi : P.crystalHi);
            }
          }
        }
      });
  }
}

// ------------------------------------------------------------------ dispatcher

/**
 * Resolve every PropKind in Starlight Bazaar into a bespoke 32-bit (2×) sprite
 * matching classic dimensions and live-overlay anchor geometry.
 */
export function guildProp(p: PropPlacement, L: Layout, classic: () => HTMLCanvasElement): HTMLCanvasElement | null {
  switch (p.kind) {
    // Scrying & Hearth Lounge
    case "tv":
      return scryingMirrorTv(p, L, classic);
    case "couch":
      return tavernSettee(classic);
    case "coffee-table":
      return mosaicCoffeeTable(classic);
    case "piano":
      return bardHarpsichord(classic);
    case "fishtank-stand":
      return koiFountainPlinth(classic);
    case "beanbag-blue":
      return silkFloorCushion(classic, true);
    case "beanbag-pink":
      return silkFloorCushion(classic, false);
    case "armchair":
      return guildWingbackFront(classic);
    case "waiting-armchair":
      return wingbackSide(classic, false);
    case "waiting-armchair-left":
      return wingbackSide(classic, true);

    // Apothecary & Tavern (kitchen)
    case "kitchen-counter":
      return apothecaryCounter(p, classic);
    case "espresso":
      return alembicBrewer(classic);
    case "fridge":
      return frostLarder(classic);
    case "vending":
      return elixirAutomaton(classic);
    case "kitchen-island":
      return barterIsland(p, classic);
    case "stool":
      return tavernBarstool(classic);
    case "cooler":
      return aleKegCooler(classic);

    // War-Table Cartographer Pavilion (meeting)
    case "whiteboard":
      return guildQuestBoard(p, classic);
    case "meeting-table":
      return cartographerTable(classic);
    case "meeting-chair-front":
      return guildOakChair(classic, false, "meeting-chair-front");
    case "meeting-chair-back":
      return guildOakChair(classic, true, "meeting-chair-back");
    case "guest-chair":
      return guildOakChair(classic, true, "guest-chair", true);
    case "plan-rolls":
      return scrollBasket(classic);
    case "glass-front":
      return ornatePartitionFront(p, L, classic);

    // Herald Waiting Alcove & Archive
    case "reception":
      return heraldReceptionDesk(classic);
    case "waiting-sofa":
      return bazaarSetteeFront(classic, `waiting-sofa-${p.w ?? 42}`);
    case "waiting-sofa-back":
      return bazaarSetteeBack(classic, `waiting-sofa-back-${p.w ?? 42}`);
    case "sofa-front":
      return bazaarSetteeFront(classic, "sofa-front");
    case "sofa-back":
      return bazaarSetteeBack(classic, "sofa-back");
    case "waiting-chair":
      return waitingVelvetChair(classic);
    case "bench":
      return plazaBench(classic);
    case "lounge-table":
      return inlaidTable(classic, "lounge-table", "lounge");
    case "side-table":
      return inlaidTable(classic, "side-table", "side");
    case "library-table":
      return inlaidTable(classic, "library-table", "library");

    // Guildmaster Command Pavilion (boss)
    case "boss-desk":
      return guildmasterDesk(p, classic);
    case "boss-chair":
      return guildmasterChair(classic);
    case "dog-bed":
      return familiarCushion(classic);
    case "lamp":
      return starlightBrazierLamp(classic);
    case "bookshelf":
      return grimoireBookcase(classic, "tall");
    case "library-shelf":
      return grimoireBookcase(classic, "library");
    case "low-shelf":
      return grimoireBookcase(classic, "low");
    case "putting-green":
      return runicPuttingMat(p, classic);
    case "cradle":
      return alchemistPendulum(classic);
    case "hoop":
      return scrollTossHoop(classic);

    // Aether Crystal Vault (server)
    case "server-rack":
      return aetherConduitPillar(classic);
    case "ai-rack":
      return starlightCoreMonolith(classic);

    // Bazaar Carnival Nook (games) & Utilities
    case "arcade":
      return runeShrineArcade(classic);
    case "pingpong":
      return tournamentPaddleTable(classic);
    case "dartboard":
      return bazaarArcheryTarget(classic);
    case "cornhole":
      return festivalTossBoard(classic);
    case "printer":
      return clockworkScribePress(classic);
    case "bin":
      return wickerScrollBin(classic);
    case "planter":
      return bazaarPlanterTrough(p, classic);
  }
}
