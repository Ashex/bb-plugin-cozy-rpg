// Starlight Bazaar: custom 32-bit fantasy marketplace floor plan.
// Pure geometry (no DOM/canvas): runs cleanly in Node under layoutcheck.test.ts.
//
// Wide (standard & tall):
//  ┌ Northern Guild Arcade (stepped stone colonnade, windows, quest board, gate) ┐
//  │ Striped Market Stalls │ Hearth & Scrying Arch      │ War-Table Pavilion     │
//  │ (desk pods under      │ Starlight Aether Fountain  │ (walled crystal glass) │
//  │  jewel-toned awnings) │ & Open Event Plaza         │ [Aether Crystal Vault] │
//  ╞═══════════════════════╪════ Grand Bazaar Avenue ═══╪════════════════════════╡
//  │ Apothecary & Tavern   │ Herald's Waiting Alcove    │ Guildmaster Command    │
//  │ [Extra Stalls / Games]│ (woven carpet & cushions)  │ Pavilion (walled wood) │
//  │ Utilities · Vault     │ [Moonblossom Courtyard]    │ [Moonblossom Garden]   │
//  └───────────────────────┴────────────────────────────┴────────────────────────┘
//
// The same plan serves every wide panel from 540×350 up; below 410 px of height the walls
// are shallower and the tavern shares its column with the Aether Crystal Vault only.
//
// Very short wide (H < 340): a fallback with the fountain in the corner of the square.
//
// Phone portrait: stacked bazaar tiers (Stalls A, Tavern + War Room, Hearth &
// Fountain Plaza + Arcade, optional Stalls B / Games / Library, Waiting Alcove +
// Utilities + Crystal Vault + Guildmaster Pavilion).

import type { Facing, Layout, PlantPlacement, Point, Rect } from "../../layout.ts";
import {
  Builder,
  buildBoss,
  buildGames,
  buildGarden,
  buildKitchen,
  buildLibrary,
  buildLounge,
  buildMeeting,
  buildPods,
  buildServerRoom,
  buildWaiting,
  clamp,
  finish,
  POD_H,
  utilities,
  type Access,
  type Network,
  type WallSegment,
} from "../../themekit.ts";
import type { AwningTone, CrystalTone } from "./kit.ts";

export type StallColor = AwningTone;
export type StallKind = "alchemy" | "blades" | "runes" | "curios";

/** One 48px-wide striped market stall bay covering a workstation desk pair. */
export interface GuildStall {
  x: number;
  y: number;
  w: number;
  h: number;
  color: StallColor;
  kind: StallKind;
}

/** An NPC stallkeeper standing at a counter, curio stand, or herald desk. */
export interface GuildMerchant {
  id: string;
  x: number;
  y: number;
  facing: Facing;
  role: "apothecary" | "smith" | "herald";
  kind: StallKind;
  color: StallColor;
  /** Optional counter patrol bounds [x0, x1] in native px. */
  x0?: number;
  x1?: number;
}

/** A decorative Phantasy Star crystal pylon placed clear of walkways. */
export interface GuildCrystal {
  x: number;
  y: number;
  tone: CrystalTone;
  tall?: boolean;
}

/** A squeeze-in bazaar seat for busy overflow threads (desk group, spare). */
export interface GuildNook {
  id: string;
  x: number;
  y: number;
  seat: "bench" | "stool";
}

/** Fur tone of a Moogle companion. */
export type MoogleTone = "white" | "lavender" | "sage" | "orange";

/** Boco the Chocobo's patrol: feet at (x, y), strutting along y between x0 and x1. */
export interface GuildChocoboSpot {
  x: number;
  y: number;
  x0: number;
  x1: number;
}

/** A hovering Moogle; (x, y) is its shadow on the ground. */
export interface GuildMoogleSpot {
  id: string;
  x: number;
  y: number;
  tone: MoogleTone;
  role: "fountain" | "tent" | "tavern";
}

export interface GuildPlan {
  guild: true;
  /** Northern Guild Arcade back-wall reference depth. */
  wallD: number;
  /** Main sunlit cobblestone marketplace square. */
  plaza: Rect;
  /** Central Starlight Aether Fountain (center and basin radii). */
  fountain: { x: number; y: number; rx: number; ry: number };
  /** Striped market stall bays derived from pods/desks. */
  stalls: GuildStall[];
  /** 2–3 NPC stallkeepers positioned cleanly off walkways. */
  merchants: GuildMerchant[];
  /** Plaza street-lantern post positions for warm night lighting. */
  lanternPosts: Point[];
  /** Phantasy Star crystal pylons around the Aether Vault & plaza corners. */
  crystals: GuildCrystal[];
  /** Stone arcade arches framed along the north wall. */
  archways: Rect[];
  /** Woven carpet rects (Guildmaster pavilion, waiting alcove, hearth rug). */
  carpet: Rect[];
  /** Squeeze-in plaza/stall work nooks (spare desk-group spots). */
  nooks: GuildNook[];
  /** Aether Crystal Vault rect (server room). */
  server: Rect | null;
  /** Apothecary & Tavern counter area rect (kitchen). */
  tavern: Rect;
  /** War-Table Cartographer Pavilion rect (meeting room). */
  warRoom: Rect;
  /** Guildmaster Command Pavilion rect (boss room). */
  bossPavilion: Rect;
  /** Extra clear plaza/promenade zones for ambient decor. */
  extra: Rect[];
  /** Star-topped Moogle Tent (bottom center) resting in a clear plaza/courtyard corner. */
  moogleTent: Point | null;
  /** Boco the Chocobo's open cobblestone promenade patrol spot. */
  chocobo: GuildChocoboSpot | null;
  /** Hovering/napping Moogle companion spots. */
  moogles: GuildMoogleSpot[];
}

/** Extract the Starlight Bazaar plan from a Layout (null on any other scenery). */
export function planOf(L: Layout): GuildPlan | null {
  const d = L.themeData as Partial<GuildPlan> | undefined;
  return d && d.guild === true ? (d as GuildPlan) : null;
}

/** Prefix for squeeze-in desk-group spot ids (never `desk-`: those are real desks). */
export const NOOK_PREFIX = "nook-";

const STALL_COLORS: readonly StallColor[] = ["crimson", "sapphire", "emerald", "gold"];
const STALL_KINDS: readonly StallKind[] = ["alchemy", "runes", "blades", "curios"];

const overlaps = (a: Rect, b: Rect, pad = 0): boolean => a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;

/** Derive 48px-wide striped market stall bays from the layout's desk pods. */
function stallsFromPods(pods: readonly Rect[]): GuildStall[] {
  const stalls: GuildStall[] = [];
  pods.forEach((pod, rowIdx) => {
    const cols = Math.max(1, Math.round(pod.w / 48));
    const colW = Math.floor(pod.w / cols);
    for (let c = 0; c < cols; c++) {
      const idx = rowIdx * 3 + c;
      stalls.push({
        x: pod.x + c * colW,
        y: pod.y,
        w: c === cols - 1 ? pod.w - c * colW : colW,
        h: pod.h,
        color: STALL_COLORS[idx % STALL_COLORS.length]!,
        kind: STALL_KINDS[idx % STALL_KINDS.length]!,
      });
    }
  });
  return stalls;
}

