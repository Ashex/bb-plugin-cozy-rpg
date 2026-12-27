import { test } from "node:test";
import assert from "node:assert/strict";
import { lookFor } from "./characters.ts";
import { buildLayout, layoutSize, type Layout, type Point, type Spot } from "./layout.ts";
import { route } from "./life.ts";
import { actorOf, resetParty, setParty } from "./rpg/party.ts";
import { expireMutualPets, resetPet, setMutualPets } from "./rpg/pet.ts";
import { THEMES } from "./themes/index.ts";
import { propFloor, through } from "./walkways.ts";
import { World, type WorldThread } from "./world.ts";

// Just enough of a canvas for the world to paint into nothing.
const ctx: object = new Proxy(
  {},
  {
    get: (_, k) =>
      k === "getImageData" || k === "createImageData"
        ? () => ({ data: new Uint8ClampedArray(4) })
        : k === "measureText"
          ? () => ({ width: 0 })
          : k === "canvas"
            ? undefined
            : () => ctx,
    set: () => true,
  },
);
(globalThis as { document?: unknown }).document ??= {
  createElement: () => ({ width: 0, height: 0, getContext: () => ctx }),
};

const thread = (i: number): WorldThread => ({
  id: `t${i}`,
  title: `Thread ${i}`,
  mood: "working",
  waitKind: null,
  spotId: `desk-${i}`,
  look: lookFor(`t${i}`, 0),
  isPinned: false,
  emblem: null,
  deskStyle: "classic" as WorldThread["deskStyle"],
  chairTone: "green" as WorldThread["chairTone"],
  visionPro: false,
  subagents: 0,
  family: null,
});

test("an archived thread walks out even when the floor plan shrinks behind it", () => {
  const world = new World(() => {});
  world.setLayout(buildLayout(900, 420, { threads: 8 }), "8");
  const five = [0, 1, 2, 3, 4].map(thread);
  world.sync(five, true);
  // t4 is archived: it heads for the door, and the head count drops to 4 desks.
  world.sync(five.slice(0, 4), false);
  world.setLayout(buildLayout(900, 420, { threads: 4 }), "4");
  for (let i = 0; i < 60 * 30; i++) world.update(1 / 60);
  const agents = (world as unknown as { agents: Map<string, unknown> }).agents;
  assert.deepEqual([...agents.keys()].sort(), ["t0", "t1", "t2", "t3"]);
});

test("they run to and from the desk; a stroll from the coffee to the couch is a walk", () => {
  const world = new World(() => {});
  world.setLayout(buildLayout(900, 420, { threads: 8 }), "8");
  const agents = (world as unknown as { agents: Map<string, { pace: number; path: unknown[] }> }).agents;
  // A newcomer who starts working walks in from the door at a run.
  world.sync([thread(0), thread(1)], false);
  assert.ok(agents.get("t0")!.path.length > 0 && agents.get("t0")!.pace > 2);
  world.sync([thread(0), thread(1)], true);
  // t0 needs you: off to the waiting room. t1 is done for now: a coffee. Both leave the desk at a run.
  world.sync(
    [
      { ...thread(0), mood: "needs-you", spotId: "wait-0-0-n0" },
      { ...thread(1), mood: "idle", spotId: "coffee" },
    ],
    false,
  );
  assert.ok(agents.get("t0")!.path.length > 0 && agents.get("t0")!.pace > 2);
  assert.ok(agents.get("t1")!.path.length > 0 && agents.get("t1")!.pace > 2);
  // From the coffee to the couch: a stroll.
  world.sync(
    [
      { ...thread(0), mood: "needs-you", spotId: "wait-0-0-n0" },
      { ...thread(1), mood: "idle", spotId: "coffee" },
    ],
    true,
  );
  world.sync(
    [
      { ...thread(0), mood: "needs-you", spotId: "wait-0-0-n0" },
      { ...thread(1), mood: "idle", spotId: "couch-1" },
    ],
    false,
  );
  assert.ok(agents.get("t1")!.path.length > 0 && agents.get("t1")!.pace === 1);
  // You start writing to t1: it runs over to your office.
  world.sync(
    [
      { ...thread(0), mood: "needs-you", spotId: "wait-0-0-n0" },
      { ...thread(1), mood: "idle", spotId: "couch-1" },
    ],
    true,
  );
  world.sync(
    [
      { ...thread(0), mood: "needs-you", spotId: "wait-0-0-n0" },
      { ...thread(1), mood: "drafting", spotId: "boss-guest-0" },
    ],
    false,
  );
  assert.ok(agents.get("t1")!.path.length > 0 && agents.get("t1")!.pace > 2);
});

