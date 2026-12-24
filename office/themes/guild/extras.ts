// Starlight Bazaar (guild): 32-bit (2×) live prop overlays and wax-sealed
// quest-board decree, replacing classic office blueprints, sticky notes,
// literal "AI" banners, white plastic fridge interiors, microwave boxes,
// laser-printer sheets, and modern white "PLAN" cards.
// Every solid detail is painted with integer pixels inside `hiRes` (never
// anti-aliased `stroke()`/`ellipse()`, never pure `#000000`).

import type { PropKind, Rect } from "../../layout.ts";
import type { PaintInfo, PropExtrasState } from "../../theme.ts";
import { drawPixelText, hash, mix } from "../../themekit.ts";
import { hiRes, OUTLINE, P } from "./kit.ts";

type Ctx = CanvasRenderingContext2D;

function px(c: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Tiny 2× faceted crystal diamond pip centered at `(cx, cy)`. */
function diamondPip(c: Ctx, cx: number, cy: number, hi: string, mid: string, lo: string, glint: string): void {
  px(c, cx - 1, cy - 3, 2, 1, OUTLINE);
  px(c, cx - 2, cy - 2, 4, 1, OUTLINE);
  px(c, cx - 3, cy - 1, 6, 3, OUTLINE);
  px(c, cx - 2, cy + 2, 4, 1, OUTLINE);
  px(c, cx - 1, cy + 3, 2, 1, OUTLINE);

  px(c, cx - 1, cy - 2, 2, 1, hi);
  px(c, cx - 2, cy - 1, 4, 2, mid);
  px(c, cx - 2, cy - 1, 2, 1, hi);
  px(c, cx - 1, cy + 1, 2, 1, lo);
  px(c, cx - 1, cy - 1, 1, 1, glint);
}

/** Crisp 2× potion flask for the open Frost Pantry & Apothecary Showcase. */
function drawFlask2x(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  hi: string,
  mid: string,
  lo: string,
): void {
  const cx = x + Math.floor(w / 2);
  // Dark indigo-plum silhouette outline
  px(c, cx - 2, y, 4, 3, OUTLINE);
  px(c, x - 1, y + 3, w + 2, h - 3, OUTLINE);
  // Cork & glass neck
  px(c, cx - 1, y + 1, 2, 1, P.oakHi);
  px(c, cx - 1, y + 2, 2, 2, P.silverHi);
  // Rounded jewel flask body
  px(c, x, y + 4, w, h - 5, mid);
  px(c, x + 1, y + 4, Math.max(1, w - 2), 2, hi);
  px(c, x, y + h - 2, w, 1, lo);
  px(c, x + w - 1, y + 5, 1, Math.max(1, h - 7), lo);
  px(c, x + 1, y + 5, 1, 1, P.crystalGlint);
}

// ------------------------------------------------------------------ Quest Board Plan Decree

/**
 * Wax-sealed illuminated Quest Decree Parchment pinned to the upper-left of
 * the guild quest board while a party member presents a plan.
 */
export function guildWhiteboardPlan(ctx: Ctx, board: Rect, info: PaintInfo): boolean {
  const ox = Math.round((board.x + 6) * 2);
  const oy = Math.round((board.y + 5) * 2);
  const pw = 64;
  const ph = 52;
  const done = Math.floor(info.t / 2.5) % 5;

  hiRes(ctx, (c) => {
    // Subtle parchment drop shadow onto the quest board
    px(c, ox - 1, oy + 1, pw + 2, ph + 1, "rgba(24,16,40,0.22)");

    // Deep indigo-plum ink border & aged parchment sheet
    px(c, ox - 3, oy - 2, pw + 2, ph + 2, OUTLINE);
    px(c, ox - 2, oy - 1, pw, ph, P.parchMid);
    px(c, ox - 2, oy - 1, pw, 4, P.parchHi);
    px(c, ox - 2, oy + ph - 4, pw, 3, P.parchLo);
    px(c, ox - 2, oy - 1, 2, ph, P.parchHi);
    px(c, ox + pw - 4, oy - 1, 2, ph, P.parchLo);

    // Gilded inner hairline border
    px(c, ox, oy + 1, pw - 4, 1, P.goldMid);
    px(c, ox, oy + ph - 3, pw - 4, 1, P.goldLo);
    px(c, ox, oy + 1, 1, ph - 4, P.goldMid);
    px(c, ox + pw - 5, oy + 1, 1, ph - 4, P.goldLo);

    // Four hammered-gold corner tacks
    for (const [tx, ty] of [
      [ox - 1, oy],
      [ox + pw - 5, oy],
      [ox - 1, oy + ph - 4],
      [ox + pw - 5, oy + ph - 4],
    ] as const) {
      px(c, tx, ty, 2, 2, P.goldLo);
      px(c, tx, ty, 1, 1, P.goldHi);
    }

    // Illuminated "QUEST" heading (crimson with subtle gold gleam)
    drawPixelText(c, "QUEST", ox + 4, oy + 5, P.goldHi, 2);
    drawPixelText(c, "QUEST", ox + 3, oy + 4, P.crimsonLo, 2);
    // Decorative crimson-and-gold divider rule
    px(c, ox + 3, oy + 15, 38, 1, P.goldMid);
    px(c, ox + 3, oy + 16, 36, 1, P.crimsonMid);

    // Crimson wax seal with ribbon tails in upper-right corner
    const sx = ox + 47;
    const sy = oy + 4;
    px(c, sx + 1, sy + 7, 2, 4, P.crimsonLo);
    px(c, sx + 5, sy + 7, 2, 5, P.crimsonMid);
    px(c, sx + 1, sy, 6, 8, OUTLINE);
    px(c, sx, sy + 1, 8, 6, OUTLINE);
    px(c, sx + 1, sy + 1, 6, 6, P.crimsonMid);
    px(c, sx + 2, sy + 1, 3, 2, P.crimsonHi);
    px(c, sx + 3, sy + 3, 2, 2, P.goldHi);
    px(c, sx + 5, sy + 5, 2, 2, P.crimsonLo);

    // Four illuminated quest-objective rune lines ticking off with emerald crystal pips
    const lengths = [34, 42, 30, 38] as const;
    const rubrics = [P.crimsonMid, P.sapphireMid, P.goldLo, P.plumMid] as const;
    for (let i = 0; i < 4; i++) {
      const ry = oy + 19 + i * 7;
      // Gilded rune-socket checkbox (6×6)
      px(c, ox + 3, ry, 6, 6, P.goldLo);
      px(c, ox + 3, ry, 5, 1, P.goldHi);
      px(c, ox + 4, ry + 1, 4, 4, P.indigoDeep);
      if (i < done) {
        // Lit emerald crystal completion pip!
        px(c, ox + 4, ry + 1, 4, 4, P.emeraldMid);
        px(c, ox + 4, ry + 1, 2, 2, P.emeraldHi);
        px(c, ox + 4, ry + 1, 1, 1, P.crystalGlint);
      } else {
        px(c, ox + 5, ry + 2, 2, 2, P.indigoNight);
      }
      // Illuminated rubric initial + ink script stroke
      px(c, ox + 12, ry + 1, 3, 3, rubrics[i]!);
      px(c, ox + 12, ry + 1, 1, 1, P.goldHi);
      const len = lengths[i]!;
      px(c, ox + 16, ry + 2, len, 2, i < done ? P.oakLo : P.mahogLo);
      px(c, ox + 16, ry + 1, Math.floor(len * 0.65), 1, i < done ? P.emeraldLo : P.parchDk);
    }
  });

  return true;
}

// ------------------------------------------------------------------ Live Prop Overlays

/**
 * 2× (32-bit) live prop overlays for Starlight Bazaar.
 * Returns `true` for handled props (`meeting-table`, `ai-rack`, `server-rack`,
 * `fridge`, `kitchen-counter`, `vending`, `printer`, `boss-desk`) and `false`
 * for everything else so live arcade, darts, globe, fish tank, and alembic
 * animations keep running cleanly.
 */
export function guildPropExtras(
  ctx: Ctx,
  p: { id: string; kind: PropKind | "plant" | "decor"; x: number; y: number; w: number; h: number; variant?: number },
  state: PropExtrasState,
): boolean {
  switch (p.kind) {
    case "meeting-table":
      drawStrategyTableExtras(ctx, p, state);
      return true;
    case "ai-rack":
      drawStarlightCoreExtras(ctx, p, state);
      return true;
    case "server-rack":
      drawConduitPillarExtras(ctx, p, state);
      return true;
    case "fridge":
      drawFrostPantryExtras(ctx, p, state);
      return true;
    case "kitchen-counter":
      drawHearthAndKettleExtras(ctx, p, state);
      return true;
    case "vending":
      drawApothecaryShowcaseExtras(ctx, p, state);
      return true;
    case "printer":
      drawScribePressExtras(ctx, p, state);
      return true;
    case "boss-desk":
      drawGuildmasterDeskExtras(ctx, p, state);
      return true;
    default:
      return false;
  }
}

// 1. War-Table Strategy Map, Wax-Sealed Strategist Notes & Tactical Crystal Tokens
function drawStrategyTableExtras(
  ctx: Ctx,
  p: { x: number; y: number; w: number; h: number },
  state: PropExtrasState,
): void {
  if (state.meeting.around === 0) return;
  const px0 = Math.round(p.x * 2);
  const py0 = Math.round(p.y * 2);
  const t = state.t;

  hiRes(ctx, (c) => {
    // Grand Illuminated Realm Strategy Map spread across the cartographer table
    const mx = px0 + 34;
    const my = py0 + 11;
    const mw = 66;
    const mh = 24;

    px(c, mx - 1, my - 1, mw + 2, mh + 2, OUTLINE);
    px(c, mx, my, mw, mh, P.parchMid);
    px(c, mx, my, mw, 2, P.parchHi);
    px(c, mx, my + mh - 2, mw, 2, P.parchLo);
    // Brass corner weights pinning down the parchment map
    for (const [wx, wy] of [
      [mx, my],
      [mx + mw - 3, my],
      [mx, my + mh - 3],
      [mx + mw - 3, my + mh - 3],
    ] as const) {
      px(c, wx, wy, 3, 3, P.goldMid);
      px(c, wx, wy, 1, 1, P.goldHi);
    }

    // Azure western sea & sunlit eastern continent (drawn BEFORE winding river so river stays visible!)
    px(c, mx + 3, my + 3, 21, 18, P.waterLo);
    px(c, mx + 4, my + 4, 18, 15, P.waterMid);
    px(c, mx + 5, my + 5, 11, 7, P.waterHi);
    px(c, mx + 7, my + 6, 4, 1, P.waterGlint);
    // Sunlit eastern lands
    px(c, mx + 21, my + 3, 41, 18, P.parchHi);
    px(c, mx + 21, my + 11, 4, 5, P.waterMid); // coastal cove
    // Winding azure river flowing inland across the eastern realm
    px(c, mx + 23, my + 12, 8, 2, P.waterMid);
    px(c, mx + 30, my + 10, 9, 2, P.waterHi);
    px(c, mx + 38, my + 8, 8, 2, P.waterMid);
    px(c, mx + 45, my + 7, 7, 2, P.waterHi);
    // Emerald woodlands
    px(c, mx + 26, my + 5, 11, 5, P.mossMid);
    px(c, mx + 27, my + 5, 6, 2, P.leafHi);
    px(c, mx + 42, my + 13, 14, 6, P.mossLo);
    px(c, mx + 44, my + 14, 9, 3, P.mossMid);
    // Tiny peaked mountain icons
    for (const [tx, ty] of [
      [mx + 44, my + 6],
      [mx + 50, my + 5],
      [mx + 55, my + 7],
    ] as const) {
      px(c, tx, ty + 3, 5, 1, P.stoneDk);
      px(c, tx + 1, ty + 1, 3, 2, P.stoneLo);
      px(c, tx + 2, ty, 1, 2, P.linenHi);
    }

    // Dotted crimson campaign trail across the realm
    for (let i = 0; i < 6; i++) {
      px(c, mx + 24 + i * 6, my + 16 - (i % 2) * 2, 3, 1, P.crimsonMid);
    }

    // Gilded compass rose in lower-left sea corner
    const rx = mx + 10;
    const ry = my + 15;
    px(c, rx - 3, ry, 7, 1, P.goldMid);
    px(c, rx, ry - 3, 1, 7, P.goldMid);
    px(c, rx - 1, ry - 1, 3, 3, P.goldHi);
    px(c, rx, ry - 3, 1, 2, P.crimsonHi); // north pointer
    px(c, rx, ry, 1, 1, P.crystalGlint);

    // Rolled brass-capped map tube resting cleanly in the open right-center lane (y=17..23)
    const tx0 = mx + mw + 3;
    const ty0 = py0 + 17;
    px(c, tx0 - 1, ty0 - 1, 26, 9, OUTLINE);
    px(c, tx0, ty0, 24, 7, P.parchMid);
    px(c, tx0, ty0, 24, 2, P.parchHi);
    px(c, tx0, ty0 + 5, 24, 2, P.parchLo);
    // Brass end-caps & crimson ribbon wrap
    px(c, tx0, ty0, 3, 7, P.goldMid);
    px(c, tx0, ty0, 2, 3, P.goldHi);
    px(c, tx0 + 21, ty0, 3, 7, P.goldMid);
    px(c, tx0 + 21, ty0, 2, 3, P.goldHi);
    px(c, tx0 + 10, ty0, 4, 7, P.crimsonMid);
    px(c, tx0 + 11, ty0 + 2, 2, 2, P.goldHi);

    // Wax-sealed parchment notes in front of each seated strategist
    for (const s of state.meeting.seated) {
      const top = s.facing === "front";
      const nx = Math.round(s.x * 2) - 10;
      const ny = top ? py0 + 4 : py0 + 26;
      px(c, nx - 1, ny - 1, 21, 14, OUTLINE);
      px(c, nx, ny, 19, 12, top ? P.parchHi : P.parchMid);
      px(c, nx, ny, 19, 2, P.linenHi);
      px(c, nx, ny + 10, 19, 2, P.parchLo);
      // Animated ink lines
      const lines = 1 + (Math.floor(t / 3 + (s.seed % 5)) % 3);
      for (let i = 0; i < lines; i++) {
        px(c, nx + 2, ny + 3 + i * 3, 12 - (i % 2) * 3, 1, P.mahogLo);
      }
      // Tiny crimson/sapphire wax seal at lower-right corner
      const sealMid = s.seed % 2 === 0 ? P.crimsonMid : P.sapphireMid;
      const sealHi = s.seed % 2 === 0 ? P.crimsonHi : P.sapphireHi;
      px(c, nx + 14, ny + 7, 3, 3, sealMid);
      px(c, nx + 14, ny + 7, 1, 1, sealHi);
    }

    // Glowing crimson, sapphire & gold tactical crystal tokens while presenting a plan!
    // Positioned cleanly clear of the strategy map, all 6 strategist notes, and rolled map tube.
    if (state.meeting.presenting) {
      const pulse = Math.floor(t * 4) % 2 === 0;
      diamondPip(c, px0 + 9, py0 + 11, P.crimsonHi, P.crimsonMid, P.crimsonLo, pulse ? P.emberGlint : P.crimsonHi);
      diamondPip(c, px0 + 125, py0 + 10, P.sapphireHi, P.sapphireMid, P.sapphireLo, pulse ? P.crystalGlint : P.sapphireHi);
      diamondPip(c, px0 + 9, py0 + 29, P.goldHi, P.goldMid, P.goldLo, pulse ? P.linenHi : P.goldHi);
      // Two tiny pulsing campaign markers right on the strategy map
      px(c, mx + 34, my + 12, 3, 3, P.crimsonHi);
      px(c, mx + 35, my + 13, 1, 1, pulse ? P.emberGlint : P.goldHi);
      px(c, mx + 51, my + 9, 3, 3, P.crystalHi);
      px(c, mx + 52, my + 10, 1, 1, pulse ? P.crystalGlint : P.sapphireHi);
    }
  });
}

// 2. Phantasy Star Grand Starlight Core Monolith (NO literal "AI" text!)
function drawStarlightCoreExtras(
  ctx: Ctx,
  p: { id: string; x: number; y: number; w: number; h: number },
  state: PropExtrasState,
): void {
  const px0 = Math.round(p.x * 2);
  const py0 = Math.round(p.y * 2);
  const t = state.t;
  const busy = state.serverBusy;
  const pulse = 0.5 + 0.5 * Math.sin(t * (busy ? 8.5 : 2.4));

  hiRes(ctx, (c) => {
    // Pulsing violet-cyan harmonic crystal banner across 2× (4..35, 4..13)
    const bx = px0 + 4;
    const by = py0 + 4;
    px(c, bx, by, 32, 10, P.arcaneDk);
    px(c, bx, by + 1, 32, 8, pulse > 0.5 ? P.arcaneLo : P.plumDk);
    // Breathing cyan/violet harmonic wave bars
    const wave = Math.round(pulse * 3);
    px(c, bx + 2, by + 4, 9 + wave, 2, P.arcaneMid);
    px(c, bx + 21 - wave, by + 4, 9 + wave, 2, P.arcaneMid);
    px(c, bx + 3, by + 4, 6 + wave, 1, P.crystalMid);
    px(c, bx + 23 - wave, by + 4, 6 + wave, 1, P.crystalMid);
    // Corner resonance chevrons
    px(c, bx + 1, by + 1, 2, 1, P.crystalHi);
    px(c, bx + 29, by + 1, 2, 1, P.crystalHi);
    px(c, bx + 1, by + 8, 2, 1, P.magentaHi);
    px(c, bx + 29, by + 8, 2, 1, P.magentaHi);

    // Centered crisp 2× faceted diamond starlight emblem (ZERO "AI" text!)
    const ex = bx + 16;
    const ey = by + 5;
    px(c, ex - 1, ey - 4, 2, 8, P.arcaneHi);
    px(c, ex - 4, ey - 1, 8, 2, P.arcaneHi);
    px(c, ex - 2, ey - 3, 4, 6, P.crystalMid);
    px(c, ex - 3, ey - 2, 6, 4, P.crystalMid);
    px(c, ex - 2, ey - 2, 2, 2, P.crystalHi);
    px(c, ex, ey, 2, 2, P.arcaneLo);
    px(c, ex - 1, ey - 1, 2, 2, pulse > 0.45 ? P.crystalGlint : P.emberGlint);
    // Flanking tiny starlight pips
    const sparkColor = pulse > 0.5 ? P.crystalGlint : P.magentaHi;
    px(c, ex - 7, ey, 2, 1, sparkColor);
    px(c, ex + 5, ey, 2, 1, sparkColor);

    // Four tiered crystal turbine chambers: orbiting pixel-plotted cyan/magenta sparks
    for (let row = 0; row < 4; row++) {
      const ry = py0 + 16 + row * 12;
      const cy = ry + 3;
      for (let wi = 0; wi < 2; wi++) {
        const cx = px0 + (wi === 0 ? 13 : 25);
        const a = t * (busy ? 22 : 7.5) + row * 1.4 + wi * 2.1;
        const dx1 = Math.round(Math.cos(a) * 2.4);
        const dy1 = Math.round(Math.sin(a) * 2.1);
        const dx2 = Math.round(Math.cos(a + Math.PI) * 2.4);
        const dy2 = Math.round(Math.sin(a + Math.PI) * 2.1);
        px(c, cx + dx1, cy + dy1, 2, 2, wi === 0 ? P.crystalHi : P.magentaHi);
        px(c, cx + dx1, cy + dy1, 1, 1, P.crystalGlint);
        px(c, cx + dx2, cy + dy2, 1, 1, wi === 0 ? P.arcaneHi : P.crystalMid);
      }
      // Status jewel pip at 2× (30..31, ry + 4..5)
      const phase = Math.floor(t * (busy ? 9 : 3) + row) % 4;
      const gem = phase === 0 ? P.crystalGlint : phase === 1 ? P.arcaneHi : phase === 2 ? P.emeraldHi : P.magentaHi;
      px(c, px0 + 30, ry + 4, 2, 2, gem);
      px(c, px0 + 30, ry + 4, 1, 1, P.crystalGlint);
    }
  });

  // Warm-violet harmonic radial glow
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const cx = p.x + p.w / 2;
  const g = ctx.createRadialGradient(cx, p.y + 15, 0, cx, p.y + 15, 19);
  g.addColorStop(0, `rgba(176,112,255,${(busy ? 0.34 : 0.16 + pulse * 0.04).toFixed(3)})`);
  g.addColorStop(0.55, `rgba(96,216,255,${(busy ? 0.14 : 0.06).toFixed(3)})`);
  g.addColorStop(1, "rgba(140,90,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(cx - 19, p.y - 4, 38, 38);
  ctx.restore();
}

// 3. Aether Conduit Pillar Crystal Cells
function drawConduitPillarExtras(
  ctx: Ctx,
  p: { id: string; x: number; y: number; w: number; h: number },
  state: PropExtrasState,
): void {
  const px0 = Math.round(p.x * 2);
  const py0 = Math.round(p.y * 2);
  const t = state.t;
  const busy = state.serverBusy;
  const speed = busy ? 12 : 3.2;

  hiRes(ctx, (c) => {
    for (let row = 0; row < 7; row++) {
      const y = py0 + 7 + row * 8;
      // Three 2× crystal jewel pips along the dark readout column (px0 + 20..25, y + 3)
      for (let i = 0; i < 3; i++) {
        const on = hash(`${p.id}:${row}:${i}:${Math.floor(t * speed + i * 0.37 + row * 0.21)}`) % 3 !== 0;
        const jx = px0 + 20 + i * 2;
        const jy = y + 3;
        if (!on) {
          px(c, jx, jy, 2, 2, P.indigoNight);
        } else if (i === 2) {
          px(c, jx, jy, 2, 2, P.goldMid);
          px(c, jx, jy, 1, 1, P.goldHi);
        } else if (i === 1) {
          px(c, jx, jy, 2, 2, row % 2 === 0 ? P.arcaneMid : P.emeraldMid);
          px(c, jx, jy, 1, 1, row % 2 === 0 ? P.arcaneGlint : P.emeraldHi);
        } else {
          px(c, jx, jy, 2, 2, P.crystalMid);
          px(c, jx, jy, 1, 1, P.crystalGlint);
        }
      }
      // Traveling glint spark along the left aether conduit crystal cell
      const glintX = px0 + 7 + (Math.floor(t * (busy ? 10 : 3.5) + row * 2) % 8);
      px(c, glintX, y + 2, 2, 1, row % 3 === 1 ? P.arcaneGlint : P.crystalGlint);
    }
  });

  // Soft astral-cyan radial bloom
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const cx = p.x + p.w / 2;
  const g = ctx.createRadialGradient(cx, p.y + 16, 0, cx, p.y + 16, 17);
  g.addColorStop(0, `rgba(80,232,255,${busy ? 0.3 : 0.14})`);
  g.addColorStop(1, "rgba(80,232,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(cx - 17, p.y - 1, 34, 34);
  ctx.restore();
}

// 4. Open Frost-Crystal Provision Larder (NO white plastic fridge interior!)
function drawFrostPantryExtras(
  ctx: Ctx,
  p: { x: number; y: number; w: number; h: number },
  state: PropExtrasState,
): void {
  if (state.animLeft("fridge") <= 0) return;
  const px0 = Math.round(p.x * 2);
  const py0 = Math.round(p.y * 2);
  const stoneFrostHi = mix(P.stoneHi, P.crystalHi, 0.36);
  const stoneFrostMid = mix(P.stoneMid, P.crystalMid, 0.3);
  const stoneFrostLo = mix(P.stoneLo, P.crystalLo, 0.32);

  hiRes(ctx, (c) => {
    // Carved dark-oak & stone Frost Pantry interior (2× px0+2..37, py0+2..65)
    px(c, px0 + 2, py0 + 2, 36, 64, OUTLINE);
    px(c, px0 + 3, py0 + 3, 34, 62, P.oakDk);
    px(c, px0 + 5, py0 + 5, 30, 58, stoneFrostMid);
    px(c, px0 + 5, py0 + 5, 30, 14, stoneFrostHi);
    px(c, px0 + 5, py0 + 49, 30, 14, stoneFrostLo);
    // Subtle carved stone courses inside the frost chamber
    for (const cy of [15, 29, 44, 56]) {
      px(c, px0 + 6, py0 + cy, 28, 1, stoneFrostLo);
    }

    // Hanging frost-ice crystal shards along the cool ceiling
    for (const [ix, ih] of [
      [7, 4],
      [13, 6],
      [21, 5],
      [29, 6],
    ] as const) {
      px(c, px0 + ix, py0 + 5, 3, ih - 1, P.crystalMid);
      px(c, px0 + ix, py0 + 5, 2, Math.max(1, ih - 2), P.crystalHi);
      px(c, px0 + ix + 1, py0 + 5 + ih - 1, 1, 1, P.crystalGlint);
    }

    // Three frosted oak-and-stone shelves
    for (const sy of [21, 37, 51]) {
      px(c, px0 + 5, py0 + sy, 30, 3, P.oakLo);
      px(c, px0 + 5, py0 + sy, 30, 1, P.crystalHi);
      px(c, px0 + 5, py0 + sy + 2, 30, 1, P.oakDk);
    }

    // Top shelf: glowing ruby, emerald & sapphire elixir flasks
    drawFlask2x(c, px0 + 7, py0 + 11, 6, 10, P.potionRubyHi, P.potionRuby, P.potionRubyLo);
    drawFlask2x(c, px0 + 16, py0 + 10, 6, 11, P.potionEmeraldHi, P.potionEmerald, P.potionEmeraldLo);
    drawFlask2x(c, px0 + 25, py0 + 11, 6, 10, P.potionSapphireHi, P.potionSapphire, P.potionSapphireLo);

    // Middle shelf: golden wax-rinded cheese wheel & crusty artisan bread loaf
    // Cheese wheel
    px(c, px0 + 6, py0 + 29, 13, 8, OUTLINE);
    px(c, px0 + 7, py0 + 30, 11, 6, P.goldFabricMid);
    px(c, px0 + 7, py0 + 30, 10, 2, P.goldFabricHi);
    px(c, px0 + 13, py0 + 32, 5, 3, P.emberMid); // cut wedge face
    px(c, px0 + 8, py0 + 31, 2, 1, P.emberGlint);
    // Crusty hearth bread loaf
    px(c, px0 + 21, py0 + 29, 13, 8, OUTLINE);
    px(c, px0 + 22, py0 + 30, 11, 6, P.terraMid);
    px(c, px0 + 23, py0 + 30, 9, 2, P.oakHi);
    px(c, px0 + 25, py0 + 31, 2, 2, P.oakDk);
    px(c, px0 + 29, py0 + 31, 2, 2, P.oakDk);

    // Lower shelf: crystal ice shards & spiced cellar carafe
    diamondPip(c, px0 + 11, py0 + 46, P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);
    diamondPip(c, px0 + 18, py0 + 47, P.crystalHi, P.waterHi, P.crystalLo, P.crystalGlint);
    drawFlask2x(c, px0 + 24, py0 + 41, 7, 10, P.potionAmberHi, P.potionAmber, P.potionAmberLo);

    // Oak-and-iron pantry door swung open to the left (2× px0-14..1, py0+2..65)
    px(c, px0 - 14, py0 + 2, 16, 64, OUTLINE);
    px(c, px0 - 13, py0 + 3, 14, 62, P.oakLo);
    px(c, px0 - 12, py0 + 4, 12, 60, P.oakMid);
    px(c, px0 - 12, py0 + 4, 2, 60, P.oakHi);
    px(c, px0 - 2, py0 + 4, 2, 60, P.oakDk);
    // Hammered-iron inner straps & frost rime strip
    for (const hy of [10, 34, 56]) {
      px(c, px0 - 13, py0 + hy, 14, 3, P.slateMid);
      px(c, px0 - 12, py0 + hy, 12, 1, P.silverHi);
    }
    // Two tiny spice-rack shelves inside the open door with elixir phials
    for (const [ry, col] of [
      [18, P.potionRuby],
      [42, P.potionEmerald],
    ] as const) {
      px(c, px0 - 11, py0 + ry + 5, 10, 2, P.oakDk);
      px(c, px0 - 10, py0 + ry, 4, 5, col);
      px(c, px0 - 10, py0 + ry, 1, 2, P.crystalGlint);
      px(c, px0 - 5, py0 + ry + 1, 3, 4, P.potionSapphire);
    }
  });
}

// 5. Copper Kettle Embers & Stone Hearth Brick Oven Firelight
function drawHearthAndKettleExtras(
  ctx: Ctx,
  p: { x: number; y: number; w: number; h: number },
  state: PropExtrasState,
): void {
  const kettleLeft = state.animLeft("kettle");
  const ovenLeft = state.animLeft("microwave");
  if (kettleLeft <= 0 && (p.w < 100 || ovenLeft <= 0)) return;

  const px0 = Math.round(p.x * 2);
  const py0 = Math.round(p.y * 2);
  const t = state.t;

  hiRes(ctx, (c) => {
    // Warm glowing embers & heat shimmer under the hammered copper kettle at logical x+34 -> 2× px0+68
    if (kettleLeft > 0) {
      const flick = Math.floor(t * 10) % 3;
      px(c, px0 + 64, py0 + 27, 14, 3, P.emberDk);
      px(c, px0 + 65, py0 + 27, 12, 2, P.emberLo);
      px(c, px0 + 66 + flick, py0 + 27, 7, 2, P.emberMid);
      px(c, px0 + 68 + (flick % 2), py0 + 27, 4, 1, P.emberHi);
      px(c, px0 + 70, py0 + 27, 2, 1, P.emberGlint);
      // Rising heat shimmer sparks above kettle lid
      const rise = Math.floor(t * 8) % 6;
      px(c, px0 + 69 + (rise % 2), py0 + 6 - (rise % 4), 2, 2, P.emberHi);
      px(c, px0 + 73 - (rise % 2), py0 + 8 - ((rise + 2) % 4), 1, 2, P.linenHi);
    }

    // Flickering firelight inside the arched Stone-and-Brick Hearth Oven at right end (`w - 24`)
    if (p.w >= 100 && ovenLeft > 0) {
      const fx = px0 + Math.max(0, p.w * 2 - 52);
      const fy = py0 + 4;
      const fw = 26;
      const fh = 20;
      const flick = Math.sin(t * 16) * 0.5 + 0.5;
      const step = Math.floor(t * 9) % 4;

      // Arched warm firelight interior (clipped cleanly inside the arched brick firebox!)
      px(c, fx + 3, fy + 1, fw - 6, 2, P.emberLo);
      px(c, fx + 1, fy + 3, fw - 2, fh - 4, P.emberLo);
      px(c, fx + 3, fy + 4, fw - 6, fh - 6, P.emberMid);
      px(c, fx + 6, fy + 7, fw - 12, fh - 9, flick > 0.45 ? P.emberHi : P.emberMid);

      // Dancing hearth flames along the back/floor
      for (let i = 0; i < 4; i++) {
        const lx = fx + 3 + i * 6 + ((step + i) % 2);
        const lh = 4 + ((step + i * 3) % 4);
        px(c, lx, fy + fh - 2 - lh, 3, lh, P.emberHi);
        px(c, lx + 1, fy + fh - 3 - lh, 1, 2, P.emberGlint);
      }

      // Baking artisan bread loaf / simmering hearth pot silhouette in center
      const bx = fx + 8;
      const by = fy + 11;
      px(c, bx, by + 1, 10, 6, P.mahogDk);
      px(c, bx + 1, by, 8, 2, P.terraLo);
      px(c, bx + 2, by + 1, 6, 2, P.goldFabricMid);
      px(c, bx + 3, by + 1, 3, 1, P.emberGlint);

      // Crisp dark iron grate vertical bars visible in front of the firelight
      for (const gx of [fx + 6, fx + 13, fx + 20]) {
        px(c, gx, fy + 3, 1, fh - 5, P.indigoDeep);
      }

      // Golden-crimson "!" chime pip when the hearth bake is nearly done!
      if (ovenLeft < 0.45) {
        const cx = fx + 10;
        const cy = fy - 2;
        px(c, cx - 1, cy - 1, 7, 13, OUTLINE);
        px(c, cx, cy, 5, 11, P.crimsonMid);
        px(c, cx + 1, cy + 1, 3, 6, P.goldHi);
        px(c, cx + 1, cy + 8, 3, 2, P.goldHi);
        px(c, cx + 2, cy + 1, 1, 3, P.emberGlint);
      }
    }
  });
}

// 6. Gilded Apothecary Elixir Showcase Shimmer & Dropping Potion Flask
function drawApothecaryShowcaseExtras(
  ctx: Ctx,
  p: { x: number; y: number; w: number; h: number },
  state: PropExtrasState,
): void {
  const px0 = Math.round(p.x * 2);
  const py0 = Math.round(p.y * 2);
  const t = state.t;
  const vendLeft = state.animLeft("vending");
  const glow = 0.5 + 0.5 * Math.sin(t * 2.3);

  hiRes(ctx, (c) => {
    // Subtle breathing cyan-gold crystal vitrine shimmer across the arched potion rows
    px(c, px0 + 6, py0 + 12, 36, 54, `rgba(140,247,255,${(0.05 + glow * 0.05).toFixed(3)})`);
    // Moving diagonal specular shimmer glint sweeping smoothly across glass panes
    const sweep = Math.floor((t * 14) % 52);
    for (let i = 0; i < 6; i++) {
      const sy = py0 + 13 + sweep + i * 2;
      if (sy >= py0 + 13 && sy <= py0 + 63) {
        px(c, px0 + 8 + i * 5, sy, 4, 1, `rgba(255,241,168,${(0.18 + glow * 0.14).toFixed(3)})`);
      }
    }
    // Twinkling potion sparkle pips
    const sp = Math.floor(t * 3.5) % 4;
    const spots: readonly [number, number][] = [
      [11, 18],
      [27, 32],
      [15, 46],
      [35, 22],
    ];
    const [sx, sy] = spots[sp]!;
    px(c, px0 + sx, py0 + sy, 2, 1, P.crystalGlint);
    px(c, px0 + sx + 1, py0 + sy - 1, 1, 3, P.goldHi);

    // Dispensing animation: tumbling ruby/emerald potion flask dropping into brass bay!
    if (vendLeft > 0) {
      const k = Math.max(0, Math.min(1, 1 - vendLeft / 1.4));
      const dropY = py0 + 18 + Math.round(Math.min(1, k * 1.55) * 52);
      const tumble = Math.floor(k * 9) % 2;
      // `t + vendLeft` is constant throughout a single drop, so the flask keeps one color all the way down.
      const isRuby = Math.round(t + vendLeft) % 2 === 0;
      const hi = isRuby ? P.potionRubyHi : P.potionEmeraldHi;
      const mid = isRuby ? P.potionRuby : P.potionEmerald;
      const lo = isRuby ? P.potionRubyLo : P.potionEmeraldLo;

      drawFlask2x(c, px0 + 20 + (tumble ? 1 : -1), dropY, 7, 10, hi, mid, lo);
      // Warm brass chime gleam in the lower retrieval alcove
      px(c, px0 + 16, py0 + 71, 16, 2, P.goldHi);
      px(c, px0 + 21, py0 + 70, 6, 1, P.emberGlint);
    }
  });
}

// 7. Clockwork Scribe Loom — Gold-Trimmed Illuminated Scroll Rolling Upward
function drawScribePressExtras(
  ctx: Ctx,
  p: { x: number; y: number; w: number; h: number },
  state: PropExtrasState,
): void {
  const left = state.animLeft("printer");
  if (left <= 0) return;

  const px0 = Math.round(p.x * 2);
  const py0 = Math.round(p.y * 2);
  const k = Math.max(0, Math.min(1, 1 - left / 2.4));
  const sh = Math.round(6 + k * 20);
  const sy = py0 + 6 - sh;

  hiRes(ctx, (c) => {
    // Illuminated gold-trimmed parchment scroll rising out of the inked press roller
    px(c, px0 + 13, sy - 1, 34, sh + 2, OUTLINE);
    // Top turned walnut & gold scroll roller dowel
    px(c, px0 + 11, sy - 2, 38, 4, OUTLINE);
    px(c, px0 + 12, sy - 1, 36, 2, P.oakMid);
    px(c, px0 + 12, sy - 1, 4, 2, P.goldHi);
    px(c, px0 + 44, sy - 1, 4, 2, P.goldHi);

    // Cream parchment body with gold side trim
    px(c, px0 + 14, sy + 2, 32, Math.max(2, sh - 2), P.parchHi);
    px(c, px0 + 14, sy + 2, 2, Math.max(2, sh - 2), P.goldMid);
    px(c, px0 + 44, sy + 2, 2, Math.max(2, sh - 2), P.goldLo);
    px(c, px0 + 16, sy + 2, 28, 1, P.linenHi);

    // Crisp arcane calligraphy rows appearing as the scroll unrolls
    for (let row = 0, yy = sy + 5; yy < py0 + 4; row++, yy += 4) {
      px(c, px0 + 18, yy, 2, 2, P.crimsonMid);
      px(c, px0 + 21, yy, 18 - (row % 2) * 4, 1, P.mahogLo);
      px(c, px0 + 21, yy + 1, 12, 1, P.parchDk);
    }

    // Gleaming crimson wax seal stamped cleanly near lower-right once emerged
    if (sh >= 14) {
      px(c, px0 + 36, py0 - 4, 5, 5, P.crimsonMid);
      px(c, px0 + 37, py0 - 3, 2, 2, P.crimsonHi);
      px(c, px0 + 38, py0 - 2, 1, 1, P.goldHi);
    }

    // Spinning brass flywheel highlight gleam on the left walnut frame
    const spoke = Math.floor(state.t * 14) % 2;
    px(c, px0 + 8 + spoke, py0 + 20, 3, 2, P.goldHi);
    px(c, px0 + 9 - spoke, py0 + 23, 3, 2, P.emberGlint);
  });
}

// 8. Guildmaster Throne-Desk — Wax-Sealed Guild Decrees & Animated Golden-Feathered Quill
function drawGuildmasterDeskExtras(
  ctx: Ctx,
  p: { x: number; y: number; w: number; h: number },
  state: PropExtrasState,
): void {
  if (!state.bossGuest) return;
  const px0 = Math.round(p.x * 2);
  const py0 = Math.round(p.y * 2);
  const cx = px0 + Math.round(((p.w - 2) * 2) / 2);
  const t = state.t;

  hiRes(ctx, (c) => {
    // Two warm wax-sealed parchment guild decrees laid neatly on the center leather blotter
    for (const [dx, dy, sealMid, sealHi] of [
      [-23, 6, P.crimsonMid, P.crimsonHi],
      [3, 8, P.sapphireMid, P.sapphireHi],
    ] as const) {
      const rx = cx + dx;
      const ry = py0 + dy;
      px(c, rx - 1, ry - 1, 21, 16, OUTLINE);
      px(c, rx, ry, 19, 14, P.parchHi);
      px(c, rx, ry, 19, 1, P.goldMid);
      px(c, rx, ry + 12, 19, 2, P.parchMid);
      // Illuminated decree lines
      for (let row = 0; row < 3; row++) {
        px(c, rx + 2, ry + 3 + row * 3, 13 - (row % 2) * 3, 1, P.mahogLo);
      }
      // Wax seal
      px(c, rx + 13, ry + 9, 4, 4, sealMid);
      px(c, rx + 14, ry + 10, 2, 1, sealHi);
      px(c, rx + 15, ry + 11, 1, 1, P.goldHi);
    }

    // Animated golden-feathered quill bobbing gently as you draft the decree!
    const qx = cx - 10 + Math.round(Math.sin(t * 1.7) * 10);
    const qy = py0 + 12 + Math.round(Math.abs(Math.sin(t * 5.2)) * 2);
    // Ink nib touching parchment
    px(c, qx, qy + 3, 2, 2, OUTLINE);
    px(c, qx + 1, qy + 2, 2, 2, P.goldLo);
    // Diagonal golden feather shaft & luminous cream-gold plume
    px(c, qx + 2, qy, 2, 3, P.goldMid);
    px(c, qx + 3, qy - 3, 3, 4, P.goldHi);
    px(c, qx + 5, qy - 6, 4, 4, P.linenHi);
    px(c, qx + 6, qy - 7, 3, 2, P.goldFabricHi);
    px(c, qx + 4, qy - 4, 2, 2, P.emberGlint);
  });
}
