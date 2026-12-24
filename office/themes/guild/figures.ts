// Starlight Bazaar (guild): 32-bit (40×56 = 2×) JRPG fantasy adventurer,
// squire, guildmaster, and visitor sprites. Every canvas is tagged with
// `markRes(canvas, 2)` (never `actorSprites`), so `drawFigure` lands it on the
// exact 20×28 logical footprint with `isActorSprite === false` while matching
// the pixel density, `#181028` outline, and shading depth of 48×48 rpg.actor
// sprites.

import {
  CHAR_H,
  CHAR_W,
  EMBLEMS,
  type CharPose,
  type CharSpec,
  type Expression,
  type Hat,
  type Look,
  type Pattern,
  type Top,
} from "../../characters.ts";
import { Grid, markRes, mix, parseColor, resOf, shade, SpriteCache } from "../../themekit.ts";
import { OUTLINE, P, RES } from "./kit.ts";

const W = CHAR_W * RES; // 40
const H = CHAR_H * RES; // 56

const figureCache = new SpriteCache();

interface Ramps {
  skinHi: string;
  skinMid: string;
  skinLo: string;
  skinDeep: string;
  blush: string;
  hairHi: string;
  hairMid: string;
  hairLo: string;
  tunicHi: string;
  tunicMid: string;
  tunicLo: string;
  tunicDk: string;
  pantsHi: string;
  pantsMid: string;
  pantsLo: string;
  accHi: string;
  accMid: string;
  accLo: string;
  iris: string;
}

function makeRamps(look: Look): Ramps {
  const [hr, hg, hb] = parseColor(look.hair);
  const hairLuma = hr * 0.3 + hg * 0.59 + hb * 0.11;
  return {
    skinHi: mix(look.skin, "#fff7ea", 0.28),
    skinMid: look.skin,
    skinLo: mix(look.skin, "#783c54", 0.22),
    skinDeep: mix(look.skin, "#4e223b", 0.36),
    blush: mix(look.skin, "#f27488", 0.42),
    hairHi: mix(look.hair, "#fff5db", hairLuma < 80 ? 0.36 : 0.32),
    hairMid: look.hair,
    hairLo: mix(look.hair, P.indigoNight, 0.34),
    tunicHi: mix(look.shirt, "#fff3dc", 0.25),
    tunicMid: look.shirt,
    tunicLo: mix(look.shirt, P.indigoNight, 0.3),
    tunicDk: mix(look.shirt, P.indigoDeep, 0.48),
    pantsHi: mix(look.pants, "#e6dcff", 0.2),
    pantsMid: look.pants,
    pantsLo: mix(look.pants, P.indigoDeep, 0.34),
    accHi: mix(look.accent, "#fff6de", 0.3),
    accMid: look.accent,
    accLo: mix(look.accent, P.indigoNight, 0.32),
    iris: hairLuma > 160 ? P.sapphireLo : mix(look.hair, P.indigoNight, 0.48),
  };
}

function cacheKeyFor(spec: CharSpec): string {
  const l = spec.look;
  const wear = l.wear && l.wear.length > 0 ? l.wear.join(",") : "";
  return [
    l.key,
    l.skin,
    l.hair,
    l.hairStyle,
    l.shirt,
    l.pants,
    l.accessory,
    l.accent,
    l.figure ?? "",
    l.top ?? "",
    l.pattern ?? "",
    l.hat ?? "",
    wear,
    l.ownShirt ? 1 : 0,
    spec.facing,
    spec.pose,
    spec.expr,
    spec.emblem ?? "",
    spec.seated ? 1 : 0,
    spec.short ? 1 : 0,
  ].join("|");
}

/**
 * Build and cache a 40×56 (2×) 32-bit JRPG adventurer/squire/visitor sprite.
 * Tagged with `markRes(canvas, 2)` and never added to `actorSprites` so
 * `isActorSprite` remains `false`.
 */
export function guildFigure(spec: CharSpec): HTMLCanvasElement {
  const canvas = figureCache.get(cacheKeyFor(spec), () => buildGuildFigure(spec));
  return resOf(canvas) === RES ? canvas : markRes(canvas, RES);
}

// ------------------------------------------------------------------ main builder

function buildGuildFigure(spec: CharSpec): Grid {
  const { look, facing, pose, expr, emblem, seated: onChair, short } = spec;
  const g = new Grid(W, H);
  const r = makeRamps(look);

  if (pose === "nap") {
    buildNapFigure(g, spec, r);
    g.outline(OUTLINE);
    return facing === "left" ? g.flipped() : g;
  }

  const back = facing === "back";
  const side = facing === "left" || facing === "right";
  const seated =
    onChair === true ||
    pose === "type0" ||
    pose === "type1" ||
    pose === "slump" ||
    pose === "sit-back" ||
    pose === "read";

  const bob = pose === "walk1" || pose === "walk3" || pose === "cheer" ? -2 : 0;
  const slump = pose === "slump" ? 4 : 0;
  const mope = pose === "mope" ? 2 : 0;
  const drop = short ? 8 : 0;
  const torsoH = short ? 11 : 15;
  const bodyTop = 25 + drop + bob;
  const hy = 5 + drop + bob + slump + mope;
  const hx = 9; // 9..30 (22px wide, exact center 19.5 of 0..39)
  const tx = side ? 13 : 12;
  const tw = side ? 14 : 16;

  // ---- 1. Back hair cascades behind shoulders
  if (!back && !short) {
    if (look.hairStyle === "long") {
      if (side) {
        g.rect(7, hy + 9, 7, 22, r.hairLo);
        g.rect(8, hy + 10, 4, 19, r.hairMid);
        g.vline(9, hy + 12, 13, r.hairHi);
      } else {
        g.rect(6, hy + 10, 5, 22, r.hairLo);
        g.rect(7, hy + 11, 3, 19, r.hairMid);
        g.rect(29, hy + 10, 5, 22, r.hairLo);
        g.rect(30, hy + 11, 3, 19, r.hairMid);
      }
    } else if (look.hairStyle === "ponytail") {
      if (side) {
        g.rrect(4, hy + 6, 6, 15, r.hairLo, 2);
        g.rect(5, hy + 7, 3, 12, r.hairMid);
        g.vline(6, hy + 8, 7, r.hairHi);
        g.rect(9, hy + 6, 2, 3, r.accMid).set(9, hy + 6, r.accHi);
      } else {
        g.rrect(30, hy + 6, 5, 14, r.hairLo, 2);
        g.rect(31, hy + 7, 3, 11, r.hairMid);
        g.set(32, hy + 8, r.hairHi);
      }
    }
  }

  // ---- 2. Back-facing subtle capelet / adventurer cloak hem behind legs
  if (!seated && !short && back && !look.ownShirt) {
    const capeH = 12;
    g.rect(tx - 1, bodyTop + 3, tw + 2, capeH, r.tunicDk);
    g.rect(tx, bodyTop + 3, tw, capeH - 2, r.tunicLo);
    g.hline(tx, bodyTop + 3 + capeH - 2, tw, P.goldLo);
  }

  // ---- 3. Legs & cuffed leather boots
  drawLegsAndBoots(g, r, {
    side,
    back,
    seated,
    onChair: onChair === true,
    pose,
    bodyTop,
    torsoH,
    short: short === true,
  });

  // ---- 4. Torso: adventurer tunic/doublet or squire tabard
  drawTorso(g, look, r, {
    tx,
    tw,
    bodyTop,
    torsoH,
    back,
    side,
    pose,
    emblem,
    short: short === true,
  });

  // ---- 5. Arms & pose props
  drawArmsAndPoseProps(g, look, r, {
    tx,
    tw,
    bodyTop,
    torsoH,
    back,
    side,
    pose,
    short: short === true,
  });

  // ---- 6. Neck & sculpted 2× JRPG head
  g.rect(17, Math.min(bodyTop - 1, hy + 17), 6, 3, r.skinDeep);
  g.rect(18, Math.min(bodyTop - 1, hy + 17), 4, 2, r.skinLo);
  drawHeadShape(g, r, hx, hy, back, side);

  // ---- 7. Hair, hats, accessories, wear & expressive 2× JRPG face
  if (short) {
    drawSquireHairAndCap(g, look, r, hx, hy, back, side);
  } else {
    drawHair(g, look, r, hx, hy, back, side);
    if (look.hat) drawHat(g, look.hat, r, hx, hy, back, side);
    drawAccessory(g, look, r, hx, hy, back, side);
  }
  if (look.wear) drawHeadWear(g, look, r, hx, hy, back, side);
  if (!back) drawFace(g, look, r, hx, hy, expr, side, pose);

  g.outline(OUTLINE);
  return facing === "left" ? g.flipped() : g;
}

// ------------------------------------------------------------------ legs & boots

