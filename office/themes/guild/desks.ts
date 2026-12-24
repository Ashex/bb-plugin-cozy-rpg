// Starlight Bazaar (guild): 32-bit (2×) merchant craft stalls/workbenches,
// carved guild chairs, runic scrying consoles, and resonance crystal obelisks.
// Every sprite matches its classic logical dimensions at 2× pixel density so
// workstations, monitors, live code runes, and speaker pulses align 1:1.

import type { ChairTone, Screen } from "../../desks.ts";
import type { DeskStyle } from "../../model.ts";
import { bevelRect, crystalShard, CRYSTALS, ditherRect, Grid, h2, mix, P, RES, resOf, sized2x, sprite2x } from "./kit.ts";

// ------------------------------------------------------------------ palettes

interface DeskPalette {
  topHi: string;
  topMid: string;
  topLo: string;
  edgeHi: string;
  edgeMid: string;
  edgeLo: string;
  apron: string;
  apronDk: string;
  legHi: string;
  legMid: string;
  legLo: string;
  trimHi: string;
  trimMid: string;
  trimLo: string;
  runnerHi: string;
  runnerMid: string;
  runnerLo: string;
  magitek?: boolean;
}

const DESK_PALETTES: Record<DeskStyle, DeskPalette> = {
  opus: {
    topHi: P.mahogHi,
    topMid: P.mahogMid,
    topLo: P.mahogLo,
    edgeHi: P.goldHi,
    edgeMid: P.goldMid,
    edgeLo: P.goldLo,
    apron: P.mahogLo,
    apronDk: P.mahogDk,
    legHi: P.mahogMid,
    legMid: P.mahogLo,
    legLo: P.mahogDk,
    trimHi: P.goldHi,
    trimMid: P.goldMid,
    trimLo: P.goldLo,
    runnerHi: P.crimsonHi,
    runnerMid: P.crimsonMid,
    runnerLo: P.crimsonLo,
  },
  sonnet: {
    topHi: P.oakHi,
    topMid: P.oakMid,
    topLo: P.oakLo,
    edgeHi: P.oakHi,
    edgeMid: P.oakLo,
    edgeLo: P.oakDk,
    apron: P.oakLo,
    apronDk: P.oakDk,
    legHi: P.oakMid,
    legMid: P.oakLo,
    legLo: P.oakDk,
    trimHi: P.goldHi,
    trimMid: P.goldMid,
    trimLo: P.goldLo,
    runnerHi: P.linenHi,
    runnerMid: P.linenMid,
    runnerLo: P.linenLo,
  },
  default: {
    topHi: P.oakHi,
    topMid: P.oakMid,
    topLo: P.oakLo,
    edgeHi: P.oakHi,
    edgeMid: P.oakLo,
    edgeLo: P.oakDk,
    apron: P.oakLo,
    apronDk: P.oakDk,
    legHi: P.oakMid,
    legMid: P.oakLo,
    legLo: P.oakDk,
    trimHi: P.copperHi,
    trimMid: P.goldMid,
    trimLo: P.goldLo,
    runnerHi: P.linenHi,
    runnerMid: P.linenMid,
    runnerLo: P.linenLo,
  },
  haiku: {
    topHi: P.linenHi,
    topMid: P.linenMid,
    topLo: P.linenLo,
    edgeHi: P.silverHi,
    edgeMid: P.silverMid,
    edgeLo: P.silverLo,
    apron: P.stoneLo,
    apronDk: P.stoneDk,
    legHi: P.linenMid,
    legMid: P.stoneLo,
    legLo: P.stoneDk,
    trimHi: P.sapphireHi,
    trimMid: P.sapphireMid,
    trimLo: P.sapphireLo,
    runnerHi: P.slateHi,
    runnerMid: P.slateMid,
    runnerLo: P.slateLo,
  },
  gpt: {
    topHi: P.magitekHi,
    topMid: P.magitekMid,
    topLo: P.magitekLo,
    edgeHi: P.silverHi,
    edgeMid: P.silverMid,
    edgeLo: P.silverDk,
    apron: P.magitekLo,
    apronDk: P.magitekDk,
    legHi: P.silverLo,
    legMid: P.magitekLo,
    legLo: P.magitekDk,
    trimHi: P.crystalHi,
    trimMid: P.crystalMid,
    trimLo: P.crystalLo,
    runnerHi: P.silverHi,
    runnerMid: P.silverLo,
    runnerLo: P.magitekDk,
    magitek: true,
  },
  gemini: {
    topHi: P.stoneHi,
    topMid: P.stoneMid,
    topLo: P.parchLo,
    edgeHi: P.goldHi,
    edgeMid: P.goldMid,
    edgeLo: P.goldLo,
    apron: P.stoneLo,
    apronDk: P.stoneDk,
    legHi: P.stoneMid,
    legMid: P.stoneLo,
    legLo: P.stoneDk,
    trimHi: P.goldHi,
    trimMid: P.goldMid,
    trimLo: P.goldLo,
    runnerHi: P.goldFabricHi,
    runnerMid: P.goldFabricMid,
    runnerLo: P.goldFabricLo,
  },
};

interface ChairPalette {
  hi: string;
  mid: string;
  lo: string;
  dk: string;
  piping: string;
}

const CHAIR_PALETTES: Record<ChairTone, ChairPalette> = {
  green: { hi: P.emeraldHi, mid: P.emeraldMid, lo: P.emeraldLo, dk: P.emeraldDk, piping: P.goldMid },
  claude: { hi: P.terraHi, mid: P.crimsonMid, lo: P.crimsonLo, dk: P.crimsonDk, piping: P.goldHi },
  copilot: { hi: P.plumHi, mid: P.plumMid, lo: P.plumLo, dk: P.plumDk, piping: P.silverHi },
  bedrock: { hi: P.sapphireHi, mid: P.sapphireMid, lo: P.sapphireLo, dk: P.sapphireDk, piping: P.goldHi },
  codex: { hi: P.magitekHi, mid: P.magitekMid, lo: P.magitekLo, dk: P.magitekDk, piping: P.crystalHi },
  blue: { hi: P.sapphireHi, mid: P.sapphireMid, lo: P.sapphireLo, dk: P.sapphireDk, piping: P.silverHi },
};

// ------------------------------------------------------------------ desks (48×32 logical -> 96×64 2×)

/**
 * 32-bit merchant craft table / guild workbench matching DESK_FRONT's exact
 * vertical geometry: transparent above logical y=11 (2× y=22), tabletop across
 * y=22..47, front bevel y=47..53, sturdy carved legs y=54..62.
 */