test("a show's spot can send them back another way: gliding fast along its points, then walking home", () => {
  const world = new World(() => {});
  const L = buildLayout(900, 420, { threads: 8 });
  world.setLayout(L, "8");
  world.sync([{ ...thread(0), mood: "idle", spotId: "couch-1" }], true);
  const w = world as unknown as {
    agents: Map<string, { x: number; y: number; pace: number; path: { x: number; y: number }[]; glide?: unknown; target: string | null }>;
    gather: (spots: unknown[], seconds: number, cues: unknown[], min: number) => { done: boolean; ids: string[] } | null;
  };
  const hall = L.net.halls[0]!;
  const spot = { x: 200, y: hall, facing: "front", pose: "stand", activity: "skiing", path: [{ x: 200, y: hall, c: true }] };
  const glide = [
    { x: 240, y: hall },
    { x: 280, y: hall },
  ];
  const g = w.gather([{ ...spot, leave: { glide, pace: 2, walk: [{ x: 300, y: hall, c: true }] } }], 1, [], 1)!;
  assert.deepEqual(g.ids, ["t0"]);
  const a = w.agents.get("t0")!;
  for (let i = 0; i < 60 * 60 && !g.done; i++) world.update(1 / 60);
  assert.ok(g.done);
  // Off along the glide first, faster than a walk, then home to the couch.
  assert.deepEqual(a.path.slice(0, 2), glide);
  assert.ok(a.glide);
  assert.equal(a.target, "couch-1");
  const x0 = a.x;
  world.update(0.25);
  assert.ok(a.x - x0 > 32 * 0.25 * 1.4, "gliding faster than walking");
  for (let i = 0; i < 60 * 2; i++) world.update(1 / 60);
  assert.equal(a.glide, null);
});

test("to the server room, the printer and the coffee and cooler chats, nobody walks through the kitchen", () => {
  const guild = THEMES.find((t) => t.id === "guild")!;
  for (const [w, h] of [
    [540, 355],
    [666, 474],
    [720, 474],
    [390, 844],
  ] as const) {
    const size = layoutSize(w, h, guild.minSize);
    for (const L of [guild.layout!(size.W, size.H, { threads: 12, portrait: size.portrait })!, buildLayout(w, h, { threads: 12 })]) {
      const world = new World(() => {});
      world.setLayout(L, "12");
      const w1 = world as unknown as {
        serverSpot(id: string, activity: string): Spot | null;
        huddleSpots(kind: string, id: number, n: number, couch: Spot[]): Spot[] | null;
        technicianJobs(): { job: { kind: string }; stop: Point[] }[];
      };
      const ways: [string, Point[]][] = [["the server room", w1.serverSpot("s", "")!.path]];
      for (const kind of ["coffee", "cooler"]) for (const s of w1.huddleSpots(kind, 1, 3, []) ?? []) ways.push([s.id, s.path]);
      for (let i = 0; i < 80; i++) for (const j of w1.technicianJobs()) if (j.job.kind !== "pc") ways.push([`the ${j.job.kind}`, j.stop]);
      if (L.byId.has("cooler"))
        assert.ok(
          ways.some(([what]) => what === "the printer"),
          "the technician sometimes sees to the printer",
        );
      check(L, ways, `${w}×${h}`);
    }
  }
  function check(L: Layout, ways: [string, Point[]][], at: string) {
    const kinds = new Set(["kitchen-counter", "kitchen-island", "espresso", "fridge", "vending", "cooler", "printer", "bin"]);
    const props = L.props.filter((p) => kinds.has(p.kind));
    const desk = L.byId.get("desk-0")!;
    for (const [what, target] of ways) {
      let p: Point = desk;
      for (const q of route({ x: desk.x, y: desk.y, path: [], approach: [...desk.path], facing: "front", walked: 0 }, L.net, target)) {
        for (const f of props) assert.ok(!through(p, q, propFloor(f)!, 0), `${at}: the way to ${what} goes through the ${f.kind}`);
        p = q;
      }
    }
  }
});

