// The Adventurers' Guild: the same office as a half-timbered guild hall.
// Flagstone floors and woven rugs, lanterns along the beams, leaded windows
// on hills and a far-off keep, a quest board in the war room, scrying mirrors
// on oak workbenches and an arcane vault where the server room was. It's the
// home of the rpg.actor party (office/rpg): you and your mutuals' characters
// fit right in, and the built-in figures dress as adventurers.
//
// The classic floor plan and furniture, re-dressed: most props go through
// `medieval` (paper, steel and plastic become parchment, iron and oak); a few
// are drawn here. See office/themes/README.md for the hooks.

import type { Layout, PropPlacement, Rect } from "../layout.ts";
import type { BackgroundSteps, Light, OutsideInfo, PaintInfo, Theme, WallLightsInfo } from "../theme.ts";
import { cached, carpet, CLASSIC_BACKGROUND, Grid, hash, makeCanvas, mapPixels, mix, OUTLINE, rect, shade, tiles, type Look } from "../themekit.ts";

const C = {
  stone: "#8d8676",
  stoneLight: "#a39c8a",
  stoneDark: "#6f695c",
  mortar: "#5d574c",
  plaster: "#e6d9b8",
  plasterShade: "#d6c7a2",
  timber: "#5a3b22",
  timberLight: "#74502f",
  timberDark: "#3e2815",
  oak: "#8a5a34",
  parchment: "#ecdcae",
  iron: "#4a4650",
  gold: "#e0b040",
  flame: "#ffb347",
};

// ---------------------------------------------------------------- re-dressing

/**
 * Paper, steel and plastic turned into parchment, iron and oak: colorless
 * pixels are warmed by how bright they are, everything else keeps its hue a
 * little muted. Screens and glass (blues) stay as they are.
 */
function medieval(src: HTMLCanvasElement): HTMLCanvasElement {
  return mapPixels(src, (r, g, b, a) => {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;
    const light = (r + g + b) / 3;
    if (sat < 0.16) {
      // Greys: bright ones are parchment, dark ones iron, the middle weathered oak.
      if (light > 190) return [light * 0.98, light * 0.92, light * 0.74, a];
      if (light < 70) return [light * 1.05, light * 0.95, light * 1.02, a];
      return [light * 0.96, light * 0.78, light * 0.58, a];
    }
    // A touch of candlelight on the rest.
    return [Math.min(255, r * 1.02 + 4), g * 0.97, b * 0.9, a];
  });
}

/** A keg on a stand where the water cooler was (same size; the tap is where the cup fills). */
function keg(w: number, h: number): HTMLCanvasElement {
  const g = new Grid(w, h);
  const bw = Math.min(w - 2, 14);
  const x0 = Math.floor((w - bw) / 2);
  const top = Math.max(1, h - 30);
  // The stand.
  g.rect(x0, h - 9, 2, 8, C.timber).rect(x0 + bw - 2, h - 9, 2, 8, C.timber);
  g.rect(x0, h - 10, bw, 2, C.timberLight);
  // The barrel, on end.
  g.rrect(x0, top, bw, h - 10 - top, C.oak, 2);
  for (let x = x0 + 2; x < x0 + bw - 1; x += 3) g.vline(x, top + 1, h - 12 - top, shade(C.oak, -0.12));
  g.rect(x0, top + 3, bw, 2, C.iron).rect(x0, h - 15, bw, 2, C.iron);
  g.rect(x0 + 1, top + 3, bw - 2, 1, "#6a6672");
  // Tap and a drip of ale.
  g.rect(x0 + Math.floor(bw / 2) - 1, h - 20, 3, 2, C.gold).set(x0 + Math.floor(bw / 2), h - 18, C.gold);
  g.outline(OUTLINE);
  return g.toCanvas();
}

