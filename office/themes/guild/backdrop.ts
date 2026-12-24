// Starlight Bazaar (guild): 32-bit baked backdrop at 2× pixel density.
// Sunlit cobblestone marketplace plaza with inlaid promenade mosaics and
// concentric fountain paving, terraced Guild Hall & sandstone arcade facade,
// jewel-toned embroidered stall rugs, distinct architectural room floors,
// crystal-lattice & mahogany partitions, and gilded 32-bit wall fixtures.

import type { Layout, Rect, Room } from "../../layout.ts";
import type { BackgroundSteps } from "../../theme.ts";
import { clamp } from "../../themekit.ts";
import {
  AWNINGS,
  bevelRect,
  crystalShard,
  ditherRect,
  draw2x,
  Grid,
  h2,
  hiRes,
  markRes,
  mix,
  OUTLINE,
  P,
  RES,
  type AwningTone,
} from "./kit.ts";
import { planOf, type GuildPlan, type GuildStall } from "./plan.ts";

type Ctx = CanvasRenderingContext2D;

const STALL_TONES: readonly AwningTone[] = ["crimson", "sapphire", "emerald", "gold"];

const pxRect = (c: Ctx, x: number, y: number, w: number, h: number, color: string): void => {
  if (w <= 0 || h <= 0) return;
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

const paintGrid2x = (ctx: Ctx, g: Grid, nx: number, ny: number): void => {
  draw2x(ctx, markRes(g.toCanvas(), RES), nx, ny);
};

const overlapsRect = (a: Rect, b: Rect, pad = 0): boolean =>
  a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;

// ------------------------------------------------------------------ fountain plaza stonework

/** Concentric octagonal/elliptical dressed stonework radiating around the Starlight Aether Fountain. */
function drawFountainPlaza(ctx: Ctx, plan: GuildPlan): void {
  const { fountain: fo, plaza } = plan;
  if (fo.rx <= 0 || fo.ry <= 0) return;
  hiRes(ctx, (c) => {
    c.save();
    c.beginPath();
    c.rect(Math.round(plaza.x * 2), Math.round(plaza.y * 2), Math.round(plaza.w * 2), Math.round(plaza.h * 2));
    c.clip();

    const cx = Math.round(fo.x * 2);
    const cy = Math.round(fo.y * 2);
    const rx = Math.round(fo.rx * 2);
    const ry = Math.round(fo.ry * 2);

    const outerRx = rx + 28;
    const outerRy = ry + 18;
    const midRx = rx + 18;
    const midRy = ry + 12;
    const innerRx = rx + 8;
    const innerRy = ry + 6;
    const plinthRx = rx + 2;
    const plinthRy = ry + 2;

    const x0 = Math.max(Math.round(plaza.x * 2), cx - outerRx - 2);
    const x1 = Math.min(Math.round((plaza.x + plaza.w) * 2), cx + outerRx + 2);
    const y0 = Math.max(Math.round(plaza.y * 2), cy - outerRy - 2);
    const y1 = Math.min(Math.round((plaza.y + plaza.h) * 2), cy + outerRy + 2);

    const w = x1 - x0;
    const h = y1 - y0;
    if (w <= 0 || h <= 0) {
      c.restore();
      return;
    }

    const g = new Grid(w, h);
    const wedges = 16;
    const twoPi = Math.PI * 2;
    for (let gy = 0; gy < h; gy++) {
      const py = y0 + gy;
      const dy = py - cy;
      for (let gx = 0; gx < w; gx++) {
        const px = x0 + gx;
        const dx = px - cx;

        // Octagonal-rounded outer curb metric blends ellipse and octagon cleanly.
        const ex = dx / outerRx;
        const ey = dy / outerRy;
        const rEll = Math.hypot(ex, ey);
        const rOct = Math.max(Math.abs(ex), Math.abs(ey), (Math.abs(ex) + Math.abs(ey)) * 0.72);
        const dOuter = rEll * 0.62 + rOct * 0.38;
        if (dOuter > 1.04) continue;

        const ang = (Math.atan2(dy / Math.max(1, ry), dx / Math.max(1, rx)) + twoPi) % twoPi;
        const sectorF = (ang / twoPi) * wedges;
        const sector = Math.floor(sectorF);
        const frac = sectorF - sector;
        const litTopLeft = dx + dy * 1.4 < 0;

        // Outer mortar edge & stone curb ring.
        if (dOuter > 0.99) {
          g.set(gx, gy, P.cobbleGrout);
          continue;
        }
        if (dOuter > 0.87) {
          if (dOuter > 0.95) g.set(gx, gy, litTopLeft ? P.stoneHi : P.stoneDk);
          else if (frac < 0.06) g.set(gx, gy, P.mortar);
          else g.set(gx, gy, (sector & 1) === 0 ? P.stoneMid : P.cobbleA);
          continue;
        }

        const dMid = Math.hypot(dx / midRx, dy / midRy);
        const dInner = Math.hypot(dx / innerRx, dy / innerRy);
        const dPlinth = Math.hypot(dx / plinthRx, dy / plinthRy);

        // Radiating stone slab ring between inner medallion and outer curb.
        if (dInner > 1.0) {
          if (Math.abs(dMid - 1.0) < 0.045 || frac < 0.065) {
            g.set(gx, gy, P.cobbleGrout);
          } else {
            const alt = (sector + (dMid > 1.0 ? 1 : 0)) & 1;
            const slabHi = frac < 0.14 || (dMid > 1.0 && dMid < 1.08);
            const slabLo = frac > 0.91;
            if (alt === 0) {
              g.set(gx, gy, slabHi && litTopLeft ? P.stoneHi : slabLo ? P.stoneLo : P.stoneMid);
            } else {
              g.set(gx, gy, slabHi && litTopLeft ? P.cobbleHi : slabLo ? P.stoneDk : P.cobbleB);
            }
          }
          continue;
        }

        // Gilded bronze ring framing the inner astral slate plinth.
        if (dInner > 0.92) {
          g.set(gx, gy, litTopLeft ? P.goldHi : dInner > 0.96 ? P.goldLo : P.goldMid);
          continue;
        }

        // Inner astral slate medallion right under the fountain basin.
        if (dPlinth > 1.0) {
          const ringSeam = frac < 0.08 && (sector & 1) === 0;
          g.set(gx, gy, ringSeam ? P.slateDk : (sector & 1) === 0 ? P.slateMid : P.slateLo);
          continue;
        }

        // Recessed shadow stone bed directly under the fountain base.
        g.set(gx, gy, dPlinth > 0.9 ? P.indigoNight : P.slateDk);
      }
    }

    // 8 compass gilded diamond studs inset around the radiating stone ring.
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * twoPi;
      const sx = Math.round(cx + Math.cos(a) * ((midRx + innerRx) * 0.52)) - x0;
      const sy = Math.round(cy + Math.sin(a) * ((midRy + innerRy) * 0.52)) - y0;
      g.set(sx, sy - 1, P.goldHi);
      g.set(sx - 1, sy, P.goldMid);
      g.set(sx, sy, i % 2 === 0 ? P.crystalHi : P.goldHi);
      g.set(sx + 1, sy, P.goldLo);
      g.set(sx, sy + 1, P.goldDk);
    }

    c.drawImage(g.toCanvas(), x0, y0);
    c.restore();
  });
}

// ------------------------------------------------------------------ 1. floor

/** Sunlit 32-bit cobblestone marketplace plaza, Grand Bazaar Avenue mosaics, and fountain paving. */
function floor(ctx: Ctx, L: Layout): void {
  const W2 = Math.round(L.W * 2);
  const H2 = Math.round(L.H * 2);
  const plan = planOf(L);

  hiRes(ctx, (c) => {
    // Warm plum-violet grout bed everywhere.
    pxRect(c, 0, 0, W2, H2, P.cobbleGrout);

    // 1. Hand-laid 32-bit bevelled cobblestone courses.
    const rowH = 10;
    const rows = Math.ceil(H2 / rowH);
    for (let row = 0; row < rows; row++) {
      const y = row * rowH;
      const bh = Math.min(rowH - 1, H2 - y);
      if (bh <= 1) continue;
      let x = -Math.floor(h2(row, 17) * 14);
      let col = 0;
      while (x < W2) {
        const k = h2(col * 3 + 1, row * 5 + 3);
        const bw = k < 0.32 ? 12 : k < 0.78 ? 16 : 20;
        const drawW = Math.min(bw - 1, W2 - x);
        if (x + drawW > 0 && drawW >= 3) {
          const sx = Math.max(0, x);
          const sw = Math.min(drawW, x + drawW - sx);
          const tone = h2(col * 11 + row, row * 19 + col);
          const base =
            tone < 0.44
              ? P.cobbleA
              : tone < 0.8
                ? P.cobbleB
                : tone < 0.92
                  ? P.stoneMid
                  : mix(P.cobbleB, P.cobbleLo, 0.32);
          pxRect(c, sx, y, sw, bh, base);
          // Crisp top-left highlight & bottom-right bevel (inset 1px for softly worn corners).
          if (sw >= 4 && bh >= 4) {
            pxRect(c, sx + 1, y, sw - 2, 1, tone > 0.8 ? P.stoneHi : P.cobbleHi);
            pxRect(c, sx, y + 1, 1, bh - 2, P.cobbleHi);
            pxRect(c, sx + 1, y + bh - 1, sw - 1, 1, P.cobbleLo);
            pxRect(c, sx + sw - 1, y + 1, 1, bh - 2, P.cobbleLo);
            // Soft corner chamfer into grout.
            pxRect(c, sx, y, 1, 1, P.cobbleGrout);
            pxRect(c, sx + sw - 1, y + bh - 1, 1, 1, P.cobbleGrout);
          }
          // Subtle mineral fleck, crack, or tiny grout moss tuft.
          const detail = h2(col * 29 + 7, row * 31 + 13);
          if (detail < 0.14 && sw >= 8) {
            pxRect(c, sx + 3, y + 2, 2, 1, P.stoneHi);
          } else if (detail > 0.9 && sw >= 8 && bh >= 6) {
            const cx = sx + 3 + Math.floor(h2(col, row + 99) * (sw - 6));
            pxRect(c, cx, y + 3, 2, 1, P.cobbleLo);
            pxRect(c, cx + 1, y + 4, 2, 1, P.cobbleGrout);
          } else if (detail > 0.82 && detail <= 0.88) {
            // Tiny emerald moss tuft tucked in the grout seam.
            pxRect(c, sx, y + bh - 1, 2, 2, P.mossMid);
            pxRect(c, sx, y + bh - 1, 1, 1, P.mossHi);
          }
        }
        x += bw;
        col++;
      }
    }

    // 2. Grand Bazaar Avenue & Market Promenades (halls and aisles) with inlaid mosaic borders.
    const drawFlagstoneStrip = (rx: number, ry: number, rw: number, rh: number, horizontal: boolean) => {
      pxRect(c, rx, ry, rw, rh, P.cobbleGrout);
      if (horizontal) {
        const step = 22;
        const half = Math.floor(rh / 2);
        for (let r = 0; r < 2; r++) {
          const sy = ry + r * half;
          const sh = r === 0 ? half - 1 : rh - half;
          const off = r === 1 ? 11 : 0;
          for (let sx = rx - off; sx < rx + rw; sx += step) {
            const x0 = Math.max(rx, sx);
            const x1 = Math.min(rx + rw, sx + step - 1);
            const sw = x1 - x0;
            if (sw <= 2 || sh <= 2) continue;
            const col = h2(sx >> 3, sy >> 3) < 0.5 ? P.stoneMid : P.cobbleA;
            pxRect(c, x0, sy, sw, sh, col);
            pxRect(c, x0, sy, sw, 1, P.stoneHi);
            pxRect(c, x0, sy, 1, sh, P.stoneHi);
            pxRect(c, x0, sy + sh - 1, sw, 1, P.stoneLo);
            pxRect(c, x0 + sw - 1, sy, 1, sh, P.stoneLo);
          }
        }
      } else {
        const step = 20;
        const half = Math.floor(rw / 2);
        for (let colIdx = 0; colIdx < 2; colIdx++) {
          const sx = rx + colIdx * half;
          const sw = colIdx === 0 ? half - 1 : rw - half;
          const off = colIdx === 1 ? 10 : 0;
          for (let sy = ry - off; sy < ry + rh; sy += step) {
            const y0 = Math.max(ry, sy);
            const y1 = Math.min(ry + rh, sy + step - 1);
            const sh = y1 - y0;
            if (sw <= 2 || sh <= 2) continue;
            const col = h2(sx >> 3, sy >> 3) < 0.5 ? P.stoneMid : P.cobbleA;
            pxRect(c, sx, y0, sw, sh, col);
            pxRect(c, sx, y0, sw, 1, P.stoneHi);
            pxRect(c, sx, y0, 1, sh, P.stoneHi);
            pxRect(c, sx, y0 + sh - 1, sw, 1, P.stoneLo);
            pxRect(c, sx + sw - 1, y0, 1, sh, P.stoneLo);
          }
        }
      }
    };

    const drawMosaicBorderH = (y: number, x0: number, x1: number) => {
      pxRect(c, x0, y, x1 - x0, 6, P.cobbleGrout);
      pxRect(c, x0, y + 1, x1 - x0, 4, P.stoneHi);
      for (let x = x0; x < x1; x += 12) {
        const bw = Math.min(10, x1 - x);
        if (bw < 6) continue;
        // Sapphire & gold diamond compass tile.
        pxRect(c, x + 1, y + 1, bw - 2, 4, P.sapphireLo);
        pxRect(c, x + 2, y + 2, bw - 4, 2, P.sapphireMid);
        const mx = x + Math.floor(bw / 2);
        pxRect(c, mx - 1, y + 2, 2, 2, P.goldMid);
        pxRect(c, mx - 1, y + 2, 1, 1, P.goldHi);
        pxRect(c, x, y + 1, 1, 4, P.stoneLo);
      }
    };

    const drawMosaicBorderV = (x: number, y0: number, y1: number) => {
      pxRect(c, x, y0, 6, y1 - y0, P.cobbleGrout);
      pxRect(c, x + 1, y0, 4, y1 - y0, P.stoneHi);
      for (let y = y0; y < y1; y += 12) {
        const bh = Math.min(10, y1 - y);
        if (bh < 6) continue;
        pxRect(c, x + 1, y + 1, 4, bh - 2, P.sapphireLo);
        pxRect(c, x + 2, y + 2, 2, bh - 4, P.sapphireMid);
        const my = y + Math.floor(bh / 2);
        pxRect(c, x + 2, my - 1, 2, 2, P.goldMid);
        pxRect(c, x + 2, my - 1, 1, 1, P.goldHi);
        pxRect(c, x + 1, y, 4, 1, P.stoneLo);
      }
    };

    // Vertical aisles first so the main horizontal Grand Bazaar Avenue runs cleanly across.
    for (const ax of L.net.aisles) {
      const cx = Math.round(ax * 2);
      const topY = Math.round((plan?.wallD ?? 56) * 2);
      drawFlagstoneStrip(cx - 8, topY, 16, H2 - topY, false);
      drawMosaicBorderV(cx - 14, topY, H2);
      drawMosaicBorderV(cx + 8, topY, H2);
    }

    // Horizontal Grand Bazaar Avenue(s).
    for (const hy of L.net.halls) {
      const cy = Math.round(hy * 2);
      drawFlagstoneStrip(0, cy - 10, W2, 20, true);
      drawMosaicBorderH(cy - 16, 0, W2);
      drawMosaicBorderH(cy + 10, 0, W2);
    }

    // Compass rose medallions at every hall × aisle bazaar crossroads.
    for (const hy of L.net.halls) {
      for (const ax of L.net.aisles) {
        const cx = Math.round(ax * 2);
        const cy = Math.round(hy * 2);
        pxRect(c, cx - 12, cy - 12, 24, 24, P.cobbleGrout);
        pxRect(c, cx - 11, cy - 11, 22, 22, P.stoneMid);
        pxRect(c, cx - 11, cy - 11, 22, 1, P.stoneHi);
        pxRect(c, cx - 11, cy - 11, 1, 22, P.stoneHi);
        pxRect(c, cx - 11, cy + 10, 22, 1, P.stoneLo);
        pxRect(c, cx + 10, cy - 11, 1, 22, P.stoneLo);
        // Inner sapphire octagon & gilded 4-point star.
        pxRect(c, cx - 8, cy - 8, 16, 16, P.sapphireDk);
        pxRect(c, cx - 7, cy - 7, 14, 14, P.sapphireLo);
        pxRect(c, cx - 2, cy - 8, 4, 16, P.goldLo);
        pxRect(c, cx - 8, cy - 2, 16, 4, P.goldLo);
        pxRect(c, cx - 1, cy - 7, 2, 14, P.goldMid);
        pxRect(c, cx - 7, cy - 1, 14, 2, P.goldMid);
        pxRect(c, cx - 3, cy - 3, 6, 6, P.goldHi);
        pxRect(c, cx - 1, cy - 1, 2, 2, P.crystalHi);
      }
    }

    // Subtle limestone square framing curb around the Starlight Plaza.
    if (plan) {
      const px0 = Math.round(plan.plaza.x * 2);
      const py0 = Math.round(plan.plaza.y * 2);
      const pw = Math.round(plan.plaza.w * 2);
      const ph = Math.round(plan.plaza.h * 2);
      pxRect(c, px0, py0, pw, 2, P.stoneLo);
      pxRect(c, px0, py0 + ph - 2, pw, 2, P.stoneHi);
      pxRect(c, px0, py0, 2, ph, P.stoneHi);
      pxRect(c, px0 + pw - 2, py0, 2, ph, P.stoneLo);
    }
  });

  // 3. Concentric octagonal/circular plaza stonework around the Starlight Aether Fountain.
  if (plan) drawFountainPlaza(ctx, plan);
}

