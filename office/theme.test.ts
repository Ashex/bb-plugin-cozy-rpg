import { test } from "node:test";
import assert from "node:assert/strict";
import { relabel, withPets, type PropExtrasState, type Theme } from "./theme.ts";
import { THEMES, themeById } from "./themes/index.ts";
import { buildLayout, layoutSize, type Facing, type Rect } from "./layout.ts";
import { checkLayout } from "./layoutcheck.ts";
import type { CharPose, Look } from "./characters.ts";
import { assignSpots, type ThreadLike } from "./model.ts";
import { drawScaled, markRes, resOf, sameRes } from "./pixel.ts";
import { isActorSprite } from "./rpg/figure.ts";
import { paintBackground } from "./furniture.ts";
import { planOf } from "./themes/guild/plan.ts";
import { CHOCOBO_FRAMES, MOOGLE_FRAMES, type PackedCritterSprite } from "./themes/guild/critterSheets.generated.ts";
import { critterDecor, decodeCritterSprite } from "./themes/guild/critters.ts";
import { bevelRect, crystalShard, ditherRect, h2, OUTLINE, P, sprite2x } from "./themes/guild/kit.ts";

test("word swaps replace whole words and phrases, longest first", () => {
  const theme: Theme = {
    id: "school",
    name: "School",
    blurb: "",
    icon: "",
    labels: { words: { kitchen: "cafeteria", Kitchen: "Cafeteria", "water cooler": "water fountain", cooler: "fridge" } },
  };
  assert.equal(relabel(theme, "Kitchen · Idle under 20 min"), "Cafeteria · Idle under 20 min");
  assert.equal(relabel(theme, "chatting at the water cooler"), "chatting at the water fountain");
  assert.equal(relabel(theme, "kitchenette"), "kitchenette", "only whole words");
  assert.equal(relabel({ ...theme, labels: {} }, "kitchen"), "kitchen");
});

test("every scenery is registered once, and unknown ids fall back to classic", () => {
  const ids = THEMES.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([...ids].sort(), [
    "annex",
    "beach",
    "cabin",
    "cafe",
    "classic",
    "guild",
    "home",
    "lair",
    "neon",
    "redwoods",
    "school",
    "skyline",
    "spaceship",
    "startup",
  ]);
  assert.equal(themeById("nope").id, "classic");
  assert.equal(themeById("neon").id, "neon");
  for (const t of THEMES) assert.ok(t.name && t.icon && t.blurb, `${t.id} has a name, icon and blurb`);
});

test("each scenery calls its pets by the same names everywhere", () => {
  for (const t of THEMES) {
    const dog = t.labels?.pets?.dog ?? "Biscuit";
    const cat = t.labels?.pets?.cat ?? "Pixel";
    assert.equal(withPets("whistle for {dog}, pet {cat}", t), `whistle for ${dog}, pet ${cat}`);
    if (t.labels?.npc?.dog) assert.ok(t.labels.npc.dog.startsWith(dog), `${t.id}: the dog's hover text names ${dog}`);
    if (t.labels?.npc?.cat) assert.ok(t.labels.npc.cat.startsWith(cat), `${t.id}: the cat's hover text names ${cat}`);
    const others = ["Biscuit", "Pixel"].filter((n) => n !== dog && n !== cat);
    const texts = [...Object.values(t.labels?.poke ?? {}), ...Object.values(t.labels?.npc ?? {}), ...Object.values(t.labels?.words ?? {})];
    for (const text of texts)
      for (const n of others) assert.ok(!new RegExp(`\\b${n}\\b`).test(text ?? ""), `${t.id}: "${text}" names ${n}, not this scenery's pet`);
  }
});

test("Startup House: 28 busy threads all have a place to work at 666×474 and 390×844", () => {
  const theme = themeById("startup");
  const busy = Array.from({ length: 28 }, (_, i): ThreadLike => ({
    id: `t${i}`,
    displayTitle: `t${i}`,
    projectId: "p",
    providerId: "claude-code",
    status: "active",
    indicator: "none",
    hasPendingInteraction: false,
    isUnread: false,
    isPinned: false,
    isArchived: false,
    isHidden: false,
    parentThreadId: null,
    href: `/t/${i}`,
    activity: { workflows: 0, backgroundAgents: 0, backgroundCommands: 0, planMode: 0 },
    updatedAt: 1_800_000_000_000 - i * 60_000,
    lastReadAt: null,
    latestAttentionAt: 0,
  }));
  for (const [w, h] of [
    [666, 474],
    [390, 844],
  ] as const) {
    const size = layoutSize(w, h);
    const L = theme.layout!(size.W, size.H, { threads: 28, portrait: size.portrait })!;
    const { spots, overflow } = assignSpots(busy, L.spots, new Map(), new Map(), 1_800_000_000_000);
    assert.deepEqual(overflow, [], `${w}×${h}: nobody's left out`);
    const at = busy.map((t) => L.byId.get(spots.get(t.id)!)!);
    assert.ok(
      at.every((s) => s.group === "desk"),
      `${w}×${h}: everyone works in the desk group`,
    );
    // The real desks fill first; the rest squeeze in with laptops, typing away facing you.
    const desks = at.filter((s) => s.kind === "desk");
    assert.equal(desks.length, L.desks.length, `${w}×${h}: every desk is taken`);
    assert.ok(desks.length < 28, `${w}×${h}: fewer desks than the head count`);
    for (const s of at.filter((s) => s.kind !== "desk")) {
      assert.ok(!s.id.startsWith("desk-") && s.pose === "sit-desk-front", `${w}×${h}: ${s.id} is a squeeze-in`);
    }
  }
});