function drawLegsAndBoots(
  g: Grid,
  r: Ramps,
  o: {
    side: boolean;
    back: boolean;
    seated: boolean;
    onChair: boolean;
    pose: CharPose;
    bodyTop: number;
    torsoH: number;
    short: boolean;
  },
): void {
  const { side, back, seated, onChair, pose, bodyTop, torsoH, short } = o;
  const legY = bodyTop + torsoH; // 40 normal, 44 short

  if (seated) {
    if (pose === "read" || (onChair && !back)) {
      // Tucked breeches & cuffed leather boots resting cleanly forward on chair/bench.
      const ky = bodyTop + torsoH - 1;
      g.rrect(10, ky, 20, 6, r.pantsMid, 2);
      g.hline(12, ky, 16, r.pantsHi);
      g.hline(11, ky + 5, 18, r.pantsLo);
      // Left & right folded boot cuffs + boots tucked below knees.
      for (const bx of [9, 25]) {
        g.rect(bx, ky + 4, 6, 2, P.oakMid).hline(bx, ky + 4, 5, P.oakHi);
        g.rect(bx, ky + 6, 6, 3, P.mahogMid);
        g.vline(bx, ky + 6, 3, P.mahogHi);
        g.hline(bx, ky + 8, 6, P.mahogDk);
      }
    } else if (back) {
      // Seated facing away at desk: subtle breeches & boot tips visible under chair/seat.
      const ky = bodyTop + torsoH;
      g.rect(12, ky, 16, 4, r.pantsLo);
      g.rect(12, ky + 4, 5, 3, P.mahogDk);
      g.rect(23, ky + 4, 5, 3, P.mahogDk);
    }
    return;
  }

  const bootH = short ? 5 : 7;
  const thighH = Math.max(2, 54 - legY - bootH);

  // Pelvis / breeches top band
  g.rect(side ? 13 : 12, legY, side ? 14 : 16, 3, r.pantsMid);
  g.hline(side ? 14 : 13, legY, side ? 11 : 14, r.pantsHi);

  const drawBoot = (x: number, y: number, w: number, h: number, facingRight: boolean, dim = false) => {
    const cuffH = 2;
    const bodyH = Math.max(2, h - cuffH - 1);
    const cHi = dim ? P.oakMid : P.oakHi;
    const cMid = dim ? P.oakLo : P.oakMid;
    const bHi = dim ? P.mahogMid : P.mahogHi;
    const bMid = dim ? P.mahogLo : P.mahogMid;
    const bDk = P.mahogDk;

    // Folded leather boot cuff
    g.rect(x, y, w, cuffH, cMid);
    g.hline(x, y, Math.max(1, w - 1), cHi);
    g.hline(x, y + cuffH - 1, w, P.oakDk);
    // Boot shaft
    g.rect(x, y + cuffH, w, bodyH, bMid);
    g.vline(x, y + cuffH, bodyH, bHi);
    g.vline(x + w - 1, y + cuffH, bodyH, bDk);
    // Boot toe & sole resting on row 52-53
    const toeX = facingRight ? x : x;
    const toeW = facingRight ? w + 2 : w;
    g.rect(toeX, y + h - 2, toeW, 2, bDk);
    g.hline(toeX + 1, y + h - 2, Math.max(1, toeW - 2), bMid);
    if (facingRight) g.set(toeX + toeW - 2, y + h - 2, bHi);
  };

  if (side) {
    // Profile scissoring stride
    const stride = pose === "walk1" ? 3 : pose === "walk3" ? -3 : 0;
    const backX = 15 - stride;
    const frontX = 20 + stride;
    const backLift = pose === "walk3" ? 2 : 0;
    const frontLift = pose === "walk1" ? 2 : 0;

    // Rear leg (slightly shaded)
    g.rect(backX, legY + 2, 6, Math.max(2, thighH - backLift), r.pantsLo);
    drawBoot(backX, legY + 2 + thighH - backLift - 1, 6, bootH, true, true);

    // Front leg
    g.rect(frontX, legY + 2, 6, Math.max(2, thighH - frontLift), r.pantsMid);
    g.vline(frontX, legY + 2, Math.max(2, thighH - frontLift), r.pantsHi);
    drawBoot(frontX, legY + 2 + thighH - frontLift - 1, 6, bootH, true, false);
  } else {
    const lUp = pose === "walk1" ? 3 : 0;
    const rUp = pose === "walk3" ? 3 : 0;

    // Left leg
    const lThigh = Math.max(2, thighH - lUp);
    g.rect(12, legY + 2, 6, lThigh, r.pantsMid);
    g.vline(12, legY + 2, lThigh, r.pantsHi);
    g.vline(17, legY + 2, lThigh, r.pantsLo);
    drawBoot(12, legY + 2 + lThigh - 1, 6, bootH, false, false);

    // Right leg
    const rThigh = Math.max(2, thighH - rUp);
    g.rect(22, legY + 2, 6, rThigh, r.pantsMid);
    g.vline(22, legY + 2, rThigh, r.pantsHi);
    g.vline(27, legY + 2, rThigh, r.pantsLo);
    drawBoot(22, legY + 2 + rThigh - 1, 6, bootH, false, false);
  }
}

// ------------------------------------------------------------------ torso (tunic / doublet / squire tabard)

function drawTorso(
  g: Grid,
  look: Look,
  r: Ramps,
  o: {
    tx: number;
    tw: number;
    bodyTop: number;
    torsoH: number;
    back: boolean;
    side: boolean;
    pose: CharPose;
    emblem?: string | null;
    short: boolean;
  },
): void {
  const { tx, tw, bodyTop, torsoH, back, side, pose, emblem, short } = o;

  // Base tunic silhouette with subtle 3D shading (lit top-left, plum-indigo shade bottom-right)
  g.rrect(tx, bodyTop, tw, torsoH, r.tunicMid, 1);
  g.rect(tx + 1, bodyTop, Math.max(4, tw - 4), 3, r.tunicHi);
  g.vline(tx, bodyTop + 1, torsoH - 2, r.tunicHi);
  g.vline(tx + tw - 1, bodyTop + 1, torsoH - 2, r.tunicLo);
  g.hline(tx, bodyTop + torsoH - 2, tw, r.tunicLo);
  g.hline(tx, bodyTop + torsoH - 1, tw, r.tunicDk);

  if (short) {
    // Squire heraldic tabard in thread color over cream linen undershirt!
    g.rect(tx + 2, bodyTop, tw - 4, 2, P.linenHi);
    g.rect(tx + 3, bodyTop + 1, tw - 6, 1, P.linenMid);
    // Gold tabard hem & leather squire belt
    const beltY = bodyTop + torsoH - 3;
    g.hline(tx, beltY, tw, P.oakDk);
    g.hline(tx, beltY + 1, tw, P.mahogDk);
    if (!back) {
      const bx = side ? tx + tw - 5 : tx + Math.floor(tw / 2) - 2;
      g.rect(bx, beltY, 4, 2, P.goldMid).set(bx + 1, beltY, P.goldHi);
      // Heraldic diamond crest on squire chest
      const cx = side ? tx + tw - 5 : 19;
      g.set(cx, bodyTop + 3, P.goldHi)
        .rect(cx - 1, bodyTop + 4, 3, 1, P.goldMid)
        .set(cx, bodyTop + 5, P.goldHi);
    }
    g.hline(tx + 1, bodyTop + torsoH - 1, tw - 2, P.goldMid);
    return;
  }

  // Optional user shirt pattern (Guildmaster settings)
  if (look.pattern && look.pattern !== "plain") {
    drawPattern2x(g, look.pattern, tx + 1, bodyTop + 1, tw - 2, torsoH - 4, look.shirt);
  }

  // Shoulder mantle / capelet framing the shoulders
  const mantleTone = look.ownShirt ? r.tunicLo : mix(r.accMid, r.tunicLo, 0.52);
  const mantleHi = look.ownShirt ? r.tunicHi : mix(r.accHi, r.tunicHi, 0.45);
  const mantleDk = mix(mantleTone, P.indigoDeep, 0.35);
  if (!look.top || look.top === "tie") {
    if (back) {
      g.rect(tx - 1, bodyTop, tw + 2, 4, mantleTone);
      g.hline(tx, bodyTop, tw, mantleHi);
      g.hline(tx - 1, bodyTop + 4, tw + 2, mantleDk);
    } else if (side) {
      g.rect(tx - 1, bodyTop, 7, 4, mantleTone);
      g.hline(tx, bodyTop, 5, mantleHi);
    } else {
      g.rect(tx - 1, bodyTop, 4, 4, mantleTone).hline(tx - 1, bodyTop, 3, mantleHi);
      g.rect(tx + tw - 3, bodyTop, 4, 4, mantleTone).hline(tx + tw - 2, bodyTop, 3, mantleHi);
    }
  }

  // Top cut / collar neckline
  if (look.top && look.top !== "tie") {
    drawTop2x(g, look.top, tx, bodyTop, tw, torsoH, back, side, look.shirt, r);
  } else if (!back) {
    // Crisp medieval linen V-collar & laced doublet placket
    const cx = side ? tx + tw - 5 : 19;
    g.rect(cx - 2, bodyTop, 6, 2, P.linenHi);
    g.rect(cx - 1, bodyTop + 2, 4, 2, P.linenMid);
    g.rect(cx, bodyTop, 2, 2, r.skinLo);
    // Doublet center seam & subtle brass buttons
    g.vline(cx, bodyTop + 4, 7, r.tunicLo);
    g.set(cx + 1, bodyTop + 5, P.goldHi).set(cx + 1, bodyTop + 8, P.goldMid);
  }

  // Leather belt & hammered-brass buckle (y = bodyTop + 10..11)
  const beltY = bodyTop + 10;
  g.rect(tx, beltY, tw, 2, P.oakDk);
  g.hline(tx + 1, beltY, tw - 2, P.oakLo);
  g.hline(tx, beltY + 1, tw, P.mahogDk);
  if (!back) {
    const bx = side ? tx + tw - 6 : 18;
    g.rect(bx, beltY - 1, 4, 3, P.goldMid);
    g.hline(bx, beltY - 1, 3, P.goldHi);
    g.rect(bx + 1, beltY, 2, 1, P.oakDk);
  } else {
    g.rect(18, beltY, 4, 2, P.goldLo);
  }

  // Flared adventurer tunic hem below belt (y = bodyTop + 12..14)
  const hemY = bodyTop + 12;
  g.rect(tx - 1, hemY, tw + 2, 3, r.tunicMid);
  g.vline(tx - 1, hemY, 3, r.tunicHi);
  g.vline(tx + tw, hemY, 3, r.tunicLo);
  g.hline(tx - 1, hemY + 2, tw + 2, P.goldLo);
  g.hline(tx, hemY + 2, tw - 2, P.goldMid);
  if (!back && !side) {
    // Center tunic skirt split
    g.vline(19, hemY + 1, 2, r.pantsLo);
    g.vline(20, hemY + 1, 2, r.pantsLo);
  }

  // Subtle gilded guild crest pip on tunic chest when facing front
  const covered = pose === "read" || pose === "present" || pose === "present-plan";
  if (emblem && !back && !covered) {
    const glyph = EMBLEMS[emblem];
    const [sr, sg, sb] = parseColor(look.shirt);
    const light = sr * 0.3 + sg * 0.59 + sb * 0.11 > 165;
    const ink = light ? P.mahogDk : P.goldHi;
    const gx = side ? tx + tw - 7 : 17;
    const gy = bodyTop + 4;
    if (glyph) {
      // Miniature crisp emblem crest framed by subtle gilding
      g.rect(gx - 1, gy - 1, 7, 7, light ? P.parchLo : r.tunicDk);
      for (let yy = 0; yy < 5; yy++) {
        const row = glyph[yy]!;
        for (let xx = 0; xx < 5; xx++) {
          if (row[xx] === "#") g.set(gx + xx, gy + yy, ink);
        }
      }
    } else {
      // Fallback subtle gilded diamond pip
      g.set(gx + 2, gy + 1, P.goldHi)
        .rect(gx + 1, gy + 2, 3, 1, P.goldMid)
        .set(gx + 2, gy + 3, P.goldLo);
    }
  }

  // Neckwear (scarf / necklace / guild lanyard / brooch pin)
  if (look.wear) drawNeckWear2x(g, look, r, tx, tw, bodyTop, back, side);
}