const testDid = (n: number) =>
  `did:plc:${n
    .toString(32)
    .padStart(24, "a")
    .replace(/[0189]/g, "b")}`;

test("companion pets only spawn on pet day, follow their owner to pending-decision spots, and swap on rotation", () => {
  resetParty();
  resetPet();
  const sounds: string[] = [];
  const world = new World((s) => sounds.push(s));
  world.setLayout(buildLayout(900, 420, { threads: 8 }), "8");

  const m2 = { did: testDid(2), handle: "m2.example", displayName: "M2" };
  const m3 = { did: testDid(3), handle: "m3.example", displayName: "M3" };
  setParty(null, [m2], 0);
  setMutualPets({
    [m2.did]: { did: m2.did, handle: m2.handle, name: "Mochi", form: "blob", color: "lavender", spriteCid: null, animationSpeed: 200 },
    [m3.did]: { did: m3.did, handle: m3.handle, name: "Pebble", form: "cat", color: "mint", spriteCid: null, animationSpeed: 200 },
  });

  world.sync([thread(0)], true);
  // Non-pet day: no companion pets spawn.
  world.setPetDay(false);
  for (let i = 0; i < 60; i++) world.update(1 / 60);
  assert.equal(world.companionPetCount(), 0);

  // Enable pet day: Mochi enters through the door and settles near t0 at desk-0.
  world.setPetDay(true);
  for (let i = 0; i < 60 * 15; i++) world.update(1 / 60);
  assert.equal(world.companionPetCount(), 1);
  const w = world as unknown as {
    agents: Map<string, { x: number; y: number }>;
    companionPets: Map<string, { x: number; y: number; did: string }>;
    leavingPets: { did: string }[];
  };
  const owner = w.agents.get("t0")!;
  const pet = w.companionPets.get("t0")!;
  assert.equal(pet.did, m2.did);
  assert.ok(Math.hypot(owner.x - pet.x, owner.y - pet.y) <= 28, "pet settled near owner at desk");

  // Owner runs to waiting room for a pending decision: pet follows and catches up nearby.
  world.sync([{ ...thread(0), mood: "needs-you", spotId: "wait-0-0-n0" }], false);
  for (let i = 0; i < 60 * 18; i++) world.update(1 / 60);
  assert.ok(Math.hypot(owner.x - pet.x, owner.y - pet.y) <= 28, "pet followed owner to waiting room");

  // Clicking the companion pet plays the atmochi sound, and celebratePetDay plays fanfare.
  const hit = world.clickTargets().find((t) => t.hit.kind === "atmochi" && t.hit.id === "t0");
  assert.ok(hit, "companion pet is clickable");
  world.petAtmochi("t0");
  assert.ok(sounds.includes("atmochi"));
  world.celebratePetDay();
  assert.ok(sounds.includes("fanfare"));

  // Sprite rotation swaps t0 to m3: old pet leaves out the door, new pet enters and settles.
  setParty(null, [m3], 1);
  assert.equal(actorOf("t0"), m3.did);
  world.update(1 / 60);
  assert.equal(w.companionPets.get("t0")?.did, m3.did);
  assert.ok(
    w.leavingPets.some((p) => p.did === m2.did),
    "rotated-out pet heads for the door",
  );
  for (let i = 0; i < 60 * 20; i++) world.update(1 / 60);
  assert.equal(w.leavingPets.length, 0, "rotated-out pet exited");
  assert.equal(w.companionPets.get("t0")?.did, m3.did);

  // Turning pet day off sends companion pets out the door.
  world.setPetDay(false);
  assert.equal(world.companionPetCount(), 0);
  assert.equal(w.leavingPets.length, 1);
  for (let i = 0; i < 60 * 20; i++) world.update(1 / 60);
  assert.equal(w.leavingPets.length, 0);

  resetParty();
  resetPet();
});

