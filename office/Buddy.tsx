// The office buddy: one of your agents strolls in a corner of bb wherever you
// are. Inside a thread it's that thread's own figure from the office;
// elsewhere it prefers an agent with news for you, otherwise it rotates
// through the office. Click it to open Cozy HQ; drag it anywhere.

import { useEffect, useMemo, useRef, useState } from "react";
import { lookFor, CHAR_W, CHAR_H, type CharPose, type Expression } from "./characters.ts";
import { drawFigure, figureSprite } from "./rpg/figure.ts";
import { actorOf, partyVersion } from "./rpg/party.ts";
import { moodOf, topicOf, visibleThreads, waitKindOf, WAIT_LABEL, type ThreadLike } from "./model.ts";
import { relabel } from "./theme.ts";
import { themeById } from "./themes/index.ts";

/** The scenery picked in the office (the buddy dresses the same). */
function readScenery(storageKey: string): string {
  try {
    const raw = window.localStorage.getItem(`${storageKey}:scenery`);
    return raw ? String((JSON.parse(raw) as { id?: unknown }).id ?? "guild") : "guild";
  } catch {
    return "guild";
  }
}

export interface BuddyThread extends ThreadLike {
  projectHue: number;
}

interface Props {
  pluginId: string;
  threads: BuddyThread[];
  storageKey: string;
  hidden: boolean;
  /** The thread open in bb right now, if any: the buddy becomes its figure. */
  currentId: string | null;
  onOpen: () => void;
}

const S = 3; // CSS px per sprite pixel
const TOP = 12; // sprite pixels of headroom for the speech bubble
const TRACK = 70; // CSS px it strolls back and forth

/** Threads with something new for you since you last looked at the office. */
export function freshSince<T extends ThreadLike>(threads: T[], since: number): T[] {
  return threads.filter((t) => {
    const k = waitKindOf(t);
    return k !== null && k !== "drafting" && (t.latestAttentionAt || t.updatedAt) > since;
  });
}

export function readLook(key: string): number {
  try {
    const raw = window.localStorage.getItem(key);
    const n = raw ? Number(JSON.parse(raw)) : NaN;
    if (Number.isFinite(n)) return n;
    // First run: start counting from now rather than from all history.
    const now = Date.now();
    window.localStorage.setItem(key, JSON.stringify(now));
    return now;
  } catch {
    return Date.now();
  }
}

/** How urgent the news is: something waits on you, something broke, or just done. */
export function newsLevel(fresh: ThreadLike[]): "needs-you" | "error" | "done" {
  const kinds = new Set(fresh.map((t) => waitKindOf(t)));
  if (kinds.has("question") || kinds.has("approval") || kinds.has("plan")) return "needs-you";
  if (kinds.has("error")) return "error";
  return "done";
}

interface BadgePalette {
  fill: string;
  hi: string;
  lo: string;
  ink: string;
}

/** 32-bit RPG quest jewel badge colors for that news level. */
function badgePalette(fresh: BuddyThread[]): BadgePalette {
  const level = newsLevel(fresh);
  if (level === "needs-you") return { fill: "#f0be42", hi: "#fff1a8", lo: "#bd8324", ink: "#181028" };
  if (level === "error") return { fill: "#c93549", hi: "#f26b6e", lo: "#8e1f3a", ink: "#fff9eb" };
  return { fill: "#2ca36e", hi: "#6ce0a0", lo: "#1c6e54", ink: "#fff9eb" };
}

