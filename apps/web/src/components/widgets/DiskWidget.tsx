import { useDisk } from "../../api";
import { formatBytes } from "../../lib/format";
import { Loadable, Panel, StatusDot } from "../Panel";

function usageTone(usedPct: number): { tone: "good" | "warn" | "serious" | "critical"; word: string } {
  if (usedPct >= 95) return { tone: "critical", word: "critical" };
  if (usedPct >= 90) return { tone: "serious", word: "high" };
  if (usedPct >= 80) return { tone: "warn", word: "watch" };
  return { tone: "good", word: "ok" };
}

const FILL: Record<string, string> = {
  good: "bg-accent",
  warn: "bg-warn",
  serious: "bg-serious",
  critical: "bg-critical",
};

export function DiskWidget({ className, order }: { className?: string; order?: number }) {
  const query = useDisk();
  return (
    <Panel title="Storage" className={className} order={order}>
      <Loadable query={query}>
        {({ disks }) => {
          const primary = disks[0];
          if (!primary) return <p className="text-xs text-ink-3">No disks reported.</p>;
          const usedPct = ((primary.totalBytes - primary.freeBytes) / primary.totalBytes) * 100;
          const { tone, word } = usageTone(usedPct);
          return (
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-mono text-2xl font-semibold tracking-tight">
                  {formatBytes(primary.freeBytes)}
                  <span className="ml-1.5 text-xs font-normal text-ink-3">free</span>
                </p>
                <span className="flex items-center gap-1.5 font-mono text-[11px] tracking-[0.15em] text-ink-2 uppercase">
                  <StatusDot tone={tone} />
                  {word}
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-panel-2">
                <div className={`h-full rounded-full ${FILL[tone]}`} style={{ width: `${usedPct.toFixed(1)}%` }} />
              </div>
              <p className="mt-1.5 font-mono text-[11px] text-ink-3">
                {usedPct.toFixed(1)}% used · {formatBytes(primary.totalBytes)} total · {primary.path}
              </p>
              {disks.slice(1).map((d) => {
                const pct = ((d.totalBytes - d.freeBytes) / d.totalBytes) * 100;
                return (
                  <div key={d.path} className="mt-2.5 flex items-center gap-3">
                    <span className="w-24 truncate font-mono text-[11px] text-ink-3">{d.path}</span>
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-panel-2">
                      <div className="h-full rounded-full bg-ink-3" style={{ width: `${pct.toFixed(1)}%` }} />
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-ink-3">{formatBytes(d.freeBytes)}</span>
                  </div>
                );
              })}
            </div>
          );
        }}
      </Loadable>
    </Panel>
  );
}