export function guildDesk(style: DeskStyle, classic: () => HTMLCanvasElement): HTMLCanvasElement {
  return sized2x(`desk-${style}`, classic, (g, w, h) => {
    const pal = DESK_PALETTES[style];
    const x0 = 4;
    const tw = w - 8; // 88 px wide (x = 4..91)
    const topY = 22;
    const topH = 26; // y = 22..47
    const edgeY = topY + topH; // 48

    // Tabletop surface with subtle material texture.
    bevelRect(g, x0, topY, tw, topH, pal.topMid, pal.topHi, pal.topLo);

    if (pal.magitek) {
      // Phantasy Star magitek console plating with recessed conduit grooves.
      g.rect(x0 + 3, topY + 2, tw - 6, topH - 4, P.magitekLo);
      g.hline(x0 + 3, topY + 2, tw - 6, P.magitekHi);
      for (const sx of [x0 + 18, x0 + tw - 19]) {
        g.vline(sx, topY + 3, topH - 6, P.magitekDk);
        g.vline(sx + 1, topY + 3, topH - 6, P.magitekHi);
      }
      // Subtle etched silver circuit track on the rear edge.
      g.hline(x0 + 6, topY + 5, tw - 12, P.silverDk);
      g.hline(x0 + 20, topY + 5, tw - 40, P.crystalDk);
      // Glowing astral-cyan conduit edge strip.
      g.hline(x0 + 2, edgeY - 2, tw - 4, P.crystalLo);
      g.hline(x0 + 4, edgeY - 1, tw - 8, P.crystalMid);
      g.hline(x0 + 12, edgeY - 1, 14, P.crystalHi);
      g.hline(x0 + tw - 26, edgeY - 1, 14, P.crystalHi);
    } else if (style === "haiku") {
      // Pale silver-birch planks + centered inlaid astral-slate alchemist slab.
      for (let py = topY + 6; py < edgeY - 2; py += 6) {
        g.hline(x0 + 1, py, tw - 2, pal.topLo);
        g.hline(x0 + 1, py + 1, tw - 2, pal.topHi);
      }
      const slabX = x0 + 18;
      const slabW = tw - 36;
      bevelRect(g, slabX, topY + 3, slabW, topH - 6, P.slateMid, P.slateHi, P.slateLo);
      // Sapphire border inlay around the alchemist slab.
      g.hline(slabX + 2, topY + 5, slabW - 4, P.sapphireHi);
      g.hline(slabX + 2, topY + topH - 6, slabW - 4, P.sapphireLo);
      g.set(slabX + 4, topY + 7, P.crystalHi).set(slabX + slabW - 5, topY + 7, P.crystalHi);
    } else if (style === "gemini") {
      // Sunlit ivory-sandstone slab with celestial brass compass & star inlays.
      ditherRect(g, x0 + 2, topY + 2, tw - 4, topH - 4, P.stoneMid, mix(P.stoneMid, P.stoneHi, 0.45));
      g.hline(x0 + 2, topY + 2, tw - 4, P.stoneHi);
      // Fine brass border rectangle.
      g.hline(x0 + 5, topY + 4, tw - 10, P.goldMid);
      g.hline(x0 + 5, edgeY - 4, tw - 10, P.goldLo);
      g.vline(x0 + 5, topY + 4, topH - 8, P.goldMid);
      g.vline(x0 + tw - 6, topY + 4, topH - 8, P.goldLo);
      // Celestial sun-compass engraving in center.
      const cx = Math.floor(w / 2);
      const cy = topY + Math.floor(topH / 2);
      g.ellipse(cx, cy, 7, 5, P.goldLo);
      g.ellipse(cx, cy, 5.5, 3.5, P.stoneMid);
      g.hline(cx - 8, cy, 17, P.goldHi);
      g.vline(cx, cy - 6, 13, P.goldHi);
      g.set(cx, cy, P.crystalHi);
    } else {
      // Carved oak / royal mahogany planks with grain and subtle wear.
      for (let py = topY + 5; py < edgeY - 2; py += 5) {
        g.hline(x0 + 1, py, tw - 2, pal.topLo);
        for (let px = x0 + 3; px < x0 + tw - 4; px += 4) {
          if (h2(px, py) > 0.62) g.rect(px, py - 2, 3, 1, pal.topHi);
          else if (h2(px + 7, py) > 0.78) g.rect(px, py - 3, 2, 1, pal.topLo);
        }
      }
      if (style === "opus") {
        // Royal crimson-and-gold velvet runner draped across the master workbench.
        const rx = Math.floor(w / 2) - 11;
        g.rect(rx, topY, 22, topH + 3, pal.runnerMid);
        g.vline(rx, topY, topH + 3, pal.trimMid);
        g.vline(rx + 1, topY, topH + 3, pal.trimHi);
        g.vline(rx + 20, topY, topH + 3, pal.trimMid);
        g.vline(rx + 21, topY, topH + 3, pal.trimLo);
        g.rect(rx + 3, topY + 1, 16, 2, pal.runnerHi);
        // Embroidered gold diamond motif along runner.
        for (const dy of [topY + 6, topY + 14, topY + 21]) {
          g.set(rx + 11, dy - 1, P.goldHi)
            .rect(rx + 10, dy, 3, 1, P.goldMid)
            .set(rx + 11, dy + 1, P.goldLo);
        }
        // Subtle inlaid gold rail inside tabletop edges.
        g.hline(x0 + 4, topY + 2, tw - 8, P.goldMid);
      } else {
        // Woven guild linen runner on the far edge + tiny coin pouch & brass coins on the corner.
        const rx = x0 + tw - 26;
        g.rect(rx, topY, 16, topH + 2, pal.runnerMid);
        g.vline(rx, topY, topH + 2, style === "sonnet" ? P.crimsonMid : pal.trimMid);
        g.vline(rx + 15, topY, topH + 2, style === "sonnet" ? P.crimsonLo : pal.trimLo);
        g.rect(rx + 1, topY + 1, 14, 2, pal.runnerHi);
        if (style === "sonnet") {
          // Wax-sealed guild parchment & crimson ribbon accent on the runner.
          g.rect(rx + 4, topY + 14, 8, 6, P.parchHi);
          g.hline(rx + 5, topY + 16, 5, P.parchDk);
          g.rect(rx + 8, topY + 18, 2, 2, P.crimsonMid).set(rx + 8, topY + 18, P.crimsonHi);
        } else {
          // Tiny stitched merchant pouch and glinting gold coins on the front-right corner.
          g.rrect(x0 + tw - 11, topY + 16, 6, 6, P.terraLo, 1);
          g.rect(x0 + tw - 10, topY + 17, 3, 2, P.terraMid);
          g.rect(x0 + tw - 10, topY + 16, 4, 1, P.goldMid);
          g.set(x0 + tw - 14, topY + 20, P.goldHi).set(x0 + tw - 13, topY + 20, P.goldMid);
          g.set(x0 + tw - 15, topY + 22, P.goldMid).set(x0 + tw - 14, topY + 22, P.goldHi);
        }
      }
    }

    // Corner brass/silver clasps on all four corners of the tabletop.
    for (const [cx, cy] of [
      [x0, topY],
      [x0 + tw - 4, topY],
      [x0, edgeY - 4],
      [x0 + tw - 4, edgeY - 4],
    ] as const) {
      g.rect(cx, cy, 4, 4, pal.trimMid);
      g.set(cx, cy, pal.trimHi).set(cx + 3, cy + 3, pal.trimLo);
    }

    // Thick bevelled front edge and carved drawer apron (y = 48..54).
    g.rect(x0, edgeY, tw, 2, pal.edgeHi);
    g.hline(x0, edgeY + 1, tw, pal.edgeMid);
    g.rect(x0, edgeY + 2, tw, 4, pal.apron);
    g.hline(x0, edgeY + 5, tw, pal.apronDk);

    // Carved drawer panels & pulls along front apron.
    const drawerW = 24;
    for (const dx of [x0 + 8, x0 + tw - 8 - drawerW]) {
      g.rect(dx, edgeY + 2, drawerW, 3, pal.apronDk);
      g.rect(dx + 1, edgeY + 2, drawerW - 2, 2, pal.topLo);
      g.rect(dx + Math.floor(drawerW / 2) - 2, edgeY + 3, 4, 1, pal.trimHi);
    }
    if (style === "opus") {
      // Draped velvet runner overhang with golden fringe tassels!
      const rx = Math.floor(w / 2) - 11;
      g.rect(rx, edgeY, 22, 6, P.crimsonLo);
      g.rect(rx + 1, edgeY, 20, 4, P.crimsonMid);
      g.vline(rx, edgeY, 6, P.goldMid).vline(rx + 21, edgeY, 6, P.goldLo);
      for (let fx = rx + 1; fx < rx + 21; fx += 2) {
        g.set(fx, edgeY + 6, P.goldHi).set(fx + 1, edgeY + 6, P.goldLo);
      }
    } else if (style === "sonnet" || style === "default") {
      const rx = x0 + tw - 26;
      g.rect(rx, edgeY, 16, 4, P.linenLo);
      g.rect(rx + 1, edgeY, 14, 2, P.linenMid);
      g.hline(rx + 1, edgeY + 4, 14, P.goldMid);
    } else if (pal.magitek) {
      g.rect(Math.floor(w / 2) - 10, edgeY + 2, 20, 2, P.crystalDk);
      g.hline(Math.floor(w / 2) - 8, edgeY + 3, 16, P.crystalHi);
    }

    // Sturdy carved legs (x = 6..13 and x = 82..89, y = 54..62).
    const legY = edgeY + 6;
    const legH = h - 1 - legY;
    for (const lx of [x0 + 2, x0 + tw - 10]) {
      g.rect(lx, legY, 8, legH, pal.legMid);
      g.vline(lx, legY, legH, pal.legHi);
      g.vline(lx + 1, legY, legH, pal.legHi);
      g.vline(lx + 7, legY, legH, pal.legLo);
      g.hline(lx, legY, 8, pal.apronDk);
      // Brass/silver foot cuff.
      g.rect(lx, h - 3, 8, 2, pal.trimLo);
      g.hline(lx + 1, h - 3, 4, pal.trimHi);
    }
  });
}

