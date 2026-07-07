import type { ServiceStatus } from "@mediastack/shared";
import { useOverview } from "../../api";
import { Loadable, Panel, StatusDot } from "../Panel";

function tone(service: ServiceStatus): "good" | "warn" | "critical" {
  if (!service.up) return "critical";
  return service.issues > 0 ? "warn" : "good";
}

export function ServicesWidget({ className, order }: { className?: string; order?: number }) {
  const query = useOverview();
  return (
    <Panel title="Services" className={className} order={order}>
      <Loadable query={query}>
        {({ services }) => (
          <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            {services.map((s) => (
              <li key={s.name} className="flex items-center justify-between gap-3 border-b border-line py-2">
                <span className="flex items-center gap-2 text-sm">
                  <StatusDot tone={tone(s)} />
                  {s.label}
                </span>
                <span className="truncate font-mono text-[11px] text-ink-3">
                  {!s.up ? "down" : s.issues > 0 ? `${s.issues} issue${s.issues > 1 ? "s" : ""}` : (s.version ?? "up")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Loadable>
    </Panel>
  );
}
