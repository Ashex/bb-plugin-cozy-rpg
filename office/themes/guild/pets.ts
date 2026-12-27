// Starlight Bazaar: 32-bit (2× pixel density) familiar pets and automaton.
//   - Pippin the Carbuncle-Pup (20×15 logical -> 40×30 grid): golden-cream
//     fantasy fox-corgi with tall expressive ears, glowing emerald forehead
//     carbuncle jewel, crimson merchant kerchief, and fluffy plume tail.
//   - Lyra the Astral Moon-Cat (16×13 logical -> 32×26 grid): sleek twilight-
//     indigo & silver-lavender starlit cat with golden crescent brow mark,
//     gold collar bell, and curled starry tail.
//   - Clockwork Brass-and-Crystal Sweeper Golem (16×9 logical -> 32×18 grid):
//     ornate hammered-brass & cobalt-enamel automaton dome with glowing
//     Phantasy Star cyan crystal eye and twin sweeper bristle brushes.

import type { CatPose, DogPose } from "../../characters.ts";
import { Grid, OUTLINE, P, sprite2x } from "./kit.ts";

// ------------------------------------------------------------------ Pippin the Carbuncle-Pup (40×30)

const FUR = {
  glint: "#fff1be",
  hi: "#f7c46c",
  mid: "#e59c45",
  lo: "#bd722a",
  dk: "#85481d",
  creamHi: "#fffaf0",
  cream: "#f5e6cb",
  creamLo: "#d9c29e",
  earPink: "#f2a0b4",
  earLo: "#cf748c",
} as const;

/** Paint Pippin's glowing emerald carbuncle jewel centered at `(cx, cy)` on the 40×30 grid. */
function carbuncleGem(g: Grid, cx: number, cy: number, bright = false): void {
  g.rect(cx - 1, cy - 2, 3, 5, P.goldLo);
  g.rect(cx - 2, cy - 1, 5, 3, P.goldMid);
  g.rect(cx - 1, cy - 1, 3, 3, P.emeraldMid);
  g.set(cx, cy - 1, P.emeraldHi)
    .set(cx - 1, cy, P.emeraldHi)
    .set(cx, cy, bright ? P.crystalGlint : P.emeraldHi);
  g.set(cx, cy + 1, P.emeraldLo);
}