/** Stone arcade archways along the north wall: framing windows plus blind arches in free bays. */
function archwaysFor(L: Layout, wallTv: Rect | null): Rect[] {
  const w = L.wall;
  const avoid: Rect[] = [
    w.pinboard,
    w.calendar,
    w.status,
    w.door,
    w.legendNote,
    { x: w.clock.x - w.clock.r - 3, y: w.clock.y - w.clock.r - 3, w: w.clock.r * 2 + 6, h: w.clock.r * 2 + 6 },
  ];
  if (wallTv) {
    avoid.push({ x: wallTv.x - 16, y: wallTv.y - 4, w: wallTv.w + 32, h: wallTv.h + 10 });
  }
  const out: Rect[] = [];
  // Frame every north-wall window with a carved limestone archway.
  for (const win of w.windows) {
    const sg = L.segments.find((s) => win.x >= s.x0 && win.x < s.x1) ?? L.segments[0]!;
    const ax = Math.max(sg.x0 + 2, win.x - 4);
    const ax1 = Math.min(sg.x1 - 2, win.x + win.w + 4);
    const ay = Math.max(3, win.y - 4);
    const ah = Math.min(sg.depth - 12 - ay, win.h + 8);
    if (ax1 - ax >= 18 && ah >= 16) out.push({ x: ax, y: ay, w: ax1 - ax, h: ah });
  }
  // Fill remaining clear wall stretches with blind arcade arches.
  for (const sg of L.segments) {
    const archW = 22;
    const archH = Math.max(20, sg.depth - 20);
    let x = sg.x0 + 6;
    while (x + archW <= sg.x1 - 6) {
      const r: Rect = { x, y: 6, w: archW, h: archH };
      const blocked = avoid.some((a) => overlaps(r, a, 2)) || out.some((o) => overlaps(r, o, 3)) || w.pillars.some((p) => r.x < p + 6 && r.x + r.w > p - 6);
      if (blocked) {
        x += 4;
      } else {
        out.push(r);
        x += archW + 10;
      }
    }
  }
  out.sort((a, b) => a.x - b.x);
  return out;
}

/** Build a segment-level walkway obstacle checker so decor & walls never collide with traffic. */
function makeClearChecker(L: Layout, extraBlocked: Rect[]) {
  const segBoxes: Rect[] = [];
  const addPath = (pts: readonly Point[] | undefined) => {
    if (!pts) return;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!;
      const b = pts[i]!;
      segBoxes.push({
        x: Math.min(a.x, b.x) - 6,
        y: Math.min(a.y, b.y) - 6,
        w: Math.abs(b.x - a.x) + 12,
        h: Math.abs(b.y - a.y) + 12,
      });
    }
  };
  for (const s of L.spots) addPath(s.path);
  addPath(L.entrancePath);
  addPath(L.boss.way);
  if (L.boss.toys?.green) addPath([L.boss.seat, ...L.boss.toys.green.walk]);

  const walled = L.rooms.filter((r) => r.walls).map((r) => r.rect);
  const propBoxes: Rect[] = L.props.filter((p) => p.kind !== "glass-front").map((p) => ({ x: p.x, y: p.y, w: p.w ?? 26, h: Math.max(14, p.z - p.y) }));
  const deskBoxes: Rect[] = L.desks.map((d) => ({ x: d.x - 2, y: d.y - 12, w: 52, h: 52 }));
  const spotBoxes: Rect[] = L.spots.map((s) => ({ x: s.x - 9, y: s.y - 20, w: 18, h: 24 }));
  const placed: Rect[] = [...extraBlocked];

  const clearOfTraffic = (r: Rect): boolean => {
    if (r.x < 4 || r.y < 4 || r.x + r.w > L.W - 4 || r.y + r.h > L.H - 4) return false;
    for (const sg of L.segments) {
      if (r.x + r.w > sg.x0 && r.x < sg.x1 && r.y < sg.depth + 2) return false;
    }
    for (const hy of L.net.halls) if (r.y < hy + 9 && r.y + r.h > hy - 9) return false;
    for (const ax of L.net.aisles) if (r.x < ax + 9 && r.x + r.w > ax - 9) return false;
    if (walled.some((w) => overlaps(r, w, 4))) return false;
    if (segBoxes.some((s) => overlaps(r, s, 0))) return false;
    if (spotBoxes.some((s) => overlaps(r, s, 0))) return false;
    return true;
  };

  const isClear = (r: Rect, allowEventArea = false): boolean => {
    if (!clearOfTraffic(r)) return false;
    if (!allowEventArea && overlaps(r, L.eventArea, 2)) return false;
    if (deskBoxes.some((d) => overlaps(r, d, 2))) return false;
    if (propBoxes.some((p) => overlaps(r, p, 2))) return false;
    if (L.pokeables.some((p) => overlaps(r, p.rect, 2))) return false;
    if (L.pods.some((p) => overlaps(r, p, 2))) return false;
    if (placed.some((p) => overlaps(r, p, 3))) return false;
    return true;
  };

  const claim = (r: Rect) => placed.push(r);
  return { isClear, clearOfTraffic, claim };
}

/** Add squeeze-in plaza benches/stools as spare desk-group spots when thread count exceeds real desks. */
function addPlazaNooks(
  b: Builder,
  candidates: { x: number; y: number; seat: "bench" | "stool"; path: Point[]; activity: string }[],
  limit: number,
): GuildNook[] {
  const nooks: GuildNook[] = [];
  for (const c of candidates) {
    if (nooks.length >= limit) break;
    const id = `${NOOK_PREFIX}${nooks.length}`;
    b.spot({
      id,
      kind: "bench",
      group: "desk",
      x: c.x,
      y: c.y,
      facing: "front",
      pose: "sit-desk-front",
      path: c.path,
      activity: c.activity,
      lift: 2,
      spare: true,
    });
    nooks.push({ id, x: c.x, y: c.y, seat: c.seat });
  }
  return nooks;
}

/** Places tried for the companions, in order of preference (the open floor is searched after them). */
interface CompanionCandidates {
  tent: Point[];
  chocobo: Point[];
  tavern: Point[];
}

/**
 * Find floor for the Moogle Tent, Boco and the Moogles: off walkways, spots, furniture,
 * walled rooms and the fountain, and preferably not standing in front of the fountain.
 * Claims what it uses in `checker`.
 */
function placeCompanions(
  L: Layout,
  checker: ReturnType<typeof makeClearChecker>,
  fo: GuildPlan["fountain"],
  areas: { square: readonly Rect[]; tavern: readonly Rect[] },
  candidates: CompanionCandidates,
): Pick<GuildPlan, "moogleTent" | "chocobo" | "moogles"> {
  const pots: Rect[] = L.plants
    .filter((p) => p.sprite !== "HANGING_PLANT")
    .map((p) => ({ x: p.x, y: p.z - 12, w: p.sprite === "LARGE_PLANT" ? 32 : 16, h: 14 }));
  // Nobody plants themselves between the couch and the TV.
  const view: Rect = { x: Math.min(L.tv.x, L.couch.x), y: L.tv.y, w: Math.max(L.tv.w, L.couch.w), h: L.couch.y + L.couch.h - L.tv.y };
  const clear = (r: Rect, onEventArea: boolean) => checker.isClear(r, onEventArea) && !overlaps(r, view, 4) && !pots.some((p) => overlaps(r, p, 1));
  /** Would something this wide and tall, feet at y, stand in front of the basin? */
  const hidesFountain = (x0: number, x1: number, y: number, h: number) => y > fo.y && y - h < fo.y + fo.ry && x0 < fo.x + fo.rx && x1 > fo.x - fo.rx;

  const gridOf = (rects: readonly Rect[]): Point[] => {
    const out: Point[] = [];
    for (const a of rects) {
      for (let y = a.y + 6; y <= a.y + a.h - 4; y += 4) for (let x = a.x + 6; x <= a.x + a.w - 6; x += 4) out.push({ x, y });
    }
    return out;
  };
  // Each looks in its own part of the bazaar first, then in the others, then on any open floor.
  const anywhere: Rect = { x: 6, y: 60, w: L.W - 12, h: L.H - 66 };
  const square = gridOf([...areas.square, ...areas.tavern, anywhere]);
  const tavern = gridOf([...areas.tavern, ...areas.square, anywhere]);
  /** The first place that passes, from the strictest rules to the loosest. */
  const find = <T>(first: readonly Point[], grid: readonly Point[], fits: (p: Point, onEventArea: boolean, beforeFountain: boolean) => T | null): T | null => {
    for (const [onEventArea, beforeFountain] of [
      [false, false],
      [true, false],
      [true, true],
    ] as const) {
      for (const p of [...first, ...grid]) {
        const hit = fits({ x: Math.round(p.x), y: Math.round(p.y) }, onEventArea, beforeFountain);
        if (hit) return hit;
      }
    }
    return null;
  };

  const tentBox = (p: Point): Rect => ({ x: p.x - 11, y: p.y - 14, w: 22, h: 16 });
  const moogleBox = (p: Point): Rect => ({ x: p.x - 5, y: p.y - 5, w: 10, h: 8 });
  const moogleFits = (p: Point, onEventArea: boolean, beforeFountain: boolean): Point | null =>
    clear(moogleBox(p), onEventArea) && (beforeFountain || !hidesFountain(p.x - 7, p.x + 7, p.y, 21)) ? p : null;

  // The tent, somewhere with room for Stiltz to hover right beside it.
  const camp = find(candidates.tent, square, (p, onEventArea, beforeFountain) => {
    if (!clear(tentBox(p), onEventArea) || (!beforeFountain && hidesFountain(p.x - 11, p.x + 11, p.y, 22))) return null;
    for (const dx of [-19, 19]) {
      const beside = moogleFits({ x: p.x + dx, y: p.y + 1 }, onEventArea, beforeFountain);
      if (beside) return { tent: p, beside };
    }
    return null;
  });
  const moogles: GuildMoogleSpot[] = [];
  const addMoogle = (p: Point | null, tone: MoogleTone, role: GuildMoogleSpot["role"]) => {
    if (!p) return;
    moogles.push({ id: `moogle-${moogles.length}`, x: p.x, y: p.y, tone, role });
    checker.claim(moogleBox(p));
  };
  if (camp) checker.claim(tentBox(camp.tent));

  // Boco: the longest strut that fits, his body (`side` either way of his feet) clear at both ends.
  const boco = (side: number, half: number) =>
    find(candidates.chocobo, square, (p, onEventArea, beforeFountain) => {
      const x0 = p.x - half;
      const x1 = p.x + half;
      if (!beforeFountain && hidesFountain(x0 - side, x1 + side, p.y, 30)) return null;
      const box: Rect = { x: x0 - side, y: p.y - 6, w: x1 - x0 + side * 2, h: 8 };
      return clear(box, onEventArea) ? { spot: { x: p.x, y: p.y, x0, x1 }, box } : null;
    });
  // Stiltz's place counts as taken while the others are found theirs.
  if (camp) checker.claim(moogleBox(camp.beside));
  const strut = boco(12, 16) ?? boco(12, 12) ?? boco(10, 10) ?? boco(6, 10);
  if (strut) checker.claim(strut.box);

  const besideFountain = [18, 22, 14].flatMap((d) => [-1, 1].map((s) => ({ x: fo.x + s * (fo.rx + d), y: fo.y + 2 })));
  const nearFountain = square
    .filter((p) => Math.hypot(p.x - fo.x, p.y - fo.y) < fo.rx + 60)
    .sort((a, b) => Math.hypot(a.x - fo.x, a.y - fo.y) - Math.hypot(b.x - fo.x, b.y - fo.y));
  addMoogle(find([...besideFountain, ...nearFountain], square, moogleFits), "white", "fountain");
  if (camp) addMoogle(camp.beside, "lavender", "tent");
  addMoogle(find(candidates.tavern, tavern, moogleFits), "sage", "tavern");
  return { moogleTent: camp?.tent ?? null, chocobo: strut?.spot ?? null, moogles };
}

