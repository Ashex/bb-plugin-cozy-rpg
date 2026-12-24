// The party in the settings: your AT Protocol handle (you become your
// rpg.actor character, with what it has equipped), what it carries, and who
// plays your threads: your mutuals' characters or the office's own figures.

import { useEffect, useState } from "react";
import type { CrewMode, Party } from "../../contract.ts";

const CREW: { id: CrewMode; label: string; hint: string }[] = [
  { id: "mutuals", label: "Mutuals", hint: "threads are played by the rpg.actor characters of people you follow who follow you back" },
  { id: "generic", label: "Generic", hint: "threads are played by the built-in adventurers" },
];

function statusOf(party: Party | null, busy: boolean): string {
  if (busy) return "Looking you up…";
  if (!party || !party.handle) return "Enter your handle to appear as your rpg.actor character. Public records only: no sign-in.";
  if (party.error && !party.you) return party.error;
  const you = party.you;
  if (!you) return "";
  const n = party.mutuals.length;
  const crew = n === 0 ? "no mutuals with a sprite yet" : `${n} ${n === 1 ? "mutual" : "mutuals"} with a sprite`;
  return `${party.error ?? `${you.displayName} (@${you.handle})`} · ${crew}`;
}

export function PartyRow(props: { party: Party | null; onSave: (handle: string, crew: CrewMode) => Promise<void> }) {
  const { party, onSave } = props;
  const saved = party?.handle ?? "";
  const [draft, setDraft] = useState(saved);
  const [busy, setBusy] = useState(false);
  useEffect(() => setDraft(saved), [saved]);
  const crew = party?.crew ?? "mutuals";
  const save = (handle: string, mode: CrewMode) => {
    setBusy(true);
    onSave(handle.trim(), mode).then(
      () => setBusy(false),
      () => setBusy(false),
    );
  };
  const items = party?.you?.items ?? [];
  return (
    <div className="chq-party">
      <form
        className="chq-party-form"
        onSubmit={(e) => {
          e.preventDefault();
          save(draft, crew);
        }}
      >
        <input
          className="chq-party-input"
          type="text"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="you.bsky.social"
          aria-label="Your AT Protocol handle"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          // The office has keys of its own; typing here isn't for them.
          onKeyDown={(e) => e.stopPropagation()}
        />
        <button type="submit" className="chq-you-more" disabled={busy || draft.trim() === saved}>
          {saved && draft.trim() === "" ? "Clear" : "Set"}
        </button>
      </form>
      <span className={`chq-you-sub${party?.error ? " is-warn" : ""}`} aria-live="polite">
        {statusOf(party, busy)}
      </span>
      {items.length > 0 ? (
        <ul className="chq-party-items" aria-label="What your character carries">
          {items.slice(0, 12).map((it, i) => (
            <li key={`${it.title}|${i}`} title={[it.category, it.description].filter(Boolean).join(" · ")}>
              {it.title}
            </li>
          ))}
          {items.length > 12 ? <li>+{items.length - 12} more</li> : null}
        </ul>
      ) : null}
      <div className="chq-you-chips" role="radiogroup" aria-label="Who plays your threads">
        {CREW.map((c) => (
          <button key={c.id} type="button" role="radio" aria-checked={c.id === crew} title={c.hint} className={`chq-you-chip${c.id === crew ? " is-on" : ""}`} disabled={busy} onClick={() => c.id !== crew && save(saved, c.id)}>
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}
