import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLayout, layoutSize, type Layout, type Point, type Rect, type Spot } from "./layout.ts";
import { route, shortcut, step, type Walker } from "./life.ts";
import { drawPixelText, pixelTextWidth } from "./pixelfont.ts";
import { THEMES } from "./themes/index.ts";
import { learnWalkways, obstaclesOf, propFloor, through, walkwaysOf } from "./walkways.ts";

const length = (w: Point, path: readonly Point[]) => {
  let s = 0;
  let p = w;
  for (const q of path) {
    s += Math.hypot(q.x - p.x, q.y - p.y);
    p = q;
  }
  return s;
};

const walk = (w: Walker) => {
  for (let i = 0; i < 20000 && w.path.length > 0; i++) step(w, 1 / 30, 32);
  return w;
};

test("a newcomer walks from the door straight to a desk, not down to the hallway and back", () => {
  const L = buildLayout(1200, 520, { threads: 8 });
  learnWalkways(L);
  const desk = L.byId.get("desk-0")!;
  const w: Walker = { x: L.entrance.x, y: L.entrance.y, path: [], approach: [L.entrancePath[0]!, L.entrance], facing: "front", walked: 0 };
  w.path = route(w, L.net, desk.path);
  // The door and the desk lane are a few px apart; the hallway is far below both.
  const direct = Math.abs(desk.path[1]!.y - L.entrance.y) + Math.abs(desk.path[1]!.x - desk.x) + Math.abs(desk.y - desk.path[1]!.y);
  assert.ok(length(w, w.path) <= direct + 1, `walks ${Math.round(length(w, w.path))} px, ${Math.round(direct)} px will do`);
  walk(w);
  assert.deepEqual([w.x, w.y], [desk.x, desk.y]);
});

test("from the cabin sofa to the hearth is a few steps, not a lap of the lodge", () => {
  const cabin = THEMES.find((t) => t.id === "cabin")!;
  const size = layoutSize(1200, 520);
  const L = cabin.layout!(size.W, size.H, { threads: 8, portrait: size.portrait })!;
  learnWalkways(L);
  const sofa = L.byId.get("couch-2")!;
  const fire = (L.themeData as { fire: { hearth: { y: number }; box: { x: number; w: number } } }).fire;
  const y = fire.hearth.y + 15;
  const x = fire.box.x + fire.box.w + 10;
  const aisle = L.net.aisles.reduce((b, a) => (Math.abs(a - x) < Math.abs(b - x) ? a : b));
  const hall = L.net.halls.find((h) => h > sofa.y) ?? L.net.halls[0]!;
  const w: Walker = { x: sofa.x, y: sofa.y, path: [], approach: [...sofa.path], facing: "front", walked: 0 };
  w.path = route(w, L.net, [
    { x: aisle, y: hall, c: true },
    { x: aisle, y },
    { x, y },
  ]);
  const straight = Math.hypot(x - sofa.x, y - sofa.y);
  assert.ok(length(w, w.path) < straight * 1.6, `walks ${Math.round(length(w, w.path))} px for ${Math.round(straight)} px`);
  walk(w);
  assert.deepEqual([w.x, w.y], [x, y]);
});

test("walks over the learned walkways are never longer than over the hallways, and arrive", () => {
  for (const theme of THEMES) {
    const size = layoutSize(900, 420);
    const L = theme.layout?.(size.W, size.H, { threads: 12, portrait: size.portrait }) ?? buildLayout(900, 420, { threads: 12 });
    const pairs: [Walker, Point[]][] = [];
    const spots = L.spots;
    for (let i = 0; i < spots.length; i += 5) {
      const a = spots[i]!;
      const b = spots[(i * 7 + 3) % spots.length]!;
      if (a !== b) pairs.push([{ x: a.x, y: a.y, path: [], approach: [...a.path], facing: "front", walked: 0 }, b.path]);
    }
    const plain = pairs.map(([w, to]) => length(w, route({ ...w, approach: [...w.approach] }, L.net, to)));
    learnWalkways(L);
    pairs.forEach(([w, to], k) => {
      w.path = route(w, L.net, to);
      assert.ok(length(w, w.path) <= plain[k]! + 0.01, `${theme.id}: a walk got longer`);
      const goal = to[to.length - 1]!;
      walk(w);
      assert.deepEqual([w.x, w.y], [goal.x, goal.y], `${theme.id}: arrives`);
    });
  }
});

