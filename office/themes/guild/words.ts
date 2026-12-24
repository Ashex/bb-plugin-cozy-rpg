// Starlight Bazaar: fantasy RPG labels, word swaps, retro 16/32-bit Web Audio
// synth recipes, outdoor weather audio routing, and the guided bazaar tour.

import type { WeatherKind } from "../../../contract.ts";
import type { Layout, Rect } from "../../layout.ts";
import type { GuideStepId, GuideStop, SoundRecipe, Theme, ThemeLabels } from "../../theme.ts";
import { planOf } from "./plan.ts";

const LABELS: ThemeLabels = {
  pets: { dog: "Pippin", cat: "Lyra" },
  tvNews: "BAZAAR NEWS",
  tvWeather: "ASTRAL AUGURY",
  poke: {
    coffee: "Copper alembic · brew a fresh elixir of focus",
    kettle: "Brass tea-still · steep starleaf & ginger tonic",
    vending: "Elixir automaton · dispense ruby potions & iced mead",
    fridge: "Frosted larder · inspect the guild provisions",
    microwave: "Runic hearth-oven · warm a honeyed travel pie",
    piano: "Gilded harpsichord · strike up a town square ballad",
    dartboard: "Archery target · loose a feathered bolt",
    printer: "Scribe press · print fresh parchment proclamations",
    cooler: "Ale keg · draw a frothy mug of honey-ale",
    lamp: "Brazier lamp · kindle or dim the Guildmaster's flame",
    plant: "Moonblossoms · water the luminous petals",
    bin: "Wicker bin · crumpled scrolls and misfired glyphs",
    clock: "Astrolabe clock · keeping High Citadel time",
    arcade: "Rune shrine · drop a coin to test your reflexes",
    pingpong: "Tournament table · volley an enchanted orb",
    fishtank: "Koi basin · scatter starlight flakes for the star-carp",
    whiteboard: "Quest board · party battle plans in progress",
    bell: "Herald bell · ring for an adventurer's attention",
    boss: "Guildmaster throne · whistle for {dog}",
    server: "Aether vault · harmonic crystal cores · click to attune",
    couch: "Velvet settee · rest between quests",
    beanbag: "Silk cushion · sink into embroidered plush",
    cornhole: "Ring-toss · hurl a weighted pouch for the prize",
    globe: "Celestial globe · spin the brass armillary sphere",
    putt: "Runic lawn-bowls · roll for the glowing cup",
    cradle: "Alchemist pendulum · brass spheres in steady cadence",
    hoop: "Scroll brazier · sink a crumpled parchment from afar",
  },
  npc: {
    guard: "Town Watch knight · silver mail & sapphire tabard, keeping the square safe",
    janitor: "Bazaar steward · sweeping the cobbles and tidying the stalls",
    technician: "Magitek artificer · tuning starlight lanterns and aether conduits",
    delivery: "Airship courier · hauling crates of potions and fresh parchment",
    kid: "A wide-eyed squire · marveling at the Starlight Fountain",
    dog: "Pippin, the Carbuncle-Pup · emerald brow gem gleaming · pet",
    cat: "Lyra, the Astral Moon-Cat · starry tail curled · pet",
    roomba: "Clockwork Sweeper Golem · hammered brass & cyan crystal eye · send it off (or home)",
  },
  words: {
    // Places & rooms.
    "Kitchen · cooler": "Apothecary · ale keg",
    "in the office": "in the bazaar",
    "at the office": "at the bazaar",
    "the office": "the bazaar",
    "The office": "The bazaar",
    "office event": "bazaar festival",
    "an office event": "a bazaar festival",
    "Office events": "Bazaar festivals",
    "Office party": "Bazaar revel",
    "office party": "bazaar revel",
    "Team lunch": "Guild feast",
    "team lunch": "guild feast",
    office: "bazaar",
    Office: "Bazaar",
    "glass meeting room": "war-table pavilion",
    "Meeting room": "War-table pavilion",
    "meeting room": "war-table pavilion",
    "Planning room": "War-table pavilion",
    "planning room": "war-table pavilion",
    "Waiting room": "Herald alcove",
    "waiting room": "herald alcove",
    Reception: "Herald alcove",
    reception: "herald alcove",
    "Server room": "Aether vault",
    "server room": "aether vault",
    "the AI cluster": "the Aether Core",
    "server cables": "aether conduits",
    "server rack": "crystal pylon",
    kitchen: "apothecary",
    Kitchen: "Apothecary",
    "in the lounge": "in the hearth plaza",
    lounge: "hearth plaza",
    Lounge: "Hearth plaza",
    "Your office": "Guildmaster pavilion",
    "your office": "Guildmaster pavilion",
    "Games room": "Tourney hall",
    "games room": "tourney hall",
    library: "scriptorium",
    Library: "Scriptorium",
    garden: "moonblossom courtyard",
    hallway: "bazaar avenue",
    // Fixtures & furnishings.
    "Desk & chair": "Craft stall & seat",
    "Desk = model": "Craft stall = model",
    "At a desk": "At a craft stall",
    "at the desk": "at a craft stall",
    desks: "craft stalls",
    Desks: "Craft stalls",
    desk: "craft stall",
    Desk: "Craft stall",
    whiteboard: "quest board",
    Whiteboard: "Quest board",
    "water cooler": "ale keg",
    "Water cooler": "Ale keg",
    cooler: "ale keg",
    "String lights": "Starlight lanterns",
    "string lights": "starlight lanterns",
    "Open the window": "Open the arcade casement",
    "Office TV": "Scrying mirror",
    "HQ NEWS": "BAZAAR NEWS",
    "HQ WEATHER": "ASTRAL AUGURY",
    "at HQ": "in the bazaar",
    HQ: "GUILD",
    "Agents hard at work. Coffee machine at full capacity.": "Adventurers at work. Apothecary alembic bubbling!",
    "Coffee machine": "Apothecary alembic",
    "a good day to ship something": "a fair wind for new quests",
    "on the couch": "on the velvet settee",
    "the couch": "the velvet settee",
    couch: "velvet settee",
    Beanbag: "Silk cushion",
    beanbag: "silk cushion",
    "Vending machine": "Elixir automaton",
    "vending machine": "elixir automaton",
    "arcade cabinet": "rune shrine",
    // Legend & UI chrome.
    "Helpers in caps": "Squires in caps",
    "Shirt badge": "Guild crest",
    "Matching lanyards": "Kindred cloaks",
    "page ✓": "scroll ✓",
    blueprint: "war chart",
    Blueprint: "War chart",
    "drafting a prompt": "scribing a quest",
    "Office buddy": "Bazaar familiar",
    "office buddy": "bazaar familiar",
    "ping-pong, fish tank, coffee, roomba, typing": "tournament table, koi basin, alembic, golem, scribing",
    "Tour of the office": "Tour of the Starlight Bazaar",
    "What the thread is about": "What the quest is about",
    // People & roles.
    subagents: "squires",
    Subagents: "Squires",
    subagent: "squire",
    Subagent: "Squire",
    agents: "adventurers",
    Agents: "Adventurers",
    agent: "adventurer",
    Agent: "Adventurer",
    technician: "artificer",
    Technician: "Artificer",
    // Activities.
    "making coffee": "brewing an elixir",
    "brewing tea": "steeping starleaf tea",
    "having a tea": "sipping starleaf tonic",
    "picking a snack": "choosing a ruby potion",
    "raiding the fridge": "foraging the frosted larder",
    "snacking at the island": "sampling tavern fare",
    "watching TV": "gazing at the scrying mirror",
    "hanging out on the couch": "lounging on the velvet settee",
    "chatting at the water cooler": "sharing tales by the ale keg",
    "chatting in the hallway": "trading rumors on the avenue",
    "planning at the whiteboard": "charting quests at the war-table",
    "planning in the meeting room": "strategizing in the war-table pavilion",
    "waiting for you": "awaiting guild orders",
    "playing the piano": "playing the gilded harpsichord",
    "playing arcade games": "challenging the rune shrine",
    "watching the fish": "admiring the enchanted star-carp",
    "reading in the library": "studying tomes in the scriptorium",
    "dozing off in the library": "nodding off over a grimoire",
    "enjoying the garden": "strolling the moonblossom courtyard",
    "poking at the server cables": "tuning the aether conduits",
    "fixing the server rack": "re-attuning the crystal core",
    "coffee with a colleague": "an elixir with a fellow adventurer",
  },
};