// ------------------------------------------------------------------ arms & pose props

function drawArmsAndPoseProps(
  g: Grid,
  look: Look,
  r: Ramps,
  o: {
    tx: number;
    tw: number;
    bodyTop: number;
    torsoH: number;
    back: boolean;
    side: boolean;
    pose: CharPose;
    short: boolean;
  },
): void {
  const { tx, tw, bodyTop, back, side, pose, short } = o;
  const armL = tx - 3;
  const armR = tx + tw;
  const cuff = short ? P.linenMid : P.goldMid;

  const drawArmDown = (ax: number, dy = 0) => {
    const sh = short ? 5 : 7;
    g.rect(ax, bodyTop + 1 + dy, 3, sh, r.tunicLo);
    g.vline(ax, bodyTop + 1 + dy, sh, r.tunicMid);
    g.hline(ax, bodyTop + sh + dy, 3, cuff);
    g.rect(ax, bodyTop + sh + 1 + dy, 3, 3, r.skinMid);
    g.set(ax, bodyTop + sh + 1 + dy, r.skinHi);
    g.hline(ax, bodyTop + sh + 3 + dy, 3, r.skinLo);
  };

  const drawArmUp = (ax: number, dir: -1 | 1) => {
    g.rect(ax, bodyTop, 3, 4, r.tunicLo);
    g.vline(ax, bodyTop, 4, r.tunicMid);
    g.rect(ax + dir * 2, bodyTop - 3, 3, 4, r.tunicMid);
    g.hline(ax + dir * 2, bodyTop - 4, 3, cuff);
    g.rect(ax + dir * 3, bodyTop - 10, 3, 6, r.skinMid);
    g.vline(ax + dir * 3, bodyTop - 10, 5, r.skinHi);
  };

  switch (pose) {
    case "type0":
    case "type1": {
      const lift = pose === "type0" ? 0 : 2;
      if (back) {
        g.rect(armL, bodyTop + 2, 3, 6, r.tunicLo);
        g.rect(armL - 1, bodyTop + 7 - lift, 3, 3, r.tunicMid);
        g.rect(armR, bodyTop + 2, 3, 6, r.tunicLo);
        g.rect(armR + 1, bodyTop + 5 + lift, 3, 3, r.tunicMid);
      } else {
        g.rect(armL, bodyTop + 2, 3, 6, r.tunicLo);
        g.rect(armR, bodyTop + 2, 3, 6, r.tunicLo);
        g.hline(armL + 1, bodyTop + 7 - lift, 3, cuff);
        g.hline(armR - 1, bodyTop + 6 + lift, 3, cuff);
        g.rect(armL + 2, bodyTop + 8 - lift, 4, 2, r.skinMid).set(armL + 2, bodyTop + 8 - lift, r.skinHi);
        g.rect(armR - 3, bodyTop + 7 + lift, 4, 2, r.skinMid).set(armR - 2, bodyTop + 7 + lift, r.skinHi);
      }
      break;
    }

    case "raise":
      drawArmDown(armL);
      drawArmUp(armR, 1);
      break;

    case "cheer":
      drawArmUp(armL, -1);
      drawArmUp(armR, 1);
      break;

    case "present-plan": {
      // Holding up an unrolled illuminated parchment strategy map with crimson wax seal!
      g.rect(armL, bodyTop + 2, 3, 5, r.tunicLo);
      g.rect(armR, bodyTop + 2, 3, 5, r.tunicLo);
      const px = tx - 2;
      const py = bodyTop + 2;
      const pw = tw + 4;
      g.rect(px, py, pw, 12, P.parchMid);
      g.hline(px, py, pw, P.parchHi);
      g.hline(px, py + 11, pw, P.parchLo);
      // Rolled oak scroll edges left & right
      g.rect(px - 1, py, 2, 12, P.oakLo).vline(px - 1, py + 1, 10, P.oakHi);
      g.rect(px + pw - 1, py, 2, 12, P.oakLo).vline(px + pw - 1, py + 1, 10, P.oakHi);
      // Azure coast, gold compass line & crimson wax seal
      g.rect(px + 2, py + 2, 6, 5, P.waterMid).rect(px + 3, py + 3, 3, 2, P.waterHi);
      g.hline(px + 9, py + 3, 7, P.mahogLo);
      g.hline(px + 4, py + 8, 9, P.crimsonMid);
      g.rect(px + pw - 6, py + 7, 3, 3, P.crimsonMid).set(px + pw - 6, py + 7, P.crimsonHi);
      // Hands gripping edges
      g.rect(px - 1, py + 5, 3, 3, r.skinMid).rect(px + pw - 2, py + 5, 3, 3, r.skinMid);
      break;
    }

    case "present": {
      // Holding up a wax-sealed quest charter with emerald crystal check!
      g.rect(armL, bodyTop + 2, 3, 5, r.tunicLo);
      g.rect(armR, bodyTop + 2, 3, 5, r.tunicLo);
      const px = tx - 2;
      const py = bodyTop + 2;
      const pw = tw + 4;
      g.rect(px, py, pw, 12, P.parchHi);
      g.hline(px, py, pw, P.goldMid);
      g.hline(px, py + 11, pw, P.parchLo);
      g.hline(px + 2, py + 3, 7, P.mahogLo);
      g.hline(px + 2, py + 6, 6, P.parchDk);
      g.hline(px + 2, py + 9, 5, P.parchDk);
      // Crisp emerald check pip
      g.rect(px + 10, py + 6, 2, 2, P.emeraldMid);
      g.rect(px + 12, py + 8, 2, 2, P.emeraldMid);
      g.rect(px + 14, py + 6, 2, 2, P.emeraldHi);
      g.rect(px + 16, py + 4, 2, 2, P.emeraldHi).set(px + 16, py + 4, P.crystalGlint);
      g.rect(px - 1, py + 5, 3, 3, r.skinMid).rect(px + pw - 2, py + 5, 3, 3, r.skinMid);
      break;
    }

    case "draw0":
    case "draw1": {
      const reach = pose === "draw1" ? 2 : 0;
      drawArmDown(armL);
      g.rect(armR, bodyTop, 3, 4, r.tunicLo);
      g.rect(armR + 2, bodyTop - 3, 3, 4, r.tunicMid);
      g.rect(armR + 2 + reach, bodyTop - 10 + reach, 3, 7, r.skinMid);
      // Feathered golden quill pen at fingertip
      g.rect(armR + 3 + reach, bodyTop - 13 + reach, 2, 3, P.crimsonMid);
      g.set(armR + 4 + reach, bodyTop - 14 + reach, P.goldHi);
      g.set(armR + 5 + reach, bodyTop - 15 + reach, P.linenHi);
      break;
    }

    case "putt0":
    case "putt1": {
      const through = pose === "putt1";
      const reachY = short ? 15 : 22;
      g.rect(armL + 2, bodyTop + 2, 3, 5, r.tunicLo);
      g.rect(armR, bodyTop + 2, 3, 6, r.tunicMid);
      g.rect(armR + 1, bodyTop + 7, 3, 3, r.skinMid);
      if (through) {
        // Keep follow-through shaft and mallet head within x <= 38 so the 1px outline at x=39 never clips.
        const tipX = Math.min(35, armR + 6);
        const tipY = bodyTop + Math.min(17, reachY - 3);
        g.line(armR + 2, bodyTop + 8, tipX, tipY, P.oakHi);
        g.line(armR + 3, bodyTop + 8, tipX + 1, tipY, P.oakLo);
        g.rect(tipX - 1, tipY + 1, 5, 3, P.goldMid).hline(tipX - 1, tipY + 1, 4, P.goldHi);
      } else {
        g.line(armR + 2, bodyTop + 9, armR + 6, bodyTop + reachY, P.oakHi);
        g.line(armR + 3, bodyTop + 9, armR + 7, bodyTop + reachY, P.oakLo);
        g.rect(armR + 4, bodyTop + reachY + 1, 6, 3, P.goldMid).hline(armR + 4, bodyTop + reachY + 1, 5, P.goldHi);
      }
      break;
    }

    case "slump":
      g.rect(armL - 2, bodyTop + 6, 6, 3, r.tunicLo);
      g.rect(armR - 1, bodyTop + 6, 6, 3, r.tunicLo);
      g.rect(armL - 2, bodyTop + 8, 3, 2, r.skinMid);
      g.rect(armR + 2, bodyTop + 8, 3, 2, r.skinMid);
      break;

    case "arcade0":
    case "arcade1": {
      const k = pose === "arcade1" ? 2 : 0;
      g.rect(armL, bodyTop + 2, 3, 4, r.tunicLo);
      g.rect(armL - 2, bodyTop + 4 + k, 3, 3, r.tunicMid);
      g.rect(armL, bodyTop + 6 + k, 3, 2, r.skinMid);
      g.rect(armR, bodyTop + 2, 3, 4, r.tunicLo);
      g.rect(armR + 2, bodyTop + 6 - k, 3, 3, r.tunicMid);
      g.rect(armR, bodyTop + 8 - k, 3, 2, r.skinMid);
      break;
    }

    case "cup": {
      drawArmDown(back ? armR : armL);
      const cx = back ? armL : armR;
      g.rect(cx, bodyTop + 2, 3, 5, r.tunicLo);
      g.rect(cx - 2, bodyTop + 6, 4, 3, r.skinMid);
      // 2× Brass-banded oak tavern tankard with frothy ale crest!
      const mx = back ? cx - 4 : cx - 3;
      g.rect(mx, bodyTop + 2, 6, 8, P.oakMid);
      g.vline(mx, bodyTop + 2, 8, P.oakHi);
      g.vline(mx + 5, bodyTop + 2, 8, P.oakDk);
      g.hline(mx, bodyTop + 4, 6, P.goldMid);
      g.hline(mx, bodyTop + 8, 6, P.goldMid);
      g.rect(mx, bodyTop + 1, 6, 2, P.linenHi);
      g.set(mx + 1, bodyTop, P.linenHi);
      break;
    }

    case "read": {
      g.rect(armL, bodyTop + 2, 3, 6, r.tunicLo);
      g.rect(armR, bodyTop + 2, 3, 6, r.tunicLo);
      // Open leather-bound illuminated grimoire held in front of chest
      const bx = tx - 2;
      const by = bodyTop + 4;
      const bw = tw + 4;
      g.rect(bx, by, bw, 11, r.accLo);
      g.rect(bx + 1, by + 1, bw - 2, 9, r.accMid);
      // Fanned cream parchment pages along top edge
      g.rect(bx + 2, by, 7, 2, P.parchHi);
      g.rect(bx + bw - 9, by, 7, 2, P.parchMid);
      // Gold spine & ornate cover clasp
      g.vline(bx + Math.floor(bw / 2), by + 1, 9, P.goldMid);
      g.rect(bx + 3, by + 4, 5, 2, P.goldHi);
      g.rect(bx + bw - 8, by + 4, 5, 1, P.crystalHi);
      g.rect(bx + bw - 8, by + 7, 4, 1, P.crystalMid);
      // Hands gripping outer edges
      g.rect(bx - 1, by + 4, 3, 3, r.skinMid).rect(bx + bw - 2, by + 4, 3, 3, r.skinMid);
      break;
    }

    case "paddle0":
    case "paddle1": {
      const swing = pose === "paddle1" ? 2 : 0;
      drawArmDown(armL);
      g.rect(armR, bodyTop + 2, 3, 4, r.tunicLo);
      g.rect(armR + 2, bodyTop + 4 - swing, 3, 4, r.skinMid);
      // Crimson-and-gold tournament paddle
      g.rect(armR + 3, bodyTop + 2 - swing, 2, 3, P.oakMid);
      g.rrect(armR + 4, bodyTop - 4 - swing, 6, 7, P.crimsonMid, 1);
      g.rect(armR + 5, bodyTop - 3 - swing, 2, 4, P.crimsonHi);
      g.set(armR + 6, bodyTop - 1 - swing, P.goldHi);
      break;
    }

    case "sit-back":
      drawArmDown(armL, 1);
      drawArmDown(armR, 1);
      break;

    case "mope":
      drawArmDown(armL, 2);
      drawArmDown(armR, 2);
      break;

    default: {
      // stand / walk0..walk3
      const swing = pose === "walk1" ? 2 : pose === "walk3" ? -2 : 0;
      if (side) {
        // Profile: far arm tucked behind torso, near arm swinging prominently
        drawArmDown(tx + 5 + Math.round(swing * 0.5), Math.max(0, -swing));
      } else {
        drawArmDown(armL, Math.max(0, swing));
        drawArmDown(armR, Math.max(0, -swing));
      }
      break;
    }
  }
}

