import { useEffect, useRef, useState, type ReactNode } from "react";

const BASE =
  "rounded border border-line px-1.5 py-0.5 font-mono text-[10px] tracking-wider uppercase transition-colors disabled:opacity-40";

export function ActionButton({
  onClick,
  disabled,
  title,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  title?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`${BASE} text-ink-2 hover:bg-panel-2 hover:text-ink`}
    >
      {children}
    </button>
  );
}

/** Destructive actions arm on first click and fire on the second. */
export function ConfirmButton({
  onConfirm,
  disabled,
  title,
  children,
}: {
  onConfirm: () => void;
  disabled?: boolean;
  title?: string;
  children: ReactNode;
}) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <button
      type="button"
      disabled={disabled}
      title={title}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setArmed(false), 2500);
        }
      }}
      className={`${BASE} ${armed ? "border-critical text-critical" : "text-ink-3 hover:bg-panel-2 hover:text-critical"}`}
    >
      {armed ? "sure?" : children}
    </button>
  );
}
