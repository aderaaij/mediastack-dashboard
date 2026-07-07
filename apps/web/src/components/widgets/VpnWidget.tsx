import { useVpn } from "../../api";
import { Loadable, Panel, StatusDot } from "../Panel";

function ReachRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <li className="flex items-center justify-between py-1.5">
      <span className="text-sm text-ink-2">{label}</span>
      <span className="flex items-center gap-1.5 font-mono text-[11px] text-ink-2">
        <StatusDot tone={ok ? "good" : "critical"} />
        {ok ? "tunnel ok" : "unreachable"}
      </span>
    </li>
  );
}

export function VpnWidget({ className, order }: { className?: string; order?: number }) {
  const query = useVpn();
  return (
    <Panel title="VPN Tunnel" className={className} order={order}>
      <Loadable query={query}>
        {(vpn) => (
          <div>
            <div className="flex items-center gap-2">
              <StatusDot tone={vpn.connected ? "good" : "critical"} />
              <span className="font-mono text-xs font-semibold tracking-[0.18em] uppercase">
                {vpn.connected ? "Protected" : "Exposed"}
              </span>
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight">{vpn.publicIp ?? "—"}</p>
            <p className="mt-0.5 text-xs text-ink-3">
              {[vpn.city, vpn.country].filter(Boolean).join(", ") || "location unknown"} · Privado WireGuard
            </p>
            <ul className="mt-3 divide-y divide-line border-t border-line">
              <ReachRow label="SABnzbd" ok={vpn.sabReachable} />
              <ReachRow label="qBittorrent" ok={vpn.qbitReachable} />
            </ul>
          </div>
        )}
      </Loadable>
    </Panel>
  );
}
