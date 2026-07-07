import { useSweep } from "../../api";
import { Loadable, Panel } from "../Panel";

function Stat({ label, value, sub }: { label: string; value: number; sub: string }) {
  return (
    <div>
      <p className="font-mono text-[10px] tracking-[0.22em] text-ink-3 uppercase">{label}</p>
      <p className="mt-1 font-mono text-3xl font-semibold tracking-tight">{value}</p>
      <p className="mt-0.5 text-xs text-ink-2">{sub}</p>
    </div>
  );
}

export function SweepWidget({ className, order }: { className?: string; order?: number }) {
  const query = useSweep();
  return (
    <Panel title="Space-Saver Sweep" className={className} order={order}>
      <Loadable query={query}>
        {(sweep) => (
          <div>
            <div className="grid grid-cols-2 gap-4">
              <Stat label="Movies" value={sweep.movies.processed} sub={`replaced · ${sweep.movies.skipped} skipped`} />
              <Stat label="Series" value={sweep.series.processed} sub={`replaced · ${sweep.series.skipped} skipped`} />
            </div>
            <p className="mt-3 border-t border-line pt-2.5 text-[11px] text-ink-3">
              Counts from <span className="font-mono">scoutarr</span> tags in Radarr &amp; Sonarr
            </p>
          </div>
        )}
      </Loadable>
    </Panel>
  );
}