test("companion pets follow behind their owner instead of moving first when changing rooms", () => {
  resetParty();
  resetPet();
  const world = new World(() => {});
  world.setLayout(buildLayout(900, 420, { threads: 8 }), "8");

  const m2 = { did: testDid(2), handle: "m2.example", displayName: "M2" };
  setParty(null, [m2], 0);
  setMutualPets({
    [m2.did]: { did: m2.did, handle: m2.handle, name: "Mochi", form: "blob", color: "lavender", spriteCid: null, animationSpeed: 200 },
  });

  world.sync([{ ...thread(0), mood: "idle", spotId: "coffee" }], true);
  world.setPetDay(true);
  for (let i = 0; i < 60 * 15; i++) world.update(1 / 60);

  const w = world as unknown as {
    agents: Map<string, { x: number; y: number; path: Point[] }>;
    companionPets: Map<string, { x: number; y: number; path: Point[]; moving: boolean }>;
  };
  const owner = w.agents.get("t0")!;
  const pet = w.companionPets.get("t0")!;
  const ownerStart = { x: owner.x, y: owner.y };
  const petStart = { x: pet.x, y: pet.y };

  // Owner strolls from coffee to couch-1: owner must step out first while pet waits briefly.
  world.sync([{ ...thread(0), mood: "idle", spotId: "couch-1" }], false);
  for (let i = 0; i < 15; i++) world.update(1 / 60); // 0.25s
  const ownerMoved = Math.hypot(owner.x - ownerStart.x, owner.y - ownerStart.y);
  const petMoved = Math.hypot(pet.x - petStart.x, pet.y - petStart.y);
  assert.ok(ownerMoved > 4, `expected owner to start walking first, moved ${ownerMoved}`);
  assert.equal(petMoved, 0, `expected pet to wait for owner to step out first, moved ${petMoved}`);

  // Throughout the walk, the pet must not arrive before the owner.
  let ownerArrivedAt = -1;
  let petArrivedAt = -1;
  for (let i = 0; i < 60 * 50; i++) {
    if (ownerArrivedAt >= 0 && petArrivedAt >= 0) break;
    world.update(1 / 60);
    if (ownerArrivedAt < 0 && owner.path.length === 0) ownerArrivedAt = i;
    if (petArrivedAt < 0 && pet.path.length === 0) petArrivedAt = i;
  }
  assert.ok(
    ownerArrivedAt >= 0 && petArrivedAt >= 0,
    `both owner and pet should arrive (ownerArrivedAt=${ownerArrivedAt}, petArrivedAt=${petArrivedAt}, ownerPath=${owner.path.length}, petPath=${pet.path.length})`,
  );
  assert.ok(petArrivedAt > ownerArrivedAt, `expected pet (${petArrivedAt}) to arrive after owner (${ownerArrivedAt})`);
  assert.ok(Math.hypot(owner.x - pet.x, owner.y - pet.y) <= 28, "pet settles beside owner at couch");

  resetParty();
  resetPet();
});

