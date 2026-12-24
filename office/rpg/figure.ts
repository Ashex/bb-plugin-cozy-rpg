// Drawing someone as their rpg.actor character. The office's own figures are
// 20×28 sprites; an rpg.actor walk sheet has 48×48 frames, about twice the
// detail for a figure of the same size. So the office is painted at twice its
// native resolution (see OfficeView) and a character's frame goes in at half
// size: every pixel of the sheet lands on a pixel of its own.
//
// `figureSprite` is `charSprite` for anyone who may be played by a character:
// it returns the built-in sprite until the sheet has loaded, and for everyone
// without one. Draw what it returns with `drawFigure`, which knows the
// resolution a sprite was made at.

import { CHAR_H, CHAR_W, charSprite, type CharPose, type CharSpec } from "../characters.ts";
import type { Facing } from "../layout.ts";
import { ctx2d, markRes, resOf, sameRes as copyRes } from "../pixel.ts";
import { sheetOf, type Sheet } from "./party.ts";

export { resOf };

/** Tracks canvases cut from rpg.actor sheets (distinct from 2× theme prop/backdrop sprites). */
const actorSprites = new WeakSet<HTMLCanvasElement>();

/** Say that a sprite derived from another (a glow rim, an x-ray) has its resolution and actor tag. */
export function sameRes<T extends HTMLCanvasElement>(derived: T, from: HTMLCanvasElement): T {
  copyRes(derived, from);
  if (actorSprites.has(from)) actorSprites.add(derived);
  return derived;
}

/** True for a sprite cut from an rpg.actor sheet (the built-in extras drawn on a figure don't fit it). */
export function isActorSprite(sprite: HTMLCanvasElement): boolean {
  return actorSprites.has(sprite);
}

/**
 * Draw a figure where a 20×28 character sprite would go (`x`, `y`: that
 * sprite's top-left): feet on the same line, centered on the same column,
 * whatever the sprite's size and resolution.
 */
export function drawFigure(ctx: CanvasRenderingContext2D, sprite: HTMLCanvasElement, x: number, y: number): void {
  const k = resOf(sprite);
  const w = sprite.width / k;
  const h = sprite.height / k;
  ctx.drawImage(sprite, x - (w - CHAR_W) / 2, y - (h - CHAR_H), w, h);
}

/** Sheet rows by where they face (the rpg.actor standard). */
const ROW: Record<Facing, number> = { front: 0, left: 1, right: 2, back: 3 };
/** Step, idle, step, idle: the standard walk cycle of a three-column sheet. */
const WALK = [0, 1, 2, 1];
const IDLE = 1;

/** How a pose of the office's figures is played by a sheet that only walks: a frame and a nudge. */
function staging(pose: CharPose, seated: boolean): { col: number; dy: number; lying: boolean } {
  if (pose.startsWith("walk")) return { col: WALK[Number(pose.slice(4)) % 4]!, dy: 0, lying: false };
  let dy = 0;
  switch (pose) {
    case "nap":
      return { col: IDLE, dy: 0, lying: true };
    case "cheer":
      dy = -4;
      break;
    case "raise":
      dy = -2;
      break;
    case "slump":
    case "mope":
      dy = 2;
      break;
    // The busy half of a two-frame pose: a little bob.
    case "type1":
    case "draw1":
    case "paddle1":
    case "putt1":
    case "arcade1":
      dy = 1;
      break;
    default:
      break;
  }
  // On a chair (the poses the office's own figures sit in): sunk into it a little; the desk or the chair hides the legs.
  if (seated || pose === "type0" || pose === "type1" || pose === "slump" || pose === "sit-back" || pose === "read") dy += 5;
  return { col: IDLE, dy, lying: false };
}

const frames = new WeakMap<Sheet, Map<string, HTMLCanvasElement>>();

function actorFrame(sheet: Sheet, facing: Facing, pose: CharPose, seated: boolean): HTMLCanvasElement {
  const { col, dy, lying } = staging(pose, seated);
  let cache = frames.get(sheet);
  if (!cache) frames.set(sheet, (cache = new Map()));
  const key = `${facing}|${col}|${dy}|${lying ? 1 : 0}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const { frameW: fw, frameH: fh } = sheet;
  // A frame is 24 office pixels tall, under 4 more of headroom (hops, hats): the office's 28.
  const k = fh / 24;
  const c = document.createElement("canvas");
  c.width = fw;
  c.height = Math.round(CHAR_H * k);
  const ctx = ctx2d(c);
  ctx.imageSmoothingEnabled = false;
  const top = c.height - fh;
  const unit = k / 2;
  if (lying) {
    // Flat on their back, head to the left, along the bottom of the sprite.
    ctx.translate(fw / 2, c.height - fw / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(sheet.image, IDLE * fw, 0, fw, fh, -fh / 2 - Math.round(fw * 0.2), -fw / 2, fw, fh);
  } else {
    ctx.drawImage(sheet.image, col * fw, ROW[facing] * fh, fw, fh, 0, top + Math.round(dy * unit), fw, fh);
  }
  markRes(c, k);
  actorSprites.add(c);
  cache.set(key, c);
  return c;
}

/**
 * The sprite for someone: their rpg.actor character when `look.actor` names
 * one and its sheet has loaded (and `!spec.short`), else `fallback?.(spec)`
 * (such as `theme.figure`), else the office's own `charSprite(spec)`.
 * `isActorSprite` remains true strictly for `rpg.actor` frames.
 */
export function figureSprite(spec: CharSpec, fallback?: (spec: CharSpec) => HTMLCanvasElement | null): HTMLCanvasElement {
  const did = spec.look.actor;
  const sheet = did ? sheetOf(did) : null;
  if (!sheet || spec.short) return fallback?.(spec) ?? charSprite(spec);
  return actorFrame(sheet, spec.facing, spec.pose, spec.seated === true);
}
