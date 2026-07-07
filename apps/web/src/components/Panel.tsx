import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";

interface PanelProps {
  title: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Stagger index for the page-load rise animation. */
  order?: number;
}

export function Panel({ title, right, children, className = "", order = 0 }: PanelProps) {
  return (
    <section
      className={`panel-enter rounded-xl border border-line bg-panel ${className}`}
      style={{ animationDelay: `${order * 70}ms` }}
    >
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
        <h2 className="font-mono text-[10px] font-semibold tracking-[0.22em] text-ink-3 uppercase">{title}</h2>
        {right}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

interface LoadableProps<T> {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}

export function Loadable<T>({ query, children }: LoadableProps<T>) {
  if (query.isPending) {
    return (
      <div className="animate-pulse space-y-2.5" aria-label="Loading">
        <div className="h-3 w-3/4 rounded bg-panel-2" />
        <div className="h-3 w-1/2 rounded bg-panel-2" />
        <div className="h-3 w-2/3 rounded bg-panel-2" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <p className="font-mono text-xs text-critical" role="alert">
        ✕ {String(query.error)}
      </p>
    );
  }
  return <>{children(query.data)}</>;
}

export function StatusDot({ tone }: { tone: "good" | "warn" | "serious" | "critical" | "idle" }) {
  const color = {
    good: "bg-good",
    warn: "bg-warn",
    serious: "bg-serious",
    critical: "bg-critical",
    idle: "bg-ink-3",
  }[tone];
  return <span aria-hidden className={`inline-block size-1.5 shrink-0 rounded-full ${color}`} />;
}