// ------------------------------------------------------------------ chairs (16×16 logical -> 32×32 2×)

/**
 * 32-bit carved guild oak & velvet workstation chair.
 * Matches CUSHIONED_CHAIR_FRONT (north) and CUSHIONED_CHAIR_BACK (south).
 */
export function guildChair(tone: ChairTone, side: "north" | "south", classic: () => HTMLCanvasElement): HTMLCanvasElement {
  return sized2x(`chair-${tone}-${side}`, classic, (g, w, h) => {
    const pal = CHAIR_PALETTES[tone];
    const woodHi = tone === "codex" ? P.silverMid : P.oakHi;
    const woodMid = tone === "codex" ? P.magitekMid : P.oakMid;
    const woodLo = tone === "codex" ? P.magitekLo : P.oakLo;
    const woodDk = tone === "codex" ? P.magitekDk : P.oakDk;

    if (side === "north") {
      // Facing front: carved oak crest rail & upholstered back (y = 1..14),
      // plush bevelled velvet seat (y = 14..24), carved skirt & turned legs (y = 25..30).
      g.rrect(5, 1, w - 10, 14, woodMid, 3);
      g.hline(8, 1, w - 16, woodHi);
      g.vline(5, 3, 10, woodHi);
      g.vline(w - 6, 3, 10, woodLo);
      // Upholstered backrest medallion.
      g.rrect(8, 4, w - 16, 10, pal.mid, 2);
      g.hline(9, 4, w - 18, pal.hi);
      g.hline(9, 13, w - 18, pal.lo);
      // Tuft button + gold finial crest at top center.
      g.rect(Math.floor(w / 2) - 2, 1, 4, 2, pal.piping);
      g.set(Math.floor(w / 2) - 1, 1, P.goldHi);
      g.set(Math.floor(w / 2), 8, pal.dk).set(Math.floor(w / 2) - 1, 7, pal.hi);

      // Cushion seat.
      g.rrect(4, 14, w - 8, 11, pal.mid, 2);
      g.hline(6, 14, w - 12, pal.piping);
      g.rect(6, 15, w - 12, 3, pal.hi);
      g.rect(5, 21, w - 10, 3, pal.lo);
      g.hline(6, 24, w - 12, pal.dk);
      // Side armrest nubs.
      g.rect(4, 13, 3, 8, woodMid).vline(4, 13, 8, woodHi);
      g.rect(w - 7, 13, 3, 8, woodLo).vline(w - 5, 13, 8, woodDk);

      // Front rail & turned legs.
      g.rect(5, 25, w - 10, 2, woodLo).hline(6, 25, w - 12, woodMid);
      g.rect(6, 27, 4, h - 28, woodLo).vline(6, 27, h - 28, woodHi);
      g.rect(w - 10, 27, 4, h - 28, woodLo).vline(w - 7, 27, h - 28, woodDk);
    } else {
      // Seen from behind: seat edge visible at top (y = 9..13), tall carved ornate
      // crest backrest (y = 8..26) with tufted velvet panel & brass studs, turned legs (y = 26..30).
      g.rrect(5, 9, w - 10, 17, woodMid, 3);
      g.hline(8, 9, w - 16, woodHi);
      g.vline(5, 11, 14, woodHi);
      g.vline(w - 6, 11, 14, woodLo);
      // Central arched crown ornament.
      g.rect(11, 7, 10, 3, woodMid);
      g.hline(12, 7, 8, woodHi);
      g.rect(14, 8, 4, 2, pal.piping).set(15, 8, P.goldHi);

      // Diamond-tufted velvet back panel.
      g.rrect(8, 12, w - 16, 12, pal.mid, 1);
      g.hline(9, 12, w - 18, pal.hi);
      g.hline(9, 23, w - 18, pal.lo);
      g.vline(8, 13, 10, pal.hi);
      g.vline(w - 9, 13, 10, pal.lo);
      // Brass nailhead trim & subtle tufting.
      for (const nx of [10, 15, 21]) {
        g.set(nx, 14, pal.dk).set(nx, 20, pal.dk);
      }
      g.set(13, 17, pal.dk).set(18, 17, pal.dk);
      g.set(7, 13, pal.piping).set(w - 8, 13, pal.piping);
      g.set(7, 22, pal.piping).set(w - 8, 22, pal.piping);

      // Lower cross-bar & turned legs.
      g.rect(5, 25, w - 10, 2, woodDk).hline(6, 25, w - 12, woodLo);
      g.rect(6, 27, 4, h - 28, woodLo).vline(6, 27, h - 28, woodHi);
      g.rect(w - 10, 27, 4, h - 28, woodLo).vline(w - 7, 27, h - 28, woodDk);
    }
  });
}

// ------------------------------------------------------------------ fantasy craft-desk accessories (ZERO keyboards / mice!)

/** Open illuminated spellbook + brass inkwell & feathered quill (2× coords). */
function drawGrimoireAndQuill(g: Grid, x: number, y: number, w: number): void {
  const bw = Math.min(w - 7, 20);
  if (bw < 10) return;
  // Leather-bound grimoire cover
  bevelRect(g, x, y + 1, bw, 9, P.mahogMid, P.mahogHi, P.mahogDk);
  const half = Math.floor((bw - 4) / 2);
  // Open parchment leaves
  g.rect(x + 1, y + 2, half, 7, P.parchHi);
  g.rect(x + 2 + half, y + 2, bw - 3 - half, 7, P.parchMid);
  g.vline(x + 1 + half, y + 2, 7, P.goldLo);
  // Crimson illuminated rubric & script lines
  g.rect(x + 2, y + 3, 2, 2, P.crimsonMid);
  g.hline(x + 5, y + 3, Math.max(1, half - 4), P.mahogLo);
  g.hline(x + 2, y + 6, Math.max(1, half - 2), P.parchDk);
  g.hline(x + 3 + half, y + 3, Math.max(1, bw - 6 - half), P.sapphireLo);
  g.hline(x + 3 + half, y + 5, Math.max(1, bw - 7 - half), P.parchDk);
  g.hline(x + 3 + half, y + 7, Math.max(1, bw - 6 - half), P.parchDk);
  // Brass inkwell & feathered quill right beside it
  const ix = x + bw + 2;
  if (ix + 5 < g.w - 1) {
    g.rrect(ix, y + 4, 5, 6, P.goldMid, 1);
    g.rect(ix + 1, y + 4, 3, 2, P.goldHi);
    g.rect(ix + 2, y + 6, 1, 2, P.indigoDeep);
    g.line(ix + 2, y + 4, ix + 5, y - 1, P.linenHi);
    g.set(ix + 4, y, P.goldHi);
  }
}

