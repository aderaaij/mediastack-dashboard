import type { QueueResponse } from "@mediastack/shared";
import { useQueue } from "../../api";
import { formatEta, formatSpeed } from "../../lib/format";
import { Loadable, Panel } from "../Panel";

function ProgressRow({ name, pct, right }: { name: string; pct: number; right: string }) {
  return (
    <li className="space-y-1 py-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="truncate text-sm">{name}</span>
        <span className="shrink-0 font-mono text-[11px] text-ink-2">{right}</span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-panel-2">
        <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(pct, 100).toFixed(1)}%` }} />
      </div>
    </li>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-[10px] tracking-[0.22em] text-ink-3 uppercase">{children}</p>;
}

function speedSummary(queue: QueueResponse): string {
  const down = (queue.sabnzbd?.speedBps ?? 0) + (queue.qbittorrent?.dlSpeedBps ?? 0);
  const up = queue.qbittorrent?.upSpeedBps ?? 0;
  return `↓ ${formatSpeed(down)} · ↑ ${formatSpeed(up)}`;
}

export function QueueWidget({ className, order }: { className?: string; order?: number }) {
  const query = useQueue();
  return (
    <Panel
      title="Downloads"
      className={className}
      order={order}
      right={
        query.data && <span className="font-mono text-[11px] text-ink-2">{speedSummary(query.data)}</span>
      }
    >
      <Loadable query={query}>
        {({ sabnzbd, qbittorrent }) => {
          const empty = !sabnzbd?.items.length && !qbittorrent?.downloading.length;
          return (
            <div className="space-y-4">
              {empty && <p className="font-mono text-xs text-ink-3">idle — nothing downloading</p>}

              {sabnzbd && sabnzbd.items.length > 0 && (
                <div>
                  <div className="flex items-center gap-2">
                    <SectionLabel>SABnzbd</SectionLabel>
                    {sabnzbd.paused && (
                      <span className="rounded border border-line px-1.5 font-mono text-[10px] text-warn">PAUSED</span>
                    )}
                  </div>
                  <ul className="mt-1 divide-y divide-line">
                    {sabnzbd.items.map((item) => (
                      <ProgressRow
                        key={item.id}
                        name={item.name}
                        pct={item.percentage}
                        right={`${item.percentage.toFixed(0)}% · ${item.timeLeft}`}
                      />
                    ))}
                  </ul>
                </div>
              )}

              {qbittorrent && qbittorrent.downloading.length > 0 && (
                <div>
                  <SectionLabel>qBittorrent</SectionLabel>
                  <ul className="mt-1 divide-y divide-line">
                    {qbittorrent.downloading.map((t) => (
                      <ProgressRow
                        key={t.hash}
                        name={t.name}
                        pct={t.progress * 100}
                        right={`${(t.progress * 100).toFixed(0)}% · ${formatEta(t.etaSeconds)}${
                          t.state.includes("stalled") ? " · stalled" : ""
                        }`}
                      />
                    ))}
                  </ul>
                </div>
              )}

              {qbittorrent && (
                <p className="border-t border-line pt-2.5 font-mono text-[11px] text-ink-3">
                  {qbittorrent.seedingCount} seeding · tracker {qbittorrent.connectionStatus}
                </p>
              )}
            </div>
          );
        }}
      </Loadable>
    </Panel>
  );
}