// ------------------------------------------------------------------ head & face

function drawHeadShape(g: Grid, r: Ramps, hx: number, hy: number, back: boolean, side: boolean): void {
  // Sculpted 22×19 JRPG head with gently tapered chin
  const rows: readonly [number, number][] = [
    [4, 14], // 0
    [2, 18], // 1
    [1, 20], // 2
    [0, 22], // 3
    [0, 22], // 4
    [0, 22], // 5
    [0, 22], // 6
    [0, 22], // 7
    [0, 22], // 8
    [0, 22], // 9
    [0, 22], // 10
    [0, 22], // 11
    [0, 22], // 12
    [0, 22], // 13
    [1, 20], // 14
    [1, 20], // 15
    [2, 18], // 16
    [3, 16], // 17
    [5, 12], // 18 (chin)
  ];

  for (let j = 0; j < rows.length; j++) {
    const [inset, rw] = rows[j]!;
    g.hline(hx + inset, hy + j, rw, r.skinMid);
  }

  // Sunlit forehead/cheek highlight on upper-left
  g.rect(hx + 4, hy + 2, 10, 3, r.skinHi);
  g.rect(hx + 2, hy + 5, 4, 6, r.skinHi);
  // Warm hue-shifted jaw/chin shading
  g.hline(hx + 5, hy + 18, 12, r.skinLo);
  g.hline(hx + 3, hy + 17, 16, r.skinLo);
  g.vline(hx + 20, hy + 5, 10, r.skinLo);
  g.vline(hx + 21, hy + 6, 8, r.skinLo);

  // Ears
  if (!back) {
    if (side) {
      g.rect(hx - 1, hy + 9, 2, 4, r.skinMid).set(hx - 1, hy + 11, r.skinLo);
    } else {
      g.rect(hx - 1, hy + 9, 2, 4, r.skinMid).set(hx - 1, hy + 12, r.skinLo);
      g.rect(hx + 21, hy + 9, 2, 4, r.skinLo).set(hx + 22, hy + 10, r.skinMid);
    }
  }
}