// ------------------------------------------------------------------ 16/32-bit JRPG Web Audio synth recipes

/** Sunny marketplace ambience: gentle pentatonic lute/harp notes, warm breeze, distant merchant bell. */
const bazaarDay: SoundRecipe = (k) => {
  k.swell(0, 2.8, 0.04, 240, 420, 0.8, "lowpass");
  const harp = [523.25, 659.25, 783.99, 987.77, 1046.5];
  harp.forEach((f, i) => k.tone(f, 0.12 + i * 0.24, 0.55, "triangle", 0.032));
  // Distant brass stall bell.
  k.tone(2093, 1.85, 0.28, "sine", 0.028);
  k.tone(2637, 2.02, 0.34, "sine", 0.022);
};

/** Starlit night plaza: crystalline Phantasy Star celesta shimmer + serene astral hush. */
const bazaarNight: SoundRecipe = (k) => {
  k.swell(0, 2.8, 0.03, 140, 280, 1.1, "lowpass");
  const notes = [587.33, 880, 1174.66, 1318.51];
  notes.forEach((f, i) => {
    k.tone(f, 0.2 + i * 0.42, 0.85, "sine", 0.026);
    k.tone(f * 2, 0.22 + i * 0.42, 0.35, "sine", 0.008);
  });
  // Soft twilight cricket chirps.
  for (let i = 0; i < 4; i++) k.tone(3600, 1.1 + i * 0.14, 0.045, "sine", 0.012, 3450);
};

