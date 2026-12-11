/**
 * The gatehouse.
 *
 * A drawbridge without the bridge: two crenellated towers, the wall
 * between them, and the arch you go through. The bridge itself is
 * deliberately missing — a gate is a thing you are let through, which
 * is the whole idea of a client portal, and a lowered bridge drawn at
 * 24 pixels reads as a smudge anyway.
 *
 * One stroke weight, same as components/icons.tsx, so it sits beside
 * the nav without looking like it came from somewhere else.
 */
export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role="img"
      aria-label="Enyn"
    >
      {/* Left tower, battlements and all. */}
      <path d="M3 21V4h2v2h2V4h2v17" />
      {/* Right tower. */}
      <path d="M15 21V4h2v2h2V4h2v17" />
      {/* The wall across the top of the gate. */}
      <path d="M9 8h6" />
      {/* The arch, which is the way through. */}
      <path d="M9.5 21v-7a2.5 2.5 0 0 1 5 0v7" />
      {/* The ground it stands on, flush with the towers. */}
      <path d="M3 21h18" />
    </svg>
  );
}
