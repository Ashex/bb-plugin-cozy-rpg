// The pinboard's notes from usage readings: one per account, whichever
// machines and sources report it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { usageCards, type UsageReading } from "./usage.ts";

const AG = "antigravity-plus";
const AG_NAME = "Antigravity Provider +";

/** What antigravity-plus read on 2026-12-27 for one Google account; it names no account key. */
function antigravity(host: string, used: [number, number, number, number] = [20, 87, 0, 0], resetAt = "2026-12-27T21:17:31.000Z"): UsageReading {
  return {
    providerId: AG,
    label: AG_NAME,
    measurement: {
      accountKey: null,
      usage: {
        status: "ok",
        windows: [
          { label: "Gemini 5h", usedPercent: used[0], resetsAt: resetAt },
          { label: "Gemini 7d", usedPercent: used[1], resetsAt: "2026-12-29T20:10:14.000Z" },
          { label: "Claude/GPT 5h", usedPercent: used[2], resetsAt: null },
          { label: "Claude/GPT 7d", usedPercent: used[3], resetsAt: null },
        ],
      },
    },
    fallbackKey: `${AG}:["${host}","${AG}"]`,
  };
}

/** A source that names its accounts, as provider-codex does. */
function codex(host: string, account: string, used: [number, number] = [1, 0], resetAt = "2026-12-27T23:16:20.000Z"): UsageReading {
  return {
    providerId: "codex",
    label: "Codex",
    measurement: {
      accountKey: `openai:chatgpt:${account}`,
      usage: {
        status: "ok",
        planLabel: "Plus",
        windows: [
          { label: "Current session", usedPercent: used[0], resetsAt: resetAt, cost: { usedUsdCents: 12, limitUsdCents: 1200 } },
          { label: "Weekly limit", usedPercent: used[1], resetsAt: "2027-01-03T18:16:20.000Z" },
        ],
      },
    },
    fallbackKey: `provider-codex:["${host}","codex"]`,
  };
}

/** A machine where the provider isn't signed in. */
const signedOut = (host: string, providerId = AG, label = AG_NAME): UsageReading => ({
  providerId,
  label,
  measurement: { accountKey: null, usage: { status: "unauthenticated" } },
  fallbackKey: `${providerId}:["${host}","${providerId}"]`,
});

/** A machine where the provider can't be read. */
const unreadable = (host: string, providerId: string, label: string, message: string): UsageReading => ({
  providerId,
  label,
  measurement: { accountKey: null, usage: { status: "error", message } },
  fallbackKey: `${providerId}:["${host}","${providerId}"]`,
});

const same = codex("gooseberry", "88f1f374");

/** The same account's quota, read by a source that names no account. */
const unnamed: UsageReading = {
  ...same,
  providerId: "codex-cli",
  measurement: { ...same.measurement!, accountKey: null },
  fallbackKey: 'codex-cli:["host_khifrg3m3h","codex"]',
};

test("a quota read on each of several machines is one note", () => {
  const cards = usageCards([antigravity("gooseberry"), antigravity("chapoclack")]);
  assert.equal(cards.length, 1);
  assert.equal(cards[0]!.title, AG_NAME);
  assert.deepEqual(cards[0]!.providers, [AG_NAME], "the provider is named once");
  assert.deepEqual(
    cards[0]!.windows.map((w) => [w.label, w.usedPercent, w.resetsAt]),
    [
      ["Gemini 5h", 20, "2026-12-27T21:17:31.000Z"],
      ["Gemini 7d", 87, "2026-12-29T20:10:14.000Z"],
      ["Claude/GPT 5h", 0, null],
      ["Claude/GPT 7d", 0, null],
    ],
  );
});

test("sources read moments apart keep the higher reading", () => {
  // Gemini 7d and a window that never resets differ between the machines; that's no other quota.
  const cards = usageCards([antigravity("gooseberry", [20, 87, 1, 0]), antigravity("chapoclack", [21, 88, 0, 0])]);
  assert.equal(cards.length, 1);
  assert.deepEqual(
    cards[0]!.windows.map((w) => w.usedPercent),
    [21, 88, 1, 0],
  );
});

test("windows that reset on the quarter-hour, or never, tell no account apart", () => {
  // A weekly limit at local midnight is the same for every account in a time zone,
  // also one half an hour off UTC.
  const weekly = (host: string, used: [number, number], midnight: string): UsageReading => ({
    providerId: "claude-code",
    label: "Claude Code",
    measurement: {
      accountKey: null,
      usage: {
        status: "ok",
        windows: [
          { label: "Weekly limit", usedPercent: used[0], resetsAt: midnight },
          { label: "Fable", usedPercent: used[1], resetsAt: midnight },
        ],
      },
    },
    fallbackKey: `provider-claude-code:["${host}","claude-code"]`,
  });
  assert.equal(usageCards([weekly("gooseberry", [39, 21], "2027-01-01T18:00:00.000Z"), weekly("chapoclack", [4, 0], "2027-01-01T18:00:00.000Z")]).length, 2);
  assert.equal(usageCards([weekly("gooseberry", [39, 21], "2027-01-01T18:30:00.000Z"), weekly("chapoclack", [4, 0], "2027-01-01T18:30:00.000Z")]).length, 2);
  const unending = (host: string): UsageReading => {
    const r = antigravity(host);
    for (const w of r.measurement!.usage.windows ?? []) w.resetsAt = null;
    return r;
  };
  assert.equal(usageCards([unending("gooseberry"), unending("chapoclack")]).length, 2);
});

test("two accounts of a provider that names none reset at different moments and stay apart", () => {
  const cards = usageCards([antigravity("gooseberry"), antigravity("chapoclack", [4, 52, 0, 0], "2026-12-27T22:40:00.000Z")]);
  assert.equal(cards.length, 2);
  assert.deepEqual(
    cards.map((c) => c.windows.map((w) => w.usedPercent)),
    [
      [20, 87, 0, 0],
      [4, 52, 0, 0],
    ],
  );
});