/** The quest board: parchment notices pinned to planks (strokes are drawn on it live, like on the whiteboard). */
function questBoard(src: HTMLCanvasElement): HTMLCanvasElement {
  return mapPixels(src, (r, g, b, a) => {
    const light = (r + g + b) / 3;
    const sat = (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(1, Math.max(r, g, b));
    if (sat < 0.12 && light > 215) return [236, 220, 174, a];
    if (sat < 0.2 && light > 90) return [116, 80, 47, a];
    return [r, g * 0.95, b * 0.85, a];
  });
}

function guildProp(p: PropPlacement, _L: Layout, classic: () => HTMLCanvasElement): HTMLCanvasElement | null {
  switch (p.kind) {
    case "cooler":
      return cached("guild|keg", () => {
        const c = classic();
        return keg(c.width, c.height);
      });
    case "whiteboard":
      return cached(`guild|board|${p.w ?? 0}`, () => questBoard(classic()));
    // The TV picture and the fish are live: only their casings are re-dressed, as for everything else.
    default:
      return cached(`guild|prop|${p.kind}|${p.w ?? 0}|${p.variant ?? 0}`, () => medieval(classic()));
  }
}

// ---------------------------------------------------------------- the backdrop

function stoneOf(x: number, y: number): string {
  const k = hash(`${x}|${y}`) % 5;
  return k === 0 ? C.stoneLight : k === 1 ? C.stoneDark : C.stone;
}

const BACKGROUND: Partial<BackgroundSteps> = {
  floor(ctx, L) {
    // Flagstones in rows, the joints staggered.
    rect(ctx, 0, 0, L.W, L.H, C.mortar);
    for (let row = 0; row * 10 < L.H; row++) {
      const y = row * 10;
      let x = -((row * 23) % 17);
      while (x < L.W) {
        const w = 12 + (hash(`f${row}|${x}`) % 4) * 4;
        const c = stoneOf(x, row);
        rect(ctx, x, y, w - 1, 9, c);
        rect(ctx, x, y, w - 1, 1, shade(c, 0.07));
        if (hash(`c${row}|${x}`) % 7 === 0) rect(ctx, x + 3, y + 4, 3, 1, shade(c, -0.12));
        x += w;
      }
    }
  },
  wall(ctx, L) {
    // Half-timbered: plaster between dark beams, on a course of dressed stone.
    L.segments.forEach((sg, i) => {
      const d = sg.depth;
      const w = sg.x1 - sg.x0;
      rect(ctx, sg.x0, 0, w, d, C.plaster);
      for (let y = 6 + (i % 2) * 3; y < d - 18; y += 9) {
        for (let x = sg.x0 + ((y * 7 + i * 5) % 13); x < sg.x1 - 3; x += 13) rect(ctx, x, y, 2, 1, C.plasterShade);
      }
      // The beam along the top, posts, and the rail above the stone.
      rect(ctx, sg.x0, 0, w, 4, C.timber);
      rect(ctx, sg.x0, 3, w, 1, C.timberDark);
      for (let x = sg.x0 + 22; x < sg.x1 - 12; x += 44) {
        rect(ctx, x, 4, 4, d - 20, C.timber);
        rect(ctx, x, 4, 1, d - 20, C.timberLight);
      }
      rect(ctx, sg.x0, d - 18, w, 3, C.timber);
      rect(ctx, sg.x0, d - 18, w, 1, C.timberLight);
      // Stone course.
      rect(ctx, sg.x0, d - 15, w, 15, C.mortar);
      for (let row = 0; row < 2; row++) {
        const y = d - 14 + row * 7;
        for (let x = sg.x0 - (row ? 7 : 0); x < sg.x1; x += 14) {
          const x0 = Math.max(sg.x0, x);
          const c = stoneOf(x, row + i * 3);
          rect(ctx, x0, y, Math.min(13, sg.x1 - x0, x + 13 - x0), 6, c);
          rect(ctx, x0, y, Math.min(13, sg.x1 - x0, x + 13 - x0), 1, shade(c, 0.08));
        }
      }
      rect(ctx, sg.x0, d - 1, w, 1, C.timberDark);
      ctx.fillStyle = "rgba(30,20,10,0.22)";
      ctx.fillRect(sg.x0, d, w, 3);
    });
    // Stone piers where the wall steps in or out.
    for (const px of L.wall.pillars) {
      const left = L.segments.find((s) => s.x1 === px);
      const right = L.segments.find((s) => s.x0 === px);
      const d = Math.max(left?.depth ?? 64, right?.depth ?? 64);
      rect(ctx, px - 5, 0, 10, d + 4, C.stone);
      rect(ctx, px - 5, 0, 2, d + 4, C.stoneLight);
      rect(ctx, px + 3, 0, 2, d + 4, C.stoneDark);
      for (let y = 7; y < d; y += 8) rect(ctx, px - 5, y, 10, 1, C.mortar);
      rect(ctx, px - 6, d - 2, 12, 6, C.stoneDark);
      rect(ctx, px - 6, d + 3, 12, 1, C.mortar);
    }
  },
  pods(ctx, L) {
    // Woven rugs under the workbenches.
    const rugs = [
      ["#6e2f2f", "#8a3f3a", "#a5564a"],
      ["#2f4a66", "#3f5f7a", "#56788f"],
      ["#3f5a34", "#55734a", "#6c8a5d"],
    ];
    L.pods.forEach((pod, i) => {
      const [edge, base, hi] = rugs[i % rugs.length]!;
      const r = { x: pod.x - 4, y: pod.y + 2, w: pod.w + 8, h: pod.h - 2 };
      carpet(ctx, r, edge!, base!, hi!);
      // A border and tassels.
      rect(ctx, r.x + 3, r.y + 3, r.w - 6, 1, C.gold);
      rect(ctx, r.x + 3, r.y + r.h - 4, r.w - 6, 1, C.gold);
      for (let y = r.y + 2; y < r.y + r.h - 2; y += 3) {
        rect(ctx, r.x - 2, y, 2, 1, hi!);
        rect(ctx, r.x + r.w, y, 2, 1, hi!);
      }
    });
  },
  room(ctx, room, L) {
    const r = room.rect;
    switch (room.kind) {
      case "meeting":
        // The war room: wide dark boards.
        for (let y = r.y; y < r.y + r.h; y += 7) {
          rect(ctx, r.x, y, r.w, 7, (y / 7) % 2 ? "#6b4a2e" : "#735232");
          rect(ctx, r.x, y + 6, r.w, 1, C.timberDark);
          for (let x = r.x + ((y * 5) % 40); x < r.x + r.w; x += 40) rect(ctx, x, y, 1, 6, C.timberDark);
        }
        break;
      case "kitchen":
        // The tavern: scrubbed boards.
        for (let y = r.y; y < r.y + r.h; y += 6) {
          rect(ctx, r.x, y, r.w, 6, (y / 6) % 2 ? "#b08552" : "#a67c4a");
          rect(ctx, r.x, y + 5, r.w, 1, "#86603a");
          for (let x = r.x + ((y * 11) % 34); x < r.x + r.w; x += 34) rect(ctx, x, y, 1, 5, "#86603a");
        }
        break;
      case "waiting":
        carpet(ctx, r, "#5a2638", "#74344a", "#8a465c");
        break;
      case "games":
        carpet(ctx, r, "#2f4f3a", "#3f6549", "#4f7a5a");
        break;
      case "server": {
        // The arcane vault: dark slate, and a circle that never quite fades.
        tiles(ctx, r, "#2f2b44", "#37324f", 8);
        const cx = r.x + Math.round(r.w / 2);
        const cy = r.y + Math.round(r.h * 0.62);
        const rad = Math.max(6, Math.min(Math.round(r.w / 2) - 6, Math.round(r.h / 2) - 4, 18));
        ctx.fillStyle = "#7b5cd6";
        for (let a = 0; a < 64; a++) {
          const t = (a / 64) * Math.PI * 2;
          ctx.fillRect(Math.round(cx + Math.cos(t) * rad), Math.round(cy + Math.sin(t) * rad * 0.5), 1, 1);
          if (a % 8 === 0) ctx.fillRect(Math.round(cx + Math.cos(t) * rad * 0.6), Math.round(cy + Math.sin(t) * rad * 0.3), 1, 1);
        }
        break;
      }
      default:
        CLASSIC_BACKGROUND.room(ctx, room, L);
    }
  },
  window(ctx, win) {
    // Leaded lights in a stone surround, the head rounded off.
    const { x, y, w, h } = win;
    const g = new Grid(w + 4, h + 7);
    g.rect(0, 0, w + 4, h + 4, C.stone);
    g.rect(0, 0, w + 4, 1, C.stoneLight).rect(0, 0, 1, h + 4, C.stoneLight);
    g.rect(0, h + 3, w + 4, 3, C.stoneDark).rect(0, h + 3, w + 4, 1, C.stoneLight);
    for (let j = 6; j < h + 2; j += 6) g.set(0, j, C.mortar).set(1, j, C.mortar).set(w + 2, j, C.mortar).set(w + 3, j, C.mortar);
    g.outline(OUTLINE);
    // The glass (cleared), then the leading over it.
    g.rect(2, 2, w, h, null);
    const arch = Math.min(5, Math.floor(w / 4));
    for (let j = 0; j < arch; j++) {
      const inset = arch - Math.round(Math.sqrt(arch * arch - (arch - j) * (arch - j)));
      g.rect(2, 2 + j, inset, 1, C.stone).rect(2 + w - inset, 2 + j, inset, 1, C.stone);
    }
    const lead = "#3c3a40";
    for (let i = 6; i < w - 2; i += 7) g.rect(2 + i, 2, 1, h, lead);
    for (let j = 7; j < h - 2; j += 8) g.rect(2, 2 + j, w, 1, lead);
    ctx.drawImage(g.toCanvas(), x - 2, y - 2);
  },
  door(ctx, d) {
    // An oak door on iron straps, and the "+" sign: a new quest (a new thread).
    const g = new Grid(d.w + 6, d.h + 4);
    g.rect(0, 2, d.w + 6, d.h + 2, C.stoneDark);
    g.rect(0, 2, d.w + 6, 1, C.stoneLight);
    g.rect(3, 4, d.w, d.h, C.oak);
    for (let i = 3; i < d.w; i += 4) g.rect(3 + i, 4, 1, d.h, shade(C.oak, -0.14));
    g.rect(3, 9, d.w, 2, C.iron).rect(3, d.h - 6, d.w, 2, C.iron);
    g.rect(d.w - 2, Math.round(d.h / 2) + 2, 2, 3, C.gold);
    g.outline(OUTLINE);
    ctx.drawImage(g.toCanvas(), d.x - 3, d.y - 3);
    const sg = new Grid(14, 9);
    sg.rect(1, 1, 12, 7, C.timber);
    sg.rect(6, 2, 2, 5, C.gold).rect(4, 4, 6, 1, C.gold);
    sg.outline(OUTLINE);
    ctx.drawImage(sg.toCanvas(), d.x + d.w / 2 - 7, Math.max(1, d.y - 12));
  },
  painting(ctx, p) {
    // Banners instead of paintings: the guild's colors on a pole.
    const large = p.sprite === "LARGE_PAINTING";
    const w = large ? 22 : 12;
    const h = large ? 26 : 18;
    const [field, charge] = [["#8a2f3a", C.gold], ["#2f4a7a", "#e8e2d0"], ["#3f6a3f", C.gold]][hash(`${p.x}|${p.sprite}`) % 3]!;
    const g = new Grid(w + 2, h + 2);
    g.rect(0, 0, w + 2, 2, C.timber);
    g.rect(1, 2, w, h - 4, field!);
    // A swallowtail.
    for (let i = 0; i < w; i++) {
      const cut = Math.max(0, 3 - Math.abs(i - (w - 1) / 2));
      g.rect(1 + i, h - 2, 1, Math.round(3 - cut), field!);
    }
    g.rect(1, 4, w, 1, charge!);
    const cx = 1 + Math.floor(w / 2);
    const cy = Math.floor(h / 2) + 1;
    g.rect(cx - 1, cy - 3, 2, 7, charge!).rect(cx - 3, cy - 1, 6, 2, charge!);
    g.outline(OUTLINE);
    ctx.drawImage(g.toCanvas(), p.x, p.y);
  },
};

// ---------------------------------------------------------------- the view

/** Hills, pines and a keep on the far ridge (the office adds the sky, sun, moon and weather). */
function outside(ctx: CanvasRenderingContext2D, win: Rect, index: number, info: OutsideInfo): void {
  const dusk = (c: string) => mix(c, "#141a33", info.night * 0.72);
  const { x, y, w, h } = win;
  const base = y + h;
  // Far mountains.
  ctx.fillStyle = dusk("#8f9bb8");
  for (let i = 0; i < w; i++) {
    const hh = Math.round(h * 0.34 + Math.sin((i + index * 31) * 0.21) * 5 + Math.sin((i + index * 17) * 0.07) * 6);
    ctx.fillRect(x + i, base - hh - Math.round(h * 0.2), 1, hh + Math.round(h * 0.2));
  }
  // The keep, in every other window.
  if (index % 2 === 0) {
    const kx = x + Math.round(w * 0.58);
    const ky = base - Math.round(h * 0.52);
    ctx.fillStyle = dusk("#6d6a7c");
    ctx.fillRect(kx, ky, 9, 12);
    ctx.fillRect(kx - 3, ky + 4, 4, 8);
    ctx.fillRect(kx + 8, ky + 5, 4, 7);
    for (let i = 0; i < 9; i += 2) ctx.fillRect(kx + i, ky - 1, 1, 1);
    ctx.fillStyle = dusk("#a33d3d");
    ctx.fillRect(kx + 4, ky - 5, 1, 4);
    ctx.fillRect(kx + 5, ky - 5 + (Math.floor(info.t * 2) % 2), 2, 2);
    // A lit window at night.
    if (info.night > 0.4) {
      ctx.fillStyle = "#ffd27a";
      ctx.fillRect(kx + 3, ky + 4, 1, 2);
      ctx.fillRect(kx + 6, ky + 7, 1, 1);
    }
  }
  // Near hills and pines.
  for (let i = 0; i < w; i++) {
    const hh = Math.round(h * 0.2 + Math.sin((i + index * 13) * 0.13) * 3 + Math.sin((i + index * 7) * 0.05) * 4);
    ctx.fillStyle = dusk("#5f9154");
    ctx.fillRect(x + i, base - hh, 1, hh);
    ctx.fillStyle = dusk("#76a866");
    ctx.fillRect(x + i, base - hh, 1, 1);
    if ((i + index * 5) % 11 === 3) {
      ctx.fillStyle = dusk("#2f5a3c");
      ctx.fillRect(x + i, base - hh - 5, 1, 5);
      ctx.fillRect(x + i - 1, base - hh - 3, 3, 2);
      ctx.fillRect(x + i - 2, base - hh - 1, 5, 1);
    }
  }
}

// ---------------------------------------------------------------- lanterns

/** Where the lanterns hang: along the top beam, between the posts. */
function lanternsOf(L: Layout): { x: number; y: number }[] {
  return cached(`guild|lanterns|${L.W}|${L.segments.map((s) => `${s.x0}-${s.x1}`).join(",")}`, () => {
    const out: { x: number; y: number }[] = [];
    for (const sg of L.segments) for (let x = sg.x0 + 44; x < sg.x1 - 8; x += 44) out.push({ x, y: 4 });
    return out;
  });
}

const flicker = (t: number, i: number) => 0.78 + 0.14 * Math.sin(t * 7.3 + i * 2.1) + 0.08 * Math.sin(t * 13.7 + i * 5.3);

function wallLights(ctx: CanvasRenderingContext2D, L: Layout, info: WallLightsInfo, glow: boolean): void {
  const lit = info.party || info.night > 0.25;
  lanternsOf(L).forEach((l, i) => {
    const dead = info.brokenBulbX !== null && Math.abs(l.x - info.brokenBulbX) <= 22 && Math.floor(info.t * 9) % 7 !== 0;
    const k = info.party ? (Math.floor(info.t * 8 + i) % 3 === 0 ? 1 : 0.5) : flicker(info.t, i);
    if (glow) {
      if (!lit || dead) return;
      const g = ctx.createRadialGradient(l.x + 0.5, l.y + 4, 0, l.x + 0.5, l.y + 4, 9);
      g.addColorStop(0, `rgba(255,190,96,${(0.5 * k).toFixed(3)})`);
      g.addColorStop(1, "rgba(255,190,96,0)");
      ctx.fillStyle = g;
      ctx.fillRect(l.x - 9, l.y - 5, 19, 19);
      return;
    }
    // A chain, an iron cage, and the flame.
    rect(ctx, l.x, l.y, 1, 2, C.iron);
    rect(ctx, l.x - 2, l.y + 2, 5, 1, C.iron);
    rect(ctx, l.x - 2, l.y + 3, 5, 4, lit && !dead ? "#7a4a1c" : "#3a3238");
    rect(ctx, l.x - 2, l.y + 7, 5, 1, C.iron);
    if (lit && !dead) {
      rect(ctx, l.x - 1, l.y + 4, 3, 3, C.flame);
      rect(ctx, l.x, l.y + 3 + (k > 0.85 ? 0 : 1), 1, 2, "#fff0b0");
    }
  });
}

function lights(L: Layout, info: PaintInfo): Light[] {
  if (info.night < 0.2) return [];
  return lanternsOf(L).map((l, i) => [l.x, l.y + 10, 30, 0.55 * flicker(info.t, i), "#ffb060", 0.35]);
}

// ---------------------------------------------------------------- people

const TUNICS = ["#8a3f3a", "#3f5f7a", "#55734a", "#7a5a8a", "#a8763a", "#4f6f6a", "#8a6a3f", "#6a4a3a"];
const LEATHER = ["#5b4a3c", "#4a3a2c", "#3a3a44", "#6b5a3f"];

/** The built-in figures as adventurers: tunics in muted dyes, leather breeches; they keep their face and hair. */
function look(l: Look, id: string): Look {
  const k = hash(id);
  const tunic = mix(l.shirt, TUNICS[k % TUNICS.length]!, 0.55);
  return {
    ...l,
    shirt: tunic,
    pants: LEATHER[(k >>> 3) % LEATHER.length]!,
    // Nobody has headphones here; a few wear a hood (the beanie).
    accessory: l.accessory === "headphones" ? (k % 3 === 0 ? "beanie" : "none") : l.accessory,
    accent: mix(l.accent, C.gold, 0.35),
    key: `${l.key}|guild`,
  };
}

function npc(kind: "boss" | "guard" | "janitor" | "technician" | "delivery", classic: Look): Look {
  const dress: Record<typeof kind, Partial<Look>> = {
    // The guildmaster's robe.
    boss: { shirt: "#5a3a7a", pants: "#3a2a4a", accent: C.gold },
    // Mail and a blue tabard.
    guard: { shirt: "#8a93a3", pants: "#4a5060", accent: "#2f4a7a" },
    janitor: { shirt: "#8a6a3f", pants: "#5b4a3c", accent: "#c9bfae" },
    // The tinkerer.
    technician: { shirt: "#55734a", pants: "#4a3a2c", accent: "#c98a3a" },
    // A courier in the post's red.
    delivery: { shirt: "#a33d3d", pants: "#4a3a2c", accent: C.gold },
  };
  return { ...classic, ...dress[kind], key: `${classic.key}|guild|${kind}` };
}

// ---------------------------------------------------------------- the scenery

export const GUILD: Theme = {
  id: "guild",
  name: "Adventurers' Guild",
  blurb: "A half-timbered guild hall for your rpg.actor party: lanterns, a quest board and an arcane vault",
  icon: "🏰",
  background: BACKGROUND,
  prop: guildProp,
  desk: (style, classic) => cached(`guild|desk|${style}`, () => medieval(classic())),
  chair: (tone, side, classic) => cached(`guild|chair|${tone}|${side}`, () => medieval(classic())),
  speaker: (classic) => cached("guild|speaker", () => medieval(classic())),
  screen: (style, side, variant, vision, classic) =>
    cached(`guild|screen|${style}|${side}|${variant % 9}|${vision}`, () => {
      const s = classic();
      return { ...s, canvas: medieval(s.canvas) };
    }),
  outside,
  wallLights,
  lighting: {
    // Firelight: warmer and a little darker than the office at night.
    tint: "30,16,10",
    darkness: (_night, _weather, classic) => Math.min(0.62, classic * 1.15),
    lights,
  },
  // Ink on the quest board; runes on the scrying mirrors.
  boardInk: ["#5a2a1a", "#2a3a5a", "#3a4a2a", "#2a1e2e"],
  screenColors: { bg: "#1b1436", code: ["#c9a6ff", "#7ce0ff", "#ffd27a", "#ff9fd0", "#9ff0c0"] },
  look,
  npc,
  labels: {
    pets: { dog: "Barley", cat: "Soot" },
    tvNews: "GUILD CRIER",
    tvWeather: "AUGURY",
    npc: {
      guard: "The night watch, making the rounds",
      janitor: "The steward, sweeping up",
      technician: "The tinkerer, here to mend something",
      delivery: "A courier with provisions",
      roomba: "An enchanted broom, sweeping on its own",
    },
    words: {
      "the office": "the guild hall",
      "The office": "The guild hall",
      office: "guild hall",
      Office: "Guild hall",
      "meeting room": "war room",
      "Meeting room": "War room",
      "glass meeting room": "war room",
      "waiting room": "antechamber",
      "Waiting room": "Antechamber",
      "server room": "arcane vault",
      "Server room": "Arcane vault",
      kitchen: "tavern",
      Kitchen: "Tavern",
      lounge: "hearth",
      Lounge: "Hearth",
      whiteboard: "quest board",
      Whiteboard: "Quest board",
      "water cooler": "ale keg",
      "Water cooler": "Ale keg",
      desk: "workbench",
      desks: "workbenches",
      Desks: "Workbenches",
      agent: "adventurer",
      agents: "adventurers",
      Agent: "Adventurer",
      Agents: "Adventurers",
      subagent: "hireling",
      subagents: "hirelings",
      technician: "tinkerer",
      Technician: "Tinkerer",
      "String lights": "Lanterns",
      "string lights": "lanterns",
      "HQ NEWS": "GUILD CRIER",
    },
  },
};