// ------------------------------------------------------------------ 2. wall

/** Grand terraced 32-bit Guild Hall & Sandstone Arcade Facade along `L.segments`. */
function wall(ctx: Ctx, L: Layout): void {
  const plan = planOf(L);
  const archways: Rect[] =
    plan?.archways ??
    L.wall.windows.map((w) => ({ x: Math.max(2, w.x - 4), y: Math.max(3, w.y - 4), w: w.w + 8, h: w.h + 8 }));

  hiRes(ctx, (c) => {
    // 1. Segment facades: scalloped roof eave overhang, half-timber plaster, ashlar dado & AO shadow.
    L.segments.forEach((sg, segIdx) => {
      const X0 = Math.round(sg.x0 * 2);
      const X1 = Math.round(sg.x1 * 2);
      const W = X1 - X0;
      const D = Math.round(sg.depth * 2);
      const dadoTop = D - 34;
      const eaveBot = 10;
      const isSlateWing = segIdx === 1;

      // Upper warm cream plaster field.
      pxRect(c, X0, eaveBot, W, dadoTop - eaveBot, P.parchMid);
      // Subtle plaster highlight & aged stucco dither flecks.
      pxRect(c, X0, eaveBot, W, 3, mix(P.parchMid, P.stoneLo, 0.35));
      for (let y = eaveBot + 4; y < dadoTop - 6; y += 6) {
        for (let x = X0 + 4 + ((y * 7 + segIdx * 5) % 14); x < X1 - 4; x += 14) {
          const k = h2(x >> 2, y >> 2);
          pxRect(c, x, y, k < 0.5 ? 3 : 2, 1, k < 0.45 ? P.parchHi : P.parchLo);
        }
      }

      // Half-timber vertical posts and diagonal decorative X/V bracing struts.
      const bayW = 52;
      for (let x = X0 + 18; x < X1 - 10; x += bayW) {
        pxRect(c, x, eaveBot, 6, dadoTop - eaveBot, P.mahogMid);
        pxRect(c, x, eaveBot, 1, dadoTop - eaveBot, P.mahogHi);
        pxRect(c, x + 5, eaveBot, 1, dadoTop - eaveBot, P.mahogDk);
        // Diagonal timber knee-braces in the upper spandrel corners.
        for (let step = 0; step < 10; step++) {
          const bxL = x - 1 - step;
          const bxR = x + 6 + step;
          const by = eaveBot + 12 - step;
          if (bxL > X0 + 2) {
            pxRect(c, bxL, by, 2, 2, P.mahogMid);
            pxRect(c, bxL, by, 1, 1, P.mahogHi);
          }
          if (bxR + 2 < X1 - 2) {
            pxRect(c, bxR, by, 2, 2, P.mahogMid);
            pxRect(c, bxR, by, 1, 1, P.mahogHi);
          }
        }
      }
      // Mid-wall decorative sandstone/oak stringcourse rail above dado.
      pxRect(c, X0, dadoTop - 6, W, 6, P.mahogMid);
      pxRect(c, X0, dadoTop - 6, W, 1, P.oakHi);
      pxRect(c, X0, dadoTop - 5, W, 1, P.mahogHi);
      pxRect(c, X0, dadoTop - 1, W, 1, P.mahogDk);
      for (let x = X0 + 12; x < X1 - 8; x += 26) {
        pxRect(c, x, dadoTop - 4, 2, 2, P.goldMid);
        pxRect(c, x, dadoTop - 4, 1, 1, P.goldHi);
      }

      // Roof eave cornice overhang with terracotta / indigo-slate tile scallops & oak corbels.
      const tileHi = isSlateWing ? P.slateHi : P.terraHi;
      const tileMid = isSlateWing ? P.slateMid : P.terraMid;
      const tileLo = isSlateWing ? P.slateLo : P.terraLo;
      const tileDk = isSlateWing ? P.slateDk : P.terraDk;
      pxRect(c, X0, 0, W, 8, tileMid);
      pxRect(c, X0, 0, W, 2, tileHi);
      pxRect(c, X0, 4, W, 1, tileLo);
      for (let tx = X0; tx < X1; tx += 8) {
        const tw = Math.min(8, X1 - tx);
        // Tile course ridges & rounded bottom scallops.
        pxRect(c, tx, 0, 1, 7, tileDk);
        if (tw >= 4) pxRect(c, tx + 2, 1, tw - 3, 2, tileHi);
        if (tw >= 5) {
          pxRect(c, tx + 1, 7, tw - 2, 2, tileLo);
          pxRect(c, tx + 2, 8, tw - 4, 2, tileDk);
          pxRect(c, tx + 2, 9, tw - 4, 1, OUTLINE);
        }
      }
      // Carved oak fascia & corbel brackets under the eave.
      pxRect(c, X0, 9, W, 2, P.mahogLo);
      pxRect(c, X0, 9, W, 1, P.oakHi);
      pxRect(c, X0, 11, W, 1, OUTLINE);
      for (let cx = X0 + 8; cx < X1 - 8; cx += 22) {
        pxRect(c, cx, 11, 4, 4, P.mahogMid);
        pxRect(c, cx, 11, 1, 3, P.oakHi);
        pxRect(c, cx + 1, 14, 2, 1, P.mahogDk);
        pxRect(c, cx + 1, 15, 3, 2, "rgba(24,16,40,0.2)");
      }

      // Lower dressed ashlar stone dado course.
      pxRect(c, X0, dadoTop, W, 4, P.stoneMid);
      pxRect(c, X0, dadoTop, W, 1, P.stoneHi);
      pxRect(c, X0, dadoTop + 3, W, 1, P.mortar);

      const ashlarY = dadoTop + 4;
      const ashlarH = D - ashlarY - 4;
      pxRect(c, X0, ashlarY, W, ashlarH, P.mortar);
      const courseH = 10;
      const numCourses = Math.max(1, Math.ceil(ashlarH / courseH));
      for (let r = 0; r < numCourses; r++) {
        const y = ashlarY + r * courseH;
        const bh = Math.min(courseH - 1, ashlarY + ashlarH - y);
        if (bh <= 1) continue;
        const off = (r & 1) === 1 ? 14 : 0;
        for (let bx = X0 - off; bx < X1; bx += 28) {
          const sx = Math.max(X0, bx);
          const ex = Math.min(X1, bx + 27);
          const sw = ex - sx;
          if (sw <= 2) continue;
          const k = h2((bx >> 3) + segIdx * 17, r * 13 + 3);
          const stone = k < 0.35 ? P.stoneMid : k < 0.75 ? P.cobbleA : P.stoneLo;
          pxRect(c, sx, y, sw, bh, stone);
          pxRect(c, sx, y, sw, 1, P.stoneHi);
          pxRect(c, sx, y, 1, bh, P.stoneHi);
          pxRect(c, sx, y + bh - 1, sw, 1, P.stoneDk);
          pxRect(c, sx + sw - 1, y, 1, bh, P.stoneDk);
        }
      }
      // Dressed stone plinth base rail & floor ambient occlusion shadow.
      pxRect(c, X0, D - 4, W, 3, P.stoneDk);
      pxRect(c, X0, D - 4, W, 1, P.stoneLo);
      pxRect(c, X0, D - 1, W, 1, P.outline);
      pxRect(c, X0, D, W, 4, "rgba(24,16,40,0.26)");
      pxRect(c, X0, D + 4, W, 4, "rgba(24,16,40,0.12)");
    });

    // 2. Sandstone Arcade Archways (`plan.archways`) with bevelled voussoirs & gilded keystones.
    for (const ar of archways) {
      const isWinArch = L.wall.windows.some((w) => overlapsRect(ar, w, 1));
      const ax = Math.round(ar.x * 2);
      const ay = Math.max(12, Math.round(ar.y * 2));
      const aw = Math.round(ar.w * 2);
      const ah = Math.round((ar.y + ar.h) * 2) - ay;
      if (aw < 20 || ah < 20) continue;

      const cx = ax + Math.floor(aw / 2);
      const rxOuter = Math.floor(aw / 2);
      const rxInner = Math.max(6, rxOuter - 6);
      // Window arches use a graceful shallow elliptical arch so voussoirs frame the window crown cleanly;
      // narrow blind arcade bays use classic full semicircular arches.
      const ryOuter = isWinArch ? clamp(Math.floor(ah * 0.2), 10, 16) : Math.min(rxOuter, Math.floor(ah * 0.34));
      const ryInner = Math.max(5, ryOuter - 5);
      const springY = ay + ryOuter;
      const botY = ay + ah;

      // Blind arcade recessed niche interior (skip for window arches so sky glass stays clear).
      if (!isWinArch) {
        const ng = new Grid(aw, ah);
        const lcx = Math.floor(aw / 2);
        const lSpring = ryOuter;
        for (let py = 5; py < ah - 3; py++) {
          let half = rxInner;
          if (py < lSpring) {
            const ny = (lSpring - py) / Math.max(1, ryInner);
            if (ny >= 1) continue;
            half = Math.floor(rxInner * Math.sqrt(1 - ny * ny));
          }
          const nx0 = lcx - half;
          const nw = half * 2;
          if (nw <= 0) continue;
          if (py < 12) {
            ditherRect(ng, nx0, py, nw, 1, P.stoneDk, P.stoneLo);
          } else {
            ng.rect(nx0, py, nw, 1, P.stoneLo);
            if (py >= lSpring + 2 && nw > 6) {
              ng.rect(nx0 + 2, py, nw - 4, 1, mix(P.parchLo, P.stoneLo, 0.45));
            }
          }
        }
        // Subtle diamond stone tracery inside the blind niche.
        const midY = Math.round((lSpring + ah) * 0.52);
        ng.rect(lcx - 1, midY - 6, 2, 12, P.stoneMid);
        ng.rect(lcx - 5, midY - 1, 10, 2, P.stoneMid);
        ng.rect(lcx - 1, midY - 1, 2, 2, P.goldMid);
        c.drawImage(ng.toCanvas(), ax, ay);
        // Niche sill ledge.
        pxRect(c, ax - 1, botY - 3, aw + 2, 4, P.stoneMid);
        pxRect(c, ax - 1, botY - 3, aw + 2, 1, P.stoneHi);
        pxRect(c, ax - 1, botY, aw + 2, 1, OUTLINE);
      }

      // Flanking stone pilaster jambs from springing line down to base.
      const jambH = Math.max(4, botY - springY);
      for (const side of [0, 1] as const) {
        const jx = side === 0 ? ax : ax + aw - 6;
        pxRect(c, jx, springY, 6, jambH, P.stoneMid);
        pxRect(c, jx, springY, 1, jambH, OUTLINE);
        pxRect(c, jx + 5, springY, 1, jambH, OUTLINE);
        pxRect(c, jx + 1, springY, 1, jambH, P.stoneHi);
        pxRect(c, jx + 4, springY, 1, jambH, P.stoneLo);
        for (let jy = springY + 8; jy < botY - 2; jy += 9) {
          pxRect(c, jx + 1, jy, 4, 1, P.mortar);
        }
        // Molded stone impost capital where arch springs.
        pxRect(c, jx - 1, springY - 2, 8, 3, P.stoneHi);
        pxRect(c, jx - 1, springY + 1, 8, 1, P.stoneDk);
        pxRect(c, jx, springY - 1, 6, 1, P.goldMid);
      }

      // Elliptical/semicircular bevelled sandstone voussoirs.
      for (let py = ay - 1; py <= springY; py++) {
        const dy = springY - py;
        for (let px = ax - 1; px <= ax + aw + 1; px++) {
          const dx = px - cx;
          const dOut = Math.hypot(dx / Math.max(1, rxOuter), dy / Math.max(1, ryOuter));
          const dIn = Math.hypot(dx / Math.max(1, rxInner), dy / Math.max(1, ryInner));
          if (dIn < 0.96 || dOut > 1.06) continue;
          if (dOut > 0.99 || dIn < 1.03) {
            pxRect(c, px, py, 1, 1, OUTLINE);
            continue;
          }
          const ang = Math.atan2(dy / Math.max(1, ryOuter), dx / Math.max(1, rxOuter)); // 0..PI
          const vIdx = Math.floor((ang / Math.PI) * 9);
          const vFrac = (ang / Math.PI) * 9 - vIdx;
          if (vFrac < 0.08 && vIdx > 0) {
            pxRect(c, px, py, 1, 1, P.mortar);
          } else {
            const lit = dx < 2 && dOut > 0.82;
            const col = (vIdx & 1) === 0 ? (lit ? P.stoneHi : P.stoneMid) : lit ? P.cobbleHi : P.cobbleA;
            pxRect(c, px, py, 1, 1, col);
          }
        }
      }

      // Gilded crown keystone at arch apex with a tiny astral crystal stud.
      const kx = cx - 4;
      const ky = Math.max(10, ay - 2);
      pxRect(c, kx - 1, ky - 1, 10, 8, OUTLINE);
      pxRect(c, kx, ky, 8, 6, P.goldMid);
      pxRect(c, kx, ky, 8, 1, P.goldHi);
      pxRect(c, kx, ky, 1, 6, P.goldHi);
      pxRect(c, kx + 1, ky + 5, 7, 1, P.goldLo);
      pxRect(c, kx + 7, ky + 1, 1, 5, P.goldDk);
      pxRect(c, kx + 3, ky + 2, 2, 2, P.crystalMid);
      pxRect(c, kx + 3, ky + 2, 1, 1, P.crystalGlint);
    }

    // 3. Fluted Stone Piers at `L.wall.pillars` with carved bases & gilded/magitek capitals.
    for (const px of L.wall.pillars) {
      const left = L.segments.find((s) => s.x1 === px);
      const right = L.segments.find((s) => s.x0 === px);
      const d = Math.max(left?.depth ?? 64, right?.depth ?? 64);
      const cx = Math.round(px * 2);
      const D = Math.round(d * 2);
      const x0 = cx - 10;
      const pw = 20;

      // Cast pier shadow onto cobblestone floor.
      pxRect(c, x0 - 2, D + 6, pw + 5, 5, "rgba(24,16,40,0.28)");

      // Fluted stone column shaft.
      pxRect(c, x0 - 1, 0, pw + 2, D + 4, P.outline);
      pxRect(c, x0, 0, pw, D + 4, P.stoneMid);
      // Vertical flutes (lit on left, shaded on right).
      pxRect(c, x0, 14, 3, D - 24, P.stoneHi);
      pxRect(c, x0 + 4, 18, 2, D - 30, P.stoneLo);
      pxRect(c, x0 + 6, 18, 2, D - 30, P.stoneHi);
      pxRect(c, x0 + 9, 18, 2, D - 30, P.stoneLo);
      pxRect(c, x0 + 11, 18, 2, D - 30, P.stoneHi);
      pxRect(c, x0 + 14, 18, 2, D - 30, P.stoneDk);
      pxRect(c, x0 + 17, 14, 3, D - 24, P.stoneDk);
      // Horizontal drum seams.
      for (let sy = 34; sy < D - 18; sy += 22) {
        pxRect(c, x0, sy, pw, 1, P.mortar);
        pxRect(c, x0, sy + 1, pw - 2, 1, P.stoneHi);
      }

      // Gilded / magitek capital near the eave.
      pxRect(c, x0 - 3, 6, pw + 6, 14, P.outline);
      pxRect(c, x0 - 2, 7, pw + 4, 4, P.stoneHi);
      pxRect(c, x0 - 1, 11, pw + 2, 4, P.goldMid);
      pxRect(c, x0 - 1, 11, pw + 2, 1, P.goldHi);
      pxRect(c, x0 - 1, 14, pw + 2, 1, P.goldLo);
      pxRect(c, x0, 15, pw, 4, P.stoneMid);
      pxRect(c, x0, 18, pw, 1, P.stoneDk);
      // Tiny cyan aether medallion inset in capital center.
      pxRect(c, cx - 2, 11, 4, 4, P.crystalLo);
      pxRect(c, cx - 1, 12, 2, 2, P.crystalHi);
      pxRect(c, cx - 1, 12, 1, 1, P.crystalGlint);

      // Carved stepped column plinth & base.
      pxRect(c, x0 - 3, D - 10, pw + 6, 17, P.outline);
      pxRect(c, x0 - 2, D - 9, pw + 4, 3, P.goldMid);
      pxRect(c, x0 - 2, D - 9, pw + 4, 1, P.goldHi);
      pxRect(c, x0 - 2, D - 6, pw + 4, 7, P.stoneMid);
      pxRect(c, x0 - 2, D - 6, 3, 7, P.stoneHi);
      pxRect(c, x0 + pw - 1, D - 6, 3, 7, P.stoneDk);
      pxRect(c, x0 - 3, D + 1, pw + 6, 5, P.stoneLo);
      pxRect(c, x0 - 3, D + 1, pw + 6, 1, P.stoneHi);
      pxRect(c, x0 - 3, D + 5, pw + 6, 1, P.stoneDk);
    }
  });
}