export function Buddy(props: Props) {
  const visible = useMemo(() => visibleThreads(props.threads) as BuddyThread[], [props.threads]);
  const lookAt = `${props.storageKey}:look`;
  const [lastLook, setLastLook] = useState(() => readLook(lookAt));
  const [scenery, setScenery] = useState(() => readScenery(props.storageKey));
  useEffect(() => {
    const id = window.setInterval(() => {
      setLastLook(readLook(lookAt));
      setScenery(readScenery(props.storageKey));
    }, 4_000);
    return () => window.clearInterval(id);
  }, [lookAt, props.storageKey]);
  const fresh = useMemo(() => freshSince(visible, lastLook), [visible, lastLook]);
  // Show off the ones with news; otherwise anyone.
  const order = fresh.length > 0 ? fresh : visible;
  const count = fresh.length;
  const badge = count > 0 ? { text: count > 9 ? "9+" : String(count), ...badgePalette(fresh) } : null;
  const [index, setIndex] = useState(0);
  const here = props.currentId ? visible.find((t) => t.id === props.currentId) : undefined;
  const current = here ?? (order.length > 0 ? order[index % order.length]! : null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pos, setPos] = useState<{ right: number; bottom: number }>(() => {
    try {
      const raw = window.localStorage.getItem(`${props.storageKey}:buddy-pos`);
      const p = raw ? (JSON.parse(raw) as { right?: unknown; bottom?: unknown }) : null;
      if (p && typeof p.right === "number" && typeof p.bottom === "number" && Number.isFinite(p.right) && Number.isFinite(p.bottom)) {
        return { right: Math.max(0, p.right), bottom: Math.max(0, p.bottom) };
      }
    } catch {
      // ignore
    }
    return { right: 22, bottom: 150 };
  });
  const [hover, setHover] = useState(false);
  const drag = useRef<{ x: number; y: number; right: number; bottom: number; moved: boolean } | null>(null);
  // Its spot is kept from the right and bottom edges, so narrowing the window
  // would push it off the left (or top). Follow the window's size and keep it
  // inside; the saved spot stays, so it moves back when the window grows.
  const [viewport, setViewport] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Rotate every 20 s (needy agents rotate among themselves).
  useEffect(() => {
    const id = window.setInterval(() => setIndex((i) => i + 1), 20_000);
    return () => window.clearInterval(id);
  }, []);

  const state = useRef({ x: 0, dir: 1 as 1 | -1, walked: 0, pause: 2, wave: 0, t: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !current || props.hidden) return;
    const ctx = canvas.getContext("2d")!;
    const base = lookFor(current.id, current.projectHue);
    const theme = themeById(scenery);
    const dressed = theme.look ? theme.look(base, current.id) : base;
    const outfit = dressed.key === base.key && theme.look ? { ...dressed, key: `${base.key}|${theme.id}` } : dressed;
    const emblem = topicOf(current.displayTitle);
    const mood = moodOf(current);
    const waiting = badge !== null;
    const bubble = badge;
    let raf = 0;
    let last = performance.now();
    const st = state.current;
    st.wave = waiting ? 1.5 : 0;
    // It sits on every bb page, so it draws 15 times a second (not at the
    // display's rate) and only when the picture changed.
    let acc = 0;
    let drawn = "";
    const frame = (ts: number) => {
      raf = requestAnimationFrame(frame);
      acc += Math.min(0.1, (ts - last) / 1000);
      last = ts;
      if (document.hidden || acc < 1 / 15) return;
      const dt = acc;
      acc = 0;
      st.t += dt;
      let pose: CharPose = "stand";
      let facing: "front" | "left" | "right" = "front";
      let expr: Expression = Math.floor(st.t * 10) % 41 === 0 ? "blink" : "open";
      if (st.wave > 0) {
        st.wave -= dt;
        pose = Math.floor(st.t * 3) % 2 ? "raise" : "stand";
        expr = "happy";
      } else if (st.pause > 0) {
        st.pause -= dt;
        if (mood === "working") pose = Math.floor(st.t * 6) % 2 ? "type1" : "type0";
        if (st.pause <= 0 && Math.random() < 0.25) st.wave = 1.2;
      } else {
        const step = 14 * dt;
        st.x += st.dir * step;
        st.walked += step;
        if (st.x > TRACK / S || st.x < 0) {
          st.dir = st.x > TRACK / S ? -1 : 1;
          st.x = Math.max(0, Math.min(TRACK / S, st.x));
          st.pause = 2 + Math.random() * 4;
        }
        facing = st.dir > 0 ? "right" : "left";
        pose = `walk${Math.floor(st.walked / 3) % 4}` as CharPose;
      }
      // Played by a party member's rpg.actor character, like in the office.
      const actor = actorOf(current.id);
      const sprite = figureSprite({ look: actor ? { ...outfit, actor } : outfit, facing, pose, expr, emblem }, theme.figure);
      const px = Math.round(st.x);
      const bob = bubble ? Math.round(Math.abs(Math.sin(st.t * 3)) * 2) : 0;
      const picture = `${px}|${facing}|${pose}|${expr}|${bob}|${partyVersion()}`;
      if (picture === drawn) return;
      drawn = picture;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      // Shadow (hue-shifted midnight indigo-plum, never pure black)
      ctx.fillStyle = "rgba(24, 16, 40, 0.28)";
      ctx.fillRect((px + 5) * S, (TOP + CHAR_H - 1) * S, 10 * S, 2 * S);
      ctx.save();
      ctx.scale(S, S);
      drawFigure(ctx, sprite, px, TOP);
      ctx.restore();
      if (bubble) {
        // 32-bit RPG quest jewel badge: bevelled gold/crimson/emerald emblem with #181028 outline.
        const wide = bubble.text.length > 1 ? 3 : 0;
        const bw = 9 + wide;
        const bh = 8;
        const bx = (px + 12) * S;
        const by = Math.round((1 - bob / S) * S);
        // Outer midnight indigo-plum silhouette with notched pixel corners
        ctx.fillStyle = "#181028";
        ctx.fillRect(bx, by - S, bw * S, (bh + 2) * S);
        ctx.fillRect(bx - S, by, (bw + 2) * S, bh * S);
        // Bevelled speech pointer tail
        ctx.fillRect(bx + S, by + (bh + 1) * S, 3 * S, S);
        ctx.fillRect(bx + S, by + (bh + 2) * S, 2 * S, S);
        // Jewel body fill
        ctx.fillStyle = bubble.fill;
        ctx.fillRect(bx, by, bw * S, bh * S);
        ctx.fillRect(bx + S, by + bh * S, 2 * S, S);
        // Top & left specular bevel highlight
        ctx.fillStyle = bubble.hi;
        ctx.fillRect(bx, by, (bw - 1) * S, S);
        ctx.fillRect(bx, by, S, (bh - 1) * S);
        // Bottom & right shade bevel
        ctx.fillStyle = bubble.lo;
        ctx.fillRect(bx + S, by + (bh - 1) * S, (bw - 1) * S, S);
        ctx.fillRect(bx + (bw - 1) * S, by + S, S, (bh - 1) * S);
        // Crisp specular corner glint pixel
        ctx.fillStyle = "#fff9eb";
        ctx.fillRect(bx + S, by + S, S, S);
        // Badge numeral
        ctx.fillStyle = bubble.ink;
        ctx.font = `bold ${6 * S}px ui-monospace, Menlo, monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(bubble.text, bx + (bw / 2) * S, by + (bh / 2 + 0.35) * S);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [current, props.hidden, badge?.text, badge?.fill, scenery]); // eslint-disable-line react-hooks/exhaustive-deps

  if (props.hidden || !current) return null;
  const kind = waitKindOf(current);
  const width = TRACK + CHAR_W * S;
  const height = (CHAR_H + TOP) * S;
  const shown = {
    right: Math.max(0, Math.min(viewport.w - width, pos.right)),
    bottom: Math.max(0, Math.min(viewport.h - height, pos.bottom)),
  };
  const savePos = (p: { right: number; bottom: number }) => {
    try {
      window.localStorage.setItem(`${props.storageKey}:buddy-pos`, JSON.stringify(p));
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="chq-buddy"
      data-bb-plugin-root=""
      data-bb-plugin={props.pluginId}
      style={{ right: shown.right, bottom: shown.bottom, width, height }}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onPointerDown={(e) => {
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        drag.current = { x: e.clientX, y: e.clientY, right: shown.right, bottom: shown.bottom, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
        if (!d.moved) return;
        const next = {
          right: Math.max(0, Math.min(window.innerWidth - width, d.right - dx)),
          bottom: Math.max(0, Math.min(window.innerHeight - height, d.bottom - dy)),
        };
        setPos(next);
      }}
      onPointerUp={() => {
        const d = drag.current;
        drag.current = null;
        if (d?.moved) savePos(pos);
        else props.onOpen();
      }}
      role="button"
      tabIndex={0}
      aria-label={`Open Cozy RPG. ${current.displayTitle}${kind ? `: ${WAIT_LABEL[kind]}` : ""}`}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") props.onOpen();
      }}
    >
      <canvas ref={canvasRef} width={width} height={height} className="chq-buddy-canvas" />
      {hover ? (
        <span className="chq-buddy-tip">
          <b>{current.displayTitle}</b>
          <span>
            {here ? relabel(themeById(scenery), "This thread in the office · ") : ""}
            {count > 0
              ? `${count} ${count === 1 ? "update" : "updates"} since you last looked`
              : kind
                ? WAIT_LABEL[kind]
                : moodOf(current) === "working"
                  ? "Working"
                  : "Hanging out"}{" "}
            · open Cozy RPG
          </span>
        </span>
      ) : null}
    </div>
  );
}