test("Mountain Cabin: 28 busy threads all have a place to work at 666×474 and 390×844", () => {
  const theme = themeById("cabin");
  const busy = Array.from({ length: 28 }, (_, i): ThreadLike => ({
    id: `t${i}`,
    displayTitle: `t${i}`,
    projectId: "p",
    providerId: "claude-code",
    status: "active",
    indicator: "none",
    hasPendingInteraction: false,
    isUnread: false,
    isPinned: false,
    isArchived: false,
    isHidden: false,
    parentThreadId: null,
    href: `/t/${i}`,
    activity: { workflows: 0, backgroundAgents: 0, backgroundCommands: 0, planMode: 0 },
    updatedAt: 1_800_000_000_000 - i * 60_000,
    lastReadAt: null,
    latestAttentionAt: 0,
  }));
  for (const [w, h] of [
    [666, 474],
    [390, 844],
  ] as const) {
    const size = layoutSize(w, h);
    const L = theme.layout!(size.W, size.H, { threads: 28, portrait: size.portrait })!;
    const { spots, overflow } = assignSpots(busy, L.spots, new Map(), new Map(), 1_800_000_000_000);
    assert.deepEqual(overflow, [], `${w}×${h}: nobody's left out`);
    const at = busy.map((t) => L.byId.get(spots.get(t.id)!)!);
    assert.ok(
      at.every((s) => s.group === "desk"),
      `${w}×${h}: everyone works in the desk group`,
    );
    // The real desks fill first; the rest squeeze in with laptops, typing away facing you.
    const desks = at.filter((s) => s.kind === "desk");
    assert.equal(desks.length, L.desks.length, `${w}×${h}: every desk is taken`);
    assert.ok(desks.length < 28, `${w}×${h}: fewer desks than the head count`);
    for (const s of at.filter((s) => s.kind !== "desk")) {
      assert.ok(!s.id.startsWith("desk-") && s.pose === "sit-desk-front", `${w}×${h}: ${s.id} is a squeeze-in`);
    }
  }
});

test("2x resolution tagging keeps isActorSprite accurate and drawScaled scales by density", () => {
  const calls: unknown[][] = [];
  const fakeCtx = {
    drawImage: (...args: unknown[]) => calls.push(args),
  } as unknown as CanvasRenderingContext2D;
  const c1 = { width: 20, height: 10 } as HTMLCanvasElement;
  const c2 = markRes({ width: 40, height: 20 } as HTMLCanvasElement, 2);
  const derived = sameRes({ width: 40, height: 20 } as HTMLCanvasElement, c2);

  assert.equal(resOf(c1), 1);
  assert.equal(resOf(c2), 2);
  assert.equal(resOf(derived), 2);
  // 2x theme sprites must never be mistaken for rpg.actor character frames.
  assert.equal(isActorSprite(c2), false);
  assert.equal(isActorSprite(derived), false);

  drawScaled(fakeCtx, c1, 5, 7);
  drawScaled(fakeCtx, c2, 5, 7);
  assert.deepEqual(calls[0], [c1, 5, 7]);
  assert.deepEqual(calls[1], [c2, 5, 7, 20, 10]);

  // Resetting to 1 clears the density entry.
  markRes(c2, 1);
  assert.equal(resOf(c2), 1);
});

test("paintBackground allocates 2x backdrop for resolution:2 themes and 1x for classic", () => {
  const prevDoc = (globalThis as { document?: unknown }).document;
  const transforms: number[][] = [];
  const cleared: number[][] = [];
  const makeFakeCtx = () =>
    new Proxy(
      {
        imageSmoothingEnabled: true,
        fillStyle: "",
        setTransform: (...args: number[]) => transforms.push(args),
        clearRect: (...args: number[]) => cleared.push(args),
        createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)) }),
        getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)) }),
      },
      {
        get: (target, prop) => (prop in target ? target[prop as keyof typeof target] : () => {}),
        set: (target, prop, val) => {
          (target as Record<PropertyKey, unknown>)[prop] = val;
          return true;
        },
      },
    );
  (globalThis as { document?: unknown }).document = {
    createElement: () => {
      const ctx = makeFakeCtx();
      return { width: 0, height: 0, getContext: () => ctx };
    },
  };
  try {
    const L = buildLayout(600, 300, { threads: 4 });
    const bg1 = paintBackground(L, themeById("classic"));
    assert.equal(bg1.width, L.W);
    assert.equal(bg1.height, L.H);
    assert.equal(resOf(bg1), 1);
    assert.equal(transforms.length, 0);

    const guild = themeById("guild");
    assert.equal(guild.resolution, 2);
    const bg2 = paintBackground(L, guild);
    assert.equal(bg2.width, L.W * 2);
    assert.equal(bg2.height, L.H * 2);
    assert.equal(resOf(bg2), 2);
    assert.equal(isActorSprite(bg2), false);
    assert.deepEqual(transforms[0], [2, 0, 0, 2, 0, 0]);
    if (L.wall.windows.length > 0) {
      const win = L.wall.windows[0]!;
      assert.deepEqual(cleared[0], [win.x + 4, win.y + 3, win.w - 7, win.h - 5]);
    }

    // Verify sprite2x builds a 2x canvas tagged with res=2 and midnight outline (never pure black).
    assert.notEqual(OUTLINE.toLowerCase(), "#000000");
    assert.equal(P.outline, OUTLINE);
    const sp = sprite2x("test-crystal-badge", 12, 14, (g, w, h) => {
      bevelRect(g, 2, 2, w - 4, h - 4, P.stoneMid, P.stoneHi, P.stoneLo);
      ditherRect(g, 4, 4, w - 8, 4, P.cobbleA, P.cobbleB);
      crystalShard(g, w / 2, h / 2, 4, 6, P.crystalHi, P.crystalMid, P.crystalLo);
    });
    assert.equal(sp.width, 24);
    assert.equal(sp.height, 28);
    assert.equal(resOf(sp), 2);
    assert.equal(isActorSprite(sp), false);
    assert.ok(h2(13, 29) >= 0 && h2(13, 29) < 1);
  } finally {
    (globalThis as { document?: unknown }).document = prevDoc;
  }
});