function drawFace(
  g: Grid,
  look: Look,
  r: Ramps,
  hx: number,
  hy: number,
  expr: Expression,
  side: boolean,
  pose: CharPose,
): void {
  const shift = side ? 3 : 0;
  const lx = hx + 5 + shift; // 14 front, 17 side
  const rx = hx + 14 + shift; // 23 front, 26 side
  const ey = hy + 9; // row 14 normal
  const closed = expr === "closed" || expr === "blink";

  // Subtle eyebrows above eyes
  const browCol = mix(look.hair, OUTLINE, 0.45);
  if (expr === "worried") {
    g.hline(lx - 1, ey - 3, 2, browCol).hline(lx + 1, ey - 2, 2, browCol);
    g.hline(rx + 2, ey - 3, 2, browCol).hline(rx, ey - 2, 2, browCol);
  } else if (expr === "focus") {
    g.hline(lx, ey - 2, 3, browCol).set(lx + 3, ey - 1, browCol);
    g.hline(rx, ey - 2, 3, browCol).set(rx - 1, ey - 1, browCol);
  } else if (expr === "surprised") {
    g.hline(lx, ey - 3, 3, browCol);
    g.hline(rx, ey - 3, 3, browCol);
  } else {
    g.hline(lx, ey - 2, 3, browCol);
    g.hline(rx, ey - 2, 3, browCol);
  }

  // Expressive 2× JRPG eyes
  const drawOpenEye = (ex: number, narrow = false) => {
    const eh = narrow ? 3 : 4;
    // Upper lash lid
    g.hline(ex, ey, 3, OUTLINE);
    // Sclera & rich shaded iris
    g.rect(ex, ey + 1, 3, eh - 1, r.iris);
    g.set(ex + 2, ey + eh - 1, P.linenHi); // subtle sclera sparkle
    g.set(ex, ey + 1, "#ffffff"); // crisp JRPG catchlight glint
    g.set(ex + 1, ey + eh - 1, mix(r.iris, "#a8d8ff", 0.35));
  };

  if (closed) {
    g.hline(lx - 1, ey + 2, 4, OUTLINE);
    g.set(lx - 1, ey + 1, r.skinLo);
    if (!side || rx < hx + 20) {
      g.hline(rx, ey + 2, 4, OUTLINE);
      g.set(rx + 3, ey + 1, r.skinLo);
    }
  } else if (expr === "happy") {
    // Cheerful curved ^ ^ eyes
    g.set(lx - 1, ey + 2, OUTLINE).hline(lx, ey + 1, 2, OUTLINE).set(lx + 2, ey + 2, OUTLINE);
    if (!side || rx < hx + 20) {
      g.set(rx, ey + 2, OUTLINE).hline(rx + 1, ey + 1, 2, OUTLINE).set(rx + 3, ey + 2, OUTLINE);
    }
  } else if (expr === "surprised") {
    g.rect(lx - 1, ey, 4, 4, OUTLINE);
    g.rect(lx, ey + 1, 2, 2, r.iris);
    g.set(lx, ey + 1, "#ffffff").set(lx + 2, ey + 2, P.linenHi);
    if (!side || rx < hx + 20) {
      g.rect(rx, ey, 4, 4, OUTLINE);
      g.rect(rx + 1, ey + 1, 2, 2, r.iris);
      g.set(rx + 1, ey + 1, "#ffffff").set(rx + 3, ey + 2, P.linenHi);
    }
  } else {
    drawOpenEye(lx, expr === "focus");
    if (!side || rx < hx + 20) {
      drawOpenEye(rx, expr === "focus");
    }
    // Delicate outer eyelash flick for `figure === "woman"`
    if (look.figure === "woman") {
      g.set(lx - 1, ey, OUTLINE).set(lx - 1, ey + 1, OUTLINE);
      if (!side || rx < hx + 20) {
        g.set(rx + 3, ey, OUTLINE).set(rx + 3, ey + 1, OUTLINE);
      }
    }
  }

  // Round brass/dark-iron spectacles over the eyes
  if (look.accessory === "glasses" || look.wear?.includes("glasses")) {
    const f = P.slateDk;
    const fHi = P.goldLo;
    const drawLens = (x0: number) => {
      g.hline(x0, ey - 1, 5, f).hline(x0, ey + 4, 5, f);
      g.vline(x0 - 1, ey, 4, f).vline(x0 + 5, ey, 4, f);
      g.set(x0, ey - 1, fHi);
      g.set(x0 + 4, ey, P.crystalGlint);
    };
    drawLens(lx - 1);
    if (!side || rx < hx + 20) {
      drawLens(rx - 1);
      g.hline(lx + 4, ey + 1, Math.max(1, rx - lx - 5), f);
    }
  }

  // Warm cheek blush
  g.rect(lx - 2, ey + 4, 3, 2, r.blush);
  if (!side || rx < hx + 20) g.rect(rx + 2, ey + 4, 3, 2, r.blush);

  // Wear: freckles, beard, nosestud
  const wear = look.wear ?? [];
  if (wear.includes("freckles")) {
    const dot = shade(look.skin, -0.3);
    g.set(lx - 1, ey + 4, dot).set(lx + 1, ey + 5, dot);
    if (!side || rx < hx + 20) g.set(rx, ey + 5, dot).set(rx + 2, ey + 4, dot);
  }
  if (wear.includes("beard")) {
    const bh = look.hairStyle === "bald" ? shade(look.hair, -0.1) : r.hairMid;
    const bhLo = mix(bh, OUTLINE, 0.3);
    g.rect(hx + 2, ey + 5, 18, 3, bh);
    g.rect(hx + 4, ey + 8, 14, 2, bhLo);
    g.rect(hx + 1, ey + 1, 2, 5, bh).rect(hx + 19, ey + 1, 2, 5, bh);
    g.rect(hx + 7 + shift, ey + 4, 8, 2, bh);
    g.rect(hx + 9 + shift, ey + 6, 4, 1, r.skinLo);
  }
  if (wear.includes("nosestud")) {
    g.set(hx + 11 + shift, ey + 4, P.goldHi);
  }

  // Expressive mouth
  const mx = hx + 9 + shift;
  const my = ey + 6;
  if (expr === "happy" || pose === "cheer") {
    g.hline(mx, my, 4, "#b8455c");
    g.hline(mx + 1, my + 1, 2, "#f09098");
    g.set(mx - 1, my - 1, r.skinLo).set(mx + 4, my - 1, r.skinLo);
  } else if (expr === "surprised") {
    g.rect(mx + 1, my, 2, 2, "#782b3e");
  } else if (expr === "worried" || pose === "mope") {
    g.hline(mx, my + 1, 4, "#782b3e");
    g.set(mx, my + 2, r.skinLo).set(mx + 3, my + 2, r.skinLo);
  } else {
    g.hline(mx + 1, my + 1, 2, mix(look.skin, "#8a3c4e", 0.55));
  }
}

// ------------------------------------------------------------------ hair & fantasy headwear

function drawSquireHairAndCap(
  g: Grid,
  look: Look,
  r: Ramps,
  hx: number,
  hy: number,
  back: boolean,
  side: boolean,
): void {
  // Compact feathered medieval herald cap in the squire's thread color (`look.accent`)!
  // Hair tufts peek below the turned-up gilded brim.
  if (back) {
    g.rrect(hx, hy + 6, 22, 11, r.hairMid, 3);
    g.hline(hx + 3, hy + 15, 16, r.hairLo);
  } else {
    g.rect(hx, hy + 6, 3, 6, r.hairMid).vline(hx, hy + 7, 4, r.hairHi);
    g.rect(hx + 19, hy + 6, 3, 6, r.hairMid).vline(hx + 21, hy + 7, 4, r.hairLo);
    // Soft bangs peeking under brim
    g.rect(hx + 4, hy + 6, 4, 2, r.hairMid);
    g.rect(hx + 13, hy + 6, 4, 2, r.hairMid);
  }

  // Soft velvet herald cap crown (bycocket / beret silhouette — NEVER a baseball visor!)
  g.rrect(hx - 1, hy - 3, 24, 9, r.accMid, 4);
  g.rect(hx + 2, hy - 2, 14, 3, r.accHi);
  g.hline(hx + 1, hy + 4, 20, r.accLo);
  // Turned-up cream-and-gold trimmed herald cuff
  g.rrect(hx - 2, hy + 3, 26, 4, P.linenMid, 1);
  g.hline(hx - 1, hy + 3, 24, P.linenHi);
  g.hline(hx - 1, hy + 6, 24, P.goldMid);
  // Gold herald clasp on the brim
  const claspX = side ? hx + 16 : hx + 15;
  g.rect(claspX, hy + 3, 3, 3, P.goldMid).set(claspX, hy + 3, P.goldHi);

  // Jaunty curved feather plume tucked into the clasp!
  const fx = claspX + 1;
  g.line(fx, hy + 2, fx + 3, hy - 4, P.crimsonMid);
  g.line(fx + 1, hy + 2, fx + 4, hy - 5, P.crimsonHi);
  g.rect(fx + 3, hy - 6, 3, 2, P.goldHi);
  g.set(fx + 5, hy - 5, P.linenHi);
}