/**
 * Populate Starlight Bazaar's architectural GuildPlan metadata and attach `L.walls`
 * so open-floor plaza routing stays cleanly around the fountain, crystal pylons,
 * lantern posts, and merchant stands.
 */
function finalizeGuild(
  L: Layout,
  spec: {
    wallD: number;
    plaza: Rect;
    fountain: { x: number; y: number; rx: number; ry: number };
    wallTv: Rect | null;
    nooks: GuildNook[];
    extra: Rect[];
    merchantCandidates: GuildMerchant[];
    lanternCandidates: Point[];
    crystalCandidates: GuildCrystal[];
    /** Tried only when fewer than two of the above fit, before scanning the floor. */
    spareLanterns?: Point[];
    spareCrystals?: GuildCrystal[];
    companions: CompanionCandidates;
  },
): Layout {
  const fo = spec.fountain;
  const fountainBox: Rect = {
    x: fo.x - fo.rx - 4,
    y: fo.y - fo.ry - 4,
    w: fo.rx * 2 + 8,
    h: fo.ry * 2 + 8,
  };
  const checker = makeClearChecker(L, [fountainBox]);

  // Merchants: stand at counter/alcove posts off walkways (never blocking paths or walled rooms).
  const merchants: GuildMerchant[] = [];
  const wallObstacles: Rect[] = [];
  if (checker.clearOfTraffic(fountainBox)) {
    wallObstacles.push(fountainBox);
  }
  for (const m of spec.merchantCandidates) {
    const box: Rect = { x: m.x - 6, y: m.y - 8, w: 12, h: 10 };
    if (m.x < 8 || m.x > L.W - 8 || m.y < spec.wallD - 2 || m.y > L.H - 6) continue;
    // Keep merchants strictly off walkways, spots, and walled rooms.
    if (!checker.clearOfTraffic(box)) continue;
    merchants.push(m);
    checker.claim(box);
    wallObstacles.push(box);
  }

  // The Moogle Tent, Boco and the Moogles choose before the lanterns and crystals: they need more floor.
  const companions = placeCompanions(L, checker, fo, { square: [spec.plaza, ...spec.extra], tavern: [L.waiting, L.kitchen] }, spec.companions);
  if (companions.moogleTent) {
    // People walk round the canvas, but may brush past its guy ropes.
    const { x, y } = companions.moogleTent;
    wallObstacles.push({ x: x - 9, y: y - 8, w: 18, h: 9 });
  }

  /** Is a prop drawn over `r` clear of the north wall (the pole and spire of tall ones too) and of the wall TV? */
  const clearOfWall = (r: Rect): boolean =>
    !L.segments.some((sg) => r.x + r.w > sg.x0 && r.x < sg.x1 && r.y < sg.depth) &&
    !(spec.wallTv && overlaps(r, { x: spec.wallTv.x - 4, y: spec.wallTv.y - 6, w: spec.wallTv.w + 8, h: spec.wallTv.h + 12 }));

  // Lantern posts: curated spots first, then clean plaza/courtyard perimeter fallbacks.
  const lanternPosts: Point[] = [];
  const tryLantern = (pt: Point, minDist = 32): boolean => {
    const box: Rect = { x: pt.x - 3, y: pt.y - 4, w: 6, h: 6 };
    if (!checker.isClear(box)) return false;
    // The post is drawn 10px wide and 30px above its foot.
    if (!clearOfWall({ x: pt.x - 5, y: pt.y - 31, w: 10, h: 33 })) return false;
    if (lanternPosts.some((o) => Math.hypot(o.x - pt.x, o.y - pt.y) < minDist)) return false;
    lanternPosts.push(pt);
    checker.claim(box);
    wallObstacles.push(box);
    return true;
  };
  for (const pt of spec.lanternCandidates) tryLantern(pt);
  for (const pt of spec.spareLanterns ?? []) if (lanternPosts.length < 2) tryLantern(pt);
  if (lanternPosts.length < 2) {
    // Fallback scan inside the plaza & waiting alcove corners so even compact viewports have street lamps.
    for (const area of [spec.plaza, L.waiting]) {
      for (let y = area.y + 8; y <= area.y + area.h - 8 && lanternPosts.length < 3; y += 12) {
        for (let x = area.x + 8; x <= area.x + area.w - 8 && lanternPosts.length < 3; x += 18) {
          tryLantern({ x, y }, 38);
        }
      }
    }
  }

  // Phantasy Star crystal pylons: around the Aether Vault & plaza corners, with clean fallbacks.
  const crystals: GuildCrystal[] = [];
  const tones: readonly CrystalTone[] = ["cyan", "violet", "magenta"];
  const tryCrystal = (cr: GuildCrystal, minDist = 24): boolean => {
    const box: Rect = { x: cr.x - 4, y: cr.y - 4, w: 8, h: 8 };
    if (!checker.isClear(box)) return false;
    // Account for crystal visual spire height (22px tall / 17px std above foot) vs fountain rim & concentric stonework.
    const visH = cr.tall ? 22 : 17;
    const hitFountain = Math.abs(cr.x - fo.x) < fo.rx + 18 && cr.y + 2 > fo.y - fo.ry - 7 && cr.y - visH < fo.y + fo.ry + 10;
    if (hitFountain) return false;
    if (!clearOfWall({ x: cr.x - 6, y: cr.y - visH, w: 12, h: visH + 3 })) return false;
    // Boco (30px tall) would strut in front of it, or it would stand in front of him.
    const ch = companions.chocobo;
    if (ch && Math.abs(cr.x - ch.x) < Math.max(18, (ch.x1 - ch.x0) / 2 + 18) && cr.y > ch.y - 32 && cr.y < ch.y + visH) return false;
    if (crystals.some((o) => Math.hypot(o.x - cr.x, o.y - cr.y) < minDist)) return false;
    crystals.push(cr);
    checker.claim(box);
    wallObstacles.push(box);
    return true;
  };
  for (const cr of spec.crystalCandidates) tryCrystal(cr);
  for (const cr of spec.spareCrystals ?? []) if (crystals.length < 2) tryCrystal(cr);
  if (crystals.length < 2) {
    // Scan cleanly around the Aether Vault perimeter and open plaza corners.
    const scanAreas: Rect[] = [];
    if (L.server) {
      scanAreas.push({
        x: Math.max(6, L.server.x - 24),
        y: Math.max(spec.wallD + 4, L.server.y - 22),
        w: L.server.w + 48,
        h: L.server.h + 44,
      });
    }
    scanAreas.push(spec.plaza, L.waiting);
    for (const area of scanAreas) {
      for (let y = area.y + 6; y <= area.y + area.h - 6 && crystals.length < 4; y += 10) {
        for (let x = area.x + 6; x <= area.x + area.w - 6 && crystals.length < 4; x += 14) {
          tryCrystal({ x, y, tone: tones[crystals.length % tones.length]!, tall: crystals.length < 2 }, 28);
        }
      }
    }
  }

  // Carpets: Guildmaster pavilion royal rug, Waiting alcove woven carpet, Hearth runner.
  const bossR = L.boss.room;
  const bossCarpet: Rect = {
    x: bossR.x + Math.max(8, Math.round((bossR.w - Math.min(bossR.w - 20, 114)) / 2)),
    y: bossR.y + Math.min(20, Math.round(bossR.h * 0.18)),
    w: Math.max(40, Math.min(bossR.w - 20, 114)),
    h: Math.max(36, Math.min(bossR.h - 30, 68)),
  };
  const waitCarpet: Rect = {
    x: L.waiting.x + 4,
    y: L.waiting.y + 4,
    w: Math.max(20, L.waiting.w - 8),
    h: Math.max(20, L.waiting.h - 8),
  };
  const hearthCarpet: Rect = {
    x: Math.max(L.lounge.x + 4, L.couch.x - 12),
    y: Math.max(L.lounge.y + 4, L.couch.y - 26),
    w: Math.min(L.lounge.w - 8, L.couch.w + 24),
    h: Math.min(L.lounge.h - 6, L.couch.h + 30),
  };

  const plan: GuildPlan = {
    guild: true,
    wallD: spec.wallD,
    plaza: spec.plaza,
    fountain: fo,
    stalls: stallsFromPods(L.pods),
    merchants,
    lanternPosts,
    crystals,
    archways: archwaysFor(L, spec.wallTv),
    carpet: [bossCarpet, waitCarpet, hearthCarpet],
    nooks: spec.nooks,
    server: L.server,
    tavern: L.kitchen,
    warRoom: L.meeting,
    bossPavilion: L.boss.room,
    extra: spec.extra,
    ...companions,
  };

  L.themeData = plan;
  L.walls = wallObstacles;
  return L;
}

