/** Decorative faceless hooded figure at a laptop. Inline SVG, no external image. */
export function HackerFigure({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 320" aria-hidden="true" focusable="false" className={className}>
      <defs>
        <radialGradient id="hacker-glow" cx="50%" cy="100%" r="70%">
          <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.45" />
          <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="160" cy="300" rx="160" ry="120" fill="url(#hacker-glow)" />
      <path d="M30 320C30 250 85 212 160 212S290 250 290 320Z" className="fill-surface stroke-white/10" />
      <path d="M160 24C98 24 66 78 72 142c4 44 32 74 88 80 56-6 84-36 88-80 6-64-26-118-88-118Z" className="fill-surface stroke-primary/40" strokeWidth="2" />
      <path d="M160 70c-36 0-54 32-52 68 2 36 24 56 52 58 28-2 50-22 52-58 2-36-16-68-52-68Z" className="fill-background" />
      <path d="M140 214v34M180 214v34" className="stroke-muted" strokeWidth="3" strokeLinecap="round" />
      <path d="M100 236 78 320M220 236l22 84" className="stroke-white/10" strokeWidth="2" />
      <rect x="82" y="262" width="156" height="68" rx="8" className="fill-background stroke-primary/60" strokeWidth="2" />
      <path d="M168 272 150 296h14l-6 18 22-26h-14Z" className="fill-primary" />
    </svg>
  );
}
