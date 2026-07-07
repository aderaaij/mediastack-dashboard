import type { ContainerInfo } from "@mediastack/shared";
import { useContainers } from "../../api";
import { formatBytes } from "../../lib/format";
import { Loadable, Panel, StatusDot } from "../Panel";

function tone(ct: ContainerInfo): "good" | "warn" | "critical" | "idle" {
  if (ct.health === "unhealthy") return "critical";
  if (ct.health === "starting") return "warn";
  if (ct.state !== "running") return "idle";
  return "good";
}

export function ContainersWidget({ className, order }: { className?: string; order?: number }) {
  const query = useContainers();
  return (
    <Panel
      title="Containers"
      className={className}
      order={order}
      right={
        query.data && (
          <span className="font-mono text-[11px] text-ink-2">
            {query.data.containers.filter((ct) => ct.state === "running").length}/{query.data.containers.length}{" "}
            running
          </span>
        )
      }
    >
      <Loadable query={query}>
        {({ containers }) => (
          <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            {containers.map((ct) => (
              <li
                key={ct.id}
                title={`${ct.status} · ${ct.image}`}
                className="flex items-center justify-between gap-3 border-b border-line py-1.5"
              >
                <span className="flex min-w-0 items-center gap-2 text-sm">
                  <StatusDot tone={tone(ct)} />
                  <span className="truncate">{ct.name}</span>
                </span>
                <span className="shrink-0 font-mono text-[11px] text-ink-3">
                  {ct.state !== "running"
                    ? ct.state
                    : ct.health === "unhealthy"
                      ? "unhealthy"
                      : `${ct.cpuPct !== null ? `${ct.cpuPct.toFixed(1)}%` : "—"} · ${
                          ct.memBytes !== null ? formatBytes(ct.memBytes, 0) : "—"
                        }`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Loadable>
    </Panel>
  );
}