// ------------------------------------------------------------------ 3. pods (stall rugs)

/** Render a 32-bit embroidered bazaar rug / mosaic floor mat at 2× detail. */
function drawEmbroideredRug(
  ctx: Ctx,
  r: Rect,
  pal: { hi: string; mid: string; lo: string; dk: string },
  opts: { fringeX?: boolean; fringeY?: boolean; goldBorder?: boolean; corners?: boolean } = {},
): void {
  const x0 = Math.round(r.x * 2);
  const y0 = Math.round(r.y * 2);
  const w = Math.round(r.w * 2);
  const h = Math.round(r.h * 2);
  if (w < 16 || h < 16) return;

  hiRes(ctx, (c) => {
    // Soft floor drop shadow.
    pxRect(c, x0 + 2, y0 + 2, w, h, "rgba(24,16,40,0.22)");

    // Tasseled linen & gold fringe.
    if (opts.fringeY) {
      for (let fx = x0 + 3; fx < x0 + w - 3; fx += 4) {
        const col = ((fx >> 2) & 1) === 0 ? P.linenHi : P.goldHi;
        const sh = ((fx >> 2) & 1) === 0 ? P.linenLo : P.goldLo;
        pxRect(c, fx, y0 - 3, 2, 3, col);
        pxRect(c, fx, y0 - 1, 2, 1, sh);
        pxRect(c, fx, y0 + h, 2, 3, col);
        pxRect(c, fx, y0 + h + 2, 2, 1, sh);
      }
    }
    if (opts.fringeX) {
      for (let fy = y0 + 3; fy < y0 + h - 3; fy += 4) {
        const col = ((fy >> 2) & 1) === 0 ? P.linenHi : P.goldHi;
        const sh = ((fy >> 2) & 1) === 0 ? P.linenLo : P.goldLo;
        pxRect(c, x0 - 3, fy, 3, 2, col);
        pxRect(c, x0 - 3, fy + 1, 1, 1, sh);
        pxRect(c, x0 + w, fy, 3, 2, col);
        pxRect(c, x0 + w + 2, fy + 1, 1, 1, sh);
      }
    }

    // Outer hem & gilded border frame.
    pxRect(c, x0, y0, w, h, P.outline);
    pxRect(c, x0 + 1, y0 + 1, w - 2, h - 2, pal.dk);
    pxRect(c, x0 + 3, y0 + 3, w - 6, h - 6, pal.lo);

    if (opts.goldBorder !== false) {
      // Hammered-gold embroidered frame.
      pxRect(c, x0 + 5, y0 + 5, w - 10, h - 10, P.goldMid);
      pxRect(c, x0 + 5, y0 + 5, w - 10, 1, P.goldHi);
      pxRect(c, x0 + 5, y0 + 5, 1, h - 10, P.goldHi);
      pxRect(c, x0 + 7, y0 + 7, w - 14, h - 14, pal.dk);
      // Repeating woven stitch beads along border.
      for (let sx = x0 + 8; sx < x0 + w - 8; sx += 6) {
        pxRect(c, sx, y0 + 3, 2, 1, P.goldHi);
        pxRect(c, sx, y0 + h - 4, 2, 1, P.goldMid);
      }
      for (let sy = y0 + 8; sy < y0 + h - 8; sy += 6) {
        pxRect(c, x0 + 3, sy, 1, 2, P.goldHi);
        pxRect(c, x0 + w - 4, sy, 1, 2, P.goldMid);
      }
    }

    // Inner plush woven field.
    const pad = opts.goldBorder !== false ? 9 : 5;
    const fx0 = x0 + pad;
    const fy0 = y0 + pad;
    const fw = w - pad * 2;
    const fh = h - pad * 2;
    if (fw <= 4 || fh <= 4) return;
    pxRect(c, fx0, fy0, fw, fh, pal.mid);

    // Subtle woven textile striation.
    for (let y = fy0 + 1; y < fy0 + fh; y += 3) {
      pxRect(c, fx0, y, fw, 1, mix(pal.mid, pal.lo, 0.28));
    }

    // Ornamental corner flourishes (Guildmaster / Royal carpets).
    if (opts.corners && fw >= 26 && fh >= 26) {
      const cornerCoords: [number, number, number, number][] = [
        [fx0 + 2, fy0 + 2, 1, 1],
        [fx0 + fw - 3, fy0 + 2, -1, 1],
        [fx0 + 2, fy0 + fh - 3, 1, -1],
        [fx0 + fw - 3, fy0 + fh - 3, -1, -1],
      ];
      for (const [cx, cy, sx, sy] of cornerCoords) {
        for (let i = 0; i < 9; i++) {
          pxRect(c, cx + sx * i, cy, 1, 1, i < 5 ? P.goldHi : P.goldMid);
          pxRect(c, cx, cy + sy * i, 1, 1, i < 5 ? P.goldHi : P.goldMid);
        }
        pxRect(c, cx + sx * 3, cy + sy * 3, 2, 2, P.goldHi);
        pxRect(c, cx + sx * 5, cy + sy * 2, 1, 1, P.linenHi);
        pxRect(c, cx + sx * 2, cy + sy * 5, 1, 1, P.linenHi);
      }
    }

    // Woven geometric diamond motifs across the rug field.
    const stepX = 18;
    const stepY = 18;
    for (let dy = fy0 + 9; dy < fy0 + fh - 7; dy += stepY) {
      const rowOff = (((dy - fy0) / stepY) | 0) % 2 === 1 ? Math.floor(stepX / 2) : 0;
      for (let dx = fx0 + 9 + rowOff; dx < fx0 + fw - 7; dx += stepX) {
        pxRect(c, dx, dy - 3, 1, 7, pal.hi);
        pxRect(c, dx - 3, dy, 7, 1, pal.hi);
        pxRect(c, dx - 2, dy - 1, 5, 3, pal.lo);
        pxRect(c, dx - 1, dy - 2, 3, 5, pal.lo);
        pxRect(c, dx - 1, dy - 1, 3, 3, P.goldMid);
        pxRect(c, dx, dy, 1, 1, P.linenHi);
      }
    }
  });
}

function pods(ctx: Ctx, L: Layout): void {
  const plan = planOf(L);
  const stalls: GuildStall[] =
    plan?.stalls ??
    L.pods.flatMap((pod, rowIdx) => {
      const cols = Math.max(1, Math.round(pod.w / 48));
      const colW = Math.floor(pod.w / cols);
      return Array.from({ length: cols }, (_, c) => ({
        x: pod.x + c * colW,
        y: pod.y,
        w: c === cols - 1 ? pod.w - c * colW : colW,
        h: pod.h,
        color: STALL_TONES[(rowIdx * 3 + c) % STALL_TONES.length]!,
        kind: "curios" as const,
      }));
    });

  for (const st of stalls) {
    const ramp = AWNINGS[st.color];
    // Inset slightly horizontally so each market stall displays its own distinct bordered mat.
    drawEmbroideredRug(
      ctx,
      { x: st.x + 1, y: st.y + 3, w: Math.max(16, st.w - 2), h: Math.max(16, st.h - 5) },
      ramp,
      { fringeY: true, goldBorder: true },
    );
  }
}

// ------------------------------------------------------------------ 4. rooms

