// The party in the settings: your AT Protocol handle (you become your
// rpg.actor character, with what it has equipped) and who plays your threads:
// your mutuals' characters or the office's own figures.

import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { CrewMode, Party, PetDaySetting } from "../../contract.ts";
import { DEFAULT_PET_DAY, isPetDay, PET_DAY_LABELS, PET_DAY_SHORT, PET_DAYS } from "./petDay.ts";

const CREW: { id: CrewMode; label: string; hint: string }[] = [
  { id: "mutuals", label: "Mutuals", hint: "threads are played by the rpg.actor characters of people you follow who follow you back" },
  { id: "generic", label: "Generic", hint: "threads are played by the built-in adventurers" },
];

function statusOf(party: Party | null, busy: boolean): string {
  if (busy) return "Scrying the astral ledger…";
  if (!party || !party.handle) return "Enter your Atmosphere handle to link your rpg.actor character and atmochi.pet. Public records only: no sign-in.";
  if (party.error && !party.you) return party.error;
  const you = party.you;
  if (!you) return "";
  const n = party.mutuals.length;
  const crew = n === 0 ? "no mutuals with a sprite yet" : `${n} ${n === 1 ? "mutual" : "mutuals"} with a sprite`;
  const pet = party.pet ? ` · pet: ${party.pet.name}` : "";
  return `${party.error ?? `${you.displayName} (@${you.handle})`} · ${crew}${pet}`;
}

export function PartyRow(props: { party: Party | null; onSave: (handle: string, crew: CrewMode, petDay?: PetDaySetting) => Promise<void> }) {
  const { party, onSave } = props;
  const saved = party?.handle ?? "";
  const [draft, setDraft] = useState(saved);
  const [busy, setBusy] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => setDraft(saved), [saved]);
  const crew = party?.crew ?? "mutuals";
  const petDay = party?.petDay ?? DEFAULT_PET_DAY;
  const petDayNow = party !== null && isPetDay(petDay);
  const save = (handle: string, mode: CrewMode, nextPetDay?: PetDaySetting) => {
    setBusy(true);
    onSave(handle.trim(), mode, nextPetDay).then(
      () => setBusy(false),
      () => setBusy(false),
    );
  };
  const linked = Boolean(party?.you);
  const mutualCount = party?.mutuals.length ?? 0;

  const onTiltMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    card.style.setProperty("--rx", `${(-ny * 6.5).toFixed(2)}deg`);
    card.style.setProperty("--ry", `${(nx * 8.5).toFixed(2)}deg`);
    card.style.setProperty("--sx", `${Math.round(((nx + 1) / 2) * 100)}%`);
    card.style.setProperty("--sy", `${Math.round(((ny + 1) / 2) * 100)}%`);
  };

  const onTiltLeave = () => {
    const card = cardRef.current;
    if (!card) return;
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
    card.style.setProperty("--sx", "50%");
    card.style.setProperty("--sy", "20%");
  };

  return (
    <div className="chq-party">
      <div className="chq-party-stage" onPointerMove={onTiltMove} onPointerLeave={onTiltLeave}>
        <div ref={cardRef} className={`chq-party-card${linked ? " is-linked" : ""}`}>
          <div className="chq-party-card-base">
            <svg className="chq-party-crystal" viewBox="0 0 32 32" width="32" height="32" aria-hidden>
              <g className="chq-party-crystal-ring">
                <circle cx="16" cy="16" r="13.25" fill="none" stroke="rgba(232, 201, 120, 0.45)" strokeWidth="1" strokeDasharray="3 3" />
              </g>
              <g className="chq-party-crystal-core">
                <path d="M16 4.5L23.5 16L16 27.5L8.5 16Z" fill={linked ? "#36c9e8" : "#474f6e"} stroke="#fff1a8" strokeWidth="1.35" strokeLinejoin="round" />
                <path d="M16 4.5L23.5 16L16 15.5Z" fill={linked ? "#8cf7ff" : "#6f7a9c"} />
                <path d="M16 15.5L23.5 16L16 27.5Z" fill={linked ? "#1c7eb8" : "#2d324d"} />
                <path d="M16 10.5L18.4 16L16 21.5L13.6 16Z" fill={linked ? "#e8ffff" : "#bcc8dc"} />
              </g>
              <path className="chq-party-spark" d="M6.5 7.5L7.3 9.2L9 10L7.3 10.8L6.5 12.5L5.7 10.8L4 10L5.7 9.2Z" fill="#fff1a8" />
              <path className="chq-party-spark is-b" d="M25.5 19.5L26.2 21L27.7 21.7L26.2 22.4L25.5 23.9L24.8 22.4L23.3 21.7L24.8 21Z" fill="#8cf7ff" />
            </svg>
            <div className="chq-party-card-info">
              <div className="chq-party-card-head">
                <b className="chq-party-name">{party?.you?.displayName ?? "Guild Adventurer"}</b>
                <span className="chq-party-badge">{crew === "mutuals" ? "PARTY" : "SOLO"}</span>
              </div>
              <span className="chq-party-handle">{party?.you ? `@${party.you.handle}` : "Link an Atmosphere handle"}</span>
              <div className="chq-party-stats">
                <span>
                  <i>✦</i> {mutualCount} {mutualCount === 1 ? "ally" : "allies"}
                </span>
                {party?.pet ? (
                  <span>
                    <i>♥</i> {party.pet.name}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
          <div className="chq-party-card-sheen" aria-hidden />
        </div>
      </div>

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
          aria-label="Your Atmosphere handle"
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
      <div className="chq-you-chips" role="radiogroup" aria-label="Who plays your threads">
        {CREW.map((c) => (
          <button key={c.id} type="button" role="radio" aria-checked={c.id === crew} title={c.hint} className={`chq-you-chip${c.id === crew ? " is-on" : ""}`} disabled={busy} onClick={() => c.id !== crew && save(saved, c.id)}>
            {c.label}
          </button>
        ))}
      </div>
      <div className="chq-pet-day-section">
        <span className="chq-pet-day-label">Bring your pet to work day</span>
        <div className="chq-you-chips chq-pet-day-chips" role="radiogroup" aria-label="Bring your pet to work day">
          {PET_DAYS.map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={d === petDay}
              title={d === "off" ? "Turn off Bring Your Pet to Work Day" : `Mutuals bring their atmochi.pet every ${PET_DAY_LABELS[d]}`}
              className={`chq-you-chip${d === petDay ? " is-on" : ""}`}
              // Not before the saved settings are here: a save then would overwrite them.
              disabled={busy || party === null}
              onClick={() => d !== petDay && save(saved, crew, d)}
            >
              {PET_DAY_SHORT[d]}
            </button>
          ))}
        </div>
        <span className="chq-you-sub">
          {petDay === "off"
            ? "Mutuals' pets stay home (your own pet still visits)."
            : petDayNow
              ? "Today is Bring Your Pet to Work Day! Cast mutuals with an atmochi.pet bring them in."
              : `Every ${PET_DAY_LABELS[petDay]}, cast mutuals with an atmochi.pet bring them in.`}
        </span>
      </div>
    </div>
  );
}