/** Pippin (20×15 logical -> 40×30 at 2×): golden-cream Carbuncle fox-corgi. */
function pippinSprite(pose: DogPose, facing: "left" | "right", blink: boolean): HTMLCanvasElement {
  return sprite2x(
    `dog-pippin-${pose}-${facing}-${blink ? 1 : 0}`,
    20,
    15,
    (g0, w, h) => {
      const g = new Grid(w, h);
      const eye = OUTLINE;

      if (pose === "loaf") {
        // Curled into a cozy golden-cream fox-corgi donut, chin resting on paws.
        g.ellipse(16, 21, 13, 6.5, FUR.mid);
        g.ellipse(15, 19, 10, 4, FUR.hi);
        g.rect(7, 25, 19, 2, FUR.lo);
        g.rect(10, 26, 14, 1, FUR.dk);
        // Fluffy plume tail wrapped snugly round the left haunch with cream tip.
        g.ellipse(4, 21, 3.5, 4.5, FUR.mid);
        g.ellipse(3, 19, 2.5, 2.5, FUR.creamHi);
        g.set(2, 18, FUR.cream);
        // Crimson merchant kerchief tucked at collar.
        g.rect(20, 21, 5, 4, P.crimsonMid);
        g.rect(20, 21, 4, 1, P.crimsonHi);
        g.rect(21, 24, 3, 1, P.crimsonLo);
        g.set(22, 22, P.goldHi);
        // Head resting low to the right.
        g.rrect(22, 11, 15, 13, FUR.mid, 3);
        g.rect(24, 12, 11, 3, FUR.hi);
        g.rrect(27, 18, 10, 6, FUR.creamHi, 2);
        g.rect(28, 22, 8, 2, FUR.cream);
        // Tall fox-corgi ears folded softly back while sleeping.
        g.rrect(22, 6, 4, 7, FUR.lo, 1);
        g.rect(23, 7, 2, 5, FUR.earPink);
        g.rrect(32, 6, 4, 7, FUR.lo, 1);
        g.rect(33, 7, 2, 5, FUR.earPink);
        // Glowing emerald forehead carbuncle jewel.
        carbuncleGem(g, 29, 13, false);
        // Peaceful closed sleep eyes & little dark nose.
        g.hline(25, 17, 3, eye).hline(32, 17, 3, eye);
        g.rect(35, 19, 2, 2, eye).set(35, 19, P.silverLo);
        // Tucked cream front paws.
        g.rrect(26, 24, 5, 3, FUR.creamHi, 1);
        g.rrect(32, 24, 5, 3, FUR.creamHi, 1);
      } else if (pose === "sit" || pose === "wag0" || pose === "wag1") {
        // Upright front-facing fox-corgi sit; wag0/wag1 swing the fluffy tail & sparkle happily!
        const happy = pose === "wag0" || pose === "wag1";
        const tailShift = pose === "wag1" ? -3 : pose === "wag0" ? 2 : 0;

        // Fluffy plume tail peeking out to the right behind the body.
        g.ellipse(31, 21 + tailShift, 4.5, 3.2, FUR.mid);
        g.ellipse(33, 19 + tailShift, 3, 2.5, FUR.creamHi);
        g.set(34, 18 + tailShift, FUR.cream);
        if (pose === "wag1") g.set(36, 15, P.goldHi); // tiny happy wag motion spark

        // Sitting torso + fluffy cream chest ruff.
        g.rrect(12, 17, 16, 11, FUR.mid, 3);
        g.rect(13, 18, 4, 8, FUR.hi);
        g.rect(24, 19, 3, 8, FUR.lo);
        g.ellipse(20, 22, 5.5, 5, FUR.creamHi);
        g.rect(16, 25, 8, 2, FUR.cream);

        // Tall expressive fox-corgi ears.
        g.rect(9, 2, 6, 9, FUR.mid).rect(10, 1, 4, 2, FUR.lo);
        g.rect(11, 4, 3, 6, FUR.earPink).set(11, 4, FUR.earLo);
        g.rect(25, 2, 6, 9, FUR.mid).rect(26, 1, 4, 2, FUR.lo);
        g.rect(26, 4, 3, 6, FUR.earPink).set(28, 4, FUR.earLo);

        // Rounded fluffy fox-corgi head.
        g.rrect(10, 6, 20, 13, FUR.mid, 4);
        g.rect(13, 7, 14, 3, FUR.hi);
        g.rect(12, 13, 16, 6, FUR.creamHi);
        g.rect(14, 17, 12, 2, FUR.cream);

        // Glowing emerald forehead carbuncle jewel.
        carbuncleGem(g, 20, 9, happy);

        // Expressive eyes.
        if (blink) {
          g.hline(14, 13, 3, eye).hline(23, 13, 3, eye);
        } else if (happy) {
          // Joyful arched smile eyes.
          g.set(14, 13, eye).set(15, 12, eye).set(16, 13, eye);
          g.set(23, 13, eye).set(24, 12, eye).set(25, 13, eye);
        } else {
          g.rect(14, 12, 3, 3, eye).set(14, 12, "#ffffff");
          g.rect(23, 12, 3, 3, eye).set(23, 12, "#ffffff");
        }
        // Nose & smile.
        g.rect(19, 14, 2, 2, eye);
        g.set(18, 16, FUR.dk).set(21, 16, FUR.dk);
        if (happy) g.rect(19, 16, 2, 2, P.potionRubyHi); // cheerful happy tongue!

        // Crimson merchant kerchief knotted neatly across the chest.
        g.rect(13, 18, 14, 2, P.crimsonMid);
        g.rect(14, 18, 12, 1, P.crimsonHi);
        g.rect(15, 20, 10, 2, P.crimsonMid);
        g.rect(17, 22, 6, 2, P.crimsonLo);
        g.rect(19, 24, 2, 1, P.crimsonDk);
        g.rect(19, 19, 2, 2, P.goldHi); // brass clasp!

        // Front paws sitting neatly.
        g.rrect(13, 25, 4, 4, FUR.creamHi, 1);
        g.rrect(23, 25, 4, 4, FUR.creamHi, 1);
        g.hline(14, 28, 2, FUR.creamLo).hline(24, 28, 2, FUR.creamLo);
      } else {
        // Trotting in side profile (walk0 / walk1).
        const step = pose === "walk1" ? 2 : -1;
        const bob = pose === "walk1" ? -1 : 0;

        // Lush arched fox plume tail trailing behind.
        g.ellipse(5, 11 + bob, 4, 3.2, FUR.mid);
        g.ellipse(3, 9 + bob, 2.8, 2.4, FUR.creamHi);
        g.rect(7, 13 + bob, 4, 3, FUR.lo);

        // Elongated corgi-fox body.
        g.rrect(7, 12 + bob, 22, 10, FUR.mid, 3);
        g.rect(9, 12 + bob, 16, 3, FUR.hi);
        g.rect(10, 19 + bob, 16, 3, FUR.creamHi);
        g.rect(12, 21 + bob, 12, 1, FUR.cream);

        // Crimson merchant kerchief fluttering at neck.
        g.rect(22, 15 + bob, 6, 4, P.crimsonMid);
        g.rect(22, 15 + bob, 5, 1, P.crimsonHi);
        g.rect(20, 17 + bob, 3, 2, P.crimsonLo);
        g.set(25, 16 + bob, P.goldHi);

        // Tall perked ears + fox-corgi head.
        g.rect(24, 2 + bob, 4, 7, FUR.lo);
        g.rect(25, 3 + bob, 2, 5, FUR.earPink);
        g.rect(30, 2 + bob, 4, 7, FUR.mid);
        g.rect(31, 3 + bob, 2, 5, FUR.earPink);

        g.rrect(23, 6 + bob, 14, 11, FUR.mid, 3);
        g.rect(25, 7 + bob, 9, 2, FUR.hi);
        g.rrect(30, 11 + bob, 8, 6, FUR.creamHi, 2);
        g.rect(31, 15 + bob, 6, 2, FUR.cream);

        // Emerald forehead carbuncle jewel gleaming on brow.
        carbuncleGem(g, 31, 8 + bob, false);

        // Profile eye & snout nose.
        if (blink) g.hline(31, 11 + bob, 3, eye);
        else g.rect(32, 10 + bob, 2, 3, eye).set(32, 10 + bob, "#ffffff");
        g.rect(37, 12 + bob, 2, 2, eye);

        // Four animated legs with cream-tipped paws.
        const drawLeg = (lx: number, backLeg: boolean) => {
          g.rect(lx, 21, 3, 6, backLeg ? FUR.lo : FUR.mid);
          g.rect(lx, 26, 3, 2, backLeg ? FUR.cream : FUR.creamHi);
        };
        drawLeg(9 + step, true);
        drawLeg(14 - step, false);
        drawLeg(22 + step, true);
        drawLeg(27 - step, false);
      }

      g.outline(OUTLINE);
      g0.stamp(facing === "left" ? g.flipped() : g, 0, 0);
    },
    false,
  );
}