/** Rain drumming softly on striped canvas market awnings with crisp water-drop pings. */
const rainAwning: SoundRecipe = (k) => {
  k.swell(0, 2.8, 0.09, 1400, 1850, 0.6);
  k.swell(0, 2.8, 0.05, 220, 340, 0.8, "lowpass");
  for (let i = 0; i < 16; i++) {
    k.tone(1100 + Math.random() * 1200, Math.random() * 2.5, 0.03, "sine", 0.028, 720);
  }
};

/** Breeze whistling through stone arcade arches and fluttering pennants. */
const bazaarWind: SoundRecipe = (k) => {
  k.swell(0, 2.8, 0.09, 280, 740, 6);
  k.swell(0.55, 2.1, 0.05, 680, 320, 7);
  k.noise(0.9, 0.22, 0.025, 1600);
};

/** Ethereal Aether Crystal chord hum & shimmer (replaces stock server fan noise). */
const server: SoundRecipe = (k) => {
  [440, 659.25, 880, 1108.73, 1318.51].forEach((f, i) => {
    k.tone(f, i * 0.04, 1.35 - i * 0.06, "sine", 0.028 - i * 0.003);
    if (i < 3) k.tone(f * 2, i * 0.04 + 0.02, 0.55, "sine", 0.009);
  });
  k.swell(0.05, 1.25, 0.026, 900, 2400, 2.2);
};

/** Classic 16-bit JRPG celesta / harp harmonic hourly chime. */
const chime: SoundRecipe = (k) => {
  const chord = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
  chord.forEach((f, i) => {
    k.tone(f, i * 0.055, 0.58, "triangle", 0.036 - i * 0.003);
    k.tone(f * 2, i * 0.055, 0.24, "sine", 0.011);
  });
};

