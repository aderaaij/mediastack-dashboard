import type { QueueResponse } from "@mediastack/shared";
import { useQbitAction, useQbitDelete, useQueue, useSabDelete, useSabQueueAction, useSpeed } from "../../api";
import { formatEta, formatSpeed } from "../../lib/format";
import { ActionButton, ConfirmButton } from "../Buttons";
import { Loadable, Panel } from "../Panel";
import { Sparkline } from "../Sparkline";

function ProgressRow({
  name,
  pct,
  right,
  actions,
}: {
  name: string;
  pct: number;
  right: string;
  actions?: React.ReactNode;
}) {
  return (
    <li className="space-y-1 py-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-sm">{name}</span>
        <span className="flex shrink-0 items-center gap-2">
          <span className="font-mono text-[11px] text-ink-2">{right}</span>
          {actions}
        </span>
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
  const speed = useSpeed();
  const sabQueue = useSabQueueAction();
  const sabDelete = useSabDelete();
  const qbitAction = useQbitAction();
  const qbitDelete = useQbitDelete();

  return (
    <Panel
      title="Downloads"
      className={className}
      order={order}
      right={query.data && <span className="font-mono text-[11px] text-ink-2">{speedSummary(query.data)}</span>}
    >
      {speed.data && <Sparkline samples={speed.data.samples} />}
      <Loadable query={query}>
        {({ sabnzbd, qbittorrent }) => {
          const empty = !sabnzbd?.items.length && !qbittorrent?.downloading.length;
          return (
            <div className="mt-3 space-y-4">
              {empty && <p className="font-mono text-xs text-ink-3">idle — nothing downloading</p>}

              {sabnzbd && sabnzbd.items.length > 0 && (
                <div>
                  <div className="flex items-center gap-2">
                    <SectionLabel>SABnzbd</SectionLabel>
                    {sabnzbd.paused && (
                      <span className="rounded border border-line px-1.5 font-mono text-[10px] text-warn">PAUSED</span>
                    )}
                    <span className="flex-1" />
                    <ActionButton
                      disabled={sabQueue.isPending}
                      onClick={() => sabQueue.mutate(sabnzbd.paused ? "resume" : "pause")}
                      title={sabnzbd.paused ? "Resume queue" : "Pause queue"}
                    >
                      {sabnzbd.paused ? "resume" : "pause"}
                    </ActionButton>
                  </div>
                  <ul className="mt-1 divide-y divide-line">
                    {sabnzbd.items.map((item) => (
                      <ProgressRow
                        key={item.id}
                        name={item.name}
                        pct={item.percentage}
                        right={`${item.percentage.toFixed(0)}% · ${item.timeLeft}`}
                        actions={
                          <ConfirmButton
                            disabled={sabDelete.isPending}
                            onConfirm={() => sabDelete.mutate(item.id)}
                            title="Remove from queue"
                          >
                            ✕
                          </ConfirmButton>
                        }
                      />
                    ))}
                  </ul>
                </div>
              )}

              {qbittorrent && qbittorrent.downloading.length > 0 && (
                <div>
                  <SectionLabel>qBittorrent</SectionLabel>
                  <ul className="mt-1 divide-y divide-line">
                    {qbittorrent.downloading.map((t) => {
                      const paused = t.state.includes("paused") || t.state.includes("stopped");
                      return (
                        <ProgressRow
                          key={t.hash}
                          name={t.name}
                          pct={t.progress * 100}
                          right={`${(t.progress * 100).toFixed(0)}% · ${formatEta(t.etaSeconds)}${
                            t.state.includes("stalled") ? " · stalled" : ""
                          }`}
                          actions={
                            <>
                              <ActionButton
                                disabled={qbitAction.isPending}
                                onClick={() => qbitAction.mutate({ hash: t.hash, action: paused ? "resume" : "pause" })}
                                title={paused ? "Resume torrent" : "Pause torrent"}
                              >
                                {paused ? "▶" : "❚❚"}
                              </ActionButton>
                              <ConfirmButton
                                disabled={qbitDelete.isPending}
                                onConfirm={() => qbitDelete.mutate({ hash: t.hash })}
                                title="Remove torrent (keeps files)"
                              >
                                ✕
                              </ConfirmButton>
                            </>
                          }
                        />
                      );
                    })}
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
