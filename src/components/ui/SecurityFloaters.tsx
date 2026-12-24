/** Decorative icons for security topics that drift slowly in the free space at the page edges, behind the content. */
const ICONS = {
  defensive: <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Zm-2 9 2 2 3-4" />,
  offensive: <path d="M12 3v4m0 10v4M3 12h4m10 0h4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />,
  network: <path d="M12 5a2 2 0 1 0 0 .01M5 18a2 2 0 1 0 0 .01M19 18a2 2 0 1 0 0 .01M12 7v4m0 0-6 5m6-5 6 5" />,
  cloud: <path d="M7 18a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 8.5 4.8 4.8 0 0 1 17 18H7Z" />,
  vulnerability: <path d="M9 7a3 3 0 0 1 6 0v1H9V7Zm-2 3h10v3a5 5 0 0 1-10 0v-3Zm5 8v-6M3 12h4m10 0h4M5 6l3 3m11-3-3 3M5 20l3-3m11 3-3-3" />,
  exploit: <path d="M13 2 5 13h6l-1 9 9-12h-6l1-8Z" />,
  breach: <path d="M7 11V8a5 5 0 0 1 9.5-2M5 11h14v10H5V11Zm7 3v4" />,
} as const;
const ITEMS = [
  { icon: "defensive", side: "left-[2%]", top: "top-[14%]", t: 9 },
  { icon: "offensive", side: "right-[2%]", top: "top-[22%]", t: 11 },
  { icon: "network", side: "left-[4%]", top: "top-[38%]", t: 10 },
  { icon: "cloud", side: "right-[4%]", top: "top-[44%]", t: 12 },
  { icon: "vulnerability", side: "left-[2%]", top: "top-[62%]", t: 8 },
  { icon: "exploit", side: "right-[3%]", top: "top-[76%]", t: 9 },
  { icon: "breach", side: "left-[5%]", top: "top-[84%]", t: 11 },
] as const;
export function SecurityFloaters() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 hidden overflow-hidden md:block">
      {ITEMS.map(({ icon, side, top, t }, i) => (
        <span
          key={icon}
          data-icon={icon}
          className={`floater absolute ${side} ${top} flex size-14 items-center justify-center rounded-full border border-primary/30 bg-surface/40`}
          style={{ animationDuration: `${t}s`, animationDelay: `${-i * 1.3}s` }}
        >
          <svg viewBox="0 0 24 24" focusable="false" className="size-8 fill-none stroke-primary/80" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            {ICONS[icon]}
          </svg>
        </span>
      ))}
      <div className="floater absolute right-[3%] top-[58%] rounded-xl border border-primary/30 bg-surface/40 p-2" style={{ animationDuration: "10s" }}>
        <svg viewBox="0 0 120 32" className="h-8 w-28" focusable="false">
          <polyline points="0,26 14,20 28,23 42,12 56,16 70,6 84,14 98,8 120,3" className="fill-none stroke-primary" strokeWidth="1.5" />
        </svg>
      </div>
    </div>
  );
}