test("across open floor: only where a floor plan lists its walls, and never through them or a walled room", () => {
  const hits = (a: Point, b: Point, r: { x: number; y: number; w: number; h: number }) => {
    const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)));
    for (let k = 0; k <= n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n;
      const y = a.y + ((b.y - a.y) * k) / n;
      if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) return true;
    }
    return false;
  };
  const key = (s: { a: Point; b: Point }) => `${s.a.x},${s.a.y},${s.b.x},${s.b.y}`;
  for (const theme of THEMES) {
    for (const [w, h] of [
      [700, 497],
      [1100, 480],
      [600, 698],
      [390, 844],
      [900, 420],
    ] as const) {
      const size = layoutSize(w, h);
      const L = theme.layout?.(size.W, size.H, { threads: 12, portrait: size.portrait }) ?? buildLayout(w, h, { threads: 12 });
      const plain = { ...L, walls: undefined, net: { ...L.net } };
      learnWalkways(plain);
      learnWalkways(L);
      const before = new Set(walkwaysOf(plain.net)!.map(key));
      const added = walkwaysOf(L.net)!.filter((s) => !before.has(key(s)));
      // Left out: no ways across the floor at all.
      if (!L.walls) {
        assert.equal(added.length, 0, `${theme.id} at ${w}×${h}`);
        continue;
      }
      const walled = L.rooms.filter((r) => r.walls).map((r) => r.rect);
      for (const s of added)
        for (const r of [...L.walls, ...walled]) assert.ok(!hits(s.a, s.b, r), `${theme.id}: ${key(s)} cuts through ${JSON.stringify(r)} at ${w}×${h}`);
    }
  }
  // The classic office and the cabin list theirs and get some.
  for (const id of ["classic", "cabin"]) {
    const t = THEMES.find((x) => x.id === id)!;
    const L = t.layout?.(700, 497, { threads: 12, portrait: false }) ?? buildLayout(700, 497, { threads: 12 });
    assert.ok(L.walls, `${id} lists its walls`);
  }
});

test("in the cabin, the kitchen stools are reached through the gap beside the counter, not round by the far aisle", () => {
  const cabin = THEMES.find((t) => t.id === "cabin")!;
  const L = cabin.layout!(700, 497, { threads: 20, portrait: false })!;
  learnWalkways(L);
  const piano = L.byId.get("piano")!;
  const stool = L.byId.get("stool-0")!;
  const w: Walker = { x: piano.x, y: piano.y, path: [], approach: [...piano.path], facing: "front", walked: 0 };
  w.path = route(w, L.net, stool.path);
  assert.ok(length(w, w.path) < 420, `piano → stool: ${Math.round(length(w, w.path))} px`);
  walk(w);
  assert.deepEqual([w.x, w.y], [stool.x, stool.y]);
});

/** The last step into a seat may touch the seat itself (and the table or desk it's pulled up to), but never come in over its back. */
const seated = (s: Spot, p: Point, kind: string, r: Rect) => {
  if (kind === "waiting-sofa" || kind === "waiting-chair") return false;
  const from = s.path[s.path.length - 2]!;
  if (kind === "waiting-sofa-back" && from.y > s.y) return false;
  const len = Math.hypot(s.x - from.x, s.y - from.y) || 1;
  const off = Math.abs((p.x - from.x) * (s.y - from.y) - (p.y - from.y) * (s.x - from.x)) / len;
  if (off > 1 || Math.hypot(p.x - s.x, p.y - s.y) > len + 1) return false;
  return s.x > r.x - 8 && s.x < r.x + r.w + 8 && s.y > r.y - 8 && s.y < r.y + r.h + 24;
};