test("Starlight Bazaar: GuildPlan metadata populates cleanly across wide, short, tall, and portrait", () => {
  const guild = themeById("guild");
  assert.equal(guild.name, "Starlight Bazaar");
  assert.equal(planOf(buildLayout(666, 474, { threads: 12 })), null);

  for (const [w, h] of [
    [600, 300],
    [666, 474],
    [900, 420],
    [1200, 520],
    [600, 698],
    [390, 844],
    [345, 640],
  ] as const) {
    const size = layoutSize(w, h);
    const L = guild.layout!(size.W, size.H, { threads: 12, portrait: size.portrait })!;
    const plan = planOf(L);
    assert.ok(plan && plan.guild === true, `${w}×${h}: planOf returns GuildPlan`);
    assert.ok(plan.wallD >= 50, `${w}×${h}: wallD set`);
    assert.ok(plan.stalls.length >= 4, `${w}×${h}: has striped market stalls`);
    assert.ok(plan.fountain.rx > 0 && plan.fountain.ry > 0, `${w}×${h}: has Starlight Aether Fountain`);
    assert.ok(plan.merchants.length >= 2, `${w}×${h}: has NPC merchants`);
    assert.ok(plan.lanternPosts.length >= 2, `${w}×${h}: has street lantern posts`);
    assert.ok(plan.crystals.length >= 2, `${w}×${h}: has Phantasy Star crystal pylons`);
    assert.ok(plan.archways.length >= 2, `${w}×${h}: has northern stone archways`);
    assert.ok(plan.carpet.length >= 2, `${w}×${h}: has woven carpets`);
    assert.ok(plan.server !== null, `${w}×${h}: has Aether Crystal Vault`);
    assert.ok(plan.tavern.w > 0 && plan.warRoom.w > 0 && plan.bossPavilion.w > 0, `${w}×${h}: key zone rects set`);
    assert.ok(L.walls !== undefined, `${w}×${h}: L.walls populated`);
  }
});

test("Starlight Bazaar: all 32-bit hooks, clickables, guide, sounds, and 2x familiar sprites are wired", () => {
  const guild = themeById("guild");
  assert.equal(guild.id, "guild");
  assert.equal(guild.name, "Starlight Bazaar");
  assert.equal(guild.resolution, 2);
  assert.deepEqual(guild.minSize, { w: 540, h: 350 });
  assert.equal(guild.lighting?.tint, "20,14,44");
  assert.equal(typeof guild.lighting?.darkness, "function");
  assert.equal(typeof guild.lighting?.lights, "function");
  assert.ok(guild.lighting!.darkness!(1, "clear", 0.5) <= 0.58);
  assert.ok(guild.lighting!.darkness!(0.35, "clear", 0.25) < 0.25, "dusk darkness is softened below classic");

  for (const hook of [
    "layout",
    "background",
    "prop",
    "plant",
    "desk",
    "chair",
    "screen",
    "speaker",
    "sky",
    "outside",
    "doorOpen",
    "openWindow",
    "wallLights",
    "underlay",
    "decor",
    "overlay",
    "propExtras",
    "whiteboardPlan",
    "figure",
    "look",
    "npc",
    "dress",
    "dressVisitor",
    "pet",
    "roomba",
    "fishTank",
    "clickables",
    "click",
    "tick",
    "pose",
    "guide",
    "labels",
    "sounds",
    "outdoor",
  ] as const) {
    assert.ok(guild[hook] !== undefined, `GUILD.${hook} is wired`);
  }

  // Clickables across wide, short, tall, and portrait sizes: eggs first, unique IDs, in bounds.
  for (const [w, h] of [
    [600, 300],
    [666, 474],
    [900, 420],
    [1200, 520],
    [600, 698],
    [390, 844],
  ] as const) {
    const size = layoutSize(w, h);
    const L = guild.layout!(size.W, size.H, { threads: 12, portrait: size.portrait })!;
    const clicks = guild.clickables!(L);
    const ids = clicks.map((c) => c.id);
    assert.equal(new Set(ids).size, ids.length, `${w}×${h}: clickable ids are unique`);
    assert.deepEqual(ids.slice(0, 3), ["egg-mimic", "egg-sprite", "egg-beacon"], `${w}×${h}: hidden eggs precede visible clickables`);
    assert.ok(
      clicks.slice(0, 3).every((c) => c.secret === true),
      `${w}×${h}: eggs marked secret`,
    );
    assert.ok(ids.includes("fountain"), `${w}×${h}: wishing fountain clickable`);
    assert.ok(
      ids.some((id) => id.startsWith("crystal-")),
      `${w}×${h}: crystal pylon clickable`,
    );
    assert.ok(
      ids.some((id) => id.startsWith("merchant-")),
      `${w}×${h}: bazaar merchant clickable`,
    );
    for (const c of clicks) {
      const r = c.rect;
      assert.ok(r.w > 0 && r.h > 0 && r.x >= 0 && r.y >= 0 && r.x + r.w <= L.W && r.y + r.h <= L.H, `${w}×${h}: ${c.id} stays on panel`);
    }
  }

  // Guided tour covers all 12 steps and resolves Pippin & Lyra cleanly.
  const sampleSize = layoutSize(900, 420);
  const sampleL = guild.layout!(sampleSize.W, sampleSize.H, { threads: 12, portrait: sampleSize.portrait })!;
  const guide = guild.guide!(sampleL);
  const stepIds = ["welcome", "agent", "you", "desks", "meeting", "waiting", "breaks", "door", "pinboard", "tv", "click", "legend"] as const;
  for (const step of stepIds) {
    assert.ok(guide[step]?.title && guide[step]?.text, `guide.${step} has title and text`);
  }
  assert.ok(withPets(guide.you!.text!, guild).includes("Pippin"));
  assert.ok(withPets(guide.click!.text!, guild).includes("Pippin") && withPets(guide.click!.text!, guild).includes("Lyra"));

  // Merged sound recipes: outdoor + real engine sound keys + bazaar click & egg sounds.
  const sounds = guild.sounds!;
  for (const key of [
    "bazaar-day",
    "bazaar-night",
    "rain-awning",
    "bazaar-wind",
    "server",
    "chime",
    "door",
    "brew",
    "bark",
    "meow",
    "arcade",
    "fridge",
    "vending",
    "print",
    "microwave",
    "typing",
    "roomba",
    "coffee",
    "kettle",
    "coin-wish",
    "crystal-chime",
    "merchant-bell",
    "chocobo-kweh",
    "moogle-kupo",
    "moogle-tent",
    "guild-mimic",
    "guild-wisp",
    "guild-beacon",
  ]) {
    assert.equal(typeof sounds[key], "function", `sound recipe "${key}" registered`);
  }
  assert.equal(guild.outdoor!("clear", false), "bazaar-day");
  assert.equal(guild.outdoor!("clear", true), "bazaar-night");
  assert.equal(guild.outdoor!("rain", false), "rain-awning");

  // Confirm decor does not double-invoke eggDecor or clickDecor.
  const fakeCtx = new Proxy(
    {},
    {
      get: (_target, prop) => (prop === "createRadialGradient" || prop === "createLinearGradient" ? () => ({ addColorStop: () => {} }) : () => {}),
    },
  ) as unknown as CanvasRenderingContext2D;
  const plan = planOf(sampleL)!;
  const idleInfo = { t: 10, hour: 12, night: 0, weather: "clear" as const, date: new Date(2026, 0, 1), season: null };
  const drawables = guild.decor!(fakeCtx, sampleL, idleInfo);
  const expectedIdle =
    1 + plan.stalls.length + plan.merchants.length + plan.crystals.length + plan.lanternPosts.length + plan.nooks.length + 2 + plan.moogles.length + 3;
  assert.equal(drawables.length, expectedIdle, "decor emits each bazaar prop and easter egg exactly once (no double-merge)");

  // Confirm click routes egg-* to egg sounds and bazaar clickables to click sounds.
  const fakeAct = {
    ...idleInfo,
    t: 100,
    L: sampleL,
    at: { x: plan.fountain.x, y: plan.fountain.y },
    gather: () => null,
    near: () => [],
    say: () => {},
    play: () => {},
  };
  assert.equal(guild.click!("egg-mimic", fakeAct), "guild-mimic");
  assert.equal(guild.click!("egg-sprite", fakeAct), "guild-wisp");
  assert.equal(guild.click!("egg-beacon", fakeAct), "guild-beacon");
  assert.equal(guild.click!("fountain", fakeAct), "coin-wish");
  assert.equal(guild.click!("crystal-0", fakeAct), "crystal-chime");
  assert.equal(guild.click!(plan.merchants[0]!.id, fakeAct), "merchant-bell");

  // Confirm 2x familiar pets (Pippin & Lyra) and Clockwork Sweeper Golem sprites report resOf === 2.
  const prevDoc = (globalThis as { document?: unknown }).document;
  (globalThis as { document?: unknown }).document = {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () =>
        new Proxy(
          {
            createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)) }),
            getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)) }),
          },
          {
            get: (target, prop) => (prop in target ? target[prop as keyof typeof target] : () => {}),
            set: (target, prop, val) => {
              (target as Record<PropertyKey, unknown>)[prop] = val;
              return true;
            },
          },
        ),
    }),
  };
  try {
    const noopClassic = () => ({ width: 0, height: 0 }) as HTMLCanvasElement;
    const pippin = guild.pet!("dog", "sit", "right", false, noopClassic)!;
    assert.equal(resOf(pippin), 2);
    assert.equal(isActorSprite(pippin), false);
    assert.equal(pippin.width, 40);
    assert.equal(pippin.height, 30);

    const lyra = guild.pet!("cat", "loaf", "left", true, noopClassic)!;
    assert.equal(resOf(lyra), 2);
    assert.equal(isActorSprite(lyra), false);
    assert.equal(lyra.width, 32);
    assert.equal(lyra.height, 26);

    const golem = guild.roomba!(noopClassic)!;
    assert.equal(resOf(golem), 2);
    assert.equal(isActorSprite(golem), false);
    assert.equal(golem.width, 32);
    assert.equal(golem.height, 18);
  } finally {
    (globalThis as { document?: unknown }).document = prevDoc;
  }
});