function room(ctx: Ctx, rm: Room, L: Layout): void {
  const r = rm.rect;
  const plan = planOf(L);
  const x0 = Math.round(r.x * 2);
  const y0 = Math.round(r.y * 2);
  const w = Math.round(r.w * 2);
  const h = Math.round(r.h * 2);
  if (w <= 0 || h <= 0) return;

  switch (rm.kind) {
    case "meeting": {
      // War-Table Cartographer Pavilion: wide dark mahogany planks + brass inlay compass rose.
      hiRes(ctx, (c) => {
        pxRect(c, x0, y0, w, h, P.mahogDk);
        const plankH = 12;
        for (let py = y0, row = 0; py < y0 + h; py += plankH, row++) {
          const ph = Math.min(plankH - 1, y0 + h - py);
          if (ph <= 1) continue;
          const off = (row * 37) % 64;
          for (let px = x0 - off; px < x0 + w; px += 64) {
            const sx = Math.max(x0, px);
            const ex = Math.min(x0 + w, px + 63);
            const sw = ex - sx;
            if (sw <= 1) continue;
            const k = h2(px >> 4, row * 7 + 5);
            const col = k < 0.35 ? P.mahogLo : k > 0.8 ? mix(P.mahogMid, P.mahogHi, 0.35) : P.mahogMid;
            pxRect(c, sx, py, sw, ph, col);
            pxRect(c, sx, py, sw, 1, P.mahogHi);
            pxRect(c, sx, py + ph - 1, sw, 1, P.mahogDk);
            // Tiny brass floor dowel pegs near plank ends.
            if (sx === px && sw >= 8 && ph >= 6) {
              pxRect(c, sx + 2, py + 2, 1, 1, P.goldLo);
              pxRect(c, sx + 2, py + ph - 3, 1, 1, P.goldLo);
            }
          }
        }
        // Inlaid brass perimeter hairline.
        pxRect(c, x0 + 4, y0 + 4, w - 8, 1, P.goldLo);
        pxRect(c, x0 + 4, y0 + h - 5, w - 8, 1, P.goldLo);
        pxRect(c, x0 + 4, y0 + 4, 1, h - 8, P.goldLo);
        pxRect(c, x0 + w - 5, y0 + 4, 1, h - 8, P.goldLo);

        // Centered brass inlay compass rose.
        const cx = x0 + Math.floor(w / 2);
        const cy = y0 + Math.floor(h / 2) + 8;
        const rad = clamp(Math.floor(Math.min(w, h) * 0.24), 18, 42);
        const g = new Grid(rad * 2 + 4, rad * 2 + 4);
        const gc = rad + 2;
        for (let a = 0; a < 96; a++) {
          const ang = (a / 96) * Math.PI * 2;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          g.set(gc + ca * rad, gc + sa * rad, P.goldMid);
          g.set(gc + ca * (rad - 1), gc + sa * (rad - 1), P.goldLo);
          g.set(gc + ca * (rad * 0.62), gc + sa * (rad * 0.62), P.goldLo);
          if (a % 12 === 0) {
            g.set(gc + ca * (rad - 3), gc + sa * (rad - 3), P.goldHi);
          }
        }
        // Intercardinal rays (NE, SE, SW, NW).
        const diag = Math.round(rad * 0.68);
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
          g.line(gc, gc, gc + sx * diag, gc + sy * diag, P.copperMid);
          g.line(gc + sx, gc, gc + sx * (diag - 2), gc + sy * (diag - 3), P.goldLo);
        }
        // Cardinal compass needles (N, S, E, W).
        const card = rad - 2;
        for (let i = 1; i <= card; i++) {
          const hw = Math.max(0, Math.round((1 - i / card) * 4));
          for (let d = -hw; d <= hw; d++) {
            // North & South
            g.set(gc + d, gc - i, d < 0 ? P.goldHi : P.goldLo);
            g.set(gc + d, gc + i, d < 0 ? P.goldMid : P.goldDk);
            // West & East
            g.set(gc - i, gc + d, d < 0 ? P.goldHi : P.goldLo);
            g.set(gc + i, gc + d, d < 0 ? P.goldMid : P.goldDk);
          }
        }
        g.ellipse(gc, gc, 3.2, 3.2, P.goldHi);
        g.ellipse(gc, gc, 1.5, 1.5, P.crystalMid);
        g.set(gc, gc - 1, P.crystalGlint);
        c.drawImage(g.toCanvas(), cx - gc, cy - gc);
      });
      break;
    }

    case "kitchen": {
      // Apothecary & Tavern Row: warm terracotta & sandstone checkerboard hearth tiles.
      hiRes(ctx, (c) => {
        pxRect(c, x0, y0, w, h, P.mortar);
        const tile = 14;
        for (let ty = y0, ry = 0; ty < y0 + h; ty += tile, ry++) {
          const th = Math.min(tile - 1, y0 + h - ty);
          if (th <= 1) continue;
          for (let tx = x0, rx = 0; tx < x0 + w; tx += tile, rx++) {
            const tw = Math.min(tile - 1, x0 + w - tx);
            if (tw <= 1) continue;
            const isTerra = ((rx + ry) & 1) === 0;
            const k = h2(rx * 5 + 3, ry * 7 + 11);
            const base = isTerra
              ? k < 0.25
                ? mix(P.terraMid, P.terraLo, 0.25)
                : P.terraMid
              : k < 0.25
                ? P.cobbleA
                : P.stoneMid;
            const hi = isTerra ? P.terraHi : P.stoneHi;
            const lo = isTerra ? P.terraLo : P.stoneLo;
            pxRect(c, tx, ty, tw, th, base);
            pxRect(c, tx, ty, tw, 1, hi);
            pxRect(c, tx, ty, 1, th, hi);
            pxRect(c, tx, ty + th - 1, tw, 1, lo);
            pxRect(c, tx + tw - 1, ty, 1, th, lo);
            // Subtle glaze highlight gleam on select tiles.
            if (k > 0.72 && tw >= 8 && th >= 8) {
              pxRect(c, tx + 2, ty + 2, 3, 1, isTerra ? P.copperHi : P.parchHi);
              pxRect(c, tx + 2, ty + 3, 1, 1, isTerra ? P.copperHi : P.parchHi);
            }
            // Tiny inlaid corner diamond where 4 tiles meet.
            if (tx > x0 && ty > y0) {
              pxRect(c, tx - 1, ty - 1, 2, 2, P.goldLo);
            }
          }
        }
        // Dark terracotta curb framing the hearth kitchen.
        pxRect(c, x0, y0, w, 2, P.terraDk);
        pxRect(c, x0, y0 + h - 2, w, 2, P.terraDk);
        pxRect(c, x0, y0, 2, h, P.terraDk);
        pxRect(c, x0 + w - 2, y0, 2, h, P.terraDk);
      });
      break;
    }

    case "waiting": {
      // Herald Waiting Alcove: lush royal-sapphire & gold-bordered woven carpet with fringe.
      drawEmbroideredRug(
        ctx,
        { x: r.x + 2, y: r.y + 2, w: Math.max(16, r.w - 4), h: Math.max(16, r.h - 4) },
        AWNINGS.sapphire,
        { fringeX: true, goldBorder: true, corners: true },
      );
      break;
    }

    case "boss": {
      // Guildmaster Command Pavilion: inlaid dark oak parquet + regal crimson & gold brocade carpet.
      hiRes(ctx, (c) => {
        pxRect(c, x0, y0, w, h, P.mahogDk);
        const sq = 16;
        for (let py = y0, ry = 0; py < y0 + h; py += sq, ry++) {
          const sh = Math.min(sq, y0 + h - py);
          for (let px = x0, rx = 0; px < x0 + w; px += sq, rx++) {
            const sw = Math.min(sq, x0 + w - px);
            const horiz = ((rx + ry) & 1) === 0;
            if (horiz) {
              for (let s = 0; s < sh; s += 4) {
                const bh = Math.min(3, sh - s);
                const col = (s & 4) === 0 ? P.oakLo : P.mahogMid;
                pxRect(c, px, py + s, Math.max(1, sw - 1), bh, col);
                pxRect(c, px, py + s, Math.max(1, sw - 1), 1, (s & 4) === 0 ? P.oakMid : P.mahogHi);
              }
            } else {
              for (let s = 0; s < sw; s += 4) {
                const bw = Math.min(3, sw - s);
                const col = (s & 4) === 0 ? P.mahogLo : P.oakLo;
                pxRect(c, px + s, py, bw, Math.max(1, sh - 1), col);
                pxRect(c, px + s, py, 1, Math.max(1, sh - 1), (s & 4) === 0 ? P.mahogMid : P.oakMid);
              }
            }
          }
        }
        // Gilded wood border fillet around parquet edge.
        pxRect(c, x0 + 3, y0 + 3, w - 6, 1, P.goldLo);
        pxRect(c, x0 + 3, y0 + h - 4, w - 6, 1, P.goldLo);
        pxRect(c, x0 + 3, y0 + 3, 1, h - 6, P.goldLo);
        pxRect(c, x0 + w - 4, y0 + 3, 1, h - 6, P.goldLo);
      });

      const rugRect: Rect = plan?.carpet[0] ?? {
        x: r.x + Math.max(8, Math.round((r.w - Math.min(r.w - 20, 114)) / 2)),
        y: r.y + Math.min(20, Math.round(r.h * 0.18)),
        w: Math.max(36, Math.min(r.w - 20, 114)),
        h: Math.max(32, Math.min(r.h - 30, 68)),
      };
      drawEmbroideredRug(ctx, rugRect, AWNINGS.crimson, { fringeX: true, goldBorder: true, corners: true });

      // Central gilded brocade star medallion on the Guildmaster's rug.
      hiRes(ctx, (c) => {
        const cx = Math.round((rugRect.x + rugRect.w / 2) * 2);
        const cy = Math.round((rugRect.y + rugRect.h / 2) * 2);
        const rx = Math.min(24, Math.floor(rugRect.w * 0.42));
        const ry = Math.min(14, Math.floor(rugRect.h * 0.38));
        if (rx < 8 || ry < 6) return;
        const g = new Grid(rx * 2 + 4, ry * 2 + 4);
        const gcX = rx + 2;
        const gcY = ry + 2;
        g.ellipse(gcX, gcY, rx, ry, P.goldLo);
        g.ellipse(gcX, gcY, rx - 2, ry - 1.5, P.goldHi);
        g.ellipse(gcX, gcY, rx - 3.5, ry - 2.8, P.crimsonDk);
        g.ellipse(gcX, gcY, rx - 5.5, ry - 4.2, P.crimsonLo);
        g.line(gcX - Math.floor(rx * 0.55), gcY, gcX + Math.floor(rx * 0.55), gcY, P.goldMid);
        g.line(gcX, gcY - Math.floor(ry * 0.55), gcX, gcY + Math.floor(ry * 0.55), P.goldMid);
        g.ellipse(gcX, gcY, 3, 2.2, P.goldHi);
        g.set(gcX, gcY, P.parchHi);
        c.drawImage(g.toCanvas(), cx - gcX, cy - gcY);
      });
      break;
    }

    case "games": {
      // Bazaar Carnival Nook: festive emerald-and-gold diamond parquet tiles.
      hiRes(ctx, (c) => {
        pxRect(c, x0, y0, w, h, P.emeraldDk);
        const cell = 16;
        const g = new Grid(w, h);
        for (let py = 0; py < h; py++) {
          for (let px = 0; px < w; px++) {
            const u = px + py;
            const v = px - py + h;
            const du = ((u % cell) + cell) % cell;
            const dv = ((v % cell) + cell) % cell;
            const iu = Math.floor(u / cell);
            const iv = Math.floor(v / cell);
            if (du === 0 || dv === 0) {
              g.set(px, py, P.emeraldDk);
              continue;
            }
            const isGold = ((iu + iv) & 1) === 0;
            const hiEdge = du === 1 || dv === 1;
            const loEdge = du === cell - 1 || dv === cell - 1;
            if (isGold) {
              g.set(px, py, hiEdge ? P.goldFabricHi : loEdge ? P.goldFabricLo : P.goldFabricMid);
            } else {
              g.set(px, py, hiEdge ? P.emeraldHi : loEdge ? P.emeraldLo : P.emeraldMid);
            }
            // Tiny center diamond motif on emerald tiles.
            if (!isGold && Math.abs(du - cell / 2) + Math.abs(dv - cell / 2) <= 2) {
              g.set(px, py, P.goldHi);
            }
          }
        }
        // Festive dark mahogany & gold perimeter border.
        g.rect(0, 0, w, 4, P.mahogDk).rect(0, h - 4, w, 4, P.mahogDk);
        g.rect(0, 0, 4, h, P.mahogDk).rect(w - 4, 0, 4, h, P.mahogDk);
        g.hline(4, 4, w - 8, P.goldMid).hline(4, h - 5, w - 8, P.goldMid);
        g.vline(4, 4, h - 8, P.goldMid).vline(w - 5, 4, h - 8, P.goldMid);
        c.drawImage(g.toCanvas(), x0, y0);
      });
      break;
    }

    case "lounge": {
      // Hearth & Scrying Plaza: inlaid warm sandstone mosaic tiles + arched woven hearth rug under settee.
      hiRes(ctx, (c) => {
        pxRect(c, x0, y0, w, h, P.cobbleGrout);
        const tile = 16;
        for (let ty = y0, ry = 0; ty < y0 + h; ty += tile, ry++) {
          const th = Math.min(tile - 1, y0 + h - ty);
          if (th <= 1) continue;
          for (let tx = x0, rx = 0; tx < x0 + w; tx += tile, rx++) {
            const tw = Math.min(tile - 1, x0 + w - tx);
            if (tw <= 1) continue;
            const alt = ((rx + ry) & 1) === 0;
            const col = alt ? P.stoneMid : P.cobbleA;
            pxRect(c, tx, ty, tw, th, col);
            pxRect(c, tx, ty, tw, 1, P.stoneHi);
            pxRect(c, tx, ty, 1, th, P.stoneHi);
            pxRect(c, tx, ty + th - 1, tw, 1, P.stoneLo);
            pxRect(c, tx + tw - 1, ty, 1, th, P.stoneLo);
            // Small inlaid warm mosaic diamond in alternating sandstone tiles.
            if (alt && tw >= 10 && th >= 10) {
              const mx = tx + Math.floor(tw / 2);
              const my = ty + Math.floor(th / 2);
              pxRect(c, mx - 2, my - 1, 4, 2, P.terraLo);
              pxRect(c, mx - 1, my - 2, 2, 4, P.terraLo);
              pxRect(c, mx - 1, my - 1, 2, 2, P.goldMid);
            }
          }
        }
        // Subtle perimeter mosaic runner along the hearth edge.
        pxRect(c, x0, y0, w, 2, P.stoneLo);
        pxRect(c, x0, y0 + h - 2, w, 2, P.stoneDk);
      });

      // Preserve the Starlight Aether Fountain's concentric stonework when it sits inside lounge (short/portrait).
      if (plan) {
        const fo = plan.fountain;
        const foBox: Rect = { x: fo.x - fo.rx - 16, y: fo.y - fo.ry - 12, w: (fo.rx + 16) * 2, h: (fo.ry + 12) * 2 };
        if (overlapsRect(r, foBox)) {
          drawFountainPlaza(ctx, plan);
        }
      }

      // Arched woven hearth rug centered under the settee (`L.couch`), clipped neatly to `r`.
      hiRes(ctx, (c) => {
        c.save();
        c.beginPath();
        c.rect(x0 + 2, y0 + 2, Math.max(1, w - 4), Math.max(1, h - 4));
        c.clip();
        const couch = L.couch;
        const rw = Math.min(w - 16, Math.max(160, Math.round((couch.w + 42) * 2)));
        const rh = Math.min(h - 10, 114);
        const cx = Math.round((couch.x + couch.w / 2) * 2);
        const cy = Math.round((couch.y + 4) * 2);
        const g = new Grid(rw + 4, rh + 4);
        const gx = Math.floor(rw / 2) + 2;
        const gy = Math.floor(rh / 2) + 2;
        const rx = Math.floor(rw / 2) - 1;
        const ry = Math.floor(rh / 2) - 1;
        // Arched/elliptical layered plum-crimson-gold woven hearth rug.
        g.ellipse(gx, gy, rx, ry, P.plumDk);
        g.ellipse(gx, gy, rx - 3, ry - 2.5, P.goldMid);
        g.ellipse(gx, gy, rx - 5, ry - 4, P.crimsonLo);
        g.ellipse(gx, gy, rx - 9, ry - 7, P.crimsonMid);
        g.ellipse(gx, gy, rx - 15, ry - 11, P.goldLo);
        g.ellipse(gx, gy, rx - 17, ry - 12.5, P.plumLo);
        g.ellipse(gx, gy, rx - 24, ry - 17, P.plumMid);
        // Radiating embroidered gold stars around the hearth ring.
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * Math.PI * 2;
          const sx = Math.round(gx + Math.cos(a) * (rx - 12));
          const sy = Math.round(gy + Math.sin(a) * (ry - 9));
          g.set(sx, sy, P.goldHi).set(sx + 1, sy, P.goldMid).set(sx, sy + 1, P.goldMid);
        }
        g.outline(P.outline);
        c.drawImage(g.toCanvas(), cx - gx, cy - gy);
        c.restore();
      });
      break;
    }

    case "library": {
      // Grimoire Nook: warm polished oak floorboards + plum woven runner.
      hiRes(ctx, (c) => {
        pxRect(c, x0, y0, w, h, P.oakDk);
        const plankH = 10;
        for (let py = y0, row = 0; py < y0 + h; py += plankH, row++) {
          const ph = Math.min(plankH - 1, y0 + h - py);
          if (ph <= 1) continue;
          const off = (row * 29) % 54;
          for (let px = x0 - off; px < x0 + w; px += 54) {
            const sx = Math.max(x0, px);
            const ex = Math.min(x0 + w, px + 53);
            const sw = ex - sx;
            if (sw <= 1) continue;
            const k = h2(px >> 3, row * 11 + 2);
            const col = k < 0.3 ? P.oakLo : k > 0.78 ? mix(P.oakMid, P.oakHi, 0.4) : P.oakMid;
            pxRect(c, sx, py, sw, ph, col);
            pxRect(c, sx, py, sw, 1, P.oakHi);
            if (k > 0.45 && sw > 12) pxRect(c, sx + 5, py + 4, 6, 1, P.oakLo);
          }
        }
      });
      const runnerPadX = Math.min(14, Math.floor(r.w * 0.14));
      const runnerPadY = Math.min(16, Math.floor(r.h * 0.2));
      drawEmbroideredRug(
        ctx,
        {
          x: r.x + runnerPadX,
          y: r.y + runnerPadY,
          w: Math.max(20, r.w - runnerPadX * 2),
          h: Math.max(18, r.h - runnerPadY * 2),
        },
        { hi: P.plumHi, mid: P.plumMid, lo: P.plumLo, dk: P.plumDk },
        { fringeX: true, goldBorder: true },
      );
      break;
    }

    case "garden": {
      // Moonblossom Conservatory: lush dark-emerald grass, mossy flagstones, tiny blooming petals.
      hiRes(ctx, (c) => {
        pxRect(c, x0, y0, w, h, P.leafDk);
        // Layered grass tufts & emerald texture.
        for (let py = y0; py < y0 + h; py += 4) {
          for (let px = x0; px < x0 + w; px += 4) {
            const k = h2(px >> 2, py >> 2);
            const col = k < 0.28 ? P.leafDk : k < 0.75 ? P.leafLo : P.leafMid;
            pxRect(c, px, py, 4, 4, col);
            if (k > 0.84) {
              pxRect(c, px + 1, py, 1, 2, P.leafHi);
              pxRect(c, px + 2, py + 1, 1, 2, P.mossHi);
            }
          }
        }
        // Low mossy stone conservatory curb.
        for (let sx = x0; sx < x0 + w; sx += 12) {
          const sw = Math.min(11, x0 + w - sx);
          pxRect(c, sx, y0, sw, 4, P.stoneLo);
          pxRect(c, sx, y0, sw, 1, P.stoneHi);
          pxRect(c, sx, y0 + h - 4, sw, 4, P.stoneLo);
          pxRect(c, sx, y0 + h - 4, sw, 1, P.stoneHi);
          if (h2(sx, y0) < 0.45) pxRect(c, sx + 2, y0 + 2, 3, 2, P.mossMid);
        }
        // Curving mossy flagstone stepping stones.
        const stepCount = Math.max(3, Math.floor((w - 28) / 26));
        for (let i = 0; i < stepCount; i++) {
          const sx = x0 + 18 + i * Math.floor((w - 36) / Math.max(1, stepCount - 1));
          const sy = y0 + Math.floor(h * 0.62) + Math.round(Math.sin(i * 1.15) * Math.min(12, h * 0.14));
          const sw = 18;
          const sh = 11;
          pxRect(c, sx - 1, sy - 1, sw + 2, sh + 2, P.outline);
          pxRect(c, sx, sy, sw, sh, P.stoneMid);
          pxRect(c, sx + 1, sy, sw - 2, 2, P.stoneHi);
          pxRect(c, sx, sy + sh - 2, sw, 2, P.stoneLo);
          // Moss tufts hugging the stepping stone edges.
          pxRect(c, sx - 1, sy + sh - 2, 4, 3, P.mossMid);
          pxRect(c, sx, sy + sh - 2, 2, 1, P.mossHi);
          pxRect(c, sx + sw - 3, sy, 4, 2, P.mossMid);
        }
        // Tiny blooming moonblossom petals & starlight buds in the grass.
        const blossoms = [P.blossomHi, P.blossomMid, P.blossomGlow, P.leafGlint, P.blossomLo];
        const count = Math.floor((w * h) / 420);
        for (let i = 0; i < count; i++) {
          const bx = x0 + 6 + Math.floor(h2(i * 13 + 5, 7) * Math.max(1, w - 12));
          const by = y0 + 6 + Math.floor(h2(i * 19 + 3, 17) * Math.max(1, h - 12));
          const col = blossoms[i % blossoms.length]!;
          pxRect(c, bx, by, 2, 2, col);
          if ((i & 3) === 0) {
            pxRect(c, bx - 1, by, 1, 1, P.blossomHi);
            pxRect(c, bx + 2, by + 1, 1, 1, P.leafHi);
          }
        }
      });
      break;
    }

    case "server": {
      // Aether Crystal Vault: Phantasy Star deep-indigo & obsidian magitek floor tiles,
      // inlaid silver-cyan rune/circuit conduits leading to a central summoning circle.
      hiRes(ctx, (c) => {
        pxRect(c, x0, y0, w, h, P.indigoDeep);
        const tile = 16;
        for (let ty = y0, ry = 0; ty < y0 + h; ty += tile, ry++) {
          const th = Math.min(tile - 1, y0 + h - ty);
          if (th <= 1) continue;
          for (let tx = x0, rx = 0; tx < x0 + w; tx += tile, rx++) {
            const tw = Math.min(tile - 1, x0 + w - tx);
            if (tw <= 1) continue;
            const alt = ((rx + ry) & 1) === 0;
            const plate = alt ? P.magitekDk : P.indigoNight;
            pxRect(c, tx, ty, tw, th, plate);
            pxRect(c, tx, ty, tw, 1, P.magitekLo);
            pxRect(c, tx, ty, 1, th, P.magitekLo);
            pxRect(c, tx + tw - 1, ty, 1, th, P.indigoDeep);
            pxRect(c, tx, ty + th - 1, tw, 1, P.indigoDeep);
            // Tiny silver plate rivets in tile corners.
            if (tw >= 10 && th >= 10) {
              pxRect(c, tx + 2, ty + 2, 1, 1, P.silverDk);
              pxRect(c, tx + tw - 3, ty + th - 3, 1, 1, P.silverDk);
            }
          }
        }

        const cx = x0 + Math.floor(w / 2);
        const cy = y0 + Math.floor(h * 0.58);
        const rad = clamp(Math.floor(Math.min(w, h) * 0.32), 14, 34);

        // Silver-cyan magitek circuit / rune conduits feeding into the central circle.
        const drawConduit = (xA: number, yA: number, xB: number, yB: number) => {
          if (xA === xB) {
            const top = Math.min(yA, yB);
            const len = Math.abs(yB - yA);
            pxRect(c, xA - 2, top, 5, len, P.silverDk);
            pxRect(c, xA - 1, top, 3, len, P.crystalLo);
            pxRect(c, xA, top, 1, len, P.crystalHi);
          } else {
            const left = Math.min(xA, xB);
            const len = Math.abs(xB - xA);
            pxRect(c, left, yA - 2, len, 5, P.silverDk);
            pxRect(c, left, yA - 1, len, 3, P.crystalLo);
            pxRect(c, left, yA, len, 1, P.crystalHi);
          }
        };
        drawConduit(x0 + 6, cy, cx - rad + 2, cy);
        drawConduit(cx + rad - 2, cy, x0 + w - 6, cy);
        drawConduit(cx, y0 + 6, cx, cy - Math.floor(rad * 0.65) + 2);
        drawConduit(cx, cy + Math.floor(rad * 0.65) - 2, cx, y0 + h - 6);
        // Secondary diagonal/stepped conduits from upper rack bays.
        for (const sx of [x0 + Math.floor(w * 0.24), x0 + Math.floor(w * 0.76)]) {
          drawConduit(sx, y0 + 6, sx, cy);
          // Glowing via node at junction.
          pxRect(c, sx - 2, cy - 2, 5, 5, P.silverMid);
          pxRect(c, sx - 1, cy - 1, 3, 3, P.crystalHi);
          pxRect(c, sx, cy, 1, 1, P.crystalGlint);
        }

        // Central Phantasy Star astral summoning circle.
        const g = new Grid(rad * 2 + 6, Math.ceil(rad * 1.4) + 6);
        const gx = rad + 3;
        const gy = Math.floor(g.h / 2);
        const ry = Math.max(8, Math.round(rad * 0.62));
        for (let a = 0; a < 96; a++) {
          const ang = (a / 96) * Math.PI * 2;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          g.set(gx + ca * rad, gy + sa * ry, P.crystalMid);
          g.set(gx + ca * (rad - 1.5), gy + sa * (ry - 1), P.crystalHi);
          g.set(gx + ca * (rad * 0.74), gy + sa * (ry * 0.74), P.arcaneMid);
          if (a % 12 === 0) {
            g.set(gx + ca * (rad * 0.87), gy + sa * (ry * 0.87), P.crystalGlint);
            g.set(gx + ca * (rad * 0.87) + 1, gy + sa * (ry * 0.87), P.arcaneHi);
          }
        }
        // Inscribed glowing hexagram star inside the summoning circle.
        for (let t = 0; t < 2; t++) {
          const pts: [number, number][] = [0, 1, 2].map((k) => {
            const ang = (k / 3) * Math.PI * 2 + (t === 0 ? -Math.PI / 2 : Math.PI / 2);
            return [gx + Math.cos(ang) * rad * 0.68, gy + Math.sin(ang) * ry * 0.68];
          });
          for (let k = 0; k < 3; k++) {
            const p0 = pts[k]!;
            const p1 = pts[(k + 1) % 3]!;
            g.line(p0[0], p0[1], p1[0], p1[1], t === 0 ? P.arcaneHi : P.crystalMid);
          }
        }
        g.ellipse(gx, gy, 3, 2, P.crystalHi);
        g.set(gx, gy, P.crystalGlint);
        c.drawImage(g.toCanvas(), cx - gx, cy - gy);

        // Glowing magitek threshold rails along north/south vault perimeter.
        pxRect(c, x0, y0, w, 2, P.arcaneMid);
        pxRect(c, x0, y0 + h - 3, w, 2, P.crystalMid);
        pxRect(c, x0, y0 + h - 2, w, 1, P.crystalHi);
      });
      break;
    }

    default:
      break;
  }
}