/** Crackling runic hearth-oven fire & warm brass chime. */
const microwave: SoundRecipe = (k) => {
  k.swell(0, 1.15, 0.04, 180, 320, 0.9, "lowpass");
  const cracks = [0.08, 0.23, 0.41, 0.57, 0.78, 0.95];
  cracks.forEach((at, i) => {
    k.noise(at, 0.032, 0.032 + (i % 2) * 0.012, 2300 + (i % 3) * 750);
  });
  // Warm brass oven bell.
  k.tone(1318.51, 1.12, 0.55, "sine", 0.046);
  k.tone(2637.02, 1.12, 0.26, "sine", 0.015);
};

/** Clinking glass potion flasks & brass chute click (elixir automaton). */
const vending: SoundRecipe = (k) => {
  k.tone(1480, 0, 0.035, "triangle", 0.04, 1180);
  k.noise(0.02, 0.03, 0.03, 2800);
  k.noise(0.14, 0.14, 0.038, 680);
  k.tone(190, 0.22, 0.08, "triangle", 0.058, 130);
  // Clinking ruby & emerald potion glass flasks.
  k.tone(2637.02, 0.34, 0.15, "sine", 0.038, 2560);
  k.tone(3135.96, 0.43, 0.16, "sine", 0.034, 3040);
  k.tone(3520, 0.53, 0.2, "sine", 0.024);
};

/** Wooden larder chest latch & cool frost-crystal tinkle. */
const fridge: SoundRecipe = (k) => {
  k.tone(175, 0, 0.07, "triangle", 0.068, 125);
  k.noise(0.02, 0.05, 0.038, 1100);
  k.swell(0.06, 0.55, 0.032, 1800, 3400, 1.4);
  [2093, 2489.02, 2793.83, 3322.44].forEach((f, i) => {
    k.tone(f, 0.1 + i * 0.08, 0.24, "sine", 0.024 - i * 0.003);
  });
};

/** Soft parchment roll & rhythmic quill scratch (scribe press). */
const print: SoundRecipe = (k) => {
  k.swell(0, 0.24, 0.042, 1200, 2600, 1.1);
  for (let i = 0; i < 6; i++) {
    const at = 0.22 + i * 0.1;
    k.noise(at, 0.045, 0.032, 2500 + (i % 3) * 550);
    k.tone(420 + (i % 2) * 55, at, 0.028, "triangle", 0.016, 360);
  }
  k.tone(210, 0.88, 0.075, "triangle", 0.048, 140);
};

/** Soft muted quill-on-parchment scratches & faint arcane rune taps. */
const typing: SoundRecipe = (k) => {
  const runes = [587.33, 659.25, 783.99, 880];
  let at = 0;
  const n = 4 + Math.floor(Math.random() * 4);
  for (let i = 0; i < n; i++) {
    const isRune = i === n - 1 || Math.random() < 0.22;
    k.noise(at, 0.022, isRune ? 0.028 : 0.036, 2700 + Math.random() * 1400);
    if (isRune) {
      k.tone(runes[i % runes.length]!, at, 0.055, "sine", 0.014);
    } else {
      k.tone(310 + Math.random() * 90, at, 0.024, "triangle", 0.018);
    }
    at += 0.075 + Math.random() * 0.095;
  }
};

/** Gentle clockwork brass gear ticks & warm crystal core hum (Sweeper Golem). */
const roomba: SoundRecipe = (k) => {
  for (let i = 0; i < 4; i++) {
    const at = i * 0.085;
    k.tone(i % 2 === 0 ? 2200 : 1940, at, 0.022, "triangle", 0.028);
    k.noise(at, 0.016, 0.022, 3600);
  }
  k.tone(440, 0.05, 0.38, "sine", 0.026, 523.25);
  k.tone(880, 0.09, 0.32, "sine", 0.014, 1046.5);
};