/** A world with `n` threads at their desks, each played by a mutual with a pet, and all the pets in. */
function petDayOffice(L: Layout, n: number) {
  resetParty();
  resetPet();
  const world = new World(() => {});
  world.setLayout(L, "petday");
  const members = Array.from({ length: n }, (_, i) => ({ did: testDid(i + 2), handle: `m${i}.example`, displayName: `M${i}` }));
  setParty(null, members, 0);
  const petOf = (m: (typeof members)[number]) => ({
    did: m.did,
    handle: m.handle,
    name: "Mochi",
    form: "blob",
    color: "mint",
    spriteCid: null,
    animationSpeed: 200,
  });
  setMutualPets(Object.fromEntries(members.map((m) => [m.did, petOf(m)])));
  const threads = Array.from({ length: n }, (_, i) => thread(i));
  world.sync(threads, true);
  world.setPetDay(true);
  for (let i = 0; i < 24 * 30; i++) world.update(1 / 24);
  const w = world as unknown as {
    agents: Map<string, { x: number; y: number; path: Point[] }>;
    companionPets: Map<string, { x: number; y: number; did: string; path: Point[] }>;
  };
  const apart = (id: string) => Math.hypot(w.agents.get(id)!.x - w.companionPets.get(id)!.x, w.agents.get(id)!.y - w.companionPets.get(id)!.y);
  return { world, threads, w, apart };
}

test("a pet keeps near its owner all the way to the waiting room, your office and back, never through a wall", () => {
  const guild = THEMES.find((t) => t.id === "guild")!;
  const size = layoutSize(1080, 711, guild.minSize);
  const L = guild.layout!(size.W, size.H, { threads: 8, portrait: size.portrait })!;
  const { world, threads, w, apart } = petDayOffice(L, 3);
  const walls = L.walls ?? [];
  for (const spotId of [L.seats[0]!.id, "boss-guest-0", "desk-0"]) {
    const mood = spotId === "desk-0" ? "working" : spotId === "boss-guest-0" ? "drafting" : "needs-you";
    world.sync([{ ...threads[0]!, mood, spotId }, ...threads.slice(1)], false);
    let last = { x: w.companionPets.get("t0")!.x, y: w.companionPets.get("t0")!.y };
    let furthest = 0;
    for (let i = 0; i < 24 * 25; i++) {
      world.update(1 / 24);
      const pet = w.companionPets.get("t0")!;
      for (const wall of walls) assert.ok(!through(last, pet, wall, 0), `through a wall on the way to ${spotId}`);
      last = { x: pet.x, y: pet.y };
      furthest = Math.max(furthest, apart("t0"));
    }
    assert.ok(furthest <= 60, `strayed ${furthest.toFixed(0)}px on the way to ${spotId}`);
    assert.ok(apart("t0") <= 28, `settled ${apart("t0").toFixed(0)}px away at ${spotId}`);
  }
  resetParty();
  resetPet();
});

test("a pet stays put while its record is read again, and leaves when its mutual turns out to have none", () => {
  const { world, w } = petDayOffice(buildLayout(900, 420, { threads: 8 }), 1);
  const did = w.companionPets.get("t0")!.did;
  // A rotation, and a re-read that fails (the reply leaves the DID out): the pet stays.
  expireMutualPets();
  setMutualPets({});
  for (let i = 0; i < 24; i++) world.update(1 / 24);
  assert.equal(world.companionPetCount(), 1);
  setMutualPets({ [did]: null });
  world.update(1 / 24);
  assert.equal(world.companionPetCount(), 0);
  resetParty();
  resetPet();
});

test("a new floor plan leaves settled pets beside their owners, and an archived thread's pet leaves with it", () => {
  const { world, threads, apart } = petDayOffice(buildLayout(900, 420, { threads: 8 }), 2);
  world.setLayout(buildLayout(720, 420, { threads: 4 }), "4");
  assert.equal(world.companionPetCount(), 2);
  for (const t of threads) assert.ok(apart(t.id) <= 28, `${t.id}: ${apart(t.id).toFixed(0)}px`);
  world.sync([threads[0]!], false);
  world.update(1 / 24);
  assert.equal(world.companionPetCount(), 1);
  const leaving = () => (world as unknown as { leavingPets: unknown[] }).leavingPets.length;
  assert.equal(leaving(), 1);
  for (let i = 0; i < 24 * 30; i++) world.update(1 / 24);
  assert.equal(leaving(), 0);
  resetParty();
  resetPet();
});

