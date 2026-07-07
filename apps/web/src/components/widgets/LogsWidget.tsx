import { useEffect, useRef, useState } from "react";
import { useLogSources, useLogTail } from "../../api";
import { timeAgo } from "../../lib/format";
import { Loadable, Panel } from "../Panel";

const DEFAULT_FILE = "wireguard_monitor.log";

export function LogsWidget({ className, order }: { className?: string; order?: number }) {
  const sources = useLogSources();
  const [selected, setSelected] = useState<string>("");

  const available = sources.data?.sources ?? [];
  const fallback = available.find((s) => s.name === DEFAULT_FILE) ?? available[0];
  const current = selected || (fallback ? `${fallback.kind}:${fallback.name}` : "");
  const [kind = "file", ...nameParts] = current.split(":");
  const name = nameParts.join(":");

  const tail = useLogTail(kind as "file" | "container", name);
  const scroller = useRef<HTMLPreElement>(null);
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [tail.data]);

  const files = available.filter((s) => s.kind === "file");
  const containers = available.filter((s) => s.kind === "container");

  return (
    <Panel
      title="Logs"
      className={className}
      order={order}
      right={
        <select
          value={current}
          onChange={(e) => setSelected(e.target.value)}
          className="max-w-64 rounded border border-line bg-panel-2 px-2 py-1 font-mono text-[11px] text-ink-2 outline-none"
        >
          <optgroup label="Files">
            {files.map((s) => (
              <option key={s.name} value={`file:${s.name}`}>
                {s.name} {s.modifiedAt ? `· ${timeAgo(s.modifiedAt)}` : ""}
              </option>
            ))}
          </optgroup>
          <optgroup label="Containers">
            {containers.map((s) => (
              <option key={s.name} value={`container:${s.name}`}>
                {s.name}
              </option>
            ))}
          </optgroup>
        </select>
      }
    >
      <Loadable query={tail}>
        {(data) => (
          <pre
            ref={scroller}
            className="h-64 overflow-auto rounded bg-page/60 p-3 font-mono text-[10.5px] leading-relaxed whitespace-pre-wrap text-ink-2"
          >
            {data.lines.length > 0 ? data.lines.join("\n") : "(empty)"}
          </pre>
        )}
      </Loadable>
    </Panel>
  );
}