// ------------------------------------------------------------------ 5. roomWalls

/** Ornate 32-bit partitions: crystal-lattice magitek glass (`"glass"`) and carved mahogany (`"wood"`). */
function roomWalls(ctx: Ctx, rm: Room, L: Layout): void {
  if (!rm.walls) return;
  const r = rm.rect;
  const seg = L.segments.find((sg) => r.x >= sg.x0 && r.x < sg.x1);
  const atWall = seg !== undefined && r.y <= seg.depth + 1;
  const isWood = rm.walls === "wood";

  hiRes(ctx, (c) => {
    const x0 = Math.round(r.x * 2);
    const y0 = Math.round(r.y * 2);
    const w = Math.round(r.w * 2);
    const h = Math.round(r.h * 2);
    const sideTop = y0 - (atWall ? 4 : 12);
    const sideH = h + (atWall ? 4 : 12);

    // Side partitions (left at r.x - 2, right at r.x + r.w - 1; 6 2x-px wide).
    for (const sx of [x0 - 4, x0 + w - 2]) {
      if (isWood) {
        // Carved mahogany wainscoting side rails with brass bosses.
        pxRect(c, sx - 1, sideTop, 8, sideH, P.outline);
        pxRect(c, sx, sideTop, 6, sideH, P.mahogMid);
        pxRect(c, sx, sideTop, 1, sideH, P.mahogHi);
        pxRect(c, sx + 2, sideTop, 2, sideH, P.oakMid);
        pxRect(c, sx + 5, sideTop, 1, sideH, P.mahogDk);
        for (let py = sideTop + 14; py < sideTop + sideH - 12; py += 24) {
          pxRect(c, sx + 1, py, 4, 3, P.goldMid);
          pxRect(c, sx + 1, py, 2, 1, P.goldHi);
        }
      } else {
        // Crystal-lattice & magitek-silver/brass side frames.
        pxRect(c, sx - 1, sideTop, 8, sideH, P.outline);
        pxRect(c, sx, sideTop, 6, sideH, P.magitekLo);
        pxRect(c, sx, sideTop, 1, sideH, P.silverHi);
        pxRect(c, sx + 1, sideTop, 1, sideH, P.silverMid);
        pxRect(c, sx + 2, sideTop, 2, sideH, P.crystalLo);
        pxRect(c, sx + 3, sideTop, 1, sideH, P.crystalHi);
        pxRect(c, sx + 5, sideTop, 1, sideH, P.magitekDk);
        for (let py = sideTop + 12; py < sideTop + sideH - 10; py += 20) {
          pxRect(c, sx, py, 6, 2, P.goldMid);
          pxRect(c, sx, py, 3, 1, P.goldHi);
          pxRect(c, sx + 2, py + 6, 2, 2, P.crystalGlint);
        }
      }
    }

    // Top partition wall (when room is freestanding below the back wall).
    if (!atWall) {
      const gap = rm.doorSide === "top" ? (rm.doorX ?? -1) : -1;
      const gapL = gap >= 0 ? Math.round((gap - 9) * 2) : -1;
      const gapR = gap >= 0 ? Math.round((gap + 9) * 2) : -1;
      const topY = y0 - 16;
      const wallX0 = x0 - 4;
      const wallX1 = x0 + w + 4;

      // Split into solid spans skipping the doorway gap.
      const spans: [number, number][] =
        gap >= 0 ? [[wallX0, Math.min(wallX1, gapL)], [Math.max(wallX0, gapR), wallX1]] : [[wallX0, wallX1]];

      for (const [a, b] of spans) {
        const sw = b - a;
        if (sw <= 2) continue;
        if (isWood) {
          // Carved mahogany wainscoting, turned wooden columns, gilded cornice & crimson drapery accents.
          pxRect(c, a, topY - 1, sw, 18, P.outline);
          // Gilded top cornice rail.
          pxRect(c, a, topY, sw, 3, P.goldMid);
          pxRect(c, a, topY, sw, 1, P.goldHi);
          pxRect(c, a, topY + 2, sw, 1, P.goldLo);
          // Wainscot mahogany wall body.
          pxRect(c, a, topY + 3, sw, 12, P.mahogMid);
          pxRect(c, a, topY + 14, sw, 2, P.mahogDk);
          // Turned wooden columns & recessed oak panels with crimson swagged valance.
          for (let bx = a + 4; bx + 16 < b - 2; bx += 22) {
            const pw = Math.min(16, b - 4 - bx);
            pxRect(c, bx, topY + 5, pw, 8, P.mahogLo);
            pxRect(c, bx + 1, topY + 6, pw - 2, 6, P.oakLo);
            pxRect(c, bx + 1, topY + 6, pw - 2, 1, P.oakHi);
            // Tiny crimson drapery swag across upper panel bay.
            pxRect(c, bx + 1, topY + 3, pw - 2, 3, P.crimsonMid);
            pxRect(c, bx + 3, topY + 5, Math.max(2, pw - 6), 2, P.crimsonLo);
            pxRect(c, bx + Math.floor(pw / 2), topY + 6, 2, 1, P.goldHi);
            // Turned mahogany pilaster post between bays.
            pxRect(c, bx - 3, topY + 3, 3, 12, P.mahogDk);
            pxRect(c, bx - 2, topY + 3, 1, 11, P.oakHi);
            pxRect(c, bx - 3, topY + 3, 3, 2, P.goldMid);
          }
          // Floor AO shadow under wooden partition.
          pxRect(c, a, topY + 17, sw, 3, "rgba(24,16,40,0.22)");
        } else {
          // Ornate arched crystal-lattice & magitek-silver/brass glass partition.
          pxRect(c, a, topY - 1, sw, 18, P.outline);
          // Top silver-brass cornice rail.
          pxRect(c, a, topY, sw, 3, P.silverMid);
          pxRect(c, a, topY, sw, 1, P.silverHi);
          pxRect(c, a, topY + 2, sw, 1, P.goldMid);
          // Translucent glowing indigo-cyan crystal glass panes.
          pxRect(c, a, topY + 3, sw, 10, "rgba(28,126,184,0.42)");
          pxRect(c, a, topY + 3, sw, 3, "rgba(140,247,255,0.34)");
          // Base magitek sill rail.
          pxRect(c, a, topY + 13, sw, 3, P.magitekLo);
          pxRect(c, a, topY + 13, sw, 1, P.silverMid);
          pxRect(c, a, topY + 15, sw, 1, P.magitekDk);
          // Arched crystal-lattice mullions & diagonal glass specular glints.
          for (let bx = a + 4; bx < b - 4; bx += 18) {
            pxRect(c, bx, topY + 3, 2, 10, P.silverLo);
            pxRect(c, bx, topY + 3, 1, 10, P.silverHi);
            pxRect(c, bx, topY + 2, 2, 2, P.goldHi);
            // Arch spandrel lattice & specular crystal sheen inside bay.
            if (bx + 14 < b) {
              pxRect(c, bx + 2, topY + 3, 3, 2, P.silverMid);
              pxRect(c, bx + 13, topY + 3, 3, 2, P.silverMid);
              pxRect(c, bx + 7, topY + 3, 4, 1, P.goldMid);
              // Translucent glowing indigo-cyan diagonal glint.
              pxRect(c, bx + 5, topY + 5, 2, 1, "rgba(232,255,255,0.72)");
              pxRect(c, bx + 4, topY + 6, 2, 1, "rgba(140,247,255,0.65)");
              pxRect(c, bx + 3, topY + 7, 2, 1, "rgba(140,247,255,0.45)");
              pxRect(c, bx + 9, topY + 8, 2, 2, "rgba(168,108,255,0.45)");
            }
          }
          pxRect(c, a, topY + 17, sw, 2, "rgba(24,16,40,0.18)");
        }
      }

      // Doorway jamb finials & glowing/gilded threshold markers.
      if (gap >= 0) {
        for (const jx of [gapL - 3, gapR]) {
          pxRect(c, jx, topY - 2, 4, 19, P.outline);
          pxRect(c, jx + 1, topY - 1, 2, 17, isWood ? P.mahogHi : P.silverHi);
          pxRect(c, jx, topY - 3, 4, 3, isWood ? P.goldHi : P.crystalHi);
        }
        // Subtle floor threshold inlay in doorway.
        pxRect(c, gapL + 2, y0 - 2, gapR - gapL - 4, 2, isWood ? P.goldLo : P.crystalMid);
      }
    }
  });
}

