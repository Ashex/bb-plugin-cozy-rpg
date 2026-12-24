// Starlight Bazaar: fantasy adventurer styling for built-in fallback figures
// (used in generic mode or overflow threads without rpg.actor sheets) and for
// the bazaar's visitors (Guildmaster, Town Watch knight, Bazaar Steward,
// Magitek Artificer, and Airship Courier). Every overlay is painted at 2×
// (32-bit) pixel density via `hiRes` and aligned strictly to the centered
// 40×56 proportions of `guildFigure` (head x=9..30 y=5..23, torso x=12..27
// y=25..39, waist y=35..36, feet y=52..53).

import { wearsAtNeck, type CharPose, type Look } from "../../characters.ts";
import type { Facing } from "../../layout.ts";
import type { VisitorKind } from "../../theme.ts";
import { hash, mix, shade } from "../../themekit.ts";
import { hiRes, OUTLINE, P } from "./kit.ts";
import { NOOK_PREFIX } from "./plan.ts";

type Ctx = CanvasRenderingContext2D;

/** Rich Phantasy Star × Final Fantasy jewel-toned adventurer tunics. */
const TUNICS = [
  "#c4354c", // crimson
  "#2f63c7", // cobalt
  "#259668", // emerald
  "#7340b5", // plum
  "#c98b30", // ochre
  "#248291", // teal
  "#8a2949", // burgundy
  "#5a628c", // slate-gold
] as const;

/** Leather breeches and deep indigo travelling boots. */
const LEATHER = [
  "#593728", // saddle leather
  "#2d3057", // astral indigo
  "#4a252e", // mahogany hide
  "#342b4a", // dusk plum
  "#6b432b", // russet leather
  "#233357", // royal navy
] as const;

/** Trim & clasp accents harmonizing with jewel tunics. */
const ACCENTS = [
  P.goldMid,
  P.crystalMid,
  P.silverHi,
  P.crimsonHi,
  P.emeraldHi,
  P.arcaneHi,
] as const;

/**
 * Dress a built-in fallback adventurer in rich jewel-toned tunics, leather or
 * indigo breeches, and fantasy hood/circlet styling while keeping their skin
 * and hair recognizable.
 */
export function guildLook(look: Look, threadId: string): Look {
  const h = hash(`guild-${threadId}`);
  const tunic = TUNICS[h % TUNICS.length]!;
  const shirt = mix(look.shirt, tunic, 0.65);
  const pants = LEATHER[(h >>> 3) % LEATHER.length]!;
  // Replace modern headphones with an adventurer's hood (beanie) or bare brow (circlet in guildDress).
  const accessory = look.accessory === "headphones" ? ((h >>> 6) % 2 === 0 ? "beanie" : "none") : look.accessory;
  const accent = mix(look.accent, ACCENTS[(h >>> 9) % ACCENTS.length]!, 0.65);
  return {
    ...look,
    shirt,
    pants,
    accessory,
    accent,
    key: `${look.key}|guild|${shirt}|${pants}|${accessory}|${accent}`,
  };
}

/**
 * Dress the Guildmaster and bazaar visitors. The Guildmaster keeps whatever
 * skin, hair, top, hat, and wear the user chose in settings.
 */
export function guildNpc(kind: VisitorKind, classic: Look): Look {
  switch (kind) {
    case "boss":
      // Royal indigo-and-gold Guildmaster robe (user settings override skin/hair/hat/ownShirt).
      return {
        ...classic,
        shirt: "#3e2b7a",
        pants: "#231945",
        accent: P.goldMid,
        key: `${classic.key}|guild|boss`,
      };
    case "guard":
      // Silver-mail & royal sapphire tabard Town Watch knight.
      return {
        ...classic,
        shirt: P.silverMid,
        pants: P.magitekMid,
        hairStyle: "cap",
        accessory: "none",
        accent: P.sapphireMid,
        key: `${classic.key}|guild|guard`,
      };
    case "janitor":
      // Warm ochre-and-linen Bazaar Steward.
      return {
        ...classic,
        shirt: P.oakMid,
        pants: P.oakDk,
        hairStyle: "crop",
        accessory: "none",
        accent: P.linenMid,
        key: `${classic.key}|guild|janitor`,
      };
    case "technician":
      // Emerald-and-copper Magitek Artificer / Rune Tinkerer.
      return {
        ...classic,
        shirt: P.emeraldLo,
        pants: P.magitekLo,
        hairStyle: "crop",
        accessory: "glasses",
        accent: P.copperMid,
        key: `${classic.key}|guild|technician`,
      };
    case "delivery":
      // Crimson-and-gold Airship / Guild Courier.
      return {
        ...classic,
        shirt: P.crimsonMid,
        pants: P.mahogLo,
        hairStyle: "cap",
        accessory: "none",
        accent: P.goldMid,
        key: `${classic.key}|guild|delivery`,
      };
  }
}

