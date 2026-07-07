import { useRequests, useSeerrDecision } from "../../api";
import { timeAgo } from "../../lib/format";
import { Loadable, Panel } from "../Panel";

export function RequestsWidget({ className, order }: { className?: string; order?: number }) {
  const query = useRequests();
  const decide = useSeerrDecision();

  return (
    <Panel
      title="Requests"
      className={className}
      order={order}
      right={
        query.data &&
        query.data.pending.length > 0 && (
          <span className="font-mono text-[11px] text-warn">{query.data.pending.length} pending</span>
        )
      }
    >
      <Loadable query={query}>
        {({ pending }) =>
          pending.length === 0 ? (
            <p className="font-mono text-xs text-ink-3">no pending requests</p>
          ) : (
            <ul>
              {pending.map((r) => (
                <li key={r.id} className="flex items-center gap-2.5 border-b border-line py-2">
                  <span className="w-8 shrink-0 rounded border border-line text-center font-mono text-[9px] leading-4 text-ink-3">
                    {r.type === "movie" ? "MOV" : "TV"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{r.title}</span>
                    <span className="block truncate text-[11px] text-ink-3">
                      {r.requestedBy ?? "unknown"}
                      {r.createdAt ? ` · ${timeAgo(r.createdAt)} ago` : ""}
                    </span>
                  </span>
                  <button
                    type="button"
                    disabled={decide.isPending}
                    onClick={() => decide.mutate({ id: r.id, decision: "approve" })}
                    className="rounded border border-line px-2 py-1 font-mono text-[10px] tracking-wider text-good uppercase hover:bg-panel-2 disabled:opacity-40"
                  >
                    approve
                  </button>
                  <button
                    type="button"
                    disabled={decide.isPending}
                    onClick={() => decide.mutate({ id: r.id, decision: "decline" })}
                    className="rounded border border-line px-2 py-1 font-mono text-[10px] tracking-wider text-ink-3 uppercase hover:bg-panel-2 hover:text-critical disabled:opacity-40"
                  >
                    decline
                  </button>
                </li>
              ))}
            </ul>
          )
        }
      </Loadable>
    </Panel>
  );
}