const hits = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test("Starlight Bazaar: 22-size x 3-headcount geometry invariants hold cleanly", () => {
  const guild = themeById("guild");
  // What desktop panels get at the scenery's own minimum (1080×711 → 540×355, 1920×1080 → 640×360, …).
  const COMPACT = [
    [540, 350],
    [540, 355],
    [580, 360],
    [589, 350],
    [640, 360],
  ] as const;
  const SIZES = [
    ...COMPACT,
    [600, 300],
    [666, 474],
    [700, 360],
    [900, 420],
    [1200, 520],
    [600, 698],
    [390, 844],
    [345, 640],
    [540, 731],
    [828, 1098],
    [800, 1200],
    [1400, 900],
    [1350, 630],
    [375, 812],
    [340, 736],
    [1024, 768],
    [600, 900],
  ] as const;

  for (const [w, h] of SIZES) {
    const compact = COMPACT.some(([cw, ch]) => cw === w && ch === h);
    // 600×300 is below the scenery's minimum: it checks the fallback plan as layoutcheck.test.ts does.
    const size = h < guild.minSize!.h ? layoutSize(w, h) : layoutSize(w, h, guild.minSize);
    if (compact) assert.deepEqual(size, { W: w, H: h, portrait: false }, `${w}×${h} isn't clamped to the classic minimum`);
    for (const threads of [4, 12, 28]) {
      const tag = `${w}×${h} (${size.W}×${size.H}, threads=${threads})`;
      const L = guild.layout!(size.W, size.H, { threads, portrait: size.portrait })!;
      assert.deepEqual(checkLayout(L, { threads }), [], `${tag}: checkLayout passes with zero issues`);

      const plan = planOf(L);
      assert.ok(plan && plan.guild === true, `${tag}: planOf returns GuildPlan`);

      // Fountain bounding ellipse stays strictly inside (0..L.W, 0..L.H) and avoids every walled room.
      const f = plan.fountain;
      const fBox = { x: f.x - f.rx, y: f.y - f.ry, w: f.rx * 2, h: f.ry * 2 };
      assert.ok(
        fBox.x > 0 && fBox.y > 0 && fBox.x + fBox.w < L.W && fBox.y + fBox.h < L.H,
        `${tag}: fountain ellipse (${f.x},${f.y} r=${f.rx}×${f.ry}) inside (0..${L.W}, 0..${L.H})`,
      );
      for (const room of L.rooms) {
        if (!room.walls) continue;
        const r = room.rect;
        const hitsRoom = fBox.x < r.x + r.w && r.x < fBox.x + fBox.w && fBox.y < r.y + r.h && r.y < fBox.y + fBox.h;
        assert.equal(hitsRoom, false, `${tag}: fountain does not overlap walled ${room.kind} room`);
      }

      if (compact) {
        assert.ok(L.arcade, `${tag}: has the Rune-Shrine Arcade`);
        assert.ok(
          L.pokeables.some((p) => p.kind === "microwave"),
          `${tag}: has the Tavern Hearth Oven`,
        );
      }

      // Nothing on the north wall hangs over anything else.
      const { wall } = L;
      const { clock } = wall;
      const fixtures: [string, Rect][] = [
        ["pinboard", wall.pinboard],
        ["calendar", wall.calendar],
        ["status", wall.status],
        ["legendNote", wall.legendNote],
        ["door", wall.door],
        ["clock", { x: clock.x - clock.r, y: clock.y - clock.r, w: clock.r * 2, h: clock.r * 2 }],
        ...wall.windows.map((r, i): [string, Rect] => [`window ${i}`, r]),
        ...wall.paintings.map((p, i): [string, Rect] => [`painting ${i}`, { x: p.x, y: p.y, w: 16, h: 32 }]),
        ...L.plants.filter((p) => p.sprite === "HANGING_PLANT").map((p, i): [string, Rect] => [`hanging plant ${i}`, { x: p.x, y: p.y, w: 16, h: 32 }]),
      ];
      // On wide panels the scrying mirror and its speakers hang there too.
      if (!L.portrait) fixtures.push(["wallTv", L.tv], ...L.speakers.map((r, i): [string, Rect] => [`speaker ${i}`, r]));
      fixtures.forEach(([a, ra], i) => {
        for (const [b, rb] of fixtures.slice(i + 1)) assert.ok(!hits(ra, rb), `${tag}: ${a} ${JSON.stringify(ra)} overlaps ${b} ${JSON.stringify(rb)}`);
      });

      // The Moogle Tent, Boco and the Moogles have floor of their own.
      assert.ok(plan.moogleTent, `${tag}: has the Moogle Tent`);
      assert.ok(plan.chocobo, `${tag}: has Boco`);
      const { moogleTent: tent, chocobo: boco } = plan;
      assert.ok(plan.moogles.length >= (L.portrait ? 2 : 3), `${tag}: ${plan.moogles.length} Moogles`);
      assert.equal(new Set(plan.moogles.map((m) => m.id)).size, plan.moogles.length, `${tag}: Moogle ids are unique`);
      assert.ok(boco.x0 < boco.x && boco.x < boco.x1 && boco.x1 - boco.x0 >= 20 && boco.x1 - boco.x0 <= 32, `${tag}: Boco struts around his resting place`);
      const feet: [string, Rect][] = [
        ["tent", { x: tent.x - 11, y: tent.y - 14, w: 22, h: 16 }],
        ["Boco", { x: boco.x0 - 6, y: boco.y - 6, w: boco.x1 - boco.x0 + 12, h: 8 }],
        ...plan.moogles.map((m): [string, Rect] => [m.id, { x: m.x - 5, y: m.y - 5, w: 10, h: 8 }]),
      ];
      feet.forEach(([a, r], i) => {
        assert.ok(r.x > 0 && r.y > 0 && r.x + r.w < L.W && r.y + r.h < L.H, `${tag}: ${a} strictly in bounds`);
        for (const sg of L.segments) assert.ok(r.x + r.w <= sg.x0 || r.x >= sg.x1 || r.y >= sg.depth, `${tag}: ${a} stands below the north wall`);
        assert.ok(!hits(r, fBox), `${tag}: ${a} clears the fountain basin`);
        for (const room of L.rooms) if (room.walls) assert.ok(!hits(r, room.rect), `${tag}: ${a} is outside the walled ${room.kind} room`);
        for (const s of L.spots) assert.ok(!hits(r, { x: s.x - 6, y: s.y - 4, w: 12, h: 6 }), `${tag}: ${a} is off ${s.id}`);
        for (const [b, q] of feet.slice(i + 1)) assert.ok(!hits(r, q), `${tag}: ${a} and ${b} don't share floor`);
      });

      const clearOfNorthWall = (r: Rect) => L.segments.every((sg) => r.x + r.w <= sg.x0 || r.x >= sg.x1 || r.y >= sg.depth);
      // Everywhere Boco's body reaches while he struts: he is 30px tall.
      const bocoZone = { x: boco.x0 - 12, y: boco.y - 30, w: boco.x1 - boco.x0 + 24, h: 32 };

      // Every stall, merchant, crystal, and lanternPost is strictly inside (0..L.W, 0..L.H).
      for (const st of plan.stalls) {
        assert.ok(st.x > 0 && st.y > 0 && st.x + st.w < L.W && st.y + st.h < L.H, `${tag}: stall (${st.x},${st.y} ${st.w}×${st.h}) strictly in bounds`);
      }
      for (const m of plan.merchants) {
        assert.ok(m.x > 0 && m.x < L.W && m.y > 0 && m.y < L.H, `${tag}: merchant ${m.id} strictly in bounds`);
      }
      for (const c of plan.crystals) {
        assert.ok(c.x > 0 && c.x < L.W && c.y > 0 && c.y < L.H, `${tag}: crystal (${c.x},${c.y}) strictly in bounds`);
        if (c.tall) {
          const overlapsFountainRim = Math.abs(c.x - f.x) < f.rx + 12 && c.y - 22 < f.y + f.ry && c.y > f.y - f.ry;
          assert.equal(overlapsFountainRim, false, `${tag}: tall crystal (${c.x},${c.y}) clears fountain rim`);
        }
        // As drawn: 12px wide, 19px (tall) or 14px above its foot and 3px below.
        const up = c.tall ? 19 : 14;
        const drawn = { x: c.x - 6, y: c.y - up, w: 12, h: up + 3 };
        assert.ok(clearOfNorthWall(drawn), `${tag}: crystal (${c.x},${c.y}) stays off the north wall`);
        assert.ok(!hits(drawn, L.tv), `${tag}: crystal (${c.x},${c.y}) stays off the TV`);
        assert.ok(!hits(drawn, bocoZone), `${tag}: crystal (${c.x},${c.y}) is neither behind nor in front of Boco`);
      }
      for (const lp of plan.lanternPosts) {
        assert.ok(lp.x > 0 && lp.x < L.W && lp.y > 0 && lp.y < L.H, `${tag}: lanternPost (${lp.x},${lp.y}) strictly in bounds`);
        // As drawn: 10px wide, 30px above its foot and 2px below.
        const drawn = { x: lp.x - 5, y: lp.y - 30, w: 10, h: 32 };
        assert.ok(clearOfNorthWall(drawn), `${tag}: lanternPost (${lp.x},${lp.y}) stays off the north wall`);
        assert.ok(!hits(drawn, L.tv), `${tag}: lanternPost (${lp.x},${lp.y}) stays off the TV`);
      }

      // All GUILD.clickables(L) have unique ids and in-bounds rects.
      const clicks = guild.clickables!(L);
      const ids = clicks.map((c) => c.id);
      assert.equal(new Set(ids).size, ids.length, `${tag}: clickable ids are unique`);
      for (const c of clicks) {
        const r = c.rect;
        assert.ok(r.w > 0 && r.h > 0 && r.x >= 0 && r.y >= 0 && r.x + r.w <= L.W && r.y + r.h <= L.H, `${tag}: clickable ${c.id} rect in bounds`);
      }
    }
  }
});