// ------------------------------------------------------------------ 6. window

/**
 * 32-bit arched sandstone & gilded gothic-magitek casement frame.
 * Glass inside `(win.x + 4 .. win.x + win.w - 3, win.y + 3 .. win.y + win.h - 2)` is already cleared,
 * so keep almost all of the opening transparent for the horizon vista.
 */
function windowFrame(ctx: Ctx, win: Rect): void {
  const { x, y, w, h } = win;
  const W2 = (w + 6) * 2;
  const H2 = (h + 10) * 2;
  const g = new Grid(W2, H2);

  // Local 2x coords of `win`: starts at (6, 6). Cleared glass hole: (14..6+(w-3)*2, 12..6+(h-2)*2).
  const ox = 6;
  const oy = 6;
  const gx0 = ox + 8;
  const gx1 = ox + (w - 3) * 2;
  const gy0 = oy + 6;
  const gy1 = oy + (h - 2) * 2;
  const gw = gx1 - gx0;
  const gh = gy1 - gy0;
  const gcx = Math.floor((gx0 + gx1) / 2);

  // Outer carved sandstone surround.
  bevelRect(g, ox - 2, oy - 2, w * 2 + 4, h * 2 + 2, P.stoneMid, P.stoneHi, P.stoneLo);
  for (let sy = oy + 8; sy < gy1; sy += 10) {
    g.hline(ox - 2, sy, 8, P.mortar);
    g.hline(gx1 + 1, sy, 7, P.mortar);
  }
  // Gilded brass inner gothic casement rim around the glass opening.
  bevelRect(g, gx0 - 3, gy0 - 3, gw + 6, gh + 6, P.goldMid, P.goldHi, P.goldLo);
  g.rect(gx0 - 1, gy0 - 1, gw + 2, gh + 2, P.outline);

  // Clear out the glass interior so sky and vista shine cleanly through.
  g.rect(gx0, gy0, gw, gh, null);

  // Rounded sandstone arch spandrels in the upper corners + tiny stained-glass corner accents.
  const archR = clamp(Math.floor(gw * 0.24), 7, 15);
  for (let dy = 0; dy < archR; dy++) {
    const t = archR - dy;
    const inset = Math.max(0, archR - Math.round(Math.sqrt(archR * archR - t * t)));
    if (inset <= 0) continue;
    // Left and right rounded stone spandrels.
    g.rect(gx0, gy0 + dy, inset, 1, dy < 3 ? P.stoneHi : P.stoneMid);
    g.rect(gx1 - inset, gy0 + dy, inset, 1, P.stoneLo);
    // Gilded gothic inner arch lip.
    g.set(gx0 + inset, gy0 + dy, P.goldHi);
    g.set(gx1 - inset - 1, gy0 + dy, P.goldMid);
    // Tiny stained-glass jewel corner glints just inside the arch curve (only top corners!).
    if (dy >= 2 && dy < Math.min(8, archR - 1)) {
      const jewelL = dy % 2 === 0 ? P.sapphireHi : P.crystalHi;
      const jewelR = dy % 2 === 0 ? P.crimsonHi : P.goldHi;
      g.set(gx0 + inset + 1, gy0 + dy, jewelL);
      g.set(gx1 - inset - 2, gy0 + dy, jewelR);
    }
  }
  // Crown gilded finial + tiny cyan magitek gem at top-center of arch.
  bevelRect(g, gcx - 3, oy - 3, 6, 7, P.goldMid, P.goldHi, P.goldLo);
  g.set(gcx - 1, oy, P.crystalHi).set(gcx, oy, P.crystalGlint);

  // Delicate thin leaded mullions (slim center gothic lancet + high arched transom rib, leaving >88% of glass open!).
  const transomY = gy0 + Math.max(7, Math.round(gh * 0.18));
  const tDy = transomY - gy0;
  const tInset = tDy < archR ? Math.max(0, archR - Math.round(Math.sqrt(archR * archR - (archR - tDy) * (archR - tDy)))) : 0;
  g.vline(gcx, gy0, gh, P.magitekLo);
  g.vline(gcx - 1, gy0, gh, P.goldLo);
  g.hline(gx0 + tInset, transomY, Math.max(4, gw - tInset * 2), P.goldLo);
  // Tiny brass rosette boss at upper lancet junction.
  g.rect(gcx - 1, transomY - 1, 2, 2, P.goldHi);

  // Carved stone sill with corbel supports underneath.
  const sillY = gy1 + 1;
  bevelRect(g, ox - 4, sillY, w * 2 + 8, 6, P.stoneMid, P.stoneHi, P.stoneDk);
  g.hline(ox - 4, sillY + 5, w * 2 + 8, P.mortar);
  // Twin carved stone corbels under sill ends.
  bevelRect(g, ox, sillY + 6, 6, 5, P.stoneLo, P.stoneMid, P.stoneDk);
  bevelRect(g, ox + w * 2 - 6, sillY + 6, 6, 5, P.stoneLo, P.stoneMid, P.stoneDk);

  // Charming terracotta & oak window-box with tiny flowering moonblossom buds on the sill.
  const boxW = Math.max(16, gw - 6);
  const boxX = gcx - Math.floor(boxW / 2);
  const boxY = sillY + 1;
  bevelRect(g, boxX, boxY, boxW, 6, P.terraMid, P.terraHi, P.terraDk);
  g.hline(boxX + 1, boxY + 2, boxW - 2, P.goldLo);
  for (let fx = boxX + 2; fx < boxX + boxW - 2; fx += 3) {
    const idx = fx >> 1;
    g.rect(fx, boxY - 3, 2, 3, (idx & 1) === 0 ? P.leafMid : P.leafHi);
    if (idx % 3 === 0) g.set(fx, boxY - 4, P.blossomHi).set(fx + 1, boxY - 3, P.blossomMid);
    else if (idx % 3 === 1) g.set(fx + 1, boxY - 4, P.goldHi);
    else g.set(fx, boxY - 4, P.blossomGlow);
  }

  // Outline outer perimeter without closing the cleared glass interior!
  // We outline only pixels touching non-null frame edges safely by using a mask check.
  const framed = new Grid(W2, H2);
  framed.stamp(g, 0, 0);
  for (let py = 0; py < H2; py++) {
    for (let px = 0; px < W2; px++) {
      if (g.get(px, py) !== null) continue;
      // Do not outline inside the clear glass opening (keep mullions razor-crisp & thin!).
      if (px >= gx0 && px < gx1 && py >= gy0 && py < gy1) continue;
      const near =
        g.get(px - 1, py) !== null ||
        g.get(px + 1, py) !== null ||
        g.get(px, py - 1) !== null ||
        g.get(px, py + 1) !== null;
      if (near) framed.set(px, py, P.outline);
    }
  }
  paintGrid2x(ctx, framed, x - 3, y - 3);
}