// ------------------------------------------------------------------ wide panels (H >= 340)

function buildGuildWide(W: number, H: number, threads: number): Layout {
  const b = new Builder();
  // Shallower walls and a tighter column of rooms below the avenue on compact panels.
  const compact = H < 410;
  // Column sizing: the center Starlight Plaza is 202 px wide at W = 540, just enough for the
  // hearth's arcade cabinet (buildLounge wants 201), flanked by Striped Market Stalls on the
  // west (152 px keeps the tavern's oven) and the War-Table & Guildmaster Pavilions on the east.
  const podCols = clamp(Math.floor((W * 0.29) / 48), 3, 5);
  const c1x = 6;
  const c1w = Math.max(152, podCols * 48);
  const a12 = c1x + c1w + 8;
  const c3w = clamp(Math.round(W * 0.26), 142, 224);
  const c3x = W - 6 - c3w;
  const a23 = c3x - 8;
  const c2x = a12 + 8;
  const c2w = a23 - 8 - c2x;

  // Stepped Northern Guild Arcade: central Scrying Arch deeper for the Guild Crier board.
  // The eastern stretch starts before the promenade (a23), so it holds the legend and the gate.
  const d1 = compact ? 56 : 62;
  const d2 = compact ? 60 : 76;
  const d3 = compact ? 56 : 64;
  const segments: WallSegment[] = [
    { x0: 0, x1: a12 + 12, depth: d1 },
    { x0: a12 + 12, x1: a23 - 30, depth: d2 },
    { x0: a23 - 30, x1: W, depth: d3 },
  ];

  const wantPods = Math.ceil((threads + 3) / (2 * podCols));
  const hy = compact
    ? clamp(Math.round(H * 0.61), d1 + POD_H + 10, H - 118)
    : clamp(Math.max(Math.round(H * 0.56), wantPods >= 2 ? d1 + 2 * POD_H + 10 : 0), d1 + POD_H + 10, H - 120);
  const net: Network = { halls: [hy], aisles: [a12, a23] };
  const leftAcc: Access = { hallY: hy, aisleX: a12 };
  const centerAcc: Access = { hallY: hy, aisleX: a23 };

  // ---- West column: Striped Market Stalls above the Grand Bazaar Avenue;
  // Apothecary & Tavern, optional extra stalls/games/archive, utilities & vault below.
  buildPods(b, { x: c1x, y: d1, w: c1w, h: hy - 8 - d1 }, leftAcc);
  let below: Rect = { x: c1x, y: hy + 10, w: c1w, h: H - 6 - (hy + 10) };
  // Compact: the vault takes the rest of the column (stools at the counter once their lane clears it).
  const kitchenH = compact ? (below.h >= 140 ? 80 : 70) : clamp(below.h, 66, 90);
  const kitchen: Rect = { x: c1x, y: below.y + 8, w: c1w, h: kitchenH - 8 };
  buildKitchen(b, kitchen, leftAcc);
  if (compact) {
    const vaultH = Math.min(48, H - 4 - (kitchen.y + kitchen.h + 4));
    buildServerRoom(b, { x: c1x + 8, y: H - 4 - vaultH, w: Math.min(c1w - 16, 132), h: vaultH });
  }
  below = { ...below, y: below.y + kitchenH + 8, h: compact ? 0 : below.h - kitchenH - 8 };

  let games: Rect | null = null;
  let gamesParts: ReturnType<typeof buildGames> | null = null;
  if (below.h >= POD_H && wantPods > b.pods.length) {
    buildPods(b, { ...below, h: POD_H }, leftAcc);
    below = { ...below, y: below.y + POD_H + 6, h: below.h - POD_H - 6 };
  }
  if (below.h >= 104) {
    games = { ...below, y: below.y + 6, h: Math.min(150, below.h - 46) };
    gamesParts = buildGames(b, games, leftAcc);
    const end = below.y + below.h;
    below = { ...below, y: games.y + games.h, h: end - (games.y + games.h) };
    if (below.h - 46 >= 96) {
      const lib: Rect = { ...below, y: below.y + 14, h: below.h - 46 - 14 };
      buildLibrary(b, lib, leftAcc);
      below = { ...below, y: lib.y + lib.h, h: end - (lib.y + lib.h) };
    }
  }
  const utilitiesAt = below.h >= 40 ? c1x + 4 : null;

  // ---- Center column: Hearth & Scrying Arch, Starlight Aether Fountain, Open Event Plaza;
  // Herald's Waiting Alcove (and Moonblossom Courtyard when tall) below the avenue.
  // Its speakers stay clear of the stone pier at a23 - 30.
  const tvW = Math.min(c2w - 84, 140);
  const tvH = Math.min(Math.round(tvW * 0.54), d2 - 14);
  const wallTv: Rect = { x: c2x + Math.round((c2w - tvW) / 2), y: d2 - tvH - 6, w: tvW, h: tvH };
  const loungeFull: Rect = { x: c2x, y: d2, w: c2w, h: hy - 8 - d2 };
  const loungeTop: Rect = { x: c2x, y: d2, w: c2w, h: Math.min(88, loungeFull.h) };
  const tvParts = buildLounge(b, loungeTop, centerAcc, wallTv, false, !gamesParts?.arcade);

  // Open cobblestone Starlight Plaza between the hearth props (finishing by y = 156) and Grand Bazaar Avenue.
  const plazaTop = Math.max(tvParts.fishtank.y + 62, tvParts.couch.y + tvParts.couch.h + 18);
  const needPlazaNooks = b.desks.length < threads;
  const plazaBot = needPlazaNooks && hy - 22 - plazaTop >= 84 ? hy - 22 : hy - 10;
  const plazaH = plazaBot - plazaTop;
  const plaza: Rect = { x: c2x, y: d2, w: c2w, h: hy - 6 - d2 };

  const extra: Rect[] = [];

  // The fountain in the middle of the square, the open event floor right below it.
  const roomyPlaza = plazaH >= 84;
  const rx = roomyPlaza ? clamp(Math.round(c2w * 0.1), 16, 26) : 16;
  const ry = roomyPlaza ? clamp(Math.round(rx * 0.52), 9, 13) : 8;
  const fx = c2x + Math.round(c2w / 2);
  const fy = plazaTop + ry + (roomyPlaza ? 10 : 6);
  const fountain = { x: fx, y: fy, rx, ry };
  const evY = fy + ry + 8;
  const sidePad = roomyPlaza ? (games === null && c2w >= 210 ? 34 : 14) : 12;
  const eventArea: Rect = { x: c2x + sidePad, y: evY, w: Math.max(64, c2w - sidePad * 2), h: Math.max(28, plazaBot - evY) };

  if (roomyPlaza) {
    // Cozy plaza nap cushions flanking the fountain when there is no games room.
    if (games === null && c2w >= 210 && fy - plazaTop >= 12) {
      for (const [i, bx] of [c2x + 16, c2x + c2w - 16].entries()) {
        if (Math.abs(bx - fx) < rx + 20) continue;
        const by = fy + 2;
        b.prop(`beanbag-${i + 1}`, i ? "beanbag-pink" : "beanbag-blue", bx - 13, by - 10, by - 6);
        b.poke(`beanbag-${i + 1}`, "beanbag", { x: bx - 13, y: by - 10, w: 26, h: 14 });
        b.spot({
          id: `beanbag-${i + 1}`,
          kind: "beanbag",
          group: "nap",
          x: bx,
          y: by,
          facing: "front",
          pose: "nap",
          path: [
            { x: bx, y: hy, c: true },
            { x: bx, y: by },
          ],
          activity: "napping beside the fountain",
        });
      }
    }
    if (plazaH >= 148) {
      extra.push({ x: c2x + 12, y: plazaTop + 4, w: Math.max(30, fx - rx - 20 - c2x), h: 42 });
      extra.push({ x: fx + rx + 12, y: plazaTop + 4, w: Math.max(30, c2x + c2w - 12 - (fx + rx + 12)), h: 42 });
    }
  }

  // Waiting Alcove & optional Moonblossom Courtyard below Grand Bazaar Avenue.
  const fullWait = H - 6 - (hy + 12);
  const hasGarden = fullWait - 162 - 16 >= 96;
  // Three stall bays in one row are only six desks: a market stall beside the alcove, off the
  // promenade, brings the busier bazaar up to the eight every floor plan must have.
  const cornerStall = b.desks.length < Math.min(threads, 8);
  const waiting: Rect = { x: c2x, y: hy + 12, w: cornerStall ? c2w - 54 : c2w, h: hasGarden ? 162 : fullWait };
  buildWaiting(b, waiting, hy);
  if (cornerStall) buildPods(b, { x: c2x + c2w - 48, y: hy + 12, w: 48, h: POD_H }, centerAcc);
  if (hasGarden) {
    const gardenRect: Rect = { x: c2x, y: waiting.y + waiting.h + 16, w: c2w, h: fullWait - 162 - 16 };
    buildGarden(b, gardenRect, leftAcc);
    extra.push(gardenRect);
  }

  // ---- East column: War-Table Cartographer Pavilion (+ Aether Crystal Vault when tall)
  // above the avenue; Guildmaster Command Pavilion below.
  const topH = hy - 8 - d3;
  const serverTop = topH >= 204;
  const meeting: Rect = { x: c3x, y: d3, w: c3w, h: serverTop ? Math.min(228, topH - 54) : topH };
  const whiteboard = buildMeeting(b, meeting, hy);
  if (serverTop) {
    const sy = meeting.y + meeting.h + 8;
    buildServerRoom(b, { x: c3x, y: sy, w: c3w - 28, h: Math.min(64, hy - 10 - sy) });
  }
  const bossRoom: Rect = { x: c3x, y: hy + 12, w: c3w, h: clamp(H - (compact ? 8 : 10) - (hy + 12), 100, 224) };
  const boss = buildBoss(b, bossRoom, hy);
  const underBoss = H - 6 - (bossRoom.y + bossRoom.h + 8);

  // Place Utilities & ensure the Aether Crystal Vault exists in every wide layout.
  if (utilitiesAt !== null) {
    utilities(b, H, utilitiesAt, hy, leftAcc.aisleX);
    const sh = Math.min(48, below.h - 4);
    if (!b.server && c1w - 80 >= 60 && sh >= 40) {
      buildServerRoom(b, { x: c1x + 78, y: H - 4 - sh, w: c1w - 80, h: sh });
    } else if (b.server) {
      const row: PlantPlacement["sprite"][] = ["PLANT", "POT", "PLANT_2", "CACTUS", "PLANT"];
      for (let i = 0, x = c1x + 84; x + 16 <= c1x + c1w - 4 && i < row.length; i++, x += 34) {
        b.plant(row[i]!, x, row[i] === "POT" ? H - 20 : H - 36, i % 2 === 0);
      }
    }
  }
  const podRows = Math.max(1, Math.floor((hy - 8 - d1 + 8) / POD_H));
  const podGapY = d1 + podRows * POD_H + 6;
  if (!b.server && hy - 12 - podGapY >= 44) {
    buildServerRoom(b, { x: c1x + 8, y: podGapY, w: Math.min(c1w - 16, 132), h: Math.min(56, hy - 12 - podGapY) });
  }
  if (underBoss >= 44) {
    const y = bossRoom.y + bossRoom.h + 8;
    if (!b.server) {
      buildServerRoom(b, { x: c3x, y, w: c3w, h: Math.min(56, underBoss) });
    } else {
      b.plant("LARGE_PLANT", c3x + 4, H - 52);
      b.plant("PLANT_2", c3x + c3w - 20, H - 36);
      extra.push({ x: c3x + 24, y: y + 4, w: Math.max(30, c3w - 48), h: Math.max(20, underBoss - 12) });
    }
  }

  // Squeeze-in bazaar nooks along the open northern curb of Grand Bazaar Avenue when threads > real desks.
  const nookCandidates: { x: number; y: number; seat: "bench" | "stool"; path: Point[]; activity: string }[] = [];
  if (b.desks.length < threads) {
    const ny = hy - 14;
    if (ny > fountain.y + fountain.ry + 10) {
      for (let x = c2x + 24; x <= c2x + c2w - 24; x += 26) {
        if (Math.abs(x - fountain.x) < fountain.rx + 12 && Math.abs(ny - fountain.y) < fountain.ry + 12) continue;
        nookCandidates.push({
          x,
          y: ny,
          seat: "bench",
          path: [
            { x, y: hy, c: true },
            { x, y: ny },
          ],
          activity: "scribing on a plaza bench",
        });
      }
    }
    // Additional spare stools along a spacious southern promenade when tall.
    if (underBoss >= 50 && b.server && b.server.y < bossRoom.y) {
      const sy = bossRoom.y + bossRoom.h + 26;
      for (let x = c3x + 30; x <= c3x + c3w - 30; x += 26) {
        nookCandidates.push({
          x,
          y: sy,
          seat: "stool",
          path: [
            { x: a23, y: hy, c: true },
            { x: a23, y: sy + 10 },
            { x, y: sy + 10 },
            { x, y: sy },
          ],
          activity: "working at a courtyard stool",
        });
      }
    }
  }
  const nooks = addPlazaNooks(b, nookCandidates, Math.max(0, threads - b.desks.length));

  if (!serverTop) b.plant("PLANT", W - 18, hy - 26);

  const L = finish(b, W, H, false, segments, net, {
    meeting,
    whiteboard,
    boss,
    waiting,
    kitchen,
    lounge: loungeFull,
    games,
    eventArea,
    tvParts,
    gamesParts,
    // In from the promenade: at a12 the gate would stand on the calendar on narrow panels.
    doorX: a23,
    lamp: boss.lamp,
    wallTv,
    // Right of the gate, left of the panel's buttons.
    clockX: Math.min(W - 88, a23 + 28),
  });
  // Off the stone pier.
  L.wall.legendNote.x += 2;

  // Candidate positions for Starlight Bazaar's merchants, street lanterns, and aether crystal pylons.
  const merchantCandidates: GuildMerchant[] = [
    // Apothecary behind the tavern counter
    {
      id: "merchant-apothecary",
      x: kitchen.x + Math.min(54, Math.round(kitchen.w * 0.42)),
      y: kitchen.y + 4,
      facing: "front",
      role: "apothecary",
      kind: "alchemy",
      color: "emerald",
      x0: kitchen.x + 28,
      x1: kitchen.x + Math.min(kitchen.w - 56, 108),
    },
    // Herald standing beside the waiting alcove reception bell
    {
      id: "merchant-herald",
      x: waiting.x + waiting.w - 22,
      y: waiting.y + 24,
      facing: "front",
      role: "herald",
      kind: "runes",
      color: "sapphire",
    },
    // Bazaar smith / curio merchant at the plaza north-east or north-west corner
    {
      id: "merchant-curios",
      // (in the corner on compact panels, where the Moogle Tent has the west shoulder)
      x: compact ? c2x + 14 : c2x + Math.round(c2w * 0.25),
      y: plazaTop + 6,
      facing: "front",
      role: "smith",
      kind: "curios",
      color: "gold",
    },
  ];

  const lanternCandidates: Point[] = [
    { x: fountain.x - fountain.rx - 14, y: fountain.y },
    { x: fountain.x + fountain.rx + 14, y: fountain.y },
    { x: c2x + 10, y: plazaTop + 6 },
    { x: c2x + c2w - 10, y: plazaTop + 6 },
    { x: c2x + 12, y: waiting.y + 12 },
    { x: c2x + c2w - 12, y: waiting.y + waiting.h - 14 },
    { x: c2x + 10, y: hy - 14 },
    { x: c2x + c2w - 10, y: hy - 14 },
  ];

  const crystalCandidates: GuildCrystal[] = [];
  if (L.server) {
    crystalCandidates.push(
      { x: L.server.x + L.server.w + 10, y: L.server.y + 10, tone: "cyan", tall: true },
      { x: L.server.x - 10, y: L.server.y + 10, tone: "violet", tall: true },
      { x: L.server.x + 12, y: L.server.y - 10, tone: "cyan", tall: true },
      { x: L.server.x + L.server.w - 12, y: L.server.y + L.server.h + 10, tone: "magenta" },
    );
  }
  crystalCandidates.push(
    { x: fountain.x - fountain.rx - 28, y: fountain.y - 4, tone: "cyan", tall: true },
    { x: fountain.x + fountain.rx + 28, y: fountain.y - 4, tone: "violet", tall: true },
    { x: c2x + 42, y: plazaTop + 8, tone: "cyan", tall: true },
    { x: c2x + c2w - 42, y: plazaTop + 8, tone: "violet", tall: true },
    { x: fountain.x, y: fountain.y - fountain.ry - 10, tone: "magenta" },
  );

  const shoulderY = fy + 8;
  return finalizeGuild(L, {
    wallD: d1,
    plaza,
    fountain,
    wallTv,
    nooks,
    extra,
    merchantCandidates,
    lanternCandidates,
    crystalCandidates,
    // On the plaza's west and east edges, beside the event floor: clear of the TV and of Boco.
    spareLanterns: [
      { x: c2x + 6, y: fy + 24 },
      { x: c2x + c2w - 6, y: fy + 20 },
    ],
    spareCrystals: [{ x: c2x + c2w - 6, y: fy + (compact ? 30 : 54), tone: "violet", tall: true }],
    companions: {
      // The plaza's west shoulder for the tent, its east one for Boco.
      tent: [
        { x: c2x + 42, y: shoulderY },
        { x: c2x + 48, y: shoulderY },
        { x: c2x + c2w - 42, y: shoulderY },
      ],
      chocobo: [
        { x: Math.round((fx + rx + c2x + c2w) / 2), y: shoulderY },
        { x: Math.round((fx + rx + c2x + c2w) / 2) - 8, y: shoulderY },
      ],
      tavern: [
        { x: waiting.x + 24, y: waiting.y + 25 },
        { x: waiting.x + 20, y: waiting.y + 25 },
      ],
    },
  });
}

