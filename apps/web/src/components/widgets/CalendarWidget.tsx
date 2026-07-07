import type { CalendarEntry } from "@mediastack/shared";
import { useCalendar } from "../../api";
import { formatDay } from "../../lib/format";
import { Loadable, Panel } from "../Panel";

function groupByDate(entries: CalendarEntry[]): Map<string, CalendarEntry[]> {
  const groups = new Map<string, CalendarEntry[]>();
  for (const entry of entries) {
    const list = groups.get(entry.date) ?? [];
    list.push(entry);
    groups.set(entry.date, list);
  }
  return groups;
}

export function CalendarWidget({ className, order }: { className?: string; order?: number }) {
  const query = useCalendar();
  return (
    <Panel title="Upcoming · 7 Days" className={className} order={order}>
      <Loadable query={query}>
        {({ entries }) =>
          entries.length === 0 ? (
            <p className="font-mono text-xs text-ink-3">nothing scheduled this week</p>
          ) : (
            <div className="grid max-h-96 grid-cols-1 gap-x-8 overflow-y-auto md:grid-cols-2">
              {[...groupByDate(entries)].map(([date, dayEntries]) => (
                <div key={date} className="mb-3 break-inside-avoid">
                  <p className="font-mono text-[10px] tracking-[0.22em] text-ink-3 uppercase">{formatDay(date)}</p>
                  <ul className="mt-1">
                    {dayEntries.map((entry, i) => (
                      <li key={i} className="flex items-center gap-2.5 border-b border-line py-1.5">
                        <span className="w-8 shrink-0 rounded border border-line text-center font-mono text-[9px] leading-4 text-ink-3">
                          {entry.kind === "episode" ? "TV" : "MOV"}
                        </span>
                        <span className="truncate text-sm">{entry.title}</span>
                        <span className="min-w-0 flex-1 truncate text-xs text-ink-3">{entry.subtitle}</span>
                        {entry.hasFile ? (
                          <span title="Downloaded" className="size-1.5 shrink-0 rounded-full bg-good" />
                        ) : (
                          <span title="Not downloaded" className="size-1.5 shrink-0 rounded-full border border-ink-3" />
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )
        }
      </Loadable>
    </Panel>
  );
}