/** Every walk from any spot to any other, and to and from your chair, that goes through something solid. */
function walksThroughFurniture(L: Layout): string[] {
  learnWalkways(L);
  const solid = L.props.flatMap((p) => {
    const r = p.kind === "glass-front" || p.kind === "dog-bed" ? null : propFloor(p);
    return r ? [{ id: p.id, kind: p.kind as string, r }] : [];
  });
  for (const p of L.plants)
    if (p.sprite !== "HANGING_PLANT")
      solid.push({ id: `plant at ${p.x},${p.y}`, kind: "plant", r: { x: p.x + 3, y: p.z - 10, w: p.sprite === "LARGE_PLANT" ? 26 : 10, h: 10 } });
  const you = { ...L.spots[0]!, id: "your chair", x: L.boss.seat.x, y: L.boss.seat.y, path: L.boss.way! };
  const spots: Spot[] = [...L.spots, you];
  const out: string[] = [];
  for (const from of spots) {
    for (const to of spots) {
      if (from === to) continue;
      let p: Point = from;
      const w: Walker = { x: from.x, y: from.y, path: [], approach: [...from.path], facing: "front", walked: 0 };
      for (const q of route(w, L.net, to.path)) {
        const n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y)));
        for (const { id, kind, r } of solid) {
          if (!through(p, q, r, 0)) continue;
          for (let k = 0; k <= n; k++) {
            const at = { x: p.x + ((q.x - p.x) * k) / n, y: p.y + ((q.y - p.y) * k) / n };
            if (at.x <= r.x || at.x >= r.x + r.w || at.y <= r.y || at.y >= r.y + r.h || seated(from, at, kind, r) || seated(to, at, kind, r)) continue;
            out.push(`${from.id} → ${to.id} walks through ${id} at ${Math.round(at.x)},${Math.round(at.y)}`);
            break;
          }
        }
        p = q;
      }
    }
  }
  return out;
}

for (const id of ["guild", "classic"]) {
  const theme = THEMES.find((t) => t.id === id)!;
  test(`${theme.name}: nobody walks through furniture, from anywhere to anywhere`, () => {
    for (const [w, h] of [
      [540, 355],
      [666, 474],
      [720, 474],
      [900, 420],
      [390, 844],
    ] as const) {
      for (const threads of [8, 20]) {
        const size = layoutSize(w, h, theme.minSize);
        const L = theme.layout?.(size.W, size.H, { threads, portrait: size.portrait }) ?? buildLayout(w, h, { threads });
        const bad = walksThroughFurniture(L);
        assert.equal(bad.length, 0, `${w}×${h}, ${threads} threads: ${bad.length} walks, like\n  ${bad.slice(0, 6).join("\n  ")}`);
      }
    }
  });
}

test("stepping across to the walkway alongside goes round furniture between the two", () => {
  // Up from a seat, left along a lane, over, and back right along the next one.
  const seat = { x: 100, y: 80 };
  const path = [
    { x: 100, y: 60 },
    { x: 0, y: 60 },
    { x: 0, y: 40 },
    { x: 160, y: 40 },
  ];
  assert.deepEqual(
    shortcut(seat, path, []),
    [
      { x: 100, y: 60 },
      { x: 100, y: 40 },
      { x: 160, y: 40 },
    ],
    "straight over open floor",
  );
  const table = { x: 85, y: 45, w: 40, h: 10 };
  const round = shortcut(seat, path, [], [table]);
  assert.ok(length(seat, round) < length(seat, path), "still a shortcut");
  let p: Point = seat;
  for (const q of round) {
    assert.ok(!through(p, q, table, 0), "not over the table");
    p = q;
  }
  // A counter all the way along: no way across, so the long way round.
  assert.deepEqual(shortcut(seat, path, [], [{ x: -10, y: 45, w: 300, h: 10 }]), path);
});

test("a floor plan's obstacles are known once its walkways are learned", () => {
  const L = buildLayout(720, 474, { threads: 8 });
  assert.equal(obstaclesOf(L.net), null);
  learnWalkways(L);
  const counter = L.props.find((p) => p.kind === "kitchen-counter")!;
  assert.ok(obstaclesOf(L.net)!.some((r) => r.x === counter.x && r.y === counter.y));
});

test("the pixel font has an ampersand and a dash, not question marks", () => {
  const draw = (text: string) => {
    const px: string[] = [];
    const ctx = { fillStyle: "", fillRect: (x: number, y: number) => px.push(`${x},${y}`) } as unknown as CanvasRenderingContext2D;
    const w = drawPixelText(ctx, text, 0, 0, "#000");
    assert.equal(w, pixelTextWidth(text), `${text} is as wide as measured`);
    for (const q of px) assert.ok(Number(q.split(",")[0]) < w && Number(q.split(",")[1]) < 5, `${text} stays in its box`);
    return px.join(" ");
  };
  const unknown = draw("?");
  assert.equal(draw("\u{1F409}"), unknown, "anything else still falls back");
  for (const ch of ["&", "—", "-"]) assert.notEqual(draw(ch), unknown, ch);
  assert.notEqual(draw("—"), draw("-"), "the dash is longer than the hyphen");
  draw("Fresh Ether & Hi-Potions!");
  draw("Mana tonic — brews in 3 ticks!");
});