// ------------------------------------------------------------------ 7-13. wall fixtures

/** Ornate 32-bit Guild Bounty & Quota Board (live HTML usage notes render 3px inside `r`). */
function pinboard(ctx: Ctx, r: Rect): void {
  const padTop = Math.min(3, Math.max(1, r.y - 1));
  const W2 = (r.w + 4) * 2;
  const H2 = (r.h + padTop + 2) * 2;
  const g = new Grid(W2, H2);
  const bx = 4;
  const by = padTop * 2;
  const bw = r.w * 2;
  const bh = r.h * 2;

  // Carved guild scroll crest crowning the top center of the bounty board (fits cleanly inside `y >= 1`).
  const cx = bx + Math.floor(bw / 2);
  const crestW = Math.min(bw - 12, 44);
  const crestH = Math.min(5, by);
  if (crestH >= 3) {
    bevelRect(g, cx - Math.floor(crestW / 2), by - crestH, crestW, crestH + 2, P.mahogMid, P.mahogHi, P.mahogDk);
    bevelRect(g, cx - Math.floor(crestW / 2) + 4, by - crestH + 1, crestW - 8, Math.max(2, crestH - 1), P.goldMid, P.goldHi, P.goldLo);
    g.rect(cx - 2, by - crestH + 1, 4, 3, P.crimsonMid).set(cx - 1, by - crestH + 1, P.crimsonHi);
  }

  // Heavy dark mahogany outer backing & bevelled guild-oak / hammered-gold molding.
  bevelRect(g, bx - 2, by - 1, bw + 4, bh + 3, P.mahogDk, P.mahogMid, OUTLINE);
  bevelRect(g, bx, by, bw, bh, P.oakMid, P.oakHi, P.oakLo);
  // Hammered-gold inner molding fillet.
  bevelRect(g, bx + 4, by + 4, bw - 8, bh - 8, P.goldMid, P.goldHi, P.goldLo);

  // Warm recessed parchment / cork mounting field inside (6 2x-px = 3 native px inside `r`).
  const ix = bx + 6;
  const iy = by + 6;
  const iw = bw - 12;
  const ih = bh - 12;
  g.rect(ix, iy, iw, ih, P.parchLo);
  // Soft recessed inner top-left shadow under the gold molding.
  g.hline(ix, iy, iw, P.parchDk).hline(ix, iy + 1, iw, mix(P.parchLo, P.parchDk, 0.45));
  g.vline(ix, iy, ih, P.parchDk);
  // Fine 2× warm cork/parchment grain stipple.
  for (let py = iy + 2; py < iy + ih - 1; py += 2) {
    for (let px = ix + 2; px < ix + iw - 1; px += 3) {
      const k = h2(px * 3 + py, py * 7 + 5);
      if (k < 0.28) g.set(px, py, P.parchMid);
      else if (k > 0.78) g.set(px, py, mix(P.parchLo, P.oakMid, 0.35));
    }
  }

  // Tiny decorative bounty parchment slips peeking from lower corners (leaving middle clear for HTML notes).
  if (iw >= 36 && ih >= 24) {
    bevelRect(g, ix + 3, iy + ih - 14, 14, 11, P.parchHi, P.linenHi, P.parchMid);
    g.hline(ix + 5, iy + ih - 10, 9, P.mahogLo).hline(ix + 5, iy + ih - 7, 7, P.parchDk);
    g.rect(ix + 9, iy + ih - 15, 2, 2, P.crimsonMid).set(ix + 9, iy + ih - 15, P.crimsonHi);

    bevelRect(g, ix + iw - 17, iy + ih - 15, 13, 12, P.parchHi, P.linenHi, P.parchMid);
    g.hline(ix + iw - 15, iy + ih - 10, 8, P.sapphireLo).hline(ix + iw - 15, iy + ih - 7, 6, P.parchDk);
    g.rect(ix + iw - 11, iy + ih - 16, 2, 2, P.goldHi);
  }

  // Corner iron & brass rivets on all four frame corners.
  for (const [rx, ry] of [
    [bx + 1, by + 1],
    [bx + bw - 5, by + 1],
    [bx + 1, by + bh - 5],
    [bx + bw - 5, by + bh - 5],
  ] as const) {
    g.rect(rx, ry, 4, 4, P.magitekLo);
    g.rect(rx + 1, ry + 1, 2, 2, P.goldMid);
    g.set(rx + 1, ry + 1, P.goldHi);
  }

  g.outline(OUTLINE);
  paintGrid2x(ctx, g, r.x - 2, r.y - padTop);
}

/** Festival Almanac wall frame (preserves dark crimson top header for white month text & bright parchment lower sheet for dark day text). */
function calendar(ctx: Ctx, r: Rect): void {
  const W2 = (r.w + 4) * 2;
  const H2 = (r.h + 5) * 2;
  const g = new Grid(W2, H2);
  const ox = 4;
  const oy = 6;
  const cw = r.w * 2;
  const ch = r.h * 2;

  // Hanging brass loop & wall pin above center.
  const cx = ox + Math.floor(cw / 2);
  g.rect(cx - 2, oy - 5, 4, 2, P.goldMid).set(cx - 1, oy - 5, P.goldHi);
  g.line(cx - 5, oy - 1, cx - 1, oy - 4, P.goldLo);
  g.line(cx + 4, oy - 1, cx, oy - 4, P.goldLo);

  // Carved oak & hammered-brass outer hanging frame.
  bevelRect(g, ox - 2, oy - 2, cw + 4, ch + 4, P.oakLo, P.oakHi, P.mahogDk);
  bevelRect(g, ox - 1, oy - 1, cw + 2, ch + 2, P.goldMid, P.goldHi, P.goldLo);

  // Bright warm parchment almanac page (high contrast for dark `#3a3046` day numeral).
  g.rect(ox, oy, cw, ch, P.parchHi);
  g.hline(ox, oy + ch - 3, cw, P.parchMid);
  g.hline(ox, oy + ch - 2, cw, P.parchLo);
  g.hline(ox, oy + ch - 1, cw, P.parchDk);
  // Subtle deckled corner fold on lower right.
  g.rect(ox + cw - 4, oy + ch - 4, 4, 4, P.parchMid);
  g.set(ox + cw - 4, oy + ch - 4, P.parchDk);

  // Crimson ribbon header (7 native px = 14 2x-px tall) for crisp `#ffffff` month text.
  g.rect(ox, oy, cw, 14, P.crimsonMid);
  g.hline(ox, oy, cw, P.crimsonHi);
  g.hline(ox, oy + 12, cw, P.crimsonLo);
  g.hline(ox, oy + 13, cw, P.goldMid);
  // Twin gilded almanac pins on header corners.
  g.rect(ox + 2, oy + 2, 2, 2, P.goldHi).rect(ox + cw - 4, oy + 2, 2, 2, P.goldHi);

  g.outline(P.outline);
  paintGrid2x(ctx, g, r.x - 2, r.y - 3);
}

/** Aether Signal Panel: Phantasy Star magitek slate & brass bezel housing the live status beacons. */
function status(ctx: Ctx, r: Rect): void {
  const W2 = (r.w + 4) * 2;
  const H2 = (r.h + 4) * 2;
  const g = new Grid(W2, H2);
  const ox = 4;
  const oy = 4;
  const sw = r.w * 2;
  const sh = r.h * 2;

  // Chamfered Phantasy Star magitek slate bezel.
  g.rrect(ox - 2, oy - 2, sw + 4, sh + 4, P.magitekLo, 2);
  g.hline(ox, oy - 2, sw, P.silverMid);
  g.vline(ox - 2, oy, sh, P.magitekHi);
  g.hline(ox, oy + sh + 1, sw, P.magitekDk);
  g.vline(ox + sw + 1, oy, sh, P.magitekDk);

  // Brass corner brackets & side cyan magitek hairline accents.
  for (const [bx, by] of [
    [ox - 1, oy - 1],
    [ox + sw - 3, oy - 1],
    [ox - 1, oy + sh - 3],
    [ox + sw - 3, oy + sh - 3],
  ] as const) {
    g.rect(bx, by, 4, 4, P.goldMid);
    g.set(bx, by, P.goldHi);
  }
  g.vline(ox - 1, oy + 4, Math.max(2, sh - 8), P.crystalLo);
  g.vline(ox + sw, oy + 4, Math.max(2, sh - 8), P.crystalLo);

  // Dark obsidian-indigo recessed screen field so live status lights & digits glow clearly.
  g.rect(ox + 2, oy + 2, sw - 4, sh - 4, P.indigoDeep);
  for (let py = oy + 4; py < oy + sh - 3; py += 4) {
    g.hline(ox + 3, py, sw - 6, P.indigoNight);
  }
  // Top tiny magitek crest pip.
  const cx = ox + Math.floor(sw / 2);
  g.rect(cx - 3, oy - 2, 6, 2, P.goldMid);
  g.rect(cx - 1, oy - 2, 2, 1, P.crystalHi);

  g.outline(P.outline);
  paintGrid2x(ctx, g, r.x - 2, r.y - 2);
}

/** Grand Market Portal: arched dressed-stone doorway, heavy oak double-leaves, iron straps, gold ring knockers & gilded `+` crest sign. */
function door(ctx: Ctx, r: Rect): void {
  const padX = 5; // native px around each side
  const padTop = 5;
  const W2 = (r.w + padX * 2) * 2;
  const H2 = (r.h + padTop + 3) * 2;
  const g = new Grid(W2, H2);
  const ox = padX * 2;
  const oy = padTop * 2;
  const dw = r.w * 2;
  const dh = r.h * 2;
  const cx = ox + Math.floor(dw / 2);

  // Arched dressed-stone doorway surround.
  bevelRect(g, ox - 8, oy - 6, dw + 16, dh + 8, P.stoneMid, P.stoneHi, P.stoneLo);
  // Horizontal dressed stone jamb courses.
  for (let sy = oy + 4; sy < oy + dh; sy += 10) {
    g.hline(ox - 8, sy, 8, P.mortar);
    g.hline(ox + dw, sy, 8, P.mortar);
  }
  // Stone lintel voussoirs & crown keystone.
  for (let vx = ox - 4; vx < ox + dw + 4; vx += 8) {
    g.vline(vx, oy - 6, 6, P.mortar);
  }
  bevelRect(g, cx - 4, oy - 8, 8, 8, P.goldMid, P.goldHi, P.goldLo);
  g.rect(cx - 1, oy - 5, 2, 2, P.crystalHi);

  // Recessed shadow inside stone doorway frame.
  g.rect(ox - 1, oy - 1, dw + 2, dh + 1, P.outline);

  // Heavy oak double-leaves.
  g.rect(ox, oy, dw, dh, P.oakMid);
  // Slight rounded arch corners at top of portal leaves.
  for (let i = 0; i < 4; i++) {
    g.rect(ox, oy + i, 4 - i, 1, P.stoneDk);
    g.rect(ox + dw - (4 - i), oy + i, 4 - i, 1, P.stoneDk);
  }
  // Vertical oak plank grooves & warm top-left bevel sheen.
  for (let px = ox + 4; px < ox + dw - 2; px += 6) {
    g.vline(px, oy + 2, dh - 2, P.oakLo);
    g.vline(px + 1, oy + 2, dh - 2, P.oakHi);
  }
  // Recessed double-leaf oak panels.
  const leafW = Math.floor(dw / 2) - 4;
  if (leafW >= 8) {
    for (const lx of [ox + 3, cx + 2]) {
      bevelRect(g, lx, oy + 8, leafW, Math.floor(dh * 0.34), P.oakLo, P.oakDk, P.oakHi);
      bevelRect(g, lx, oy + Math.floor(dh * 0.52), leafW, Math.floor(dh * 0.36), P.oakLo, P.oakDk, P.oakHi);
    }
  }
  // Central double-leaf meeting seam.
  g.vline(cx - 1, oy + 1, dh - 1, P.mahogDk);
  g.vline(cx, oy + 1, dh - 1, P.outline);

  // Wrought-iron decorative hinge straps with silver rivets.
  for (const hy of [oy + 12, oy + dh - 16]) {
    g.rect(ox, hy, 12, 4, P.magitekLo);
    g.hline(ox, hy, 12, P.magitekHi);
    g.set(ox + 12, hy + 1, P.magitekLo).set(ox + 12, hy + 2, P.magitekLo);
    g.set(ox + 3, hy + 1, P.silverHi).set(ox + 8, hy + 1, P.silverMid);

    g.rect(ox + dw - 12, hy, 12, 4, P.magitekLo);
    g.hline(ox + dw - 12, hy, 12, P.magitekHi);
    g.set(ox + dw - 13, hy + 1, P.magitekLo).set(ox + dw - 13, hy + 2, P.magitekLo);
    g.set(ox + dw - 4, hy + 1, P.silverHi).set(ox + dw - 9, hy + 1, P.silverMid);
  }

  // Twin gold ring knockers.
  const ky = oy + Math.floor(dh * 0.46);
  for (const kx of [cx - 6, cx + 3]) {
    g.rect(kx, ky, 4, 5, P.goldMid);
    g.hline(kx, ky, 4, P.goldHi);
    g.rect(kx + 1, ky + 2, 2, 2, P.oakDk);
    g.hline(kx, ky + 4, 4, P.goldDk);
  }

  // Stone threshold step at base of portal.
  bevelRect(g, ox - 8, oy + dh, dw + 16, 4, P.stoneLo, P.stoneHi, P.stoneDk);

  g.outline(P.outline);
  paintGrid2x(ctx, g, r.x - padX, r.y - padTop);

  // Hanging gilded guild "+" crest sign above the lintel (matches classic affordance for starting a new thread).
  const sw = 30;
  const sh = 18;
  const sg = new Grid(sw, sh);
  // Wrought-iron chains/pins.
  sg.vline(8, 0, 2, P.magitekHi).vline(sw - 9, 0, 2, P.magitekHi);
  // Hammered-gold heraldic plaque framing deep sapphire-indigo enamel.
  bevelRect(sg, 2, 2, sw - 4, sh - 4, P.goldMid, P.goldHi, P.goldLo);
  sg.rect(5, 5, sw - 10, sh - 10, P.sapphireDk);
  sg.hline(5, 5, sw - 10, P.sapphireLo);
  // Crisp glowing golden/ivory "+" cross emblem.
  const px = Math.floor(sw / 2);
  const py = Math.floor(sh / 2);
  sg.rect(px - 1, py - 4, 3, 9, P.goldMid);
  sg.rect(px - 4, py - 1, 9, 3, P.goldMid);
  sg.rect(px, py - 3, 1, 7, P.goldHi);
  sg.rect(px - 3, py, 7, 1, P.goldHi);
  sg.set(px, py, P.parchHi);
  sg.outline(OUTLINE);
  paintGrid2x(ctx, sg, r.x + r.w / 2 - sw / 4, Math.max(1, r.y - 12));
}

