import { HackerFigure } from "@/components/ui/HackerFigure";
import { Section } from "@/components/ui/Section";
import { ThreatMap } from "@/components/ui/ThreatMap";
const SIGNS = [
  { text: "> sudo learn --cyber", pos: "left-0 top-6" },
  { text: "ACCESS: GRANTED", pos: "right-0 top-24" },
  { text: "[ SECURE ]", pos: "left-2 bottom-24" },
] as const;
const LOG = ["ALERT  suspicious login attempt", "WARN   port scan detected", "ALERT  phishing link blocked", "INFO   firewall rule updated"] as const;
export function CyberOps() {
  return (
    <Section id="cyber-ops" title="Learn to Spot the Threat" className="cyber-grid">
      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <div className="relative mx-auto w-full max-w-xs">
          <HackerFigure className="h-auto w-full" />
          {SIGNS.map(({ text, pos }) => (
            <span key={text} aria-hidden="true" className={`absolute ${pos} rounded border border-primary/40 bg-background/80 px-2 py-1 font-mono text-xs text-primary`}>
              {text}
            </span>
          ))}
        </div>
        <div>
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-background p-4">
            <ThreatMap className="h-auto w-full" />
            <div className="cyber-scan" aria-hidden="true" />
          </div>
          <p className="mt-3 font-mono text-xs text-muted">SIMULATED ACTIVITY. Illustration only, not real threat data.</p>
          <ul className="mt-3 space-y-1 font-mono text-xs text-muted" aria-label="Example security alerts, simulated">
            {LOG.map((l) => (
              <li key={l}>
                <span className="text-primary">&gt;</span> {l}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}