function drawHair(g: Grid, look: Look, r: Ramps, hx: number, hy: number, back: boolean, side: boolean): void {
  const style = look.hairStyle;
  const buzz = mix(look.hair, look.skin, 0.32);
  const isGuard = look.key.includes("|guard");
  const isCourier = look.key.includes("|delivery");

  if (back) {
    if (style === "bald") {
      g.rect(hx + 5, hy + 2, 6, 2, r.skinHi);
      return;
    }
    if (style === "buzz") {
      g.rrect(hx, hy, 22, 14, buzz, 4);
      g.rect(hx + 5, hy + 2, 8, 2, mix(buzz, "#ffffff", 0.2));
      return;
    }
    if (style === "cap") {
      g.rrect(hx, hy + 6, 22, 12, r.hairMid, 3);
      g.hline(hx + 2, hy + 16, 18, r.hairLo);
      drawFantasyCap(g, r, hx, hy, true, side, isGuard, isCourier);
      return;
    }
    g.rrect(hx - 1, hy - 1, 24, 19, r.hairMid, 4);
    g.rect(hx + 4, hy + 1, 10, 3, r.hairHi);
    g.hline(hx + 2, hy + 16, 20, r.hairLo);
    if (style === "long") {
      g.rrect(hx - 2, hy + 8, 26, 21, r.hairMid, 3);
      g.vline(hx - 1, hy + 10, 17, r.hairLo);
      g.vline(hx + 22, hy + 10, 17, r.hairLo);
      g.rect(hx + 4, hy + 11, 5, 14, r.hairHi);
    } else if (style === "bob") {
      g.rrect(hx - 2, hy + 7, 26, 12, r.hairMid, 3);
      g.hline(hx, hy + 18, 22, r.hairLo);
    } else if (style === "ponytail") {
      g.rect(hx + 8, hy + 14, 6, 3, r.accMid).hline(hx + 8, hy + 14, 6, r.accHi);
      g.rrect(hx + 7, hy + 17, 8, 12, r.hairMid, 2);
      g.vline(hx + 9, hy + 18, 9, r.hairHi);
      g.vline(hx + 14, hy + 18, 10, r.hairLo);
    } else if (style === "bun") {
      g.ellipse(hx + 11, hy - 2, 5, 3.5, r.hairMid);
      g.ellipse(hx + 10, hy - 3, 3, 1.5, r.hairHi);
      g.hline(hx + 7, hy, 8, r.accMid);
    } else if (style === "spiky") {
      for (const sx of [1, 6, 12, 17]) {
        g.rect(hx + sx, hy - 4, 4, 4, r.hairMid);
        g.rect(hx + sx + 1, hy - 5, 2, 2, r.hairHi);
      }
    } else if (style === "curly") {
      g.ellipse(hx + 11, hy + 8, 13.5, 11, r.hairMid);
      g.ellipse(hx + 8, hy + 3, 7, 4, r.hairHi);
    }
    return;
  }

  switch (style) {
    case "bald":
      g.rect(hx + 5, hy + 2, 6, 2, r.skinHi).rect(hx + 4, hy + 4, 3, 2, r.skinHi);
      break;

    case "buzz":
      g.rrect(hx, hy, 22, 6, buzz, 3);
      g.rect(hx, hy + 4, 2, 5, buzz).rect(hx + 20, hy + 4, 2, 5, buzz);
      g.rect(hx + 5, hy + 2, 7, 2, mix(buzz, "#ffffff", 0.22));
      break;

    case "crop":
      g.rrect(hx - 1, hy - 1, 24, 9, r.hairMid, 4);
      g.rect(hx - 1, hy + 5, 4, 7, r.hairMid).rect(hx + 19, hy + 5, 4, 7, r.hairMid);
      // Swept JRPG layered bangs
      g.rect(hx + 3, hy + 6, 5, 3, r.hairMid).rect(hx + 10, hy + 6, 6, 2, r.hairMid);
      g.set(hx + 5, hy + 9, r.hairLo).set(hx + 14, hy + 8, r.hairLo);
      // Crown shine arc
      g.rect(hx + 4, hy + 2, 5, 2, r.hairHi).rect(hx + 12, hy + 2, 4, 2, r.hairHi);
      g.hline(hx + 1, hy + 6, 2, r.hairLo);
      break;

    case "bob":
      g.rrect(hx - 2, hy - 2, 26, 10, r.hairMid, 4);
      g.rrect(hx - 2, hy + 5, 5, 13, r.hairMid, 1).rrect(hx + 19, hy + 5, 5, 13, r.hairMid, 1);
      g.vline(hx - 1, hy + 7, 10, r.hairHi);
      g.vline(hx + 22, hy + 7, 10, r.hairLo);
      g.rect(hx + 3, hy + 6, 16, 2, r.hairMid);
      g.rect(hx + 6, hy + 8, 3, 2, r.hairMid).rect(hx + 13, hy + 8, 3, 2, r.hairMid);
      g.rect(hx + 5, hy + 1, 6, 2, r.hairHi).rect(hx + 13, hy + 1, 4, 2, r.hairHi);
      break;

    case "long":
      g.rrect(hx - 2, hy - 2, 26, 10, r.hairMid, 4);
      g.rect(hx - 2, hy + 5, 4, 16, r.hairMid).rect(hx + 20, hy + 5, 4, 16, r.hairMid);
      g.vline(hx - 1, hy + 7, 12, r.hairHi);
      g.vline(hx + 22, hy + 7, 12, r.hairLo);
      g.rect(hx + 2, hy + 6, 8, 2, r.hairMid).rect(hx + 12, hy + 6, 8, 2, r.hairMid);
      g.rect(hx + 4, hy + 1, 6, 2, r.hairHi).rect(hx + 13, hy + 1, 4, 2, r.hairHi);
      break;

    case "spiky":
      g.rrect(hx - 1, hy - 1, 24, 8, r.hairMid, 2);
      // Dynamic JRPG hero hair spikes!
      for (const [sx, sh] of [
        [0, 3],
        [5, 4],
        [11, 4],
        [17, 3],
      ] as const) {
        const top = Math.max(1, hy - sh);
        const hSp = Math.max(1, hy - top);
        g.rect(hx + sx, top, 4, hSp, r.hairMid);
        g.rect(hx + sx + 1, Math.max(1, top - 1), 2, 2, r.hairHi);
        g.vline(hx + sx + 3, top + 1, Math.max(1, hSp - 1), r.hairLo);
      }
      g.rect(hx - 1, hy + 5, 4, 5, r.hairMid).rect(hx + 19, hy + 5, 4, 5, r.hairMid);
      g.rect(hx + 6, hy + 6, 3, 3, r.hairMid).rect(hx + 13, hy + 6, 3, 3, r.hairMid);
      g.rect(hx + 4, hy + 2, 6, 2, r.hairHi);
      break;

    case "bun":
      g.ellipse(hx + 11, hy - 3, 5, 3.8, r.hairMid);
      g.ellipse(hx + 10, hy - 4, 2.8, 1.5, r.hairHi);
      g.hline(hx + 7, hy - 1, 8, r.accMid).hline(hx + 8, hy - 1, 4, r.accHi);
      g.rrect(hx - 1, hy - 1, 24, 8, r.hairMid, 4);
      g.rect(hx - 1, hy + 5, 3, 8, r.hairMid).rect(hx + 20, hy + 5, 3, 8, r.hairMid);
      g.rect(hx + 4, hy + 2, 6, 2, r.hairHi);
      break;

    case "ponytail":
      g.rrect(hx - 1, hy - 1, 24, 8, r.hairMid, 4);
      g.rect(hx - 1, hy + 5, 3, 7, r.hairMid).rect(hx + 20, hy + 5, 3, 7, r.hairMid);
      g.rect(hx + 3, hy + 6, 11, 2, r.hairMid);
      g.rect(hx + 22, hy + 3, 3, 3, r.accMid).set(hx + 23, hy + 3, r.accHi);
      g.rect(hx + 4, hy + 2, 6, 2, r.hairHi);
      break;

    case "curly":
      g.ellipse(hx + 11, hy + 3, 13.5, 7.5, r.hairMid);
      // Keep upper face crisp & clear under the ringlets
      g.rect(hx + 2, hy + 8, 18, 5, r.skinMid);
      g.rrect(hx - 3, hy + 6, 6, 10, r.hairMid, 2).rrect(hx + 19, hy + 6, 6, 10, r.hairMid, 2);
      g.rect(hx + 4, hy + 7, 3, 2, r.hairMid).rect(hx + 10, hy + 7, 3, 2, r.hairMid).rect(hx + 16, hy + 7, 3, 2, r.hairMid);
      g.rect(hx + 2, hy, 4, 2, r.hairHi).rect(hx + 9, hy - 2, 5, 2, r.hairHi).rect(hx + 16, hy, 4, 2, r.hairHi);
      g.set(hx - 1, hy + 13, r.hairLo).set(hx + 22, hy + 13, r.hairLo);
      break;

    case "cap":
      g.rect(hx, hy + 6, 3, 5, r.hairMid).rect(hx + 19, hy + 6, 3, 5, r.hairMid);
      drawFantasyCap(g, r, hx, hy, false, side, isGuard, isCourier);
      break;
  }
}