// ------------------------------------------------------------------ Lyra the Astral Moon-Cat (32×26)

const CAT = {
  hi: "#61549e",
  mid: "#3a316e",
  lo: "#241d4d",
  dk: "#181336",
  silverHi: "#f5f2ff",
  silver: "#d4cdfa",
  silverLo: "#a49ad4",
  earIn: "#9d7ee0",
  collar: P.magentaMid,
  collarHi: P.magentaHi,
  eye: P.goldHi,
  eyeGlow: P.crystalHi,
} as const;

/** Paint Lyra's tiny golden-silver crescent brow mark centered at `(cx, cy)`. */
function crescentBrow(g: Grid, cx: number, cy: number): void {
  g.set(cx - 1, cy - 1, P.goldHi).set(cx, cy - 1, CAT.silverHi);
  g.set(cx - 1, cy, P.goldHi)
    .set(cx - 1, cy + 1, P.goldMid)
    .set(cx, cy + 1, P.goldHi);
}

/** Lyra (16×13 logical -> 32×26 at 2×): sleek twilight-indigo & silver-lavender starlit cat. */
function lyraSprite(pose: CatPose, facing: "left" | "right", blink: boolean): HTMLCanvasElement {
  return sprite2x(
    `cat-lyra-${pose}-${facing}-${blink ? 1 : 0}`,
    16,
    13,
    (g0, w, h) => {
      const g = new Grid(w, h);

      if (pose === "loaf" || pose === "ride") {
        // Sleek curled starlit loaf (or proud sphinx-perch when riding the Sweeper Golem).
        g.rrect(4, 12, 22, 10, CAT.mid, 4);
        g.rect(6, 13, 16, 3, CAT.hi);
        g.rect(6, 20, 18, 2, CAT.lo);
        // Starlit silver flecks along the back.
        g.set(9, 15, CAT.silverHi).set(14, 14, P.crystalHi).set(12, 18, CAT.silver);
        // Starry curled tail hugging the left haunch.
        g.rect(1, 18, 5, 3, CAT.lo);
        g.rect(1, 15, 3, 4, CAT.mid);
        g.set(2, 15, CAT.silverHi).set(1, 14, P.crystalGlint);
        // Head perched neatly on the right.
        g.rrect(17, 6, 13, 11, CAT.mid, 3);
        g.rect(19, 7, 9, 2, CAT.hi);
        // Pointed astral ears.
        g.rect(18, 3, 3, 4, CAT.mid).set(19, 4, CAT.earIn);
        g.rect(26, 3, 3, 4, CAT.mid).set(27, 4, CAT.earIn);
        // Crescent brow mark.
        crescentBrow(g, 24, 8);
        // Eyes: relaxed half-shut while loafing/blinking, serene glowing slit while riding.
        if (blink || pose === "loaf") {
          g.hline(20, 11, 3, OUTLINE).hline(26, 11, 2, OUTLINE);
          g.set(21, 12, CAT.silverLo).set(26, 12, CAT.silverLo);
        } else {
          g.rect(20, 10, 3, 2, CAT.eye).set(21, 10, OUTLINE);
          g.rect(26, 10, 2, 2, CAT.eye).set(27, 10, OUTLINE);
        }
        // Plum-magenta collar & gleaming gold bell.
        g.rect(18, 16, 11, 2, CAT.collar);
        g.rect(22, 17, 3, 3, P.goldMid);
        g.set(23, 17, P.goldHi).set(23, 19, P.goldLo);
        // Silver-lavender tucked paws.
        g.rect(21, 21, 5, 2, CAT.silverHi).rect(22, 22, 3, 1, CAT.silver);
      } else if (pose === "sit" || pose === "groom") {
        // Poised upright sitting silhouette facing viewer.
        g.rrect(9, 13, 14, 11, CAT.mid, 3);
        g.rect(10, 14, 4, 8, CAT.hi);
        g.rect(19, 15, 3, 8, CAT.lo);
        // Silver-lavender chest tuft & belly.
        g.ellipse(16, 19, 3.5, 4.5, CAT.silverHi);
        g.rect(14, 22, 4, 2, CAT.silver);
        // Starry curled tail wrapping gracefully around the right flank.
        g.rect(22, 20, 6, 3, CAT.mid);
        g.rect(26, 16, 3, 5, CAT.hi);
        g.set(27, 15, CAT.silverHi).set(27, 14, P.crystalGlint).set(24, 21, P.crystalHi);
        // Sleek feline head.
        g.rrect(10, 3, 13, 11, CAT.mid, 3);
        g.rect(12, 4, 9, 2, CAT.hi);
        // Pointed ears.
        g.rect(10, 0, 3, 4, CAT.mid).set(11, 1, CAT.earIn).set(11, 2, CAT.silver);
        g.rect(20, 0, 3, 4, CAT.mid).set(21, 1, CAT.earIn).set(21, 2, CAT.silver);
        // Crescent moon brow mark.
        crescentBrow(g, 17, 5);
        // Luminous eyes.
        if (blink || pose === "groom") {
          g.hline(12, 8, 3, OUTLINE).hline(18, 8, 3, OUTLINE);
        } else {
          g.rect(12, 7, 3, 3, CAT.eye).rect(13, 7, 1, 3, OUTLINE).set(12, 7, "#ffffff");
          g.rect(18, 7, 3, 3, CAT.eye).rect(19, 7, 1, 3, OUTLINE).set(18, 7, "#ffffff");
        }
        // Delicate nose & mouth.
        g.rect(16, 10, 2, 1, P.blossomMid);
        // Collar & gleaming gold bell.
        g.rect(11, 14, 11, 2, CAT.collar);
        g.rect(12, 14, 9, 1, CAT.collarHi);
        g.rect(15, 15, 3, 3, P.goldMid);
        g.set(16, 15, P.goldHi).set(16, 17, P.goldLo);
        // Silver-tipped paws (one raised to cheek when grooming!).
        g.rect(11, 22, 4, 3, CAT.silverHi).rect(18, 22, 4, 3, CAT.silverHi);
        if (pose === "groom") {
          g.rrect(11, 11, 4, 4, CAT.silverHi, 1);
          g.set(12, 12, CAT.silver);
        }
      } else {
        // Graceful prowl in profile (walk0 / walk1).
        const step = pose === "walk1" ? 2 : -1;
        const bob = pose === "walk1" ? -1 : 0;

        // S-curved arched starry tail held proudly aloft.
        g.rect(2, 5 + bob, 3, 8, CAT.mid);
        g.rect(3, 3 + bob, 3, 3, CAT.hi);
        g.rect(4, 11 + bob, 3, 3, CAT.lo);
        g.set(4, 3 + bob, CAT.silverHi)
          .set(3, 2 + bob, P.crystalGlint)
          .set(3, 8 + bob, P.crystalHi);

        // Lithe feline body.
        g.rrect(6, 11 + bob, 18, 8, CAT.mid, 3);
        g.rect(8, 11 + bob, 13, 2, CAT.hi);
        g.rect(9, 17 + bob, 12, 2, CAT.lo);
        g.set(11, 13 + bob, CAT.silverHi).set(16, 14 + bob, P.crystalHi);

        // Head & pointed ears.
        g.rrect(19, 4 + bob, 11, 10, CAT.mid, 3);
        g.rect(21, 5 + bob, 7, 2, CAT.hi);
        g.rect(20, 1 + bob, 3, 4, CAT.mid).set(21, 2 + bob, CAT.earIn);
        g.rect(26, 1 + bob, 3, 4, CAT.mid).set(27, 2 + bob, CAT.earIn);

        // Crescent brow mark & luminous profile eye.
        crescentBrow(g, 25, 6 + bob);
        if (blink) g.hline(25, 9 + bob, 3, OUTLINE);
        else
          g.rect(26, 8 + bob, 2, 3, CAT.eye)
            .set(27, 8 + bob, OUTLINE)
            .set(26, 8 + bob, "#ffffff");
        g.set(29, 10 + bob, P.blossomMid);

        // Collar & gold bell.
        g.rect(20, 13 + bob, 7, 2, CAT.collar);
        g.rect(23, 14 + bob, 3, 3, P.goldMid).set(24, 14 + bob, P.goldHi);

        // Slender stepping legs with silver socks.
        const drawLeg = (lx: number, far: boolean) => {
          g.rect(lx, 18, 2, 5, far ? CAT.lo : CAT.mid);
          g.rect(lx, 22, 2, 2, far ? CAT.silver : CAT.silverHi);
        };
        drawLeg(8 + step, true);
        drawLeg(12 - step, false);
        drawLeg(18 + step, true);
        drawLeg(21 - step, false);
      }

      g.outline(OUTLINE);
      g0.stamp(facing === "left" ? g.flipped() : g, 0, 0);
    },
    false,
  );
}