/** Adventurer Compendium Seal (`?`): wax-sealed golden-trimmed parchment note pinned to the guild wall. */
function legend(ctx: Ctx, r: Rect): void {
  const W2 = (r.w + 4) * 2;
  const H2 = (r.h + 4) * 2;
  const g = new Grid(W2, H2);
  const ox = 4;
  const oy = 4;
  const nw = r.w * 2;
  const nh = r.h * 2;

  // Golden-trimmed aged parchment sheet.
  bevelRect(g, ox, oy, nw, nh, P.parchHi, P.linenHi, P.parchLo);
  g.hline(ox + 1, oy + 1, nw - 2, P.goldMid);
  g.hline(ox + 1, oy + nh - 2, nw - 2, P.goldLo);
  g.vline(ox + 1, oy + 1, nh - 2, P.goldMid);
  g.vline(ox + nw - 2, oy + 1, nh - 2, P.goldLo);
  // Subtle deckled corner shadow.
  g.rect(ox + nw - 3, oy + nh - 3, 3, 3, P.parchLo);

  // Crisp 2× pixel "?" compendium glyph in dark mahogany ink.
  const qx = ox + Math.floor(nw / 2) - 3;
  const qy = oy + Math.max(6, Math.floor(nh * 0.3));
  g.rect(qx + 1, qy, 4, 2, P.mahogDk);
  g.rect(qx, qy + 1, 2, 2, P.mahogDk);
  g.rect(qx + 4, qy + 1, 2, 3, P.mahogDk);
  g.rect(qx + 2, qy + 4, 3, 2, P.mahogDk);
  g.rect(qx + 2, qy + 6, 2, 2, P.mahogDk);
  g.rect(qx + 2, qy + 9, 2, 2, P.mahogDk);

  // Glossy crimson wax seal pinning top center with twin ribbon tails.
  const sx = ox + Math.floor(nw / 2);
  g.vline(sx - 1, oy + 3, 3, P.crimsonLo);
  g.vline(sx + 1, oy + 3, 2, P.crimsonLo);
  g.ellipse(sx, oy + 1, 3, 2.5, P.crimsonMid);
  g.set(sx - 1, oy, P.crimsonHi).set(sx + 1, oy + 2, P.crimsonDk);

  g.outline(P.outline);
  paintGrid2x(ctx, g, r.x - 2, r.y - 2);
}

/** 32-bit embroidered Guild Tapestries & Heraldic Banners hanging from brass rods. */
function painting(ctx: Ctx, p: Layout["wall"]["paintings"][number]): void {
  const large = p.sprite === "LARGE_PAINTING";
  const lw = large ? 22 : 12;
  const lh = large ? 26 : 18;
  const w = lw * 2;
  const h = lh * 2;
  const g = new Grid(w + 10, h + 10);
  const ox = 5;
  const oy = 5;

  const palettes = [
    { hi: P.crimsonHi, mid: P.crimsonMid, lo: P.crimsonLo, dk: P.crimsonDk, trim: P.goldMid, accent: P.goldHi },
    { hi: P.sapphireHi, mid: P.sapphireMid, lo: P.sapphireLo, dk: P.sapphireDk, trim: P.silverMid, accent: P.crystalHi },
    { hi: P.emeraldHi, mid: P.emeraldMid, lo: P.emeraldLo, dk: P.emeraldDk, trim: P.goldMid, accent: P.goldHi },
    { hi: P.plumHi, mid: P.plumMid, lo: P.plumLo, dk: P.plumDk, trim: P.goldMid, accent: P.arcaneHi },
  ] as const;

  const pick = Math.floor(h2(p.x * 7 + (large ? 31 : 11), p.y * 13 + 5) * 16);
  const pal = palettes[pick % palettes.length]!;
  const emblem = (pick >> 2) % 4;

  // Hanging wall cord & turned brass rod with ornamental finials.
  const cx = ox + Math.floor(w / 2);
  g.line(cx, oy - 4, ox + 4, oy, P.goldLo);
  g.line(cx, oy - 4, ox + w - 5, oy, P.goldLo);
  g.rect(cx - 1, oy - 5, 2, 2, P.goldHi);
  bevelRect(g, ox - 3, oy, w + 6, 4, P.goldMid, P.goldHi, P.goldLo);
  // Finial orbs at rod ends.
  g.rect(ox - 4, oy - 1, 3, 6, P.goldLo).set(ox - 3, oy, P.goldHi);
  g.rect(ox + w + 1, oy - 1, 3, 6, P.goldLo).set(ox + w + 2, oy, P.goldHi);

  // Cloth body with swallowtail V-notch hem and vertical fabric fold shading.
  const bodyTop = oy + 4;
  const tailStart = oy + h - 8;
  for (let i = 0; i < w; i++) {
    const distCenter = Math.abs(i - (w - 1) / 2);
    const maxDist = (w - 1) / 2;
    const tailDrop = Math.round((distCenter / Math.max(1, maxDist)) * 8);
    const colH = tailStart - bodyTop + tailDrop;
    const fold = i < 4 ? pal.hi : i > w - 5 ? pal.dk : (i % 8 < 2 ? pal.lo : pal.mid);
    g.vline(ox + i, bodyTop, colH, fold);
    // Gold fringe along the swallowtail bottom edge.
    g.set(ox + i, bodyTop + colH - 2, pal.trim);
    if ((i & 1) === 0) g.set(ox + i, bodyTop + colH - 1, pal.accent);
  }
  // Embroidered gilded side & header trim stripes.
  g.hline(ox + 1, bodyTop + 2, w - 2, pal.trim);
  g.hline(ox + 1, bodyTop + 3, w - 2, pal.accent);
  g.vline(ox + 2, bodyTop + 2, tailStart - bodyTop - 2, pal.trim);
  g.vline(ox + w - 3, bodyTop + 2, tailStart - bodyTop - 2, pal.trim);

  // Pixel-detailed heraldic emblem centered on the banner.
  const cy = bodyTop + Math.floor((tailStart - bodyTop) * 0.5);
  const scale = large ? 1.25 : 0.82;
  switch (emblem) {
    case 0: {
      // Crossed Blades behind a golden diamond hilt boss.
      const r = Math.round(7 * scale);
      g.line(cx - r, cy - r, cx + r, cy + r, P.silverMid);
      g.line(cx - r + 1, cy - r, cx + r, cy + r - 1, P.silverHi);
      g.line(cx + r, cy - r, cx - r, cy + r, P.silverMid);
      g.line(cx + r - 1, cy - r, cx - r, cy + r - 1, P.silverHi);
      // Crossguards & pommels.
      g.rect(cx - r - 1, cy + r - 2, 4, 2, P.goldMid);
      g.rect(cx + r - 2, cy + r - 2, 4, 2, P.goldMid);
      g.rect(cx - 2, cy - 2, 4, 4, P.goldHi).set(cx, cy, P.crimsonHi);
      break;
    }
    case 1: {
      // Phantasy Star 8-point Crystal Star.
      const r = Math.round(7 * scale);
      const d = Math.round(4 * scale);
      g.vline(cx, cy - r, r * 2 + 1, P.crystalHi);
      g.hline(cx - r, cy, r * 2 + 1, P.crystalHi);
      g.line(cx - d, cy - d, cx + d, cy + d, P.goldMid);
      g.line(cx + d, cy - d, cx - d, cy + d, P.goldMid);
      crystalShard(g, cx, cy, Math.max(2, Math.round(3 * scale)), Math.max(3, Math.round(4.5 * scale)), P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);
      break;
    }
    case 2: {
      // Rising Phoenix Wing crest in flame-gold & crimson.
      const r = Math.round(6 * scale);
      for (let i = -r; i <= r; i++) {
        const wingY = cy - Math.abs(i) + Math.round(2 * scale);
        g.vline(cx + i, wingY, Math.max(2, Math.round((r - Math.abs(i) * 0.55))), Math.abs(i) % 2 === 0 ? P.goldHi : P.emberMid);
        if (Math.abs(i) > 2) g.set(cx + i, wingY - 1, P.emberGlint);
      }
      g.rect(cx - 1, cy - Math.round(4 * scale), 3, Math.round(7 * scale), P.goldHi);
      g.set(cx, cy - Math.round(5 * scale), P.parchHi);
      break;
    }
    default: {
      // Potion Chalice brimming with glowing elixir.
      const r = Math.round(5 * scale);
      // Chalice cup & stem.
      g.rect(cx - r, cy - r, r * 2 + 1, r, P.goldMid);
      g.hline(cx - r, cy - r, r * 2 + 1, P.goldHi);
      g.rect(cx - r + 1, cy - r + 1, r * 2 - 1, Math.max(2, r - 2), P.potionEmerald);
      g.hline(cx - r + 2, cy - r + 1, Math.max(2, r * 2 - 3), P.potionEmeraldHi);
      // Rising elixir sparkle bubbles.
      g.set(cx - 1, cy - r - 2, P.potionEmeraldHi).set(cx + 2, cy - r - 3, P.crystalGlint);
      g.rect(cx - 1, cy, 3, Math.max(3, r), P.goldLo);
      g.rect(cx - Math.max(2, r - 1), cy + Math.max(3, r), Math.max(5, r * 2 - 1), 2, P.goldHi);
      break;
    }
  }

  g.outline(OUTLINE);
  paintGrid2x(ctx, g, p.x - 2.5, Math.max(1, p.y));
}

/** Astral Astrolabe Clock: gilded brass zodiac ring, sapphire-indigo chapter dial, gold hour ticks & high-contrast inner dial for live hands. */
function clock(ctx: Ctx, k: { x: number; y: number; r: number }): void {
  const r2 = Math.round(k.r * 2);
  const size = r2 * 2 + 12;
  const g = new Grid(size, size);
  const c = Math.floor(size / 2);

  // Top hanging brass astrolabe crown ring.
  g.ellipse(c, c - r2 - 2, 2.5, 2.5, P.goldMid);
  g.set(c, c - r2 - 2, null);
  g.set(c - 1, c - r2 - 4, P.goldHi);

  // Outer gilded brass astrolabe bezel (sunlit top-left, deep bronze lower-right).
  g.ellipse(c, c, r2 + 1, r2 + 1, P.goldDk);
  g.ellipse(c, c, r2, r2, P.goldMid);
  for (let a = 0; a < 64; a++) {
    const ang = (a / 64) * Math.PI * 2;
    const px = Math.round(c + Math.cos(ang) * r2);
    const py = Math.round(c + Math.sin(ang) * r2);
    if (Math.cos(ang) + Math.sin(ang) < -0.2) g.set(px, py, P.goldHi);
  }
  // Cardinal zodiac/sun-moon bezel finials.
  for (const [dx, dy] of [[0, -r2 - 1], [r2 + 1, 0], [0, r2 + 1], [-r2 - 1, 0]] as const) {
    g.rect(c + dx - 1, c + dy - 1, 2, 2, P.goldHi);
  }

  // Deep sapphire-indigo outer zodiac chapter ring.
  g.ellipse(c, c, r2 - 2.2, r2 - 2.2, P.sapphireDk);
  g.ellipse(c, c, r2 - 3.2, r2 - 3.2, P.indigoNight);

  // Luminous pale moonstone-sapphire inner astrolabe face so dark `#3a3046` live hands stay crisp & legible!
  const innerR = Math.max(4, r2 - 5.5);
  const innerFace = mix(P.sapphireHi, P.parchHi, 0.62);
  const innerRing = mix(P.sapphireMid, P.parchHi, 0.35);
  g.ellipse(c, c, innerR, innerR, innerFace);
  // Subtle engraved astrolabe meridian arc & compass crosshair.
  for (let a = 0; a < 40; a++) {
    const ang = (a / 40) * Math.PI * 2;
    g.set(c + Math.cos(ang) * (innerR - 2.2), c + Math.sin(ang) * (innerR - 2.2), innerRing);
  }
  g.set(c, c, P.goldMid);

  // 12 gold hour ticks nestled around the deep sapphire chapter ring.
  const tickR = r2 - 3.8;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tx = Math.round(c + Math.sin(a) * tickR);
    const ty = Math.round(c - Math.cos(a) * tickR);
    if (i % 3 === 0) {
      g.set(tx, ty, P.goldHi);
      g.set(Math.round(c + Math.sin(a) * (tickR - 1)), Math.round(c - Math.cos(a) * (tickR - 1)), P.goldMid);
    } else {
      g.set(tx, ty, P.goldMid);
    }
  }

  g.outline(P.outline);
  paintGrid2x(ctx, g, k.x - c / RES, k.y - c / RES);
}

export const BACKGROUND: Partial<BackgroundSteps> = {
  floor,
  wall,
  pods,
  room,
  roomWalls,
  window: (ctx, win) => windowFrame(ctx, win),
  pinboard,
  calendar,
  status,
  door,
  legend,
  painting,
  clock,
};