/** Fantasy medieval cap / Town Watch helm / Airship Courier cap (replaces baseball cap). */
function drawFantasyCap(
  g: Grid,
  r: Ramps,
  hx: number,
  hy: number,
  back: boolean,
  side: boolean,
  isGuard: boolean,
  isCourier: boolean,
): void {
  if (isGuard) {
    // Town Watch polished steel basinet helm with gilded brow rim
    g.rrect(hx - 1, hy - 3, 24, 10, P.silverMid, 4);
    g.rect(hx + 2, hy - 2, 13, 3, P.silverHi);
    g.hline(hx - 1, hy + 5, 24, P.silverDk);
    g.hline(hx - 2, hy + 4, 26, P.goldMid);
    g.hline(hx, hy + 4, 14, P.goldHi);
    if (!back) {
      g.rect(hx - 1, hy + 5, 3, 6, P.silverLo);
      g.rect(hx + 20, hy + 5, 3, 6, P.silverLo);
    }
    return;
  }

  // Adventurer / Airship Courier soft cuffed medieval beret-cap with gold band & side plume/wings
  const capMid = isCourier ? P.crimsonMid : r.accMid;
  const capHi = isCourier ? P.crimsonHi : r.accHi;
  const capLo = isCourier ? P.crimsonLo : r.accLo;

  g.rrect(hx - 1, hy - 3, 24, 9, capMid, 4);
  g.rect(hx + 2, hy - 2, 13, 3, capHi);
  g.hline(hx, hy + 4, 22, capLo);
  g.rrect(hx - 2, hy + 3, 26, 3, P.goldMid, 1);
  g.hline(hx - 1, hy + 3, 20, P.goldHi);
  if (isCourier && !back) {
    // Tiny gilded courier wing pin on cap brow
    const wx = side ? hx + 15 : hx + 9;
    g.rect(wx, hy + 1, 4, 2, P.goldHi).set(wx + 1, hy, P.linenHi);
  }
}

function drawAccessory(g: Grid, look: Look, r: Ramps, hx: number, hy: number, back: boolean, side: boolean): void {
  switch (look.accessory) {
    case "headphones":
      // Arcane crystal ear-cuffs / traveler's brass headband
      g.hline(hx + 2, hy - 3, 18, P.goldMid).hline(hx + 4, hy - 3, 12, P.goldHi);
      g.rect(hx - 3, hy + 6, 3, 7, r.accMid).vline(hx - 3, hy + 7, 5, r.accHi);
      g.rect(hx + 22, hy + 6, 3, 7, r.accMid).vline(hx + 24, hy + 7, 5, r.accLo);
      g.set(hx - 2, hy + 8, P.crystalHi).set(hx + 23, hy + 8, P.crystalHi);
      break;

    case "bow":
      if (!back) {
        const bx = side ? hx + 12 : hx + 15;
        g.rrect(bx, hy - 3, 4, 4, P.crimsonHi, 1);
        g.rrect(bx + 5, hy - 3, 4, 4, P.crimsonHi, 1);
        g.rect(bx + 3, hy - 2, 3, 3, P.crimsonMid).set(bx + 4, hy - 2, P.goldHi);
      }
      break;

    case "beanie":
      if (look.hairStyle !== "cap" && !look.hat) {
        // Medieval adventurer's soft cowl hood / circlet-hood (NOT a modern pom-pom beanie!)
        g.rrect(hx - 1, hy - 3, 24, 9, r.accMid, 4);
        g.rect(hx + 2, hy - 2, 13, 3, r.accHi);
        g.rrect(hx - 2, hy + 3, 26, 3, r.accLo, 1);
        g.hline(hx, hy + 4, 22, P.goldMid);
        if (!back) {
          const gx = side ? hx + 15 : hx + 10;
          g.rect(gx, hy + 3, 2, 2, P.crystalHi).set(gx, hy + 3, P.crystalGlint);
        }
      }
      break;

    default:
      break;
  }
}

// ------------------------------------------------------------------ Guildmaster customizable outfits

function drawPattern2x(g: Grid, p: Pattern, x: number, y: number, w: number, h: number, shirt: string): void {
  const [sr, sg, sb] = parseColor(shirt);
  const pale = sr * 0.3 + sg * 0.59 + sb * 0.11 > 170;
  const light = pale ? shade(shirt, -0.16) : shade(shirt, 0.28);
  const dark = shade(shirt, pale ? -0.14 : -0.24);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      if (p === "stripes" && (j >> 1) % 2 === 1) g.set(x + i, y + j, light);
      else if (p === "check" && (i >> 2) % 2 !== (j >> 2) % 2) g.set(x + i, y + j, dark);
      else if (p === "dots" && j % 4 === 1 && (i + j) % 6 === 1) g.rect(x + i, y + j, 2, 2, light);
    }
  }
}

function drawTop2x(
  g: Grid,
  top: Top,
  tx: number,
  by: number,
  tw: number,
  h: number,
  back: boolean,
  side: boolean,
  shirt: string,
  r: Ramps,
): void {
  const hi = shade(shirt, 0.28);
  const lo = shade(shirt, -0.24);
  const white = P.linenHi;
  const cx = side ? tx + tw - 5 : 19;

  if (back) {
    if (top === "hoodie") g.rect(tx + 2, by, tw - 4, 4, lo);
    else if (top === "turtleneck") g.rect(tx + 4, by, tw - 8, 2, hi);
    else if (top === "polo" || top === "shirt") g.rect(tx + 4, by, tw - 8, 2, top === "shirt" ? white : hi);
    return;
  }

  switch (top) {
    case "tie":
      break;
    case "shirt":
      g.rect(cx - 4, by, 3, 2, white).rect(cx + 3, by, 3, 2, white);
      g.rect(cx - 1, by, 4, 2, r.skinLo).rect(cx - 1, by + 2, 4, 2, r.skinMid);
      break;
    case "vneck":
      g.rect(cx - 3, by, 8, 2, r.skinMid).rect(cx - 1, by + 2, 4, 2, r.skinLo);
      break;
    case "tee":
      g.rect(cx - 3, by, 8, 2, lo).rect(cx - 1, by, 4, 2, r.skinLo);
      break;
    case "polo":
      g.rect(cx - 4, by, 3, 2, hi).rect(cx + 3, by, 3, 2, hi);
      g.rect(cx - 1, by, 4, 2, r.skinLo);
      g.vline(cx, by + 2, 6, lo).set(cx, by + 4, white).set(cx, by + 6, white);
      break;
    case "hoodie":
      g.rect(tx + 2, by, tw - 4, 3, lo).rect(cx - 1, by, 4, 2, r.skinLo);
      g.vline(cx - 2, by + 3, 4, white).vline(cx + 3, by + 3, 4, white);
      g.rect(tx + 3, by + h - 6, tw - 6, 3, lo);
      break;
    case "turtleneck":
      g.rect(cx - 3, by, 8, 2, hi).rect(cx - 3, by + 2, 8, 2, shade(shirt, 0.12));
      break;
    case "sweater":
      g.rect(cx - 3, by, 8, 2, hi).rect(cx - 1, by, 4, 2, r.skinLo);
      for (let i = 0; i < tw; i += 3) g.vline(tx + i, by + h - 3, 2, hi);
      break;
    case "blazer":
      g.rect(cx - 1, by, 4, h - 5, white).rect(cx - 1, by, 4, 2, r.skinLo);
      g.rect(cx - 3, by, 2, 7, hi).rect(cx + 3, by, 2, 7, hi);
      g.set(cx - 2, by + 8, P.goldHi);
      break;
  }
}

function drawNeckWear2x(
  g: Grid,
  look: Look,
  r: Ramps,
  tx: number,
  tw: number,
  by: number,
  back: boolean,
  side: boolean,
): void {
  const wear = look.wear!;
  const cx = side ? tx + tw - 5 : 19;
  if (wear.includes("scarf")) {
    g.rrect(tx + 1, by, tw - 2, 4, r.accMid, 1);
    g.hline(tx + 2, by, tw - 4, r.accHi);
    g.hline(tx + 2, by + 3, tw - 4, r.accLo);
    if (!back) {
      g.rect(cx + 2, by + 4, 3, 6, r.accMid);
      g.vline(cx + 2, by + 4, 5, r.accHi);
      g.hline(cx + 2, by + 9, 3, P.goldMid);
    }
  }
  if (back) return;
  if (wear.includes("necklace")) {
    g.set(cx - 3, by + 1, P.goldHi)
      .set(cx + 4, by + 1, P.goldHi)
      .rect(cx - 2, by + 2, 6, 1, P.goldMid)
      .rect(cx, by + 3, 2, 2, P.crystalHi);
  }
  if (wear.includes("lanyard")) {
    g.vline(cx - 3, by, 4, r.accMid).vline(cx + 4, by, 4, r.accMid);
    g.hline(cx - 2, by + 4, 6, r.accMid);
    g.rect(cx - 1, by + 5, 4, 4, P.parchHi).rect(cx, by + 6, 2, 2, P.crimsonMid);
  }
  if (wear.includes("pin")) {
    g.rect(cx + 4, by + 3, 3, 3, P.goldMid).set(cx + 5, by + 4, r.accHi);
  }
}