test("Starlight Bazaar: 2x figures, propExtras, whiteboardPlan, and real engine sound keys", () => {
  const guild = themeById("guild");
  const prevDoc = (globalThis as { document?: unknown }).document;
  let fillRectCalls = 0;
  const makeFakeCtx = () =>
    new Proxy(
      {
        imageSmoothingEnabled: true,
        fillStyle: "",
        globalCompositeOperation: "source-over",
        fillRect: () => {
          fillRectCalls++;
        },
        createRadialGradient: () => ({ addColorStop: () => {} }),
        createLinearGradient: () => ({ addColorStop: () => {} }),
        createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)) }),
        getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)) }),
      },
      {
        get: (target, prop) => (prop in target ? target[prop as keyof typeof target] : () => {}),
        set: (target, prop, val) => {
          (target as Record<PropertyKey, unknown>)[prop] = val;
          return true;
        },
      },
    );
  (globalThis as { document?: unknown }).document = {
    createElement: () => {
      const ctx = makeFakeCtx();
      return { width: 0, height: 0, getContext: () => ctx };
    },
  };

  try {
    // 1. 2x figures (40×56, resOf === 2, isActorSprite === false) for adventurers & short squires.
    const baseLook: Look = {
      key: "test-adv",
      skin: "#e7b08a",
      hair: "#4c2c24",
      hairStyle: "long",
      shirt: "#2f63c7",
      pants: "#2d3057",
      accessory: "glasses",
      accent: "#f0be42",
    };
    const facings: readonly Facing[] = ["front", "back", "left", "right"];
    const poses: readonly CharPose[] = ["stand", "walk1", "type0", "raise", "cheer", "cup", "read", "present-plan", "nap"];
    for (const short of [false, true]) {
      for (const facing of facings) {
        for (const pose of poses) {
          const spr = guild.figure!({
            look: baseLook,
            facing,
            pose,
            expr: "open",
            short,
            seated: pose === "type0" || pose === "read",
          })!;
          assert.ok(spr, `figure(short=${short}, ${facing}, ${pose}) returns canvas`);
          assert.equal(spr.width, 40, `figure width is 40 (short=${short}, ${facing}, ${pose})`);
          assert.equal(spr.height, 56, `figure height is 56 (short=${short}, ${facing}, ${pose})`);
          assert.equal(resOf(spr), 2, `figure resOf is 2 (short=${short}, ${facing}, ${pose})`);
          assert.equal(isActorSprite(spr), false, `figure isActorSprite is false (short=${short}, ${facing}, ${pose})`);
        }
      }
    }

    // 2. propExtras returns true for all 8 overridden kinds and false for dartboard/arcade.
    const ctx = makeFakeCtx() as unknown as CanvasRenderingContext2D;
    const activeState: PropExtrasState = {
      t: 12.5,
      animLeft: () => 1.1,
      serverBusy: true,
      meeting: {
        around: 3,
        seated: [
          { x: 112, facing: "front", seed: 1 },
          { x: 134, facing: "back", seed: 2 },
        ],
        presenting: true,
      },
      whiteboardPlan: true,
      bossGuest: true,
    };
    const handledKinds = ["meeting-table", "ai-rack", "server-rack", "fridge", "kitchen-counter", "vending", "printer", "boss-desk"] as const;
    for (const kind of handledKinds) {
      const before = fillRectCalls;
      const handled = guild.propExtras!(ctx, { id: `p-${kind}`, kind, x: 100, y: 100, w: kind === "kitchen-counter" ? 116 : 68, h: 36 }, activeState);
      assert.equal(handled, true, `GUILD.propExtras handles ${kind}`);
      assert.ok(fillRectCalls > before, `GUILD.propExtras paints pixels for ${kind}`);
    }
    for (const passThrough of ["dartboard", "arcade"] as const) {
      assert.equal(
        guild.propExtras!(ctx, { id: `p-${passThrough}`, kind: passThrough, x: 100, y: 100, w: 24, h: 36 }, activeState),
        false,
        `GUILD.propExtras passes through ${passThrough}`,
      );
    }

    // 3. whiteboardPlan returns true and paints pixels.
    const beforeBoard = fillRectCalls;
    const drewPlan = guild.whiteboardPlan!(
      ctx,
      { x: 20, y: 10, w: 72, h: 34 },
      { t: 5.5, hour: 14, night: 0, weather: "clear", date: new Date(2026, 0, 1), season: null },
    );
    assert.equal(drewPlan, true, "GUILD.whiteboardPlan returns true");
    assert.ok(fillRectCalls > beforeBoard, "GUILD.whiteboardPlan paints decree pixels");

    // 4. Real engine sound keys are all overridden in GUILD.sounds.
    const realEngineKeys = [
      "server",
      "chime",
      "door",
      "brew",
      "bark",
      "meow",
      "arcade",
      "fridge",
      "vending",
      "print",
      "microwave",
      "typing",
      "roomba",
      "coffee",
      "kettle",
    ] as const;
    for (const key of realEngineKeys) {
      assert.equal(typeof guild.sounds?.[key], "function", `GUILD.sounds overrides real engine key "${key}"`);
    }
  } finally {
    (globalThis as { document?: unknown }).document = prevDoc;
  }
});