// ------------------------------------------------------------------ very short wide panels (H < 340)

function buildGuildShort(W: number, H: number, threads: number): Layout {
  const b = new Builder();
  const podCols = clamp(Math.floor((W * 0.32) / 48), 4, 6);
  const c1x = 6;
  const c1w = podCols * 48;
  const a12 = c1x + c1w + 8;
  const c3w = clamp(Math.round(W * 0.25), 150, 210);
  const c3x = W - 6 - c3w;
  const a23 = c3x - 8;
  const c2x = a12 + 8;
  const c2w = a23 - 8 - c2x;

  const d1 = 56;
  const d2 = 62;
  const d3 = 56;
  const segments: WallSegment[] = [
    { x0: 0, x1: a12 + 12, depth: d1 },
    { x0: a12 + 12, x1: a23 - 2, depth: d2 },
    { x0: a23 - 2, x1: W, depth: d3 },
  ];

  const hy = clamp(Math.round(H * 0.57), d1 + POD_H + 10, H - 114);
  const net: Network = { halls: [hy], aisles: [a12, a23] };
  const leftAcc: Access = { hallY: hy, aisleX: a12 };
  const centerAcc: Access = { hallY: hy, aisleX: a23 };

  // Above Grand Bazaar Avenue: Market Stalls, Hearth + Arcade + Fountain + Event Plaza, War Room.
  buildPods(b, { x: c1x, y: d1, w: c1w, h: hy - 8 - d1 }, leftAcc);

  const tvW = Math.min(c2w - 50, 120);
  const tvH = Math.min(Math.round(tvW * 0.52), d2 - 14);
  const wallTv: Rect = { x: c2x + Math.round((c2w - tvW) / 2), y: d2 - tvH - 6, w: tvW, h: tvH };
  const lounge: Rect = { x: c2x, y: d2, w: c2w, h: hy - 8 - d2 };
  const tvParts = buildLounge(b, lounge, centerAcc, wallTv, false, true);

  // Compact Starlight Aether Fountain tucked in the south-west corner of the square, clear of
  // piano lane (y = 130) and eventArea on the east.
  const fountain = { x: c2x + 24, y: hy - 20, rx: 12, ry: 7 };
  const evY = Math.min(tvParts.couch.y + tvParts.couch.h + 6, hy - 38);
  const eventArea: Rect = {
    x: c2x + 46,
    y: evY,
    w: Math.max(64, c2w - 60),
    h: Math.max(28, hy - 10 - evY),
  };

  const meeting: Rect = { x: c3x, y: d3, w: c3w, h: hy - 8 - d3 };
  const whiteboard = buildMeeting(b, meeting, hy);

  // Below Grand Bazaar Avenue: Tavern + Aether Crystal Vault, Waiting Alcove, Guildmaster Pavilion.
  const belowY = hy + 10;
  const belowH = H - 6 - belowY;
  const kitchenH = belowH >= 148 ? 74 : 60;
  const kitchen: Rect = { x: c1x, y: belowY + 8, w: c1w, h: kitchenH };
  buildKitchen(b, kitchen, leftAcc);
  const vaultTop = kitchen.y + kitchen.h + 4;
  if (H - 4 - vaultTop >= 40) {
    buildServerRoom(b, { x: c1x + 8, y: H - 4 - Math.min(48, H - 4 - vaultTop), w: Math.min(c1w - 16, 132), h: Math.min(48, H - 4 - vaultTop) });
  }

  const waiting: Rect = { x: c2x, y: hy + 12, w: c2w, h: H - 6 - (hy + 12) };
  buildWaiting(b, waiting, hy);

  const bossRoom: Rect = { x: c3x, y: hy + 12, w: c3w, h: H - 8 - (hy + 12) };
  const boss = buildBoss(b, bossRoom, hy);

  // Spare plaza nooks when needed at 28 threads on short panels.
  const nookCandidates: { x: number; y: number; seat: "bench" | "stool"; path: Point[]; activity: string }[] = [];
  if (b.desks.length < threads) {
    const ny = hy - 14;
    for (let x = c2x + 56; x <= c2x + c2w - 20; x += 26) {
      nookCandidates.push({
        x,
        y: ny,
        seat: "bench",
        path: [
          { x, y: hy, c: true },
          { x, y: ny },
        ],
        activity: "scribing on a plaza bench",
      });
    }
  }
  const nooks = addPlazaNooks(b, nookCandidates, Math.max(0, threads - b.desks.length));

  const L = finish(b, W, H, false, segments, net, {
    meeting,
    whiteboard,
    boss,
    waiting,
    kitchen,
    lounge,
    games: null,
    eventArea,
    tvParts,
    gamesParts: null,
    doorX: a12,
    lamp: boss.lamp,
    wallTv,
  });

  return finalizeGuild(L, {
    wallD: d1,
    plaza: lounge,
    fountain,
    wallTv,
    nooks,
    extra: [],
    merchantCandidates: [
      {
        id: "merchant-apothecary",
        x: kitchen.x + Math.min(54, Math.round(kitchen.w * 0.42)),
        y: kitchen.y + 4,
        facing: "front",
        role: "apothecary",
        kind: "alchemy",
        color: "emerald",
      },
      {
        id: "merchant-herald",
        x: waiting.x + waiting.w - 22,
        y: waiting.y + 24,
        facing: "front",
        role: "herald",
        kind: "runes",
        color: "sapphire",
      },
    ],
    lanternCandidates: [
      { x: c2x + 10, y: hy - 14 },
      { x: c2x + c2w - 10, y: hy - 14 },
      { x: c2x + 10, y: waiting.y + 12 },
    ],
    crystalCandidates: L.server
      ? [
          { x: L.server.x + L.server.w + 8, y: L.server.y + 20, tone: "cyan", tall: true },
          { x: c2x + c2w - 12, y: hy - 16, tone: "violet" },
        ]
      : [{ x: c2x + c2w - 12, y: hy - 16, tone: "cyan" }],
    companions: { tent: [], chocobo: [], tavern: [{ x: waiting.x + 24, y: waiting.y + 25 }] },
  });
}

