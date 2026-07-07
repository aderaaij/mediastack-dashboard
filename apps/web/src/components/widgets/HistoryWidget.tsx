import type { HistoryEntry } from "@mediastack/shared";
import { useHistory } from "../../api";
import { timeAgo } from "../../lib/format";
import { Loadable, Panel } from "../Panel";

const SOURCE_BADGE: Record<HistoryEntry["source"], string> = {
  sonarr: "TV",
  radarr: "MOV",
  sabnzbd: "NZB",
};

function eventClass(event: string): string {
  if (event === "imported" || event === "completed") return "text-good";
  if (event === "failed") return "text-critical";
  if (event === "grabbed") return "text-accent";
  return "text-ink-3";
}

export function HistoryWidget({ className, order }: { className?: string; order?: number }) {
  const query = useHistory();
  return (
    <Panel title="Recent Activity" className={className} order={order}>
      <Loadable query={query}>
        {({ entries }) =>
          entries.length === 0 ? (
            <p className="font-mono text-xs text-ink-3">no recent activity</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {entries.map((e, i) => (
                <li key={i} className="flex items-center gap-2.5 border-b border-line py-1.5">
                  <span className="w-8 shrink-0 font-mono text-[10px] text-ink-3">{timeAgo(e.date)}</span>
                  <span className="w-8 shrink-0 rounded border border-line text-center font-mono text-[9px] leading-4 text-ink-3">
                    {SOURCE_BADGE[e.source]}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm" title={e.title}>
                    {e.title}
                    {e.detail && <span className="ml-1.5 text-xs text-ink-3">{e.detail}</span>}
                  </span>
                  <span className={`shrink-0 font-mono text-[10px] uppercase ${eventClass(e.event)}`}>{e.event}</span>
                </li>
              ))}
            </ul>
          )
        }
      </Loadable>
    </Panel>
  );
}