/** Bright 16-bit JRPG fanfare arpeggio (Rune Shrine). */
const arcade: SoundRecipe = (k) => {
  const notes: [number, number, number][] = [
    [523.25, 0, 0.08],
    [659.25, 0.075, 0.08],
    [783.99, 0.15, 0.08],
    [987.77, 0.225, 0.09],
    [1046.5, 0.31, 0.16],
    [1318.51, 0.42, 0.28],
  ];
  for (const [f, s, d] of notes) {
    k.tone(f, s, d, "square", 0.026);
    k.tone(f * 0.5, s, d, "triangle", 0.028);
  }
};

/** Bubbling copper alembic & warm elixir pour into a goblet. */
const coffee: SoundRecipe = (k) => {
  for (let i = 0; i < 5; i++) {
    const base = 340 + (i % 3) * 85 + i * 24;
    k.tone(base, 0.04 + i * 0.095, 0.075, "sine", 0.032, base * 1.48);
  }
  k.swell(0.18, 0.55, 0.04, 700, 1550, 1.8);
  k.tone(480, 0.26, 0.4, "sine", 0.022, 780);
};

/** Gentle brass tea-still alembic hiss & sweet rising harmonic whistle. */
const kettle: SoundRecipe = (k) => {
  k.swell(0, 0.85, 0.038, 2000, 3800, 0.9, "highpass");
  k.tone(1760, 0.28, 0.82, "sine", 0.032, 2217.46);
  k.tone(2637.02, 0.38, 0.7, "sine", 0.014, 3135.96);
};

/** Bubbling copper alembic potion brew. */
const brew: SoundRecipe = (k) => {
  k.swell(0, 1.3, 0.045, 500, 1200, 1.4);
  for (let i = 0; i < 7; i++) {
    const base = 360 + (i % 3) * 95 + i * 28;
    k.tone(base, 0.08 + i * 0.16, 0.09, "sine", 0.036, base * 1.45);
  }
  k.swell(1.15, 0.45, 0.06, 2600, 4000, 0.7, "highpass");
};

/** Oak guild gate latch & twin Starlight Bazaar brass bells. */
const door: SoundRecipe = (k) => {
  k.tone(165, 0, 0.07, "triangle", 0.12, 120);
  k.noise(0.02, 0.05, 0.05, 900);
  k.tone(1760, 0.08, 0.36, "sine", 0.04);
  k.tone(2217.46, 0.17, 0.42, "sine", 0.035);
  k.tone(2637.02, 0.27, 0.48, "sine", 0.025);
};

/** Pippin the Carbuncle-Pup's bright cheerful yip with a subtle emerald twinkle. */
const bark: SoundRecipe = (k) => {
  k.tone(420, 0, 0.09, "triangle", 0.055, 560);
  k.tone(460, 0.16, 0.1, "triangle", 0.048, 360);
  k.tone(1760, 0.06, 0.18, "sine", 0.018, 2093);
};

/** Lyra the Astral Moon-Cat's lilting chirp + gold collar-bell tink. */
const meow: SoundRecipe = (k) => {
  k.tone(740, 0, 0.1, "triangle", 0.034, 920);
  k.tone(940, 0.14, 0.28, "triangle", 0.032, 660);
  k.tone(3136, 0.08, 0.22, "sine", 0.018);
};

const sounds: Record<string, SoundRecipe> = {
  "bazaar-day": bazaarDay,
  "bazaar-night": bazaarNight,
  "rain-awning": rainAwning,
  "bazaar-wind": bazaarWind,
  server,
  chime,
  microwave,
  vending,
  fridge,
  print,
  typing,
  roomba,
  arcade,
  coffee,
  kettle,
  brew,
  door,
  bark,
  meow,
};