/** Run `body` with canvases that remember the pixels put on them (RGBA bytes). */
function withPixelCanvases(body: (pixelsOf: (c: HTMLCanvasElement) => Uint8ClampedArray) => void): void {
  const prevDoc = (globalThis as { document?: unknown }).document;
  const pixels = new WeakMap<object, Uint8ClampedArray>();
  (globalThis as { document?: unknown }).document = {
    createElement: () => {
      const canvas = {
        width: 0,
        height: 0,
        getContext: () => ({
          createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
          putImageData: (img: { data: Uint8ClampedArray }) => pixels.set(canvas, img.data),
        }),
      };
      return canvas;
    },
  };
  try {
    body((c) => pixels.get(c)!);
  } finally {
    (globalThis as { document?: unknown }).document = prevDoc;
  }
}

/** A 2D context for painting decor: tracks save/scale and the images drawn, and rejects NaN and anti-aliased shapes. */
function recordingCtx() {
  const images: { sprite: HTMLCanvasElement; x: number; y: number; w: number; h: number }[] = [];
  const stack: number[] = [];
  let scale = 1;
  let rects = 0;
  const finite = (args: unknown[]) =>
    assert.ok(
      args.every((a) => Number.isFinite(a)),
      `finite coordinates: ${args.join()}`,
    );
  const ctx = {
    fillStyle: "",
    globalAlpha: 1,
    imageSmoothingEnabled: true,
    save: () => stack.push(scale),
    restore: () => (scale = stack.pop()!),
    scale: (k: number) => (scale *= k),
    fillRect: (...a: number[]) => {
      finite(a);
      assert.ok(
        a.every((v) => Number.isInteger(v * scale * 2)),
        `fillRect(${a.join()}) lands on the 2x pixel grid`,
      );
      rects++;
    },
    drawImage: (sprite: HTMLCanvasElement, x: number, y: number, w: number, h: number) => {
      finite([x, y, w, h]);
      assert.ok(Number.isInteger(x * 2) && Number.isInteger(y * 2), `sprite at ${x},${y} lands on the 2x pixel grid`);
      images.push({ sprite, x, y, w, h });
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, images, rects: () => rects, depth: () => stack.length };
}

const COMPANION_SIZES = [
  [540, 350],
  [540, 355],
  [640, 360],
  [666, 474],
  [900, 420],
  [1200, 520],
  [390, 844],
] as const;
const isCompanion = (id: string) => id === "chocobo" || id === "moogle-tent" || id.startsWith("moogle-");
const bazaar = (w: number, h: number) => {
  const guild = themeById("guild");
  const size = layoutSize(w, h, guild.minSize);
  return guild.layout!(size.W, size.H, { threads: 12, portrait: size.portrait })!;
};
const paintInfo = (t: number, night = 0) => ({ t, hour: 12, night, weather: "clear" as const, date: new Date(2026, 0, 1), season: null });
const clickAt = (L: ReturnType<typeof bazaar>, t: number) => ({
  ...paintInfo(t),
  L,
  at: { x: 0, y: 0 },
  gather: () => null,
  near: () => [],
  say: () => {},
  play: () => {},
});

test("Starlight Bazaar: every Chocobo and Moogle frame unpacks to its exact 2x pixels, mirrored or not", () => {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const frames: [string, PackedCritterSprite][] = [
    ...Object.entries(CHOCOBO_FRAMES).map(([k, f]): [string, PackedCritterSprite] => [`chocobo ${k}`, f]),
    ...Object.entries(MOOGLE_FRAMES).flatMap(([tone, set]) => Object.entries(set).map(([k, f]): [string, PackedCritterSprite] => [`${tone} ${k}`, f])),
  ];
  withPixelCanvases((pixelsOf) => {
    for (const [name, f] of frames) {
      const plain = decodeCritterSprite(f);
      const flipped = decodeCritterSprite(f, true);
      assert.notEqual(plain, flipped, `${name}: the mirror image is its own canvas`);
      assert.equal(decodeCritterSprite(f), plain, `${name}: cached`);
      assert.equal(decodeCritterSprite(f, true), flipped, `${name}: mirror cached`);
      for (const c of [plain, flipped]) {
        assert.deepEqual([c.width, c.height], [f.w, f.h], `${name}: never trimmed`);
        assert.equal(resOf(c), 2, name);
        assert.equal(isActorSprite(c), false, name);
      }
      const a = pixelsOf(plain);
      const b = pixelsOf(flipped);
      let solid = 0;
      let wrong = 0;
      for (let y = 0; y < f.h; y++) {
        for (let x = 0; x < f.w; x++) {
          const ch = f.px[y * f.w + x]!;
          const hex = ch === "." ? "00000000" : `${f.pal[alphabet.indexOf(ch)]!.slice(1)}ff`;
          const at = (px: Uint8ClampedArray, col: number) => Buffer.from(px.subarray((y * f.w + col) * 4, (y * f.w + col) * 4 + 4)).toString("hex");
          if (ch !== ".") solid++;
          if (at(a, x) !== hex || at(b, f.w - 1 - x) !== hex) wrong++;
        }
      }
      assert.ok(solid > 100, `${name}: isn't blank`);
      assert.equal(wrong, 0, `${name}: pixels match the sheet`);
    }
  });
});

test("Starlight Bazaar: Boco, the tent and the Moogles can be clicked at every size", () => {
  const guild = themeById("guild");
  for (const [w, h] of COMPANION_SIZES) {
    const L = bazaar(w, h);
    const clicks = guild.clickables!(L);
    const ids = clicks.map((c) => c.id);
    const tag = `${w}×${h}`;
    assert.equal(new Set(ids).size, ids.length, `${tag}: unique ids`);
    assert.deepEqual(ids.slice(0, 3), ["egg-mimic", "egg-sprite", "egg-beacon"], `${tag}: eggs first`);
    assert.ok(ids.includes("chocobo") && ids.includes("moogle-tent"), `${tag}: Boco and the tent`);
    const moogles = ids.filter((id) => /^moogle-\d+$/.test(id));
    assert.ok(moogles.length >= (L.portrait ? 2 : 3), `${tag}: ${moogles.length} Moogles`);
    for (const { id, rect: r, hover } of clicks.filter((c) => isCompanion(c.id))) {
      assert.ok(r.x > 0 && r.y > 0 && r.x + r.w < L.W && r.y + r.h < L.H && r.w >= 12 && r.h >= 12, `${tag}: ${id} strictly in bounds`);
      assert.ok(hover, `${tag}: ${id} has a hover text`);
    }
  }
});

test("Starlight Bazaar: clicking a companion plays its own sound, with valid notes", () => {
  const guild = themeById("guild");
  const L = bazaar(900, 420);
  for (const [id, sound] of [
    ["chocobo", "chocobo-kweh"],
    ["moogle-tent", "moogle-tent"],
    ["moogle-0", "moogle-kupo"],
  ] as const) {
    assert.equal(guild.click!(id, clickAt(L, 5)), sound);
    let notes = 0;
    const check = (...nums: (number | undefined)[]) => {
      notes++;
      assert.ok(
        nums.every((n) => n === undefined || (Number.isFinite(n) && n >= 0)),
        `${sound}: ${nums.join()}`,
      );
    };
    guild.sounds![sound]!({
      tone: (freq, start, dur, _type, vol, slideTo) => {
        check(freq, start, dur, vol, slideTo);
        assert.ok(freq > 0 && dur > 0 && vol > 0 && vol < 0.2 && (slideTo === undefined || slideTo > 0), `${sound}: audible, not deafening`);
      },
      noise: check,
      swell: (start, dur, vol, from, to) => check(start, dur, vol, from, to),
    });
    assert.ok(notes >= 2, `${sound} makes a sound`);
  }
  assert.equal(guild.click!("moogle-99", clickAt(L, 5)), null, "no such Moogle");
  assert.equal(guild.click!("chocobo", { ...clickAt(L, 5), L: buildLayout(666, 474, { threads: 12 }) }), null, "no Boco in other plans");
});

test("Starlight Bazaar: companions keep to their floor all day, on the pixel grid, and react to clicks", () => {
  const guild = themeById("guild");
  withPixelCanvases(() => {
    for (const [w, h] of [
      [540, 355],
      [900, 420],
      [390, 844],
    ] as const) {
      const L = bazaar(w, h);
      const plan = planOf(L)!;
      const boco = plan.chocobo!;
      const tent = plan.moogleTent!;
      /** Paint just the companions (found by their depth) at time `t`. */
      const paint = (t: number, night = 0) => {
        const rec = recordingCtx();
        for (const d of critterDecor(rec.ctx, L, paintInfo(t, night))) d.draw();
        assert.equal(rec.depth(), 0, "every save is restored");
        return rec.images;
      };

      const seen = new Set<HTMLCanvasElement>();
      for (let t = 0; t < 44; t += 0.21) {
        const images = paint(t, t % 2);
        assert.equal(images.length, 2 + plan.moogles.length, `${w}×${h} t=${t}: everyone is drawn once`);
        const [b, tn] = images;
        const mid = b!.x + b!.w / 2;
        assert.ok(mid >= boco.x0 - 0.5 && mid <= boco.x1 + 0.5 && Math.abs(b!.y + b!.h - boco.y) <= 0.5, `t=${t}: Boco's feet stay on his patrol`);
        assert.equal(tn!.sprite, decodeCritterSprite(MOOGLE_FRAMES.orange.tent));
        for (const i of images) seen.add(i.sprite);
      }
      for (const k of ["left_0", "left_1", "left_2", "front_1", "sleep"] as const) assert.ok(seen.has(decodeCritterSprite(CHOCOBO_FRAMES[k])), `Boco's ${k}`);
      assert.ok(seen.has(decodeCritterSprite(CHOCOBO_FRAMES.left_0, true)), "Boco trots right mirrored");
      assert.ok(
        seen.has(decodeCritterSprite(MOOGLE_FRAMES.white.wave)) && seen.has(decodeCritterSprite(MOOGLE_FRAMES.lavender.sleep)),
        "Mog waves, Stiltz naps",
      );

      // Clicked mid-stride, Boco chirps, then carries on from where he stopped.
      const before = paint(45.2)[0]!;
      guild.click!("chocobo", clickAt(L, 45.2));
      guild.click!("moogle-tent", clickAt(L, 45.2));
      guild.click!("moogle-0", clickAt(L, 45.2));
      const during = paint(45.4);
      assert.equal(during[0]!.sprite, decodeCritterSprite(CHOCOBO_FRAMES.chirp));
      assert.ok(during[0]!.y + during[0]!.h < boco.y - 1, "Boco is off the ground");
      assert.ok(
        during.some((i) => i.sprite === decodeCritterSprite(MOOGLE_FRAMES.white.sparkle)),
        "Mog sparkles",
      );
      const bubbles = recordingCtx();
      const quiet = recordingCtx();
      guild.overlay!(bubbles.ctx, L, paintInfo(46));
      guild.overlay!(quiet.ctx, L, paintInfo(60));
      assert.ok(bubbles.rects() > quiet.rects() + 100, "speech bubbles, gone again later");
      const after = paint(48.61)[0]!;
      assert.ok(Math.abs(after.x + after.w / 2 - before.x - before.w / 2) <= 0.5, "Boco resumes where he stopped");
    }
  });
});

test("Starlight Bazaar: a companion never says the same line twice running, and the tent glows only after dusk", () => {
  const guild = themeById("guild");
  const L = bazaar(900, 420);
  const said = (t: number) => {
    const rec: string[] = [];
    const ctx = new Proxy(
      {},
      { get: (_t, p) => (p === "fillRect" ? (...a: number[]) => rec.push(a.join()) : () => {}), set: () => true },
    ) as unknown as CanvasRenderingContext2D;
    guild.overlay!(ctx, L, paintInfo(t));
    return rec.join("|");
  };
  // Replaying from the same instant, only the words can differ.
  let last = "";
  for (let i = 0; i < 25; i++) {
    guild.click!("chocobo", clickAt(L, 500));
    const now = said(501);
    assert.notEqual(now, last, "a new line");
    last = now;
  }

  const tent = planOf(L)!.moogleTent!;
  const lit = (night: number) => guild.lighting!.lights!(L, paintInfo(3, night)).some(([x, y]) => x === tent.x && Math.abs(y - tent.y) < 20);
  assert.equal(lit(0), false);
  assert.equal(lit(1), true);
});
