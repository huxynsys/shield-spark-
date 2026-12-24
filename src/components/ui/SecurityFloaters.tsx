/** Decorative security labels that drift slowly in the free space at the page edges, behind the content. */
const CHIPS = [
  { text: "Defensive Security", side: "left-[2%]", top: "top-[14%]", t: 9 },
  { text: "Offensive Security", side: "right-[2%]", top: "top-[22%]", t: 11 },
  { text: "Network Security", side: "left-[4%]", top: "top-[38%]", t: 10 },
  { text: "Cloud Security", side: "right-[4%]", top: "top-[48%]", t: 12 },
  { text: "Vulnerability", side: "left-[2%]", top: "top-[62%]", t: 8 },
  { text: "Exploit", side: "right-[3%]", top: "top-[76%]", t: 9 },
  { text: "Breaches", side: "left-[5%]", top: "top-[84%]", t: 11 },
] as const;
export function SecurityFloaters() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 hidden overflow-hidden md:block">
      {CHIPS.map(({ text, side, top, t }, i) => (
        <span
          key={text}
          className={`floater absolute ${side} ${top} rounded-full border border-primary/30 bg-surface/40 px-3 py-1.5 font-mono text-xs text-primary/70`}
          style={{ animationDuration: `${t}s`, animationDelay: `${-i * 1.3}s` }}
        >
          <span className="mr-2 inline-block size-1.5 rounded-full bg-primary" />
          {text}
        </span>
      ))}
      <div className="floater absolute right-[3%] top-[58%] rounded-xl border border-primary/30 bg-surface/40 p-2" style={{ animationDuration: "10s" }}>
        <p className="font-mono text-[10px] text-primary/70">Global threat index (simulated)</p>
        <svg viewBox="0 0 120 32" className="mt-1 h-8 w-32" focusable="false">
          <polyline points="0,26 14,20 28,23 42,12 56,16 70,6 84,14 98,8 120,3" className="fill-none stroke-primary" strokeWidth="1.5" />
        </svg>
      </div>
    </div>
  );
}
