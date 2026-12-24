// Starlight Bazaar: a 32-bit fantasy marketplace inspired by Phantasy Star IV
// and Final Fantasy VI/IX. Striped craft stalls beneath jewel-toned awnings,
// the sunlit cobblestone square around the Starlight Aether Fountain, an
// apothecary tavern hearth, war-table pavilion, Aether Crystal Vault, and the
// Guildmaster's command pavilion — home of the rpg.actor party.
// See office/themes/README.md for the hooks; the pieces live in ./guild/:
//   kit.ts       32-bit JRPG palette, 2× sprite builder, crystal & bevel helpers
//   plan.ts      the floor plan (stalls, plaza & fountain, tavern, war room, vault, pavilion)
//   backdrop.ts  cobblestones, arcade facade, stall rugs, room floors & wall fixtures
//   props.ts     32-bit furniture, magitek relics, apothecary & fantasy botanicals
//   desks.ts     craft workbenches, carved chairs, scrying mirrors & crystal speakers
//   view.ts      JRPG sky tones, floating citadel & airships, open portal & casements
//   live.ts      fountain, awnings, merchants, pylons, lanterns, fireflies, night glow & koi
//   people.ts    fantasy outfits & 2× visitor gear for built-in figures and the Guildmaster
//   figures.ts   32-bit (40×56 = 2×) fantasy adventurer, squire & merchant figures
//   extras.ts    32-bit (2×) live prop overlays & wax-sealed quest-board decree
//   pets.ts      Pippin the Carbuncle-Pup, Lyra the Astral Moon-Cat & the Sweeper Golem
//   clicks.ts    interactive wishing fountain, crystal resonance & chatting merchants
//   critters.ts  Boco the Chocobo, the Moogles & the Moogle Tent
//   critterSheets.generated.ts  their packed frames (scripts/embed-critters.py)
//   eggs.ts      hidden Easter eggs (friendly Mimic chest, starlight wisp, airship beacon)
//   words.ts     names, word swaps, 16/32-bit Web Audio synth recipes & guided tour
import type { Theme } from "../theme.ts";
import { BACKGROUND } from "./guild/backdrop.ts";
import { CLICK_SOUNDS, clickGuild, guildClickables } from "./guild/clicks.ts";
import { guildChair, guildDesk, guildScreen, guildSpeaker } from "./guild/desks.ts";
import { EGG_SOUNDS, eggClick, eggClickables, eggPose, eggTick } from "./guild/eggs.ts";
import { guildPropExtras, guildWhiteboardPlan } from "./guild/extras.ts";
import { guildFigure } from "./guild/figures.ts";
import { guildDecor, guildFishTank, guildLights, guildOverlay, guildUnderlay, guildWallLights } from "./guild/live.ts";
import { guildDress, guildDressVisitor, guildLook, guildNpc } from "./guild/people.ts";
import { guildPet, guildRoomba } from "./guild/pets.ts";
import { guildLayout } from "./guild/plan.ts";
import { guildPlant, guildProp } from "./guild/props.ts";
import { guildDoorOpen, guildOpenWindow, guildOutside, guildSky } from "./guild/view.ts";
import { guildGuide, WORDS } from "./guild/words.ts";

export const GUILD: Theme = {
  id: "guild",
  name: "Starlight Bazaar",
  blurb: "A 32-bit fantasy marketplace of striped stalls, an aether fountain, tavern hearth, and crystal vault",
  icon: "✨",
  layout: guildLayout,
  minSize: { w: 540, h: 350 },
  resolution: 2,
  background: BACKGROUND,
  prop: guildProp,
  plant: guildPlant,
  desk: guildDesk,
  chair: guildChair,
  screen: guildScreen,
  speaker: guildSpeaker,
  sky: guildSky,
  outside: guildOutside,
  doorOpen: guildDoorOpen,
  openWindow: guildOpenWindow,
  wallLights: guildWallLights,
  underlay: guildUnderlay,
  // live.ts already merges clickDecor/eggDecor, clickOverlay/eggOverlay, and clickLights.
  decor: guildDecor,
  overlay: guildOverlay,
  lighting: {
    tint: "20,14,44",
    darkness: (night, _weather, classic) => Math.min(0.58, night < 0.45 ? classic * 0.85 : classic * 1.05),
    lights: guildLights,
  },
  boardInk: ["#5a221c", "#1e3d8f", "#1c6e54", "#4e277f"],
  screenColors: { bg: "#14102a", code: ["#8cf7ff", "#c88aff", "#fff1a8", "#ff9ce6", "#6ce0a0"] },
  propExtras: guildPropExtras,
  whiteboardPlan: guildWhiteboardPlan,
  figure: guildFigure,
  look: guildLook,
  npc: guildNpc,
  dress: guildDress,
  dressVisitor: guildDressVisitor,
  pet: guildPet,
  roomba: guildRoomba,
  fishTank: guildFishTank,
  // Hidden Easter eggs first so they win where they overlap visible marketplace clickables.
  clickables: (L) => [...eggClickables(L), ...guildClickables(L)],
  click: (id, act) => (id.startsWith("egg-") ? eggClick(id, act) : clickGuild(id, act)),
  tick: eggTick,
  pose: eggPose,
  guide: guildGuide,
  ...WORDS,
  sounds: { ...WORDS.sounds, ...CLICK_SOUNDS, ...EGG_SOUNDS },
};