test("readings that name their account merge by it, across machines and sources", () => {
  const other = { ...codex("chapoclack", "88f1f374", [2, 1]), providerId: "codex-pool", label: "Codex (pool)" };
  const cards = usageCards([same, other]);
  assert.equal(cards.length, 1);
  assert.deepEqual(cards[0]!.providers, ["Codex", "Codex (pool)"]);
  assert.deepEqual(
    cards[0]!.windows.map((w) => w.usedPercent),
    [2, 1],
  );
  assert.equal(cards[0]!.plan, "Plus");
  assert.deepEqual(cards[0]!.windows[0]!.usedCents, 12);
  assert.equal(cards[0]!.id, "openai:chatgpt:88f1f374|Current session,Weekly limit");
});

test("two accounts that reset at the same moment keep a note each", () => {
  const aligned = "2027-01-01T18:16:20.000Z";
  const cards = usageCards([codex("gooseberry", "a", [39, 21], aligned), codex("chapoclack", "b", [10, 0], aligned)]);
  assert.equal(cards.length, 2);
  assert.deepEqual(
    cards.map((c) => c.id),
    ["openai:chatgpt:a|Current session,Weekly limit", "openai:chatgpt:b|Current session,Weekly limit"],
  );
});

test("an unnamed reading joins the same quota's note that names its account, whichever comes first", () => {
  for (const order of [
    [same, unnamed],
    [unnamed, same],
  ]) {
    const cards = usageCards(order);
    assert.equal(cards.length, 1, order[0] === same ? "named first" : "unnamed first");
    assert.deepEqual(cards[0]!.providers, ["Codex"]);
  }
});

test("a second named account doesn't join a note an unnamed reading joined", () => {
  const other = codex("chapoclack", "9999");
  // Named, unnamed, named: the note is the first account's; unnamed, named, named: likewise.
  for (const order of [
    [same, unnamed, other],
    [unnamed, same, other],
  ]) {
    const cards = usageCards(order);
    assert.equal(cards.length, 2, order.map((r) => r.providerId).join(", "));
    assert.deepEqual(
      cards.map((c) => c.providers),
      [["Codex"], ["Codex"]],
    );
  }
});

test("a machine where a provider isn't signed in adds no note while another shows its quota", () => {
  const cards = usageCards([antigravity("gooseberry"), antigravity("chapoclack"), signedOut("gaia.haiti")]);
  assert.equal(cards.length, 1);
  assert.equal(cards[0]!.status, "ok");
  // A machine where the provider can't be read is still worth a note.
  const withFault = usageCards([antigravity("gooseberry"), unreadable("chapoclack", AG, AG_NAME, "Usage could not be collected from this machine.")]);
  assert.equal(withFault.length, 2);
  assert.equal(withFault[1]!.status, "error");
  assert.equal(withFault[1]!.message, "Usage could not be collected from this machine.");
});

test("machines where a provider can't be read share one note per complaint", () => {
  const cards = usageCards([
    signedOut("gooseberry", "claude-code", "Claude Code"),
    signedOut("gaia.haiti", "claude-code", "Claude Code"),
    unreadable("mars", "claude-code", "Claude Code", "Usage could not be collected from this machine."),
  ]);
  assert.equal(cards.length, 2);
  const signedOutNote = cards.find((c) => c.status === "signed-out");
  assert.deepEqual(signedOutNote?.providers, ["Claude Code"], "said once");
  assert.equal(signedOutNote?.message, "Not signed in");
  const errorNote = cards.find((c) => c.status === "error");
  assert.equal(errorNote?.message, "Usage could not be collected from this machine.");
  // Another provider's quota doesn't speak for Claude Code.
  assert.equal(usageCards([signedOut("gooseberry", "claude-code", "Claude Code"), antigravity("gooseberry")]).length, 2);
});

test("a source that couldn't be read at all is an error note, and what isn't installed is nothing", () => {
  const broken: UsageReading = { providerId: "codex", label: "Codex", measurement: null, fallbackKey: 'provider-codex:["moon","codex"]' };
  const [card] = usageCards([broken, { ...broken, measurement: { usage: { status: "not_installed" } } }]);
  assert.equal(card?.status, "error");
  assert.equal(card?.message, "Usage unavailable");
  assert.equal(card?.id, "codex|error|Usage unavailable");
});

test("windows are tidied: no reading below zero, and what's missing is null", () => {
  const [card] = usageCards([
    {
      providerId: "pi",
      label: "Pi",
      measurement: { usage: { status: "ok", windows: [{ label: "Credits", usedPercent: -3, cost: { usedUsdCents: 0, limitUsdCents: 500 } }] } },
      fallbackKey: "pi:x",
    },
  ]);
  assert.deepEqual(card?.windows, [{ label: "Credits", usedPercent: 0, resetsAt: null, usedCents: 0, limitCents: 500 }]);
});

test("every note has its own id, whatever mixes", () => {
  const cards = usageCards([
    same,
    codex("chapoclack", "88f1f374"),
    codex("gaia.haiti", "9999"),
    unnamed,
    antigravity("gooseberry"),
    antigravity("chapoclack"),
    signedOut("gaia.haiti"),
    unreadable("mars", AG, AG_NAME, "Usage could not be collected from this machine."),
    signedOut("moon", "claude-code", "Claude Code"),
  ]);
  const ids = cards.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length, ids.join(" / "));
  assert.deepEqual(
    cards.map((c) => c.title),
    ["Codex", "Codex", AG_NAME, AG_NAME, "Claude Code"],
  );
});