/** Open crimson-bound master grimoire + brass compass divider & wax seal (for `opus`). */
function drawRoyalGrimoireAndCompass(g: Grid, x: number, y: number, w: number): void {
  // Left: open crimson-and-gold master grimoire
  const bw = Math.min(26, Math.floor(w * 0.5));
  bevelRect(g, x, y + 1, bw, 11, P.crimsonLo, P.crimsonHi, P.crimsonDk);
  g.hline(x + 1, y + 1, bw - 2, P.goldMid);
  g.hline(x + 1, y + 11, bw - 2, P.goldLo);
  const half = Math.floor((bw - 4) / 2);
  g.rect(x + 2, y + 2, half, 8, P.parchHi);
  g.rect(x + 3 + half, y + 2, bw - 5 - half, 8, P.parchMid);
  g.vline(x + 2 + half, y + 2, 8, P.goldMid);
  g.rect(x + 3, y + 3, 3, 3, P.crimsonMid).set(x + 3, y + 3, P.goldHi);
  g.hline(x + 7, y + 4, Math.max(1, half - 6), P.mahogLo);
  g.hline(x + 3, y + 8, Math.max(1, half - 2), P.parchDk);
  g.hline(x + 4 + half, y + 4, Math.max(1, bw - 8 - half), P.sapphireLo);
  g.hline(x + 4 + half, y + 7, Math.max(1, bw - 7 - half), P.mahogLo);
  // Crimson bookmark ribbon spilling over the lower edge
  g.rect(x + 2 + half, y + 10, 2, 4, P.crimsonHi).set(x + 3 + half, y + 13, P.goldHi);

  // Right: wax-sealed charter scroll, brass compass divider & feather quill
  const rx = x + bw + 5;
  if (rx + 18 < g.w - 1) {
    // Partially unrolled royal parchment with ruby wax seal
    g.rect(rx, y + 3, 14, 8, P.parchMid).hline(rx, y + 3, 14, P.parchHi);
    g.rect(rx - 1, y + 3, 2, 8, P.goldMid).rect(rx + 13, y + 3, 2, 8, P.goldLo);
    g.hline(rx + 2, y + 5, 8, P.mahogLo).hline(rx + 2, y + 8, 6, P.parchDk);
    g.rect(rx + 9, y + 7, 3, 3, P.crimsonMid).set(rx + 9, y + 7, P.crimsonHi);
    // Gleaming brass compass divider
    const cx = rx + 17;
    if (cx + 4 < g.w - 1) {
      g.set(cx + 1, y + 2, P.goldHi).set(cx + 2, y + 2, P.goldMid);
      g.line(cx + 1, y + 3, cx - 1, y + 11, P.goldHi);
      g.line(cx + 2, y + 3, cx + 4, y + 11, P.goldMid);
      g.hline(cx, y + 7, 4, P.goldLo);
    }
  }
}

/** Wax-sealed parchment scroll, glowing crystal rune stones & brass calipers. */
function drawScrollAndRuneStones(g: Grid, x: number, y: number, w: number): void {
  // Unrolled parchment scroll with crimson wax seal
  const sw = Math.min(16, w - 10);
  if (sw >= 8) {
    g.rect(x + 1, y + 2, sw, 8, P.parchMid).hline(x + 1, y + 2, sw, P.parchHi);
    g.rect(x, y + 1, 2, 10, P.oakLo).vline(x, y + 2, 8, P.oakHi);
    g.rect(x + sw + 1, y + 1, 2, 10, P.oakLo).vline(x + sw + 1, y + 2, 8, P.oakHi);
    g.hline(x + 3, y + 4, Math.max(2, sw - 5), P.mahogLo);
    g.hline(x + 3, y + 7, Math.max(2, sw - 7), P.parchDk);
    g.rect(x + sw - 3, y + 6, 3, 3, P.crimsonMid).set(x + sw - 3, y + 6, P.crimsonHi);
  }
  // Glowing crystal rune stones & brass calipers beside the scroll
  const rx = x + Math.max(8, sw) + 4;
  if (rx + 5 < g.w - 1) {
    crystalShard(g, rx + 2, y + 5, 2, 3, P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);
    if (rx + 9 < g.w - 1) {
      crystalShard(g, rx + 6, y + 7, 2, 2, P.arcaneHi, P.arcaneMid, P.arcaneLo, P.arcaneGlint);
      g.line(rx + 8, y + 2, rx + 10, y + 10, P.goldHi);
    }
  }
}

/** Twin celestial star-chart scrolls & brass dividers (for `gemini`). */
function drawStarChartScrolls(g: Grid, x: number, y: number, w: number): void {
  // Left rolled indigo-trimmed celestial scroll
  const sw = Math.min(14, Math.floor(w * 0.45));
  g.rect(x, y + 3, sw, 6, P.parchMid).hline(x, y + 3, sw, P.parchHi);
  g.rect(x, y + 3, 2, 6, P.goldMid).rect(x + sw - 2, y + 3, 2, 6, P.goldLo);
  g.rect(x + Math.floor(sw / 2) - 1, y + 3, 2, 6, P.plumMid).set(x + Math.floor(sw / 2) - 1, y + 5, P.goldHi);
  // Right open midnight star-chart parchment with constellation pips
  const rx = x + sw + 2;
  const rw = Math.min(16, w - sw - 2);
  if (rw >= 8) {
    g.rect(rx, y + 1, rw, 10, P.parchHi).hline(rx, y + 10, rw, P.parchLo);
    g.rect(rx + 1, y + 2, rw - 2, 7, P.indigoNight);
    g.set(rx + 3, y + 4, P.goldHi).set(rx + 6, y + 6, P.crystalGlint).set(rx + 9, y + 3, P.goldHi);
    g.line(rx + 3, y + 4, rx + 6, y + 6, P.arcaneHi);
    if (rw >= 12) g.set(rx + 12, y + 7, P.arcaneGlint);
  }
}

/** Glowing Phantasy Star rune-orb plinth & hovering rune stones (for `gpt`, NO keyboard/mouse!). */
function drawRuneOrbPlinth(g: Grid, cx: number, y: number): void {
  // Hexagonal carved slate & brass focus plinth centered beneath the floating crystal slab
  g.rrect(cx - 10, y + 4, 20, 7, P.magitekLo, 2);
  g.rrect(cx - 8, y + 3, 16, 6, P.magitekMid, 2);
  g.hline(cx - 6, y + 3, 12, P.goldMid);
  g.hline(cx - 5, y + 3, 10, P.goldHi);
  g.hline(cx - 7, y + 9, 14, P.crystalLo);
  // Levitating faceted astral rune-orb in center of the plinth
  crystalShard(g, cx, y + 3, 4, 4, P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);
  // Flanking small glowing crystal rune stones & brass calipers on the desk
  crystalShard(g, cx - 17, y + 6, 2, 3, P.arcaneHi, P.arcaneMid, P.arcaneLo, P.arcaneGlint);
  g.rect(cx - 21, y + 8, 3, 2, P.goldMid);
  // Brass calipers on right
  g.line(cx + 15, y + 3, cx + 12, y + 10, P.goldHi);
  g.line(cx + 16, y + 3, cx + 19, y + 10, P.goldMid);
  g.set(cx + 15, y + 3, P.crystalGlint);
}

interface MirrorFrame {
  hi: string;
  mid: string;
  lo: string;
  dk: string;
  accentHi: string;
  accentMid: string;
  accentLo: string;
  gem: keyof typeof CRYSTALS;
  magitek?: boolean;
}

