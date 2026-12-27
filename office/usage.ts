// The pinboard's notes: one per account, from what every usage source read.
// Pure. The server gathers the readings (every source's resources, on every
// machine) and this decides which of them share a note.

import type { UsageCard, UsageMeasurement, UsageWindow } from "../contract.ts";

/** One reading: a provider's quota as one machine's source reports it. */
export interface UsageReading {
  providerId: string;
  /** The provider's display name. */
  label: string;
  /** Null when the source couldn't be read at all. */
  measurement: UsageMeasurement | null;
  /** The source and its resource: what tells readings apart when nothing else does. */
  fallbackKey: string;
}

/** A note in the making. */
interface Note {
  card: UsageCard;
  /** Every shape the quota has been read with (quotas only). */
  shapes: Set<string>;
  /** A named account has taken this note; other named accounts leave it alone. */
  claimed: boolean;
  /** For a note saying a provider can't be read: that provider. */
  lacking: string | null;
}

/**
 * A reset on the quarter-hour (midnight in a whole- or half-hour time zone,
 * a limit that turns over at :15) is a calendar's. Any other moment is one
 * account's.
 */
function onTheQuarterHour(iso: string): boolean {
  const ms = Date.parse(iso);
  return Number.isFinite(ms) && ms % 900_000 === 0;
}

/**
 * How to tell a quota no account is named for from another: its windows, each
 * by the moment it resets. Only a reset at an arbitrary moment tells accounts
 * apart, so there must be one: a window resetting on the quarter-hour is
 * every account's in a time zone, and one that never resets says nothing.
 * Null when there's nothing to go by.
 */
function shapeOf(windows: UsageWindow[]): string | null {
  const tells = windows.some((w) => w.resetsAt !== null && !onTheQuarterHour(w.resetsAt));
  return tells ? windows.map((w) => `${w.label}=${w.resetsAt ?? ""}`).join("|") : null;
}

/**
 * The notes for readings in display order (the server sorts them by provider).
 *
 * - A reading that names its account shares a note with the same account's.
 * - One that names none (a quota read on each of several machines) is
 *   recognized by its readings: the same windows resetting at the same
 *   moments. A named account joins a note with the same readings too, but
 *   only while no other named account has it: two accounts whose windows
 *   happen to reset at the same moments keep a note each.
 * - Machines where a provider can't be read share one note saying so. While
 *   another machine shows the provider's quota, a machine where it isn't
 *   signed in says nothing; a machine where it can't be read still does.
 */
export function usageCards(readings: readonly UsageReading[]): UsageCard[] {
  const notes: Note[] = [];
  const byAccount = new Map<string, Note>();
  const byComplaint = new Map<string, Note>();
  /** Providers whose quota some machine shows. */
  const shown = new Set<string>();

  for (const r of readings) {
    const usage = r.measurement?.usage;
    if (usage?.status === "not_installed") continue;
    const windows: UsageWindow[] = (usage?.windows ?? []).map((w) => ({
      label: w.label,
      usedPercent: Math.max(0, w.usedPercent),
      resetsAt: w.resetsAt ?? null,
      usedCents: w.cost?.usedUsdCents ?? null,
      limitCents: w.cost?.limitUsdCents ?? null,
    }));
    const status: UsageCard["status"] = usage === undefined || usage.status === "error" ? "error" : usage.status === "ok" ? "ok" : "signed-out";
    const message = status === "signed-out" ? "Not signed in" : status === "error" ? (usage?.message ?? "Usage unavailable") : null;
    const plan = usage?.planLabel ?? null;

    if (status !== "ok") {
      const key = `${r.providerId}|${status}|${message}`;
      let note = byComplaint.get(key);
      if (!note) {
        note = { card: { id: key, title: r.label, providers: [], plan, status, message, windows }, shapes: new Set(), claimed: true, lacking: r.providerId };
        byComplaint.set(key, note);
        notes.push(note);
      }
      if (!note.card.providers.includes(r.label)) note.card.providers.push(r.label);
      continue;
    }
    shown.add(r.providerId);

    const labels = windows.map((w) => w.label).join(",");
    const shape = shapeOf(windows);
    const account = r.measurement?.accountKey ? `${r.measurement.accountKey}|${labels}` : null;
    let note = account ? byAccount.get(account) : undefined;
    if (!note && shape) {
      // The same readings are the same quota, whoever reports them.
      note = notes.find((n) => n.shapes.has(shape) && (!account || !n.claimed));
    }
    if (note) {
      const card = note.card;
      if (!card.providers.includes(r.label)) card.providers.push(r.label);
      // Sources can be read moments apart; keep the higher reading.
      card.windows = card.windows.map((w, i) => {
        const other = windows[i];
        return other && other.usedPercent > w.usedPercent ? other : w;
      });
    } else {
      note = {
        card: { id: account ?? r.fallbackKey, title: r.label, providers: [r.label], plan, status, message, windows },
        shapes: new Set(),
        claimed: false,
        lacking: null,
      };
      notes.push(note);
    }
    if (account) {
      byAccount.set(account, note);
      note.claimed = true;
    }
    if (shape) note.shapes.add(shape);
  }

  return notes.filter((n) => !n.lacking || n.card.status === "error" || !shown.has(n.lacking)).map((n) => n.card);
}