// ------------------------------------------------------------------ 2× crisp drawing helpers

type Px2 = (col: number, row: number, w: number, h: number, color: string) => void;

/**
 * Paint at 2× pixel coordinates inside the 20×28 logical character box
 * (40×56 sub-pixels, exact mirror axis 19.5), automatically mirrored when facing left.
 */
function paint2x(ctx: Ctx, x: number, y: number, facing: Facing, draw: (px: Px2) => void): void {
  const flip = facing === "left";
  const ox = Math.round(x * 2);
  const oy = Math.round(y * 2);
  hiRes(ctx, (c) => {
    const px: Px2 = (col, row, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(flip ? ox + 40 - col - w : ox + col, oy + row, w, h);
    };
    draw(px);
  });
}

const WALK = new Set<CharPose>(["walk0", "walk1", "walk2", "walk3"]);
const STANDING = new Set<CharPose>(["stand", "walk0", "walk1", "walk2", "walk3", "cup", "raise", "cheer"]);
const COVERED = new Set<CharPose>(["read", "present", "present-plan"]);

/** Vertical bob in native pixels matching `guildFigure` (-2 sub-px on walk1/walk3/cheer). */
const bobOf = (pose: CharPose) => (pose === "walk1" || pose === "walk3" || pose === "cheer" ? -1 : 0);

/**
 * Enchanted floating parchment & glowing spell-rune for adventurers squeezed
 * into a bazaar plaza bench or courtyard stool (`a.spot?.startsWith(NOOK_PREFIX)`).
 */
function drawNookSpellScroll(ctx: Ctx, x: number, y: number, seed: number, t: number): void {
  const runeBob = Math.round(Math.sin(t * 2.3 + seed) * 1.4 + Math.sin(t * 5.1 + seed * 1.7) * 0.5);
  const pulse = 0.55 + 0.25 * Math.sin(t * 3.1 + seed) + 0.2 * Math.sin(t * 6.9 + seed * 0.7);
  const isViolet = seed % 2 === 1;
  const runeHi = isViolet ? P.arcaneHi : P.crystalHi;
  const runeMid = isViolet ? P.arcaneMid : P.crystalMid;
  const runeGlint = isViolet ? P.arcaneGlint : P.crystalGlint;

  paint2x(ctx, x, y, "front", (px) => {
    // Unrolled parchment resting cleanly across lap (centered on 40×56: x=9..30, y=31..42).
    px(9, 31, 22, 12, OUTLINE);
    px(10, 32, 20, 10, P.parchMid);
    px(10, 32, 20, 2, P.parchHi);
    px(10, 40, 20, 2, P.parchLo);
    // Wooden scroll spindles on left & right ends.
    px(8, 31, 2, 12, P.oakLo);
    px(8, 32, 1, 10, P.oakHi);
    px(30, 31, 2, 12, P.oakLo);
    px(30, 32, 1, 10, P.oakHi);
    // Crisp glowing ink lines on the parchment.
    px(13, 34, 6, 1, runeMid);
    px(21, 34, 5, 1, P.oakDk);
    px(13, 37, 11, 1, P.oakDk);
    px(15, 39, 8, 1, runeMid);

    // Levitating 4-point Phantasy Star spell-rune centered above the scroll (x=19..20).
    const ry = 23 + runeBob;
    px(19, ry - 2, 2, 6, runeMid);
    px(17, ry, 6, 2, runeMid);
    px(19, ry - 1, 2, 4, runeHi);
    px(18, ry, 4, 2, runeHi);
    px(19, ry, 2, 2, runeGlint);
    // Orbiting mini sparkle pixels.
    const sparkOff = Math.round(Math.sin(t * 3.8 + seed) * 4);
    px(19 + sparkOff, ry - 4, 1, 1, runeGlint);
    px(20 - sparkOff, ry + 5, 1, 1, P.goldHi);
  });

  // Soft astral illumination on the adventurer's face (centered on x+5..15, y+6..11).
  ctx.fillStyle = isViolet
    ? `rgba(180,126,255,${(0.14 * pulse).toFixed(3)})`
    : `rgba(120,240,255,${(0.15 * pulse).toFixed(3)})`;
  ctx.fillRect(x + 5, y + 6, 10, 5);
}