function mirrorFrameFor(style: DeskStyle, variant: number): MirrorFrame {
  if (style === "opus") {
    return {
      hi: P.goldHi,
      mid: P.goldMid,
      lo: P.mahogMid,
      dk: P.mahogDk,
      accentHi: P.crimsonHi,
      accentMid: P.crimsonMid,
      accentLo: P.crimsonLo,
      gem: "magenta",
    };
  }
  if (style === "gpt") {
    return {
      hi: P.silverHi,
      mid: P.magitekHi,
      lo: P.magitekLo,
      dk: P.magitekDk,
      accentHi: P.crystalGlint,
      accentMid: P.crystalMid,
      accentLo: P.crystalLo,
      gem: "cyan",
      magitek: true,
    };
  }
  if (style === "gemini") {
    return {
      hi: P.goldHi,
      mid: P.goldMid,
      lo: P.stoneLo,
      dk: P.goldDk,
      accentHi: P.goldHi,
      accentMid: P.goldMid,
      accentLo: P.goldLo,
      gem: "violet",
    };
  }
  if (style === "haiku") {
    return {
      hi: P.silverHi,
      mid: P.silverMid,
      lo: P.slateMid,
      dk: P.slateDk,
      accentHi: P.crystalHi,
      accentMid: P.sapphireMid,
      accentLo: P.sapphireLo,
      gem: "cyan",
    };
  }
  // Vary standard guild arched mirrors: gilded oak, royal bronze, or sapphire-wood.
  const k = variant % 3;
  if (k === 1) {
    return {
      hi: P.goldHi,
      mid: P.copperMid,
      lo: P.oakLo,
      dk: P.oakDk,
      accentHi: P.crystalHi,
      accentMid: P.crystalMid,
      accentLo: P.crystalLo,
      gem: "cyan",
    };
  }
  if (k === 2) {
    return {
      hi: P.goldHi,
      mid: P.oakHi,
      lo: P.oakLo,
      dk: P.oakDk,
      accentHi: P.sapphireHi,
      accentMid: P.sapphireMid,
      accentLo: P.sapphireLo,
      gem: "violet",
    };
  }
  return {
    hi: P.goldHi,
    mid: P.goldMid,
    lo: P.mahogLo,
    dk: P.mahogDk,
    accentHi: P.goldHi,
    accentMid: P.goldMid,
    accentLo: P.goldLo,
    gem: "cyan",
  };
}

/**
 * Arched Brass & Oak Runic Scrying Mirror (pointed gothic crest with filigree
 * finials & carved twin scroll feet — breaks the flat monitor-on-stand shape
 * completely while keeping `(sx, sy, sw, sh)` intact for live runes!).
 */
function drawArchedMirrorFront(
  g: Grid,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  frame: MirrorFrame,
  royalCrown = false,
): void {
  const fx = Math.max(1, sx - 2);
  const fy = Math.max(2, sy - 2);
  const fw = Math.min(g.w - 2 - fx, sw + 4);
  const fh = Math.min(g.h - 10 - fy, sh + 4);
  const cx = fx + Math.floor(fw / 2);
  const cr = CRYSTALS[frame.gem];

  // Sculpted gothic arched outer casing (rounded/chamfered upper shoulders, flared lower base)
  g.rrect(fx, fy, fw, fh, frame.mid, 2);
  g.hline(fx + 2, fy, fw - 4, frame.hi);
  g.vline(fx, fy + 2, fh - 4, frame.hi);
  g.vline(fx + fw - 1, fy + 2, fh - 4, frame.dk);
  g.hline(fx + 1, fy + fh - 1, fw - 2, frame.dk);
  g.rect(fx + 1, fy + 1, fw - 2, fh - 2, frame.lo);

  // Pointed gothic arch pediment crowning the top center (`y = 1..fy+1`)
  g.rect(cx - 7, Math.max(1, fy - 1), 14, 2, frame.mid);
  g.hline(cx - 6, Math.max(1, fy - 1), 12, frame.hi);
  g.rect(cx - 4, 1, 8, 2, frame.hi);
  if (royalCrown) {
    // Royal ruby-set crown spire for `opus`
    g.set(cx - 4, 1, P.goldHi).set(cx + 3, 1, P.goldHi);
    g.rect(cx - 2, 1, 4, 3, P.crimsonMid);
    g.set(cx - 1, 1, P.crimsonHi).set(cx, 2, P.emberGlint);
  } else {
    // Pointed gothic crest with starlight finial gem
    g.rect(cx - 2, 1, 4, 2, cr.mid);
    g.set(cx - 1, 1, cr.glint).set(cx, 1, cr.hi);
  }

  // Carved brass side filigree finials curving outward near upper & lower corners
  if (fx > 1) {
    g.set(fx - 1, fy + 3, frame.hi).set(fx - 1, fy + fh - 4, frame.accentMid);
  }
  if (fx + fw < g.w - 1) {
    g.set(fx + fw, fy + 3, frame.accentMid).set(fx + fw, fy + fh - 4, frame.accentLo);
  }

  // Recessed dark scrying glass matching the exact live rune rect `(sx, sy, sw, sh)`
  g.rect(sx, sy, sw, sh, P.indigoDeep);
  g.hline(sx, sy, sw, P.indigoNight);
  // Decorative gilded corner spandrels framing top-left & top-right of the glass
  g.set(sx, sy, frame.hi).set(sx + sw - 1, sy, frame.mid);
  // Subtle diagonal arcane glass gleam when idle
  for (let i = 0; i < Math.min(5, sh - 3); i++) {
    g.set(sx + 2 + i, sy + 2 + i, P.slateLo);
  }

  // Carved scrolled twin feet & arched wood/brass apron (NO thin monitor neck or flat rectangle stand!)
  const baseY = fy + fh;
  if (baseY + 7 < g.h) {
    // Molded lower shelf rail
    g.rect(fx - 1, baseY, fw + 2, 2, frame.mid);
    g.hline(fx, baseY, fw, frame.hi);
    // Twin curved lion-scroll feet on left & right with open gothic arch underneath
    const footW = Math.min(6, Math.max(4, Math.floor(fw / 4)));
    g.rect(fx, baseY + 2, footW, 5, frame.lo);
    g.vline(fx, baseY + 2, 5, frame.hi);
    g.rect(fx - 1, baseY + 6, footW + 1, 2, frame.mid).hline(fx, baseY + 6, footW - 1, frame.hi);

    g.rect(fx + fw - footW, baseY + 2, footW, 5, frame.lo);
    g.vline(fx + fw - 1, baseY + 2, 5, frame.dk);
    g.rect(fx + fw - footW, baseY + 6, footW + 1, 2, frame.mid).hline(fx + fw - footW + 1, baseY + 6, footW - 1, frame.hi);

    // Ornate central filigree arch bridge between the scroll feet
    g.hline(fx + footW, baseY + 2, fw - footW * 2, frame.accentMid);
    g.rect(cx - 2, baseY + 2, 4, 2, cr.lo).set(cx - 1, baseY + 2, cr.hi);
  }
}

/** Matching ornate gothic-arched rear of a scrying mirror (north seats face us). */
function drawArchedMirrorBack(
  g: Grid,
  fx: number,
  fy: number,
  fw: number,
  fh: number,
  frame: MirrorFrame,
  royalCrown = false,
): void {
  const cx = fx + Math.floor(fw / 2);
  const cr = CRYSTALS[frame.gem];

  // Gothic arched back plate
  g.rrect(fx, fy, fw, fh, frame.mid, 2);
  g.hline(fx + 2, fy, fw - 4, frame.hi);
  g.vline(fx, fy + 2, fh - 4, frame.hi);
  g.vline(fx + fw - 1, fy + 2, fh - 4, frame.dk);
  // Pointed crown pediment
  g.rect(cx - 6, fy - 2, 12, 3, frame.mid).hline(cx - 5, fy - 2, 10, frame.hi);
  g.rect(cx - 3, fy - 3, 6, 2, royalCrown ? P.crimsonMid : cr.mid);
  g.set(cx - 1, fy - 3, royalCrown ? P.emberGlint : cr.glint);

  // Recessed carved back panel & filigree corners
  g.rrect(fx + 3, fy + 3, fw - 6, fh - 6, frame.lo, 1);
  g.hline(fx + 4, fy + 3, fw - 8, frame.dk);
  g.hline(fx + 4, fy + fh - 4, fw - 8, frame.hi);
  crystalShard(
    g,
    cx,
    fy + Math.floor(fh / 2),
    Math.max(2, Math.min(4, Math.floor(fw / 8))),
    Math.max(3, Math.min(5, Math.floor(fh / 4))),
    cr.hi,
    cr.mid,
    cr.lo,
    cr.glint,
  );

  // Twin curved scroll feet
  const baseY = fy + fh;
  if (baseY + 7 < g.h) {
    const footW = Math.min(6, Math.max(4, Math.floor(fw / 4)));
    g.rect(fx, baseY, fw, 2, frame.mid).hline(fx + 1, baseY, fw - 2, frame.hi);
    g.rect(fx + 1, baseY + 2, footW, 5, frame.lo).vline(fx + 1, baseY + 2, 5, frame.hi);
    g.rect(fx + fw - footW - 1, baseY + 2, footW, 5, frame.lo).vline(fx + fw - 2, baseY + 2, 5, frame.dk);
    g.hline(fx + footW + 1, baseY + 2, fw - footW * 2 - 2, frame.accentMid);
  }
}

