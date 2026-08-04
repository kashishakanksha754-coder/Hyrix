type HyrixMarkProps = {
  className?: string;
};

/**
 * Icon-only mark: human profile split into a circuit-board half,
 * with an orange ribbon "H" at the center. Recreated in SVG from the
 * Hyrix brand mark so it scales cleanly at any size (nav, favicon, footer).
 */
export function HyrixMark({ className }: HyrixMarkProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Hyrix icon"
    >
      <defs>
        <linearGradient id="hyrixRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F15A29" />
          <stop offset="100%" stopColor="#EB6B3B" />
        </linearGradient>
      </defs>

      {/* Head profile silhouette, facing left */}
      <path
        d="M45 12c-9 1-16 6-20 13-2 4-3 8-3 12 0 3 1 6 0 9-1 3-4 5-4 8 0 2 2 3 4 3 1 3-1 5-1 8 0 2 2 3 4 3 1 2 0 4 1 6 2 3 6 4 9 4h9v11c0 3 2 5 5 5h13V70h9V54h9V38h-9c0-8-3-16-9-21-4-4-10-6-16-5z"
        fill="currentColor"
        className="text-white"
      />

      {/* Center divider */}
      <rect x="59" y="10" width="2.4" height="100" fill="currentColor" className="text-navy-900" opacity="0.9" />

      {/* Ribbon "H" */}
      <path
        d="M50 40h9v16h11V40h9v40h-9V64H59v16h-9z"
        fill="url(#hyrixRibbon)"
      />

      {/* Circuit lines, right (tech) half */}
      <g stroke="currentColor" className="text-white" strokeWidth="1.6" fill="none" opacity="0.95">
        <path d="M66 22h14M80 22v-8" />
        <path d="M66 30h20M86 30h8" />
        <path d="M70 96h12M76 96v10" />
        <path d="M66 88h16M82 88h10" />
      </g>
      <g fill="currentColor" className="text-orange">
        <circle cx="80" cy="14" r="3" />
        <circle cx="94" cy="30" r="2.6" />
      </g>
      <g fill="currentColor" className="text-white">
        <circle cx="66" cy="22" r="2.2" />
        <circle cx="86" cy="30" r="2.2" />
        <circle cx="76" cy="106" r="2.2" />
        <circle cx="82" cy="88" r="2.2" />
      </g>

      {/* Sparkle */}
      <path
        d="M100 16l2.2 5.8L108 24l-5.8 2.2L100 32l-2.2-5.8L92 24l5.8-2.2z"
        fill="currentColor"
        className="text-orange"
      />
    </svg>
  );
}