/** Starlight Bazaar familiar pets: Pippin the Carbuncle-Pup and Lyra the Astral Moon-Cat. */
export function guildPet(kind: "dog" | "cat", pose: DogPose | CatPose, facing: "left" | "right", blink: boolean): HTMLCanvasElement | null {
  return kind === "dog" ? pippinSprite(pose as DogPose, facing, blink) : lyraSprite(pose as CatPose, facing, blink);
}

// ------------------------------------------------------------------ Clockwork Sweeper Golem (32×18)

/**
 * Clockwork Brass-and-Crystal Sweeper Golem (16×9 logical -> 32×18 at 2×):
 * hammered-brass flange, cobalt-enamel dome, glowing cyan Phantasy Star
 * crystal eye, and twin flared golden-bristle sweeper brushes.
 */
export function guildRoomba(): HTMLCanvasElement | null {
  return sprite2x("roomba-golem", 16, 9, (g) => {
    // Undercarriage & recessed wheel shadowplate.
    g.ellipse(15.5, 13.5, 12.5, 3, P.magitekDk);
    g.rect(7, 14, 18, 2, P.magitekLo);

    // Hammered-brass base ring with rivets.
    g.ellipse(15.5, 11, 13.5, 5, P.goldLo);
    g.ellipse(15.5, 10, 13, 4.5, P.goldMid);
    g.hline(6, 12, 20, P.goldDk);
    for (const rx of [6, 11, 20, 25]) g.set(rx, 11, P.goldHi);

    // Domed royal cobalt-enamel carapace.
    g.ellipse(15.5, 7.5, 10.5, 5.2, P.sapphireLo);
    g.ellipse(15.5, 6.5, 9.5, 4.2, P.sapphireMid);
    g.ellipse(14.5, 5, 6.5, 2.2, P.sapphireHi);

    // Engraved gold Phantasy Star diamond crest on crown.
    g.rect(14, 3, 4, 1, P.goldHi);
    g.rect(13, 4, 6, 1, P.goldMid);
    g.rect(15, 2, 2, 4, P.goldHi);
    g.set(15, 4, P.crystalGlint);

    // Glowing cyan crystal optic eye nestled in a front brass bezel.
    g.rect(12, 8, 8, 4, P.goldDk);
    g.rect(13, 8, 6, 3, P.goldHi);
    g.rect(14, 9, 4, 2, P.crystalMid);
    g.rect(14, 9, 3, 1, P.crystalHi);
    g.set(15, 9, P.crystalGlint);

    // Twin flared golden-bristle sweeper brushes at left & right front corners.
    // Left brush hub & bristles
    g.rect(2, 11, 3, 3, P.goldMid).set(3, 11, P.goldHi);
    g.rect(0, 13, 5, 2, P.oakHi);
    g.set(0, 15, P.parchMid).set(2, 15, P.parchHi).set(4, 15, P.oakMid);
    g.set(1, 12, P.parchHi);
    // Right brush hub & bristles
    g.rect(27, 11, 3, 3, P.goldMid).set(28, 11, P.goldHi);
    g.rect(27, 13, 5, 2, P.oakHi);
    g.set(27, 15, P.oakMid).set(29, 15, P.parchHi).set(31, 15, P.parchMid);
    g.set(30, 12, P.parchHi);
  });
}