/** Celestial Brass Astrolabe & Star-Glass Mirror with crescent lunar finials (for `gemini`). */
function drawAstrolabeMirrorFront(g: Grid, sx: number, sy: number, sw: number, sh: number): void {
  const fx = Math.max(1, sx - 2);
  const fy = Math.max(2, sy - 2);
  const fw = Math.min(g.w - 2 - fx, sw + 4);
  const fh = Math.min(g.h - 10 - fy, sh + 4);
  const cx = fx + Math.floor(fw / 2);
  const cy = fy + Math.floor(fh / 2);

  // Outer brass astrolabe meridian ring & carved sandstone-lapis bezel (solid 2px frame around screen!)
  g.rrect(fx, fy, fw, fh, P.goldMid, 2);
  g.hline(fx + 2, fy, fw - 4, P.goldHi);
  g.vline(fx, fy + 2, fh - 4, P.goldHi);
  g.vline(fx + fw - 1, fy + 2, fh - 4, P.goldDk);
  g.rrect(fx + 1, fy + 1, fw - 2, fh - 2, P.stoneLo, 1);

  // Engraved celestial degree ticks & curved meridian ears flanking the astrolabe ring
  for (let ty = fy + 4; ty < fy + fh - 4; ty += 4) {
    g.set(fx, ty, P.goldHi).set(fx + fw - 1, ty, P.goldHi);
  }
  if (fx > 1) {
    g.rect(fx - 1, cy - 4, 2, 9, P.goldMid);
    g.vline(fx - 1, cy - 3, 7, P.goldHi);
    g.set(fx - 1, cy, P.arcaneHi);
  }
  if (fx + fw < g.w - 1) {
    g.rect(fx + fw, cy - 4, 2, 9, P.goldMid);
    g.vline(fx + fw + 1, cy - 3, 7, P.goldDk);
    g.set(fx + fw, cy, P.arcaneHi);
  }

  // Crescent lunar finial & starlight gem crowning the apex (`y = 1..4`)
  g.rect(cx - 5, 1, 10, 3, P.goldMid);
  g.hline(cx - 4, 1, 8, P.goldHi);
  // Crisp golden crescent moon horns curving upward
  g.set(cx - 5, 1, P.goldHi).set(cx + 4, 1, P.goldHi);
  g.rect(cx - 2, 2, 4, 2, P.arcaneMid).set(cx - 1, 2, P.arcaneGlint);

  // Star-glass viewing aperture matching exact `(sx, sy, sw, sh)`
  g.rect(sx, sy, sw, sh, P.indigoDeep);
  g.hline(sx, sy, sw, P.indigoNight);
  g.set(sx + 2, sy + 2, P.arcaneLo).set(sx + sw - 3, sy + sh - 3, P.arcaneLo);

  // Sculpted curved brass crescent cradle & splayed tripod feet (NO flat monitor stand!)
  const baseY = fy + fh;
  if (baseY + 8 < g.h) {
    g.hline(fx + 3, baseY, fw - 6, P.goldMid);
    g.hline(fx + 4, baseY + 1, fw - 8, P.goldHi);
    // Curved crescent gimbal arms swooping down to splayed tripod feet
    g.line(fx + 3, baseY + 1, cx - 2, baseY + 5, P.goldMid);
    g.line(fx + fw - 4, baseY + 1, cx + 1, baseY + 5, P.goldLo);
    g.rect(cx - 2, baseY + 4, 4, 3, P.goldMid).set(cx - 1, baseY + 4, P.arcaneHi);
    // Splayed tripod legs
    g.line(cx - 2, baseY + 6, fx + 2, baseY + 8, P.goldHi);
    g.line(cx + 1, baseY + 6, fx + fw - 3, baseY + 8, P.goldLo);
    g.rect(cx - 1, baseY + 6, 2, 3, P.goldMid);
  }
}

/** Rear of the Celestial Brass Astrolabe & Star-Glass Mirror (`gemini` north seat). */
function drawAstrolabeMirrorBack(g: Grid, fx: number, fy: number, fw: number, fh: number): void {
  const cx = fx + Math.floor(fw / 2);
  const cy = fy + Math.floor(fh / 2);
  g.rrect(fx, fy, fw, fh, P.goldMid, 4);
  g.hline(fx + 4, fy, fw - 8, P.goldHi);
  g.rrect(fx + 2, fy + 2, fw - 4, fh - 4, P.indigoNight, 3);
  // Engraved concentric brass astrolabe rings & violet star-crystal core
  g.ellipse(cx, cy, Math.max(4, Math.floor(fw / 3)), Math.max(4, Math.floor(fh / 3)), P.goldMid);
  g.ellipse(cx, cy, Math.max(2, Math.floor(fw / 3) - 2), Math.max(2, Math.floor(fh / 3) - 2), P.indigoDeep);
  g.hline(fx + 4, cy, fw - 8, P.goldLo);
  g.vline(cx, fy + 4, fh - 8, P.goldLo);
  crystalShard(g, cx, cy, 3, 4, P.arcaneHi, P.arcaneMid, P.arcaneLo, P.arcaneGlint);
  // Crescent lunar apex
  g.rect(cx - 4, fy - 2, 8, 3, P.goldMid).set(cx - 4, fy - 2, P.goldHi).set(cx + 3, fy - 2, P.goldHi);
  // Curved cradle base
  const baseY = fy + fh;
  if (baseY + 7 < g.h) {
    g.line(fx + 3, baseY, cx - 1, baseY + 4, P.goldMid);
    g.line(fx + fw - 4, baseY, cx + 1, baseY + 4, P.goldLo);
    g.rect(cx - 4, baseY + 5, 8, 2, P.goldMid).hline(cx - 3, baseY + 5, 6, P.goldHi);
  }
}

/** Floating Astral Crystal Prism / Rune-Holo Lens when a guild member works in Vision mode. */
function drawVisionHolo(g: Grid, side: "north" | "south", style: DeskStyle): void {
  const cr = CRYSTALS[style === "gpt" ? "cyan" : style === "gemini" ? "violet" : "cyan"];
  const cx = Math.floor(g.w / 2);
  const cy = side === "south" ? 16 : 28;

  // Faint floating holographic rune ring flanking the prism.
  g.hline(cx - 10, cy, 3, cr.lo);
  g.hline(cx + 8, cy, 3, cr.lo);
  g.set(cx - 9, cy - 3, cr.hi).set(cx + 9, cy - 3, cr.hi);
  g.set(cx - 9, cy + 3, cr.mid).set(cx + 9, cy + 3, cr.mid);

  // Faceted floating astral crystal prism.
  crystalShard(g, cx, cy, 5, 8, cr.hi, cr.mid, cr.lo, cr.glint);

  // Small gilded focus pedestal resting on the desk.
  const py = side === "south" ? 28 : 40;
  g.rect(cx - 5, py, 10, 3, P.goldMid);
  g.hline(cx - 4, py, 8, P.goldHi);
  g.hline(cx - 5, py + 2, 10, P.goldDk);
  g.set(cx, py - 1, cr.hi);

  if (side === "south") {
    drawScrollAndRuneStones(g, 2, 37, g.w - 4);
  }
}