/**
 * Crisp 2× fantasy details layered cleanly onto `guildFigure` adventurers:
 * shoulder pauldron gleam & cloak drape, burnished cloak clasp, enchanted
 * brow circlet, animated hip lantern charm, subtle frothy tankard glint in
 * `cup` pose, and floating spell-rune scroll at squeeze-in bazaar nooks.
 */
export function guildDress(
  ctx: Ctx,
  a: { x: number; y: number; facing: Facing; pose: CharPose; seed: number; seated: boolean; look: Look; spot?: string | null; id?: string },
  t: number,
): void {
  const { facing, pose, seed, look } = a;
  if (pose === "nap" || pose === "slump") return;

  // Squeeze-in bazaar nook: floating parchment scroll & glowing arcane spell-rune.
  if (a.spot?.startsWith(NOOK_PREFIX) && facing === "front" && (pose === "type0" || pose === "type1" || pose === "sit-back")) {
    drawNookSpellScroll(ctx, a.x, a.y, seed, t);
    return;
  }

  const back = facing === "back";
  const side = facing === "left" || facing === "right";
  const covered = COVERED.has(pose) && !back;
  const standing = !a.seated && STANDING.has(pose);
  const neck = wearsAtNeck(look);
  const role = seed % 4;
  const dy = bobOf(pose);
  const buckleHi = role === 1 ? P.silverHi : P.goldHi;
  const cloakTone = shade(look.shirt, -0.22);
  const cloakHi = shade(look.shirt, 0.14);

  paint2x(ctx, a.x, a.y + dy, facing, (px) => {
    if (!covered) {
      // 1. Gleaming buckle highlight reinforcing `guildFigure`'s waist belt (y=35..36).
      if (!back) {
        const bx = side ? 22 : 19;
        px(bx, 35, 2, 1, buckleHi);
      }

      // 2. Shoulder cloak mantle, metallic pauldrons & burnished clasp (bodyTop = 25, tx = 12..27).
      if (back) {
        // Flowing adventurer cloak drape across back shoulders.
        px(11, 25, 18, 3, cloakTone);
        px(12, 25, 16, 1, cloakHi);
        px(12, 28, 16, 7, cloakTone);
        px(13, 35, 14, 2, P.goldLo);
      } else if (!side) {
        if (role <= 1) {
          const metal = role === 0 ? P.silverMid : P.goldMid;
          const shine = role === 0 ? P.silverHi : P.goldHi;
          px(9, 25, 5, 3, metal);
          px(10, 25, 3, 1, shine);
          px(26, 25, 5, 3, metal);
          px(27, 25, 3, 1, shine);
        } else {
          px(10, 25, 3, 3, cloakTone);
          px(27, 25, 3, 3, cloakTone);
        }
        // Ornate cloak clasp below the linen V-collar when neck is free.
        if (!neck) {
          px(18, 27, 4, 2, P.goldLo);
          px(19, 27, 2, 2, role === 2 ? P.crystalHi : P.goldHi);
        }
      } else {
        // Profile shoulder pauldron gleam centered over profile shoulder (x=16..21, y=25..28).
        const metal = role === 0 ? P.silverMid : P.goldMid;
        const shine = role === 0 ? P.silverHi : P.goldHi;
        px(16, 25, 6, 3, metal);
        px(17, 25, 4, 1, shine);
      }
    }

    // 3. Enchanted brow circlet (aligned cleanly to `guildFigure` forehead y=10, x=12..27).
    if (
      !back &&
      !side &&
      !look.hat &&
      look.accessory !== "beanie" &&
      look.hairStyle !== "cap" &&
      seed % 5 === 0
    ) {
      const headDy = pose === "mope" ? 2 : 0;
      px(12, 10 + headDy, 16, 1, P.goldMid);
      px(19, 9 + headDy, 2, 2, P.crystalHi);
      px(19, 9 + headDy, 1, 1, P.crystalGlint);
    }

    // 4. Tiny glowing hip lantern charm hanging cleanly beside waist (y=36..41).
    if (standing && seed % 4 === 1 && !side) {
      const lx = back ? 29 : 7;
      const glowPulse = Math.sin(t * 4.2 + seed) > 0;
      px(lx, 36, 4, 5, OUTLINE);
      px(lx + 1, 37, 2, 3, glowPulse ? P.emberHi : P.emberMid);
      px(lx + 1, 37, 1, 1, P.emberGlint);
      px(lx + 1, 36, 2, 1, P.goldMid);
    }

    // 5. Subtle rising warm steam shimmer above `guildFigure`'s brass-banded tavern tankard.
    if (pose === "cup") {
      const cx = back ? 7 : 27;
      const drift = Math.round(Math.sin(t * 4.4 + seed));
      px(cx + drift, 23, 2, 1, P.linenHi);
      px(cx + 1 - drift, 21, 1, 1, P.goldHi);
    }
  });
}