function outdoor(weather: WeatherKind, night: boolean): string {
  if (weather === "storm") return "thunder";
  if (weather === "rain" || weather === "drizzle") return "rain-awning";
  if (weather === "snow" || weather === "fog") return night ? "bazaar-night" : "bazaar-wind";
  return night ? "bazaar-night" : "bazaar-day";
}

export const WORDS: Pick<Theme, "labels" | "sounds" | "outdoor"> = { labels: LABELS, sounds, outdoor };

// ------------------------------------------------------------------ Guided Tour

/** Retell the guided tour in Starlight Bazaar's fantasy RPG marketplace voice. */
export function guildGuide(L: Layout): Partial<Record<GuideStepId, GuideStop>> {
  const plan = planOf(L);
  const fountainRect: Rect | null = plan
    ? {
        x: Math.max(0, plan.fountain.x - plan.fountain.rx - 4),
        y: Math.max(0, plan.fountain.y - plan.fountain.ry - 20),
        w: plan.fountain.rx * 2 + 8,
        h: plan.fountain.ry * 2 + 24,
      }
    : null;

  return {
    welcome: {
      title: "Welcome to Starlight Bazaar",
      text: "Every thread in bb is an adventurer bustling through this starlit marketplace — and where they gather tells you what quest they're on. Ready for a quick tour?",
    },
    agent: {
      title: "An adventurer",
      text: "This is an adventurer: one for each thread. Click one to open its thread, or hover to inspect its quest. Toggle Names (or press N) to raise name banners overhead.",
    },
    you: {
      title: "You, the Guildmaster",
      text: "This is your command pavilion. Click yourself to whistle for {dog}, your Carbuncle-Pup — and customize your look any time in Settings.",
    },
    desks: {
      title: "The striped craft stalls",
      text: "Active threads work beneath jewel-toned awnings at the craft stalls. Each workbench marks the model, each chair the provider, and helpers in caps are your adventurers' squires.",
    },
    meeting: {
      title: "The war-table pavilion",
      text: "Threads in plan mode chart strategy on the quest board here. When a plan is ready for your seal, they present it scroll-in-hand.",
    },
    waiting: {
      title: "The herald alcove",
      text: "Adventurers awaiting your word gather on the woven carpet here — hand raised for a question or approval, checkmarked scroll when done, storm cloud after an error.",
    },
    breaks: {
      title: "Apothecary & hearth plaza",
      text: "Between quests, idle adventurers brew elixirs at the apothecary, rest by the Starlight Fountain and velvet settee, or doze on silk cushions while trading stories.",
      rects: plan ? [plan.tavern, plan.plaza] : [L.kitchen, L.lounge],
    },
    door: {
      title: "The northern guild gate",
      text: "Click the oak guild gate to summon a new thread. Fresh adventurers stride through here; any +n beside the arch counts overflow waiting in the wings.",
    },
    pinboard: {
      title: "The bounty & usage board",
      text: "Tracks how much of each provider's quota your guild has spent and when it resets. Click it to refresh the ledger.",
    },
    tv: {
      title: "The scrying mirror",
      text: "Broadcasts the Bazaar News, Astral Augury, realm chronicles, and guild missives. Click the frame to tune another channel.",
    },
    click: {
      title: "Secrets of the bazaar",
      text: "Toss a gold coin in the Starlight Fountain, resonate an Aether Crystal, chat with the merchants, offer Boco the Chocobo a Gysahl Green, say kupo to the Moogles, rest at the Moogle Tent, feed the enchanted star-carp, or pet {dog} and {cat}. Hold Alt (Option) to reveal clickables — a few hidden treasures stay secret!",
      rects: fountainRect ? [fountainRect, L.fishtank, ...(plan?.server ? [plan.server] : [])] : undefined,
    },
    legend: {
      title: "The guild codex",
      text: "This pinned parchment explains every symbol and reopens this tour. Use the gear at the top right for audio, scenery switching, and Guildmaster styling.",
    },
  };
}