/**
 * 32-bit fantasy scrying mirrors, alchemist grimoire lecterns, celestial
 * astrolabes, and floating Phantasy Star crystal holo-slabs (ZERO flat LCD
 * monitors, keyboards, or mice!). Reuses `classic()` for exact logical `dx`,
 * `dy`, and `screens` so live runes render right inside every crystal surface.
 */
export function guildScreen(
  style: DeskStyle,
  side: "north" | "south",
  variant: number,
  vision: boolean,
  classic: () => Screen,
): Screen {
  const v = variant % 9;
  const front = side === "south";

  if (vision) {
    const canvas = sprite2x(`screen-vision-${style}-${side}`, 16, 32, (g) => {
      drawVisionHolo(g, side, style);
    });
    return { canvas, dx: 0, dy: 0, screens: [] };
  }

  const base = classic();
  const baseK = resOf(base.canvas);
  const lw = Math.max(1, Math.round(base.canvas.width / baseK));
  const lh = Math.max(1, Math.round(base.canvas.height / baseK));
  const frame = mirrorFrameFor(style, v);

  const canvas = sprite2x(`screen-${style}-${side}-${v}`, lw, lh, (g, w, h) => {
    if (style === "opus") {
      // Twin Arched Gilded Royal Scrying Mirrors with ruby-set crown finials!
      if (front) {
        drawArchedMirrorFront(g, 4, 4, 24, 18, frame, true);
        drawArchedMirrorFront(g, 36, 4, 24, 18, frame, true);
        // Central gilded diptych hinge & ruby clasp uniting the twin arches
        g.rect(30, 8, 4, 12, P.goldMid).vline(30, 8, 12, P.goldHi);
        g.rect(31, 12, 2, 4, P.crimsonMid).set(31, 12, P.crimsonHi);
        // Open crimson-bound master grimoire & brass compass below
        drawRoyalGrimoireAndCompass(g, 4, 36, w - 8);
      } else {
        drawArchedMirrorBack(g, 2, 16, 28, 18, frame, true);
        drawArchedMirrorBack(g, 34, 16, 28, 18, frame, true);
        g.rect(30, 20, 4, 10, P.goldMid).set(31, 24, P.crimsonHi);
      }
      return;
    }

    if (style === "haiku") {
      // Tilted Illuminated Alchemist Grimoire / Rune-Slate Lectern on a carved oak bookstand!
      if (front) {
        // Carved oak lectern board with peaked book-crest enclosing exact (8, 6, 20, 10)
        g.rrect(5, 2, 26, 17, P.oakMid, 2);
        g.hline(8, 2, 20, P.oakHi);
        g.rect(13, 1, 10, 2, P.goldMid).hline(14, 1, 8, P.goldHi);
        // Fanned parchment page edges flanking the illuminated rune-slate
        g.rect(6, 5, 2, 12, P.parchHi).rect(28, 5, 2, 12, P.parchMid);
        g.hline(6, 4, 24, P.goldLo);
        // Glowing rune-slate display right at 2× (8, 6, 20, 10)
        g.rect(8, 6, 20, 10, P.indigoDeep);
        g.set(18, 3, P.crystalGlint);
        // Carved oak book-rest ledge lip & splayed A-frame wooden lectern feet
        bevelRect(g, 4, 17, 28, 3, P.oakLo, P.oakHi, P.oakDk);
        g.hline(14, 17, 8, P.goldMid);
        g.rect(9, 20, 4, 6, P.mahogMid).vline(9, 20, 6, P.oakHi);
        g.rect(23, 20, 4, 6, P.mahogMid).vline(26, 20, 6, P.mahogDk);
        g.hline(13, 23, 10, P.mahogLo);
        // Tiny glowing emerald potion vial on left & ink-pot quill on right (ZERO laptop keys!)
        g.rect(2, 18, 2, 2, P.oakHi);
        g.rrect(1, 20, 5, 6, P.potionEmerald, 1);
        g.rect(2, 21, 2, 2, P.potionEmeraldHi).set(2, 21, P.crystalGlint);
        g.rrect(30, 21, 4, 5, P.goldMid, 1).set(31, 22, P.indigoDeep);
        g.line(32, 21, 34, 15, P.linenHi).set(34, 15, P.goldHi);
      } else {
        // Angled oak bookstand back with embossed sapphire grimoire cover & crystal inlay
        g.rrect(5, 2, 26, 16, P.oakMid, 2);
        g.hline(7, 2, 22, P.oakHi);
        bevelRect(g, 8, 4, 20, 12, P.sapphireMid, P.sapphireHi, P.sapphireDk);
        g.hline(9, 5, 18, P.goldMid);
        g.hline(9, 14, 18, P.goldLo);
        crystalShard(g, Math.floor(w / 2), 10, 3, 4, P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);
        // Splayed oak A-frame lectern feet
        g.rect(9, 18, 4, 5, P.mahogMid).rect(23, 18, 4, 5, P.mahogMid);
        g.hline(13, 20, 10, P.oakLo);
      }
      return;
    }

    if (style === "gpt") {
      // Phantasy Star Floating Faceted Crystal Holo-Slab suspended between twin curved magitek pylons!
      if (front) {
        // Left & right curved brass-and-slate magitek pylons (curving inward at top!)
        // Left pylon
        g.rect(1, 18, 6, 10, P.magitekLo).vline(1, 18, 10, P.silverHi);
        g.rect(2, 9, 5, 10, P.magitekMid).vline(2, 9, 10, P.silverHi);
        g.rect(3, 4, 5, 6, P.silverMid).hline(3, 4, 5, P.silverHi);
        g.hline(1, 26, 6, P.goldMid).hline(2, 16, 5, P.goldHi);
        g.rect(6, 7, 2, 8, P.crystalMid).vline(7, 8, 6, P.crystalGlint); // emitter prong

        // Right pylon
        g.rect(w - 7, 18, 6, 10, P.magitekLo).vline(w - 2, 18, 10, P.magitekDk);
        g.rect(w - 7, 9, 5, 10, P.magitekMid).vline(w - 3, 9, 10, P.silverLo);
        g.rect(w - 8, 4, 5, 6, P.silverMid).hline(w - 8, 4, 5, P.silverHi);
        g.hline(w - 7, 26, 6, P.goldMid).hline(w - 7, 16, 5, P.goldHi);
        g.rect(w - 8, 7, 2, 8, P.crystalMid).vline(w - 8, 8, 6, P.crystalGlint); // emitter prong

        // Floating chamfered hexagonal crystal holo-slab enclosing exact (8, 8, 48, 10)!
        // Notice open levitation air gap underneath (y=22..28) — ZERO monitor pole/stand!
        g.rrect(7, 5, 50, 16, P.crystalLo, 3);
        g.hline(10, 5, 44, P.crystalHi);
        g.hline(14, 5, 36, P.crystalGlint);
        g.hline(10, 20, 44, P.crystalMid);
        g.rrect(8, 6, 48, 14, P.magitekDk, 2);
        // Faceted cyan corner crystal bevels
        g.set(9, 6, P.crystalHi).set(54, 6, P.crystalHi);
        g.set(9, 19, P.crystalMid).set(54, 19, P.crystalMid);
        // Recessed holo-rune display core matching exact 2× (8, 8, 48, 10)
        g.rect(8, 8, 48, 10, P.indigoDeep);
        // Subtle hovering levitation energy motes floating in the air gap below
        g.hline(20, 23, 6, P.crystalMid).hline(38, 23, 6, P.crystalMid);
        g.set(31, 24, P.crystalGlint).set(32, 24, P.crystalHi);

        // Glowing Phantasy Star rune-orb plinth & rune stones on the desk (NO keyboard/mouse!)
        drawRuneOrbPlinth(g, Math.floor(w / 2), 30);
      } else {
        // Rear of twin curved magitek pylons suspending the floating crystal holo-slab!
        g.rect(2, 14, 5, 14, P.magitekLo).vline(2, 14, 14, P.silverHi);
        g.rect(3, 5, 5, 10, P.silverMid).hline(3, 14, 5, P.goldMid);
        g.rect(w - 7, 14, 5, 14, P.magitekLo).vline(w - 3, 14, 14, P.magitekDk);
        g.rect(w - 8, 5, 5, 10, P.silverMid).hline(w - 8, 14, 5, P.goldMid);
        // Floating chamfered holo-slab backplate with open air gap underneath
        g.rrect(8, 4, 48, 16, P.crystalLo, 3);
        g.hline(11, 4, 42, P.crystalHi);
        g.rrect(10, 6, 44, 12, P.magitekMid, 2);
        g.hline(12, 8, 40, P.crystalDk);
        g.hline(12, 15, 40, P.crystalDk);
        crystalShard(g, Math.floor(w / 2), 12, 5, 5, P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);
        g.hline(24, 23, 16, P.crystalMid);
      }
      return;
    }

    // Antique Brass & Crystal Astrolabe Chest on 1-in-9 (`v === 4`)
    if (v === 4) {
      if (front) {
        // Screen rect is logical (3, 5, 10, 5) -> 2× (6, 10, 20, 10).
        bevelRect(g, 2, 4, w - 4, 22, P.mahogMid, P.oakHi, P.mahogDk);
        g.rect(3, 5, w - 6, 20, P.goldLo);
        g.rect(4, 6, w - 8, 18, P.mahogLo);
        // Arched brass hood & top astrolabe crystal.
        g.rrect(6, 1, w - 12, 5, P.goldMid, 1);
        g.hline(8, 1, w - 16, P.goldHi);
        crystalShard(g, Math.floor(w / 2), 4, 2, 3, P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);
        // Dark viewing lens window matching (6, 10, 20, 10).
        g.rect(6, 10, 20, 10, P.indigoDeep);
        // Brass focus dials below screen.
        g.rect(8, 22, 3, 2, P.goldHi).rect(14, 22, 4, 2, P.crystalMid).rect(21, 22, 3, 2, P.goldHi);
        // Carved claw feet plinth (no boxy monitor base)
        g.rect(4, 26, 6, 4, P.goldLo).hline(5, 26, 4, P.goldHi);
        g.rect(w - 10, 26, 6, 4, P.goldLo).hline(w - 9, 26, 4, P.goldHi);
        drawScrollAndRuneStones(g, 2, 37, w - 4);
      } else {
        // Rear of antique brass astrolabe box (logical y=6..22 -> 2× y=12..44).
        bevelRect(g, 2, 12, w - 4, 28, P.mahogMid, P.oakHi, P.mahogDk);
        g.rect(5, 15, w - 10, 22, P.mahogLo);
        g.hline(5, 15, w - 10, P.goldMid);
        g.hline(5, 36, w - 10, P.goldLo);
        g.ellipse(Math.floor(w / 2), 26, 6, 6, P.goldMid);
        g.ellipse(Math.floor(w / 2), 26, 4, 4, P.mahogDk);
        crystalShard(g, Math.floor(w / 2), 26, 2, 3, P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);
        g.rect(4, 40, w - 8, 4, P.goldLo).hline(5, 40, w - 10, P.goldHi);
      }
      return;
    }

    if (style === "gemini") {
      // Celestial Brass Astrolabe & Star-Glass Mirror with crescent lunar finials!
      if (front) {
        const sr = base.screens[0] ?? { x: 2, y: 2, w: lw - 4, h: 9 };
        drawAstrolabeMirrorFront(g, sr.x * RES, sr.y * RES, sr.w * RES, sr.h * RES);
        const deckX = w > 36 ? 4 : 2;
        drawStarChartScrolls(g, deckX, 37, w - deckX * 2);
      } else {
        const big = lw > 18;
        const top = big ? 14 : 16;
        const fh = big ? 22 : 18;
        drawAstrolabeMirrorBack(g, 2, top, w - 4, fh);
      }
      return;
    }

    // Standard `sonnet` / `default`: Arched Brass & Oak Runic Scrying Mirror!
    if (front) {
      const sr = base.screens[0] ?? { x: 2, y: 2, w: lw - 4, h: 9 };
      drawArchedMirrorFront(g, sr.x * RES, sr.y * RES, sr.w * RES, sr.h * RES, frame, false);
      const deckX = w > 36 ? 5 : 2;
      if (v % 2 === 0) drawGrimoireAndQuill(g, deckX, 37, w - deckX * 2);
      else drawScrollAndRuneStones(g, deckX, 37, w - deckX * 2);
    } else {
      const big = lw > 18;
      const top = big ? 14 : 16;
      const fh = big ? 22 : 18;
      drawArchedMirrorBack(g, 2, top, w - 4, fh, frame, false);
    }
  });

  return {
    canvas,
    dx: base.dx,
    dy: base.dy,
    screens: base.screens,
  };
}