test("turned off elsewhere mid-walk, a pet trailing close behind takes its owner's very way", () => {
  const guild = THEMES.find((t) => t.id === "guild")!;
  const size = layoutSize(1080, 711, guild.minSize);
  const L = guild.layout!(size.W, size.H, { threads: 8, portrait: size.portrait })!;
  const { world, threads, w, apart } = petDayOffice(L, 1);
  const send = (mood: WorldThread["mood"], spotId: string) => world.sync([{ ...threads[0]!, mood, spotId }], false);
  const owner = w.agents.get("t0")!;
  const pet = w.companionPets.get("t0")!;
  send("needs-you", L.seats[0]!.id);
  for (let i = 0; i < 24 * 30; i++) world.update(1 / 24);
  // Off to your office; once the pet has dropped further back than the owner's lead (but close), turn them round.
  send("drafting", "boss-guest-0");
  for (let i = 0; i < 24 * 20 && !(owner.path.length > 0 && apart("t0") > 27 && apart("t0") < 39); i++) world.update(1 / 24);
  assert.ok(owner.path.length > 0 && apart("t0") > 27 && apart("t0") < 39, `trailing ${apart("t0").toFixed(0)}px`);
  send("idle", "coffee");
  world.update(1 / 24);
  assert.deepEqual(pet.path[0], { x: owner.x, y: owner.y });
  assert.deepEqual(pet.path.slice(1, -1), owner.path.slice(0, -1));
  let furthest = 0;
  for (let i = 0; i < 24 * 40 && owner.path.length > 0; i++) {
    world.update(1 / 24);
    furthest = Math.max(furthest, apart("t0"));
  }
  assert.equal(owner.path.length, 0);
  assert.ok(furthest <= 45, `strayed ${furthest.toFixed(0)}px after turning`);
  assert.ok(apart("t0") <= 40, `${apart("t0").toFixed(0)}px behind as the owner arrived`);
  for (let i = 0; i < 24 * 5; i++) world.update(1 / 24);
  assert.ok(apart("t0") <= 28, `settled ${apart("t0").toFixed(0)}px away`);
  resetParty();
  resetPet();
});

/** One thread at its desk on pet day, its mutual's pet only just through the door and far from it. */
function petAtTheDoor(L: Layout) {
  resetParty();
  resetPet();
  const world = new World(() => {});
  world.setLayout(L, "door");
  const m = { did: testDid(2), handle: "m.example", displayName: "M" };
  setParty(null, [m], 0);
  setMutualPets({ [m.did]: { did: m.did, handle: m.handle, name: "Mochi", form: "blob", color: "mint", spriteCid: null, animationSpeed: 200 } });
  world.sync([thread(0)], true);
  world.setPetDay(true);
  for (let i = 0; i < 24 * 2; i++) world.update(1 / 24);
  const w = world as unknown as {
    agents: Map<string, { x: number; y: number; path: Point[] }>;
    companionPets: Map<string, { x: number; y: number; path: Point[]; state: string }>;
    leavingPets: { x: number; y: number; path: Point[] }[];
    particles: { kind: string }[];
  };
  return { world, w, owner: w.agents.get("t0")!, pet: w.companionPets.get("t0")! };
}

const bigPlan = (id: string) => {
  const theme = THEMES.find((t) => t.id === id)!;
  const size = layoutSize(1080, 711, theme.minSize);
  return theme.layout!(size.W, size.H, { threads: 8, portrait: size.portrait })!;
};

test("a pet far from its owner goes by the walkways when they set off, never through a wall", () => {
  // Two plans whose own walkways stay clear of their listed walls.
  for (const id of ["guild", "cafe"]) {
    const L = bigPlan(id);
    const walls = L.walls!;
    const { world, w, owner, pet } = petAtTheDoor(L);
    assert.ok(pet.state === "follow" && Math.hypot(owner.x - pet.x, owner.y - pet.y) > 100);
    world.sync([{ ...thread(0), mood: "needs-you", spotId: L.seats[0]!.id }], false);
    let last = { x: pet.x, y: pet.y };
    for (let i = 0; i < 24 * 60; i++) {
      world.update(1 / 24);
      // Not straight at them.
      if (i === 0) assert.ok(pet.path.length > 0 && Math.hypot(pet.path[0]!.x - owner.x, pet.path[0]!.y - owner.y) > 40, id);
      for (const wall of walls) assert.ok(!through(last, pet, wall, 0), `${id}: through a wall`);
      last = { x: pet.x, y: pet.y };
    }
    assert.ok(Math.hypot(owner.x - pet.x, owner.y - pet.y) <= 28, `${id}: not there yet`);
  }
  resetParty();
  resetPet();
});

