// Every sprite the office uses, classic next to the scenery's version, with
// sizes: a checklist for scenery authors.
import { chairCanvas, deskCanvas, screenFor, type ChairTone } from "../office/desks.ts";
import { classicProp, pa } from "../office/furniture.ts";
import { buildLayout, layoutSize, type PlantPlacement, type PropPlacement } from "../office/layout.ts";
import type { DeskStyle } from "../office/model.ts";
import { resOf } from "../office/pixel.ts";
import { themeById } from "../office/themes/index.ts";

const SCALE = 3;
const MAX_CARD_W = 296;
const PAIR_GAP = 10;

function big(src: HTMLCanvasElement, scale: number): HTMLCanvasElement {
  const k = resOf(src);
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round((src.width / k) * scale));
  c.height = Math.max(1, Math.round((src.height / k) * scale));
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

function fitScale(cw: number, tw: number, hasThemed: boolean, k: number): { scale: number; stacked: boolean } {
  const ideal = k > 1 ? Math.ceil(SCALE / k) * k : SCALE;
  const sumW = hasThemed ? cw + tw : cw;
  const gap = hasThemed ? PAIR_GAP : 0;
  // Prefer crisp side-by-side at ideal scale, then at whole density multiple k.
  if (sumW * ideal + gap <= MAX_CARD_W) return { scale: ideal, stacked: false };
  if (k > 1 && sumW * k + gap <= MAX_CARD_W) return { scale: k, stacked: false };
  if (k === 1) {
    for (let s = ideal - 1; s >= 1; s--) {
      if (sumW * s + gap <= MAX_CARD_W) return { scale: s, stacked: false };
    }
  }
  // Wide sprites stack cleanly (classic top, scenery bottom) so each gets full card width without clipping.
  const maxW = hasThemed ? Math.max(cw, tw) : cw;
  if (hasThemed) {
    for (let s = ideal; s >= 1; s--) {
      if (k > 1 && s > 1 && s % k !== 0) continue;
      if (maxW * s <= MAX_CARD_W) return { scale: s, stacked: true };
    }
    return { scale: Math.min(1, MAX_CARD_W / Math.max(1, maxW)), stacked: true };
  }
  return { scale: Math.min(ideal, MAX_CARD_W / Math.max(1, maxW)), stacked: false };
}

function figure(parent: HTMLElement, label: string, classic: HTMLCanvasElement, themed: HTMLCanvasElement | null): void {
  const f = document.createElement("figure");
  const pair = document.createElement("div");
  pair.className = "pair";
  const hasThemed = themed !== null && themed !== classic;
  const k = hasThemed ? resOf(themed) : 1;
  const cw = classic.width / resOf(classic);
  const tw = hasThemed ? themed.width / k : 0;
  // Cap per-card scale so wide 2× props & desks always fit cleanly inside their card without neighbor clipping.
  const { scale, stacked } = fitScale(cw, tw, hasThemed, k);
  if (stacked) pair.classList.add("is-stacked");
  pair.append(big(classic, scale));
  if (hasThemed) pair.append(big(themed, scale));
  const cap = document.createElement("figcaption");
  const themedNote = hasThemed
    ? ` → ${themed.width}×${themed.height}${k > 1 ? ` (${k}×, ${Math.round(themed.width / k)}×${Math.round(themed.height / k)} logical)` : ""}`
    : " · classic";
  cap.textContent = `${label} · ${classic.width}×${classic.height}${themedNote}`;
  f.append(pair, cap);
  parent.append(f);
}

export function showCatalog(stage: HTMLElement, scenery: string): void {
  const theme = themeById(scenery);
  const head = document.createElement("h2");
  head.textContent = `${theme.icon} ${theme.name}: every sprite (classic left, scenery right)`;
  stage.append(head);
  const grid = document.createElement("div");
  grid.className = "cat";
  stage.append(grid);
  // Props from a few layouts, so every kind shows up once.
  const seen = new Set<string>();
  for (const [w, h] of [
    [666, 474],
    [900, 420],
    [600, 698],
    [390, 844],
  ] as const) {
    const size = layoutSize(w, h);
    const L = theme.layout?.(size.W, size.H, { threads: 16, portrait: size.portrait }) ?? buildLayout(w, h, { threads: 16 });
    for (const p of L.props as PropPlacement[]) {
      const k = `${p.kind}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const classic = classicProp(p, L);
      figure(grid, `prop ${p.kind}${p.w ? ` (w ${p.w})` : ""}`, classic, theme.prop?.(p, L, () => classic) ?? null);
    }
  }
  for (const s of ["PLANT", "PLANT_2", "LARGE_PLANT", "CACTUS", "POT", "HANGING_PLANT"] as PlantPlacement["sprite"][]) {
    const classic = pa(s);
    figure(grid, `plant ${s}`, classic, theme.plant?.(s, () => classic) ?? null);
  }
  for (const style of ["default", "opus", "sonnet", "haiku", "gpt", "gemini"] as DeskStyle[]) {
    const classic = deskCanvas(style);
    figure(grid, `desk ${style}`, classic, theme.desk?.(style, () => classic) ?? null);
  }
  for (const tone of ["green", "claude", "copilot", "codex"] as ChairTone[]) {
    for (const side of ["north", "south"] as const) {
      const classic = chairCanvas(tone, side);
      figure(grid, `chair ${tone} ${side}`, classic, theme.chair?.(tone, side, () => classic) ?? null);
    }
  }
  for (const style of ["default", "opus", "haiku", "gpt"] as DeskStyle[]) {
    for (const side of ["north", "south"] as const) {
      const classic = screenFor(style, side, 0, false);
      const themed = theme.screen?.(style, side, 0, false, () => classic) ?? null;
      figure(grid, `screen ${style} ${side}`, classic.canvas, themed?.canvas ?? null);
    }
  }
}