// ------------------------------------------------------------------ speakers (12×28 logical -> 24×56 2×)

/**
 * 32-bit Resonance Crystal Obelisk flanking the Grand Aether Scrying Mirror.
 * Leaves the acoustic rune chamber at 2× (8..16, 28..38) dark so live audio
 * pulses and mute slashes read crisply right on top.
 */
export function guildSpeaker(classic: () => HTMLCanvasElement): HTMLCanvasElement {
  return sized2x("speaker", classic, (g, w, h) => {
    const cx = Math.floor(w / 2);

    // Tall faceted cyan-and-gold harmonic crystal spire crowning the obelisk (y = 2..22).
    crystalShard(g, cx, 12, 6, 10, P.crystalHi, P.crystalMid, P.crystalLo, P.crystalGlint);
    // Flanking mini side shards.
    crystalShard(g, cx - 5, 18, 2, 4, P.arcaneHi, P.arcaneMid, P.arcaneLo, P.arcaneGlint);
    crystalShard(g, cx + 5, 18, 2, 4, P.arcaneHi, P.arcaneMid, P.arcaneLo, P.arcaneGlint);

    // Hammered-gold crystal collar cradle (y = 21..25).
    bevelRect(g, 3, 21, w - 6, 4, P.goldMid, P.goldHi, P.goldDk);
    g.set(cx - 1, 22, P.crystalGlint).set(cx, 22, P.crystalHi);

    // Sculpted sandstone obelisk shaft (y = 25..47).
    bevelRect(g, 4, 25, w - 8, 23, P.stoneMid, P.stoneHi, P.stoneDk);
    // Carved vertical pilasters on left and right.
    g.vline(5, 26, 21, P.stoneHi);
    g.vline(w - 6, 26, 21, P.stoneLo);

    // Inset dark lapis-indigo acoustic resonance chamber at 2× (7..16, 28..40)
    // directly behind world.ts's sound pulse at logical (4..8, 15..19).
    g.rect(6, 27, w - 12, 14, P.goldLo);
    g.rect(7, 28, w - 14, 12, P.indigoDeep);
    g.hline(7, 28, w - 14, P.indigoNight);
    // Subtle glowing harmonic rune bars inside the chamber.
    g.hline(9, 30, w - 18, P.crystalDk);
    g.hline(8, 34, w - 16, P.crystalLo);
    g.hline(9, 38, w - 18, P.crystalDk);
    g.set(cx, 34, P.crystalHi);

    // Lower engraved gold diamond glyph.
    g.set(cx, 42, P.goldHi).rect(cx - 1, 43, 3, 1, P.goldMid).set(cx, 44, P.goldLo);

    // Stepped sandstone & brass plinth base (y = 48..54).
    bevelRect(g, 2, 48, w - 4, 3, P.goldMid, P.goldHi, P.goldLo);
    bevelRect(g, 1, 51, w - 2, h - 52, P.stoneLo, P.stoneMid, P.mortar);
  });
}