test("pet day ending mid-route sends a pet out by the door from wherever it is", () => {
  const L = bigPlan("guild");
  const { world, w, owner, pet } = petAtTheDoor(L);
  world.sync([{ ...thread(0), mood: "needs-you", spotId: L.seats[0]!.id }], false);
  for (let i = 0; i < 24 * 4; i++) world.update(1 / 24);
  assert.ok(owner.path.length > 0 && pet.path.length > 0, "both mid-route");
  const at = { x: pet.x, y: pet.y };
  world.setPetDay(false);
  assert.equal(world.companionPetCount(), 0);
  const leaving = w.leavingPets[0]!;
  assert.deepEqual({ x: leaving.x, y: leaving.y }, at);
  const end = leaving.path[leaving.path.length - 1]!;
  assert.deepEqual({ x: end.x, y: end.y }, { x: L.entrance.x, y: L.entrance.y });
  let last = at;
  for (let i = 0; i < 24 * 60 && w.leavingPets.length > 0; i++) {
    world.update(1 / 24);
    // A step at a time, and not through anything.
    assert.ok(Math.hypot(leaving.x - last.x, leaving.y - last.y) < 8);
    for (const wall of L.walls!) assert.ok(!through(last, leaving, wall, 0), "through a wall");
    last = { x: leaving.x, y: leaving.y };
  }
  assert.equal(w.leavingPets.length, 0);
  assert.ok(Math.hypot(leaving.x - L.entrance.x, leaving.y - L.entrance.y) < 1);
  resetParty();
  resetPet();
});

test("a click goes to whoever is in front: a pet over its own owner, a character over a pet behind them", () => {
  const { world, w, apart } = petDayOffice(buildLayout(900, 420, { threads: 8 }), 2);
  const pet = w.companionPets.get("t0")!;
  const other = w.agents.get("t1")!;
  const targets = () => world.clickTargets();
  const rectOf = (kind: "agent" | "atmochi", id: string) => targets().find((t) => t.hit.kind === kind && "id" in t.hit && t.hit.id === id)!.rect;
  // Beside its owner and a little in front: where the two overlap, the pet.
  assert.ok(apart("t0") <= 28);
  const a = rectOf("agent", "t0");
  const p = rectOf("atmochi", "t0");
  const x = (Math.max(a.x, p.x) + Math.min(a.x + a.w, p.x + p.w)) / 2;
  const y = (Math.max(a.y, p.y) + Math.min(a.y + a.h, p.y + p.h)) / 2;
  assert.ok(x >= Math.max(a.x, p.x) && y >= Math.max(a.y, p.y), "they overlap");
  assert.deepEqual(world.hitTest(x, y), targets().find((t) => t.hit.kind === "atmochi" && t.hit.id === "t0")!.hit);
  // Behind someone else: that character, not the pet.
  pet.x = other.x;
  pet.y = other.y - 6;
  assert.deepEqual(world.hitTest(other.x, other.y - 10), { kind: "agent", id: "t1" });
  resetParty();
  resetPet();
});

test("the pet day fanfare throws confetti, unless motion is unwanted", () => {
  const { world, w } = petAtTheDoor(buildLayout(900, 420, { threads: 8 }));
  const confetti = () => w.particles.filter((p) => p.kind === "confetti").length;
  const sounds: string[] = [];
  world.setEmit((s) => sounds.push(s));
  const before = confetti();
  world.celebratePetDay(false);
  assert.equal(confetti(), before);
  assert.deepEqual(sounds, ["fanfare"]);
  world.celebratePetDay();
  assert.ok(confetti() > before);
  resetParty();
  resetPet();
});