function drawHat(g: Grid, hat: Hat, r: Ramps, hx: number, hy: number, back: boolean, side: boolean): void {
  // Tuck protruding upper hair cleanly beneath the hat brim
  for (let j = Math.max(0, hy - 8); j < hy + 1; j++) {
    for (let i = Math.max(0, hx - 5); i < Math.min(W, hx + 27); i++) g.set(i, j, null);
  }
  switch (hat) {
    case "cap":
      drawFantasyCap(g, r, hx, hy, back, side, false, false);
      break;
    case "beanie":
      g.rrect(hx - 1, hy - 4, 24, 9, r.accMid, 4);
      g.rect(hx + 2, hy - 3, 12, 3, r.accHi);
      g.rrect(hx - 2, hy + 2, 26, 4, r.accLo, 1);
      for (let i = 0; i < 22; i += 4) g.vline(hx + i, hy - 2, 5, r.accLo);
      g.rect(hx + 9, hy - 6, 4, 2, P.linenHi);
      break;
    case "sunhat":
      g.rrect(hx + 1, hy - 5, 20, 8, P.parchMid, 3);
      g.rect(hx + 3, hy - 4, 12, 3, P.parchHi);
      g.hline(hx + 1, hy + 1, 20, r.accMid);
      g.rrect(hx - 6, hy + 2, 34, 4, P.parchMid, 1);
      g.hline(hx - 5, hy + 2, 32, P.parchHi);
      g.hline(hx - 4, hy + 5, 30, P.parchLo);
      break;
    case "fedora":
      // Swashbuckling cavalier felt hat with gilded band & subtle feather
      g.rrect(hx + 1, hy - 5, 20, 7, P.mahogLo, 2);
      g.rect(hx + 3, hy - 4, 12, 2, P.mahogMid);
      g.rect(hx + 1, hy, 20, 2, r.accMid).hline(hx + 2, hy, 14, r.accHi);
      g.rrect(hx - 5, hy + 2, 32, 3, P.mahogDk, 1);
      g.hline(hx - 4, hy + 2, 30, P.mahogMid);
      g.line(hx + 19, hy, hx + 23, hy - 4, P.goldHi);
      break;
    case "beret":
      g.ellipse(hx + 10, hy, 13, 4.5, r.accMid);
      g.ellipse(hx + 8, hy - 1.5, 8, 2.2, r.accHi);
      g.hline(hx - 1, hy + 3, 24, r.accLo);
      g.rect(hx + 11, hy - 5, 2, 2, r.accLo);
      break;
  }
}

function drawHeadWear(g: Grid, look: Look, r: Ramps, hx: number, hy: number, back: boolean, side: boolean): void {
  const wear = look.wear!;
  if (wear.includes("headphones")) {
    g.hline(hx + 2, hy - 3, 18, P.goldMid).hline(hx + 4, hy - 3, 12, P.goldHi);
    g.rect(hx - 3, hy + 6, 3, 7, r.accMid).rect(hx + 22, hy + 6, 3, 7, r.accMid);
  }
  if (back) return;
  if (wear.includes("earrings")) {
    g.rect(hx - 1, hy + 12, 2, 2, P.goldHi);
    if (!side) g.rect(hx + 21, hy + 12, 2, 2, P.goldHi);
  }
  if (wear.includes("bow")) {
    const bx = side ? hx + 12 : hx + 15;
    g.rrect(bx, hy - 3, 4, 4, r.accMid, 1);
    g.rrect(bx + 5, hy - 3, 4, 4, r.accMid, 1);
    g.rect(bx + 3, hy - 2, 3, 3, r.accLo).set(bx + 4, hy - 2, P.goldHi);
  }
  if (wear.includes("flower")) {
    // Glowing moonblossom tucked behind ear
    g.rect(hx - 2, hy + 3, 5, 3, P.blossomMid);
    g.rect(hx - 1, hy + 2, 3, 5, P.blossomMid);
    g.set(hx - 1, hy + 3, P.blossomHi);
    g.set(hx, hy + 4, P.goldHi);
  }
}

// ------------------------------------------------------------------ horizontal nap pose (2×)

function buildNapFigure(g: Grid, spec: CharSpec, r: Ramps): void {
  const { look, short } = spec;
  const baseY = 34; // lies cleanly across rows 32..53 (aligned with silk floor cushions!)

  // 1. Breeches & relaxed leather boots on the right (x = 27..37, y = 37..49)
  const legX = short ? 25 : 27;
  g.rrect(legX, baseY + 4, 8, 11, r.pantsMid, 2);
  g.hline(legX + 1, baseY + 4, 6, r.pantsHi);
  g.hline(legX + 1, baseY + 14, 6, r.pantsLo);
  // Cuffed boots resting relaxed at far right
  g.rect(legX + 6, baseY + 4, 2, 5, P.oakMid).set(legX + 6, baseY + 4, P.oakHi);
  g.rect(legX + 8, baseY + 4, 3, 5, P.mahogMid).vline(legX + 10, baseY + 4, 5, P.mahogDk);
  g.rect(legX + 5, baseY + 10, 2, 5, P.oakLo);
  g.rect(legX + 7, baseY + 10, 4, 5, P.mahogLo).vline(legX + 10, baseY + 10, 5, P.mahogDk);

  // 2. Adventurer tunic torso lying horizontally in center (x = 16..28, y = 36..49)
  const torsoW = short ? 10 : 12;
  g.rrect(16, baseY + 2, torsoW, 13, r.tunicMid, 2);
  g.hline(17, baseY + 2, torsoW - 2, r.tunicHi);
  g.hline(17, baseY + 14, torsoW - 2, r.tunicLo);
  // Linen collar at neck
  g.rect(16, baseY + 5, 2, 7, P.linenHi);
  // Leather belt & gold buckle vertically across waist
  g.rect(16 + torsoW - 3, baseY + 2, 2, 13, P.oakDk);
  g.rect(16 + torsoW - 4, baseY + 7, 3, 4, P.goldMid).set(16 + torsoW - 3, baseY + 8, P.goldHi);
  // Folded arm resting cozily along the torso & beneath cheek
  g.rrect(14, baseY + 9, 10, 4, r.tunicLo, 1);
  g.hline(15, baseY + 9, 8, r.tunicMid);
  g.rect(11, baseY + 10, 4, 3, r.skinMid).set(11, baseY + 10, r.skinHi);

  // 3. Peaceful sleeping head on the left (x = 3..17, y = 33..48)
  g.rrect(3, baseY - 1, 14, 15, r.skinMid, 3);
  g.rect(5, baseY, 8, 3, r.skinHi);
  g.hline(5, baseY + 13, 10, r.skinLo);

  // Hair / cap resting along left & top of head
  if (short) {
    g.rrect(1, baseY - 2, 9, 16, r.accMid, 3);
    g.rect(2, baseY - 1, 3, 11, r.accHi);
    g.rect(8, baseY - 2, 3, 16, P.linenMid).vline(10, baseY - 1, 14, P.goldMid);
    g.line(9, baseY - 2, 5, baseY - 5, P.crimsonHi);
  } else if (look.hairStyle !== "bald") {
    const hCol = look.hairStyle === "buzz" ? mix(look.hair, look.skin, 0.32) : r.hairMid;
    g.rrect(1, baseY - 2, 8, 16, hCol, 3);
    g.rect(3, baseY - 1, 3, 10, r.hairHi);
    g.rect(5, baseY - 2, 9, 4, hCol);
    if (look.hairStyle === "long" || look.hairStyle === "bob") {
      g.rect(1, baseY + 11, 11, 4, r.hairLo);
    }
    if (look.hat || look.hairStyle === "cap" || look.accessory === "beanie") {
      g.rrect(1, baseY - 2, 7, 15, r.accMid, 3);
      g.vline(7, baseY - 1, 13, P.goldMid);
    }
  }

  // Closed peaceful sleeping eyes, warm cheek blush & gentle snooze mouth
  g.vline(11, baseY + 2, 3, OUTLINE);
  g.vline(11, baseY + 8, 3, OUTLINE);
  g.rect(13, baseY + 1, 2, 2, r.blush);
  g.rect(13, baseY + 10, 2, 2, r.blush);
  g.set(14, baseY + 6, "#c46c78");
}
