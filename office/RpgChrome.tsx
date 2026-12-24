// Shared 32-bit JRPG window chrome ornaments: aspect-invariant champagne-gold
// corner filigree brackets and the animated crystal selection pointer.

/** Champagne-gold JRPG corner filigree (aspect-invariant 10×10 corners with pathLength="1" draw-on). */
export function RpgCorners() {
  return (
    <span className="chq-rpg-corners" aria-hidden>
      {(["tl", "tr", "bl", "br"] as const).map((pos) => (
        <svg key={pos} className={`chq-corner is-${pos}`} viewBox="0 0 12 12" width="10" height="10">
          <path className="chq-corner-stroke" pathLength={1} d="M1.5 10.5V1.5H10.5" />
          <path className="chq-corner-dot" d="M4.2 3.1L5.3 4.2L4.2 5.3L3.1 4.2Z" />
        </svg>
      ))}
    </span>
  );
}

/** Animated JRPG crystal pointer for active & hovered selections. */
export function RpgPointer() {
  return (
    <svg className="chq-rpg-pointer" viewBox="0 0 14 12" width="12" height="10" aria-hidden>
      <path d="M1.5 2L11.5 6L1.5 10L4.2 6Z" fill="#fff1a8" stroke="#181028" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}
