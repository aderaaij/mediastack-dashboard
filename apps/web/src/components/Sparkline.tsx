import { useRef, useState } from "react";
import type { SpeedSample } from "@mediastack/shared";
import { formatSpeed } from "../lib/format";

const W = 600;
const H = 44;

/** Download-speed sparkline over the sampler's window (~1h). Single series. */
export function Sparkline({ samples }: { samples: SpeedSample[] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  if (samples.length < 2) {
    return <div className="h-11 rounded bg-panel-2/50" aria-hidden />;
  }

  const max = Math.max(...samples.map((s) => s.dlBps), 1024);
  const x = (i: number) => (i / (samples.length - 1)) * W;
  const y = (v: number) => H - 3 - (v / max) * (H - 8);
  const points = samples.map((s, i) => `${x(i).toFixed(1)},${y(s.dlBps).toFixed(1)}`);
  const hovered = hover !== null ? samples[hover] : null;

  return (
    <div
      ref={wrap}
      className="relative"
      onMouseMove={(e) => {
        const rect = wrap.current!.getBoundingClientRect();
        const frac = (e.clientX - rect.left) / rect.width;
        setHover(Math.min(samples.length - 1, Math.max(0, Math.round(frac * (samples.length - 1)))));
      }}
      onMouseLeave={() => setHover(null)}
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block h-11 w-full" aria-hidden>
        <polygon
          points={`0,${H} ${points.join(" ")} ${W},${H}`}
          fill="var(--color-accent)"
          opacity="0.13"
        />
        <polyline
          points={points.join(" ")}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
        {hover !== null && (
          <line
            x1={x(hover)}
            x2={x(hover)}
            y1="0"
            y2={H}
            stroke="var(--color-ink-3)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      {hovered && (
        <div
          className="pointer-events-none absolute -top-6 -translate-x-1/2 rounded border border-line bg-panel-2 px-1.5 py-0.5 font-mono text-[10px] whitespace-nowrap text-ink"
          style={{ left: `${(hover! / (samples.length - 1)) * 100}%` }}
        >
          {formatSpeed(hovered.dlBps)} ·{" "}
          {new Date(hovered.t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
        </div>
      )}
      <p className="mt-1 font-mono text-[10px] text-ink-3">
        last hour · peak {formatSpeed(max === 1024 ? 0 : max)}
      </p>
    </div>
  );
}