// ------------------------------------------------------------------ phone portrait panels

function buildGuildPortrait(W: number, H: number, threads: number): Layout {
  const b = new Builder();
  const aisleX = W - 8;
  const innerW = W - 20;
  const x0 = 6;
  const s0End = Math.round(W * 0.42);
  const s1End = Math.min(Math.round(W * 0.75), W - 98);
  const segments: WallSegment[] = [
    { x0: 0, x1: s0End, depth: 62 },
    { x0: s0End, x1: s1End, depth: 54 },
    { x0: s1End, x1: W, depth: 66 },
  ];
  const top = 66;
  const gap = 16;

  type Row = { kind: "podA" | "kitchenMeeting" | "lounge" | "podB" | "games" | "waitingBoss" | "library"; min: number; grow: number };
  const podCols = Math.max(2, Math.floor(innerW / 48));
  const rows: Row[] = [
    { kind: "podA", min: POD_H, grow: 0 },
    { kind: "kitchenMeeting", min: 112, grow: 1 },
    { kind: "lounge", min: 136, grow: 1 },
    { kind: "waitingBoss", min: 136, grow: 1.5 },
  ];
  const optional: Row[] = [
    { kind: "podB", min: POD_H, grow: 0 },
    { kind: "games", min: 88, grow: 0.5 },
    { kind: "library", min: 86, grow: 0.3 },
  ];
  const needPods = Math.ceil((threads + 3) / (2 * podCols));
  const used = () => rows.reduce((s, r) => s + r.min, 0) + gap * rows.length;
  for (const o of optional) {
    if (o.kind === "podB" && needPods < 2 && H - top - used() < o.min + gap + 220) continue;
    if (top + used() + o.min + gap <= H - 6) rows.splice(rows.length - 1, 0, o);
  }

  const extraH = Math.max(0, H - 6 - top - used());
  const growSum = rows.reduce((s, r) => s + r.grow, 0) || 1;
  const halls: number[] = [];
  let y = top;

  let kitchen: Rect | null = null;
  let lounge: Rect | null = null;
  let meeting: Rect | null = null;
  let whiteboard: Rect | null = null;
  let waiting: Rect | null = null;
  let boss: Layout["boss"] | null = null;
  let games: Rect | null = null;
  let gamesParts: ReturnType<typeof buildGames> | null = null;
  let tvParts: ReturnType<typeof buildLounge> | null = null;

  const plan: { row: Row; rect: Rect; hallY: number }[] = [];
  for (const row of rows) {
    const h = row.min + Math.floor((extraH * row.grow) / growSum);
    const rect: Rect = { x: x0, y, w: innerW, h };
    const hallY = row.kind === "waitingBoss" ? y - gap / 2 : y + h + gap / 2;
    plan.push({ row, rect, hallY });
    if (row.kind !== "waitingBoss") halls.push(y + h + gap / 2);
    y += h + gap;
  }

  const net: Network = { halls: [...new Set(halls)], aisles: [aisleX] };
  for (const { row, rect, hallY } of plan) {
    const acc: Access = { hallY, aisleX };
    switch (row.kind) {
      case "podA":
      case "podB":
        buildPods(b, { ...rect, h: Math.min(rect.h, POD_H) }, acc);
        break;
      case "kitchenMeeting": {
        const kw = Math.round(rect.w * 0.54);
        kitchen = { x: rect.x, y: rect.y, w: kw - 6, h: rect.h };
        buildKitchen(b, { ...kitchen, y: kitchen.y + 10, h: kitchen.h - 10 }, { hallY, aisleX: rect.x + kw - 1 });
        meeting = { x: rect.x + kw + 4, y: rect.y, w: rect.w - kw - 4, h: rect.h - 4 };
        whiteboard = buildMeeting(b, meeting, hallY);
        break;
      }
      case "lounge":
        lounge = rect;
        tvParts = buildLounge(b, rect, acc, null, !rows.some((r) => r.kind === "games" || r.kind === "library"), !rows.some((r) => r.kind === "games"));
        break;
      case "games":
        games = rect;
        gamesParts = buildGames(b, { ...rect, y: rect.y + 6, h: rect.h - 6 }, acc);
        break;
      case "library":
        buildLibrary(b, { ...rect, y: rect.y + 8, h: rect.h - 8 }, acc);
        break;
      case "waitingBoss": {
        const ww = Math.round(rect.w * 0.56);
        waiting = { x: rect.x, y: rect.y + 4, w: ww - 4, h: rect.h - 54 };
        buildWaiting(b, waiting, hallY);
        const bossRoom: Rect = {
          x: rect.x + ww + 4,
          y: rect.y + 4,
          w: rect.w - ww - 4,
          h: Math.min(rect.h - 8, H - 4 - (rect.y + 4)),
        };
        boss = buildBoss(b, bossRoom, hallY);
        break;
      }
    }
  }

  // Down between the waiting alcove and the Guildmaster's pavilion.
  utilities(b, H, x0 + 2, net.halls[net.halls.length - 1]!, x0 + Math.round(innerW * 0.56));
  if (waiting) {
    const w0 = waiting as Rect;
    const srvTop = w0.y + w0.h + 6;
    const sw = w0.x + w0.w - (x0 + 78);
    if (sw >= 60 && H - 4 - srvTop >= 34) {
      buildServerRoom(b, { x: x0 + 78, y: srvTop, w: sw, h: Math.min(48, H - 4 - srvTop) });
    }
  }

  const lr = lounge!;
  const loungeHallY = plan.find((p) => p.row.kind === "lounge")!.hallY;
  // Place the portrait Starlight Aether Fountain in a balanced, prominent spot inside the
  // open lounge/plaza area:
  //  1) When a clear lower plaza band exists below the couch/fishtank walking lanes (e.g.
  //     wide/tall portrait panels like 800×1200 where games hosts eventArea), center the
  //     fountain horizontally in the full plaza.
  //  2) Otherwise center it horizontally in the open upper-right plaza bay between the right
  //     speaker and the aisle, cleanly clear of TV, speakers, fishtank, couch lane, and walls.
  const belowTop = tvParts!.fishtank.y + 58 + 7;
  const belowBot = loungeHallY - 10;
  const canCenterBelow = games !== null && belowBot - belowTop >= 28;
  let fountain: { x: number; y: number; rx: number; ry: number };
  if (canCenterBelow) {
    const rx = clamp(Math.round(lr.w * 0.03), 16, 20);
    const ry = clamp(Math.floor((belowBot - belowTop - 8) / 2), 8, 10);
    fountain = {
      x: lr.x + Math.round(lr.w / 2),
      y: Math.round((belowTop + belowBot) / 2),
      rx,
      ry,
    };
  } else {
    const rightSpeaker = tvParts!.speakers[1]!;
    const bayLeft = rightSpeaker.x + rightSpeaker.w + 6;
    const bayRight = lr.x + lr.w - 6;
    const bayW = Math.max(36, bayRight - bayLeft);
    const rx = clamp(Math.floor(bayW * 0.18), 14, 18);
    const ry = clamp(Math.round(rx * 0.56), 8, 10);
    const topSafe = lr.y + Math.max(36, ry + 28);
    const botSafe = Math.min(tvParts!.fishtank.y - ry - 14, tvParts!.couch.y - 8 - ry - 14);
    fountain = {
      x: Math.round((bayLeft + bayRight) / 2),
      y: botSafe >= topSafe ? Math.round((topSafe + botSafe) / 2) : Math.min(botSafe, lr.y + 44),
      rx,
      ry,
    };
  }
  const eventArea: Rect = games ?? {
    x: lr.x + 12,
    y: tvParts!.couch.y + 28,
    w: lr.w - 24,
    h: Math.max(28, lr.y + lr.h - (tvParts!.couch.y + 28)),
  };

  // Spare nooks if headcount exceeds desks on compact portrait panels.
  const nookCandidates: { x: number; y: number; seat: "bench" | "stool"; path: Point[]; activity: string }[] = [];
  if (b.desks.length < threads) {
    const hall = loungeHallY;
    const ny = hall - 12;
    if (ny > tvParts!.couch.y + tvParts!.couch.h + 8) {
      for (let x = lr.x + 24; x <= lr.x + lr.w - 30; x += 28) {
        if (Math.abs(x - fountain.x) < fountain.rx + 14 && Math.abs(ny - fountain.y) < fountain.ry + 14) continue;
        nookCandidates.push({
          x,
          y: ny,
          seat: "bench",
          path: [
            { x, y: hall, c: true },
            { x, y: ny },
          ],
          activity: "scribing on a plaza bench",
        });
      }
    }
  }
  const nooks = addPlazaNooks(b, nookCandidates, Math.max(0, threads - b.desks.length));

  const L = finish(b, W, H, true, segments, net, {
    meeting: meeting!,
    whiteboard: whiteboard!,
    boss: boss!,
    waiting: waiting!,
    kitchen: kitchen!,
    lounge: lr,
    games,
    eventArea,
    tvParts: tvParts!,
    gamesParts,
    doorX: aisleX,
    lamp: boss!.lamp,
  });

  // Keep the astrolabe wall clock cleanly left of the top-right portrait HUD buttons (`Names` + `Settings`).
  const hudLeft = W - 98;
  const clkX = Math.min(s1End - 15, hudLeft - 14);
  L.wall.clock = { x: clkX, y: 19, r: 9 };
  const winStart = Math.max(L.wall.status.x + L.wall.status.w + 5, s0End + 4);
  const winEnd = clkX - 15;
  const winH = Math.min(34, segments[1]!.depth - 20);
  const portraitWindows: Rect[] = [];
  if (winEnd - winStart >= 88) {
    const gapW = Math.min(10, winEnd - winStart - 80);
    const xA = winStart + Math.floor((winEnd - winStart - 80 - gapW) / 2);
    portraitWindows.push({ x: xA, y: 9, w: 40, h: winH });
    portraitWindows.push({ x: xA + 40 + gapW, y: 9, w: 40, h: winH });
  } else if (winEnd - winStart >= 40) {
    const xA = winStart + Math.floor((winEnd - winStart - 40) / 2);
    portraitWindows.push({ x: xA, y: 9, w: 40, h: winH });
  }
  L.wall.windows = portraitWindows;
  // finish() hung the paintings between its own windows.
  L.wall.paintings = L.wall.paintings.filter(
    (p) => Math.abs(p.x + 8 - clkX) >= 20 && !portraitWindows.some((win) => p.x < win.x + win.w + 2 && p.x + 16 > win.x - 2),
  );
  L.plants = L.plants.filter(
    (pl) =>
      pl.sprite !== "HANGING_PLANT" ||
      (Math.abs(pl.x + 8 - clkX) >= 20 && pl.x + 16 <= hudLeft && !portraitWindows.some((win) => pl.x < win.x + win.w + 4 && pl.x + 16 > win.x - 4)),
  );

  return finalizeGuild(L, {
    wallD: 62,
    plaza: lr,
    fountain,
    wallTv: null,
    nooks,
    extra: [],
    merchantCandidates: [
      {
        id: "merchant-apothecary",
        x: kitchen!.x + Math.min(50, Math.round(kitchen!.w * 0.4)),
        y: kitchen!.y + 12,
        facing: "front",
        role: "apothecary",
        kind: "alchemy",
        color: "emerald",
      },
      {
        id: "merchant-herald",
        x: waiting!.x + waiting!.w - 20,
        y: waiting!.y + 24,
        facing: "front",
        role: "herald",
        kind: "runes",
        color: "sapphire",
      },
    ],
    lanternCandidates: [
      { x: lr.x + 12, y: lr.y + 14 },
      { x: lr.x + lr.w - 14, y: lr.y + 14 },
      { x: waiting!.x + 12, y: waiting!.y + 12 },
    ],
    crystalCandidates: [
      ...(L.server ? [{ x: L.server.x - 8, y: L.server.y + 18, tone: "cyan" as const, tall: true }] : []),
      ...(canCenterBelow
        ? [
            { x: fountain.x - fountain.rx - 28, y: fountain.y + 2, tone: "violet" as const, tall: true },
            { x: fountain.x + fountain.rx + 28, y: fountain.y + 2, tone: "magenta" as const, tall: true },
            {
              x: Math.round((tvParts!.speakers[1]!.x + tvParts!.speakers[1]!.w + lr.x + lr.w) / 2),
              y: lr.y + 52,
              tone: "cyan" as const,
              tall: true,
            },
          ]
        : [
            { x: fountain.x - fountain.rx - 28, y: fountain.y + 4, tone: "violet" as const, tall: true },
            { x: fountain.x + fountain.rx + 28, y: fountain.y + 4, tone: "magenta" as const, tall: true },
            { x: tvParts!.speakers[0]!.x - 16, y: lr.y + 58, tone: "violet" as const, tall: true },
            { x: lr.x + 70, y: lr.y + 58, tone: "violet" as const, tall: true },
          ]),
    ],
    companions: { tent: [], chocobo: [], tavern: [{ x: waiting!.x + 24, y: waiting!.y + 25 }] },
  });
}

/** The Starlight Bazaar floor plan for any wide, short, tall, or phone portrait panel. */
export function guildLayout(W: number, H: number, opts: { threads: number; portrait: boolean }): Layout {
  if (opts.portrait) return buildGuildPortrait(W, H, opts.threads);
  if (H < 340) return buildGuildShort(W, H, opts.threads);
  return buildGuildWide(W, H, opts.threads);
}
