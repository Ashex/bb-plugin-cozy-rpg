// Configurable "Bring your pet to work day" weekday helper.
// Evaluated against the user's local calendar day.

export const PET_DAYS = ["off", "sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
export type PetDaySetting = (typeof PET_DAYS)[number];

export const DEFAULT_PET_DAY: PetDaySetting = "fri";

/** Indexed by `Date.prototype.getDay()` (0 = Sunday .. 6 = Saturday). */
const WEEKDAYS: readonly Exclude<PetDaySetting, "off">[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export const PET_DAY_LABELS: Record<PetDaySetting, string> = {
  off: "Off",
  sun: "Sunday",
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
};

export const PET_DAY_SHORT: Record<PetDaySetting, string> = {
  off: "Off",
  sun: "Sun",
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
};

/** Normalize a raw setting value to a valid `PetDaySetting` (defaults to Friday). */
export function petDayOf(raw: unknown): PetDaySetting {
  return typeof raw === "string" && (PET_DAYS as readonly string[]).includes(raw) ? (raw as PetDaySetting) : DEFAULT_PET_DAY;
}

/** True when `date` (local calendar day) matches the configured pet day. */
export function isPetDay(setting: PetDaySetting | string | null | undefined, date: Date = new Date()): boolean {
  if (!setting || setting === "off") return false;
  return WEEKDAYS[date.getDay()] === setting;
}

/** Local calendar date key (`YYYY-MM-DD`) for once-per-day announcement gating. */
export function localDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Evaluate pet-day state from loaded `party` settings. Returns false for both
 * flags while `party` is null/unloaded so Friday doesn't prematurely trigger
 * announcements or spawn companion pets before saved settings arrive.
 */
export function resolvePetDay(
  party: { petDay: PetDaySetting; crew: string } | null | undefined,
  date: Date = new Date(),
): { today: boolean; mutualPets: boolean } {
  if (!party) return { today: false, mutualPets: false };
  const today = isPetDay(party.petDay, date);
  return { today, mutualPets: today && party.crew === "mutuals" };
}

/**
 * The date to announce pet day for, or null when there's nothing to say: not
 * pet day, the party not loaded yet, or already announced on `announced` (the
 * date last recorded). The caller records what this returns, so a day is
 * announced once however often the office is opened.
 */
export function petDayToAnnounce(
  party: { petDay: PetDaySetting; crew: string } | null | undefined,
  announced: string | null,
  date: Date = new Date(),
): string | null {
  if (!resolvePetDay(party, date).today) return null;
  const key = localDateKey(date);
  return key === announced ? null : key;
}

/** The settings' line under the weekday picks: what happens, given who plays your threads. */
export function petDayHint(setting: PetDaySetting, crew: "generic" | "mutuals", today: boolean): string {
  if (setting === "off") return "Mutuals' pets stay home (your own pet still visits).";
  const lead = today ? "Today is Bring Your Pet to Work Day!" : `Every ${PET_DAY_LABELS[setting]}`;
  if (crew === "mutuals") return `${lead}${today ? " Cast" : ", cast"} mutuals with an atmochi.pet bring them in.`;
  return `${lead}${today ? " With" : " is announced, but with"} generic adventurers no mutuals' pets come: pick Mutuals for that.`;
}

/** The tooltip on a weekday pick. */
export function petDayChipTitle(day: PetDaySetting, crew: "generic" | "mutuals"): string {
  if (day === "off") return "Turn off Bring Your Pet to Work Day";
  return crew === "mutuals"
    ? `Mutuals bring their atmochi.pet every ${PET_DAY_LABELS[day]}`
    : `Announce Bring Your Pet to Work Day every ${PET_DAY_LABELS[day]} (no mutuals' pets with generic adventurers)`;
}