// ------------------------------------------------------------------ Guildmaster & visitors

/**
 * Crisp 2× fantasy details for the Guildmaster and bazaar visitors, aligned
 * directly to `guildFigure`'s 40×56 anatomy:
 * - `guard`: silver helm crest & sapphire plume, sapphire guild tabard, gleaming halberd
 * - `technician`: brass artificer goggles & glowing aether crystal wrench
 * - `delivery`: strapped leather courier satchel & ruby potion provision parcel
 * - `janitor`: warm linen steward apron & brass key-ring
 * - `boss`: gilded Guildmaster shoulder mantle respecting all user settings
 */
export function guildDressVisitor(
  ctx: Ctx,
  v: { x: number; y: number; facing: Facing; pose: CharPose; kind: VisitorKind; look?: Look },
  t: number,
): void {
  const { facing, pose, kind } = v;
  const back = facing === "back";
  const side = facing === "left" || facing === "right";
  const dy = bobOf(pose);

  paint2x(ctx, v.x, v.y + dy, facing, (px) => {
    switch (kind) {
      case "guard": {
        // Silver helm crest + royal sapphire plume atop `guildFigure`'s steel basinet (y=0..5).
        px(17, 0, 6, 4, OUTLINE);
        px(18, 1, 4, 3, P.sapphireHi);
        px(19, 0, 3, 1, P.sapphireMid);
        if (!back) {
          const vx = side ? 17 : 14;
          px(vx, 8, 12, 2, P.silverHi);
          px(vx + 5, 8, 2, 5, P.goldHi); // visor nose-guard gleam
        }
        // Royal sapphire tabard over silver mail (aligned to tx=12..27, bodyTop=25, belt=35..36).
        if (side) {
          px(16, 26, 8, 12, P.sapphireMid);
          px(17, 26, 2, 12, P.sapphireHi);
          px(15, 35, 10, 2, P.goldMid);
        } else {
          px(15, 26, 10, 12, P.sapphireMid);
          px(16, 26, 2, 11, P.sapphireHi);
          px(19, 28, 2, 6, P.goldHi); // guild emblem cross
          px(17, 30, 6, 2, P.goldHi);
          px(12, 35, 16, 2, P.oakDk);
          px(18, 35, 4, 2, P.goldMid);
        }
        // Gleaming steel halberd upright along right flank (x=31 front/back, x=29 side).
        const hx = side ? 29 : 31;
        const glint = Math.sin(t * 3.4) > 0.65;
        px(hx, 9, 2, 37, P.oakLo);
        px(hx, 9, 1, 37, P.oakHi);
        // Steel axe-blade & spear point
        px(hx - 1, 2, 4, 8, OUTLINE);
        px(hx, 3, 2, 6, P.silverMid);
        px(hx, 3, 1, 4, glint ? "#ffffff" : P.silverHi);
        px(hx + 2, 5, 4, 5, OUTLINE);
        px(hx + 2, 6, 3, 3, P.silverHi);
        if (glint) px(hx + 3, 6, 2, 1, "#ffffff");
        break;
      }

      case "technician": {
        // Brass artificer goggles aligned directly across `guildFigure`'s eyes (y=13..17).
        if (!back) {
          const gx = side ? 15 : 12;
          px(gx, 13, 16, 4, P.copperDk);
          px(gx + 1, 13, 5, 4, P.goldMid);
          px(gx + 2, 14, 3, 2, P.crystalHi);
          px(gx + 2, 14, 1, 1, P.crystalGlint);
          px(gx + 10, 13, 5, 4, P.goldMid);
          px(gx + 11, 14, 3, 2, P.crystalHi);
          px(gx + 11, 14, 1, 1, P.crystalGlint);
        }
        // Copper tool-strap across waist (y=35..36) & glowing aether crystal wrench at right hand.
        px(12, 35, 16, 2, P.copperLo);
        px(18, 35, 4, 2, P.goldHi);
        const wx = side ? 27 : 29;
        const spark = Math.sin(t * 5.2) > 0.2;
        px(wx, 30, 3, 11, P.copperMid);
        px(wx, 30, 1, 11, P.copperHi);
        px(wx - 1, 27, 5, 4, P.goldMid);
        px(wx, 28, 3, 2, spark ? P.crystalGlint : P.crystalHi);
        break;
      }

      case "delivery": {
        // Strapped russet leather courier satchel slung diagonally + ruby potion provision parcel.
        if (back) {
          for (let i = 0; i < 10; i++) px(13 + i, 26 + i, 2, 2, P.oakDk);
          // Wooden courier pack with glowing ruby vial peeking out
          px(12, 25, 16, 13, OUTLINE);
          px(13, 26, 14, 11, P.oakMid);
          px(13, 26, 14, 2, P.oakHi);
          px(18, 26, 4, 11, P.goldMid);
          px(23, 22, 3, 4, P.potionRuby);
          px(24, 22, 1, 2, P.potionRubyHi);
        } else if (side) {
          px(16, 26, 2, 11, P.oakDk);
          // Satchel resting cleanly on the rear hip
          px(6, 32, 10, 10, OUTLINE);
          px(7, 33, 8, 8, P.oakLo);
          px(7, 33, 8, 3, P.oakMid);
          px(10, 35, 2, 2, P.goldHi);
          // Ruby potion top peeking out
          px(9, 30, 3, 3, P.potionRuby);
          px(10, 30, 1, 1, P.potionRubyHi);
        } else {
          // Cross-body strap + hip leather satchel + crimson-ribboned provision parcel
          for (let i = 0; i < 10; i++) px(25 - i, 26 + i, 2, 2, P.oakDk);
          px(5, 33, 9, 10, OUTLINE);
          px(6, 34, 7, 8, P.oakLo);
          px(6, 34, 7, 3, P.oakMid);
          px(8, 36, 3, 2, P.goldHi);
          // Provision parcel held on opposite side
          px(26, 29, 10, 9, OUTLINE);
          px(27, 30, 8, 7, P.parchMid);
          px(27, 30, 8, 2, P.parchHi);
          px(30, 30, 2, 7, P.crimsonMid);
          px(30, 33, 2, 2, P.goldHi);
        }
        break;
      }

      case "janitor": {
        // Warm linen bazaar steward apron & brass key-ring aligned to waist (y=29..43).
        if (back) {
          px(12, 35, 16, 2, P.linenMid);
          px(18, 36, 4, 3, P.linenLo);
        } else {
          const ax = side ? 16 : 13;
          const aw = side ? 9 : 14;
          px(ax, 29, aw, 14, P.linenMid);
          px(ax, 29, aw, 2, P.linenHi);
          px(ax, 41, aw, 2, P.goldMid);
          px(ax + aw - 3, 35, 2, 3, P.goldHi); // brass key-ring
        }
        break;
      }

      case "boss": {
        // Guildmaster shoulder mantle & gilded epaulettes — strictly respects user settings:
        // never draws a hat over look.hat, never covers neckwear, never overrides ownShirt.
        const l = v.look;
        const neckBusy = wearsAtNeck(l);
        const customChest = l?.ownShirt === true || l?.top === "tie" || l?.top === "blazer";
        if (back) {
          // Regal mantle across the back shoulders (safe with every setting).
          px(11, 25, 18, 4, "#2f1e63");
          px(11, 25, 18, 1, P.goldHi);
          px(12, 29, 16, 5, "#3e2b7a");
          px(12, 33, 16, 1, P.goldMid);
        } else if (side) {
          // Single gilded shoulder epaulette + subtle cloak back edge.
          px(16, 25, 6, 3, P.goldMid);
          px(17, 25, 4, 1, P.goldHi);
          if (!customChest) px(11, 28, 3, 9, "#2f1e63");
        } else {
          // Twin gilded Guildmaster shoulder epaulettes (stay strictly on outer shoulders).
          px(9, 25, 5, 3, P.goldMid);
          px(10, 25, 3, 1, P.goldHi);
          px(26, 25, 5, 3, P.goldMid);
          px(27, 25, 3, 1, P.goldHi);
          // Small royal star-clasp only when neck and shirt are both open to theme trim.
          if (!neckBusy && !customChest && !WALK.has(pose)) {
            px(18, 27, 4, 2, P.goldMid);
            px(19, 27, 2, 2, P.crystalHi);
          }
        }
        break;
      }
    }
  });
}
