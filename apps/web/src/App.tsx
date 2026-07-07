import { useVpn } from "./api";
import { StatusDot } from "./components/Panel";
import { CalendarWidget } from "./components/widgets/CalendarWidget";
import { ContainersWidget } from "./components/widgets/ContainersWidget";
import { DiskWidget } from "./components/widgets/DiskWidget";
import { HistoryWidget } from "./components/widgets/HistoryWidget";
import { LogsWidget } from "./components/widgets/LogsWidget";
import { QueueWidget } from "./components/widgets/QueueWidget";
import { RequestsWidget } from "./components/widgets/RequestsWidget";
import { ServicesWidget } from "./components/widgets/ServicesWidget";
import { SweepWidget } from "./components/widgets/SweepWidget";
import { VpnWidget } from "./components/widgets/VpnWidget";

function VpnChip() {
  const { data } = useVpn();
  if (!data) return null;
  return (
    <div className="flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1.5">
      <StatusDot tone={data.connected ? "good" : "critical"} />
      <span className="font-mono text-[11px] text-ink-2">{data.connected ? `VPN ${data.publicIp}` : "VPN DOWN"}</span>
    </div>
  );
}

export function App() {
  return (
    <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
      <header className="panel-enter mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.35em] text-ink-3 uppercase">ArdenVault · Synology</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Media Ops</h1>
        </div>
        <VpnChip />
      </header>
      <main className="grid grid-cols-12 gap-4">
        <VpnWidget className="col-span-12 md:col-span-6 xl:col-span-4" order={1} />
        <DiskWidget className="col-span-12 md:col-span-6 xl:col-span-4" order={2} />
        <SweepWidget className="col-span-12 md:col-span-12 xl:col-span-4" order={3} />
        <QueueWidget className="col-span-12 xl:col-span-7" order={4} />
        <ServicesWidget className="col-span-12 xl:col-span-5" order={5} />
        <ContainersWidget className="col-span-12 xl:col-span-7" order={6} />
        <HistoryWidget className="col-span-12 xl:col-span-5" order={7} />
        <RequestsWidget className="col-span-12 xl:col-span-4" order={8} />
        <CalendarWidget className="col-span-12 xl:col-span-8" order={9} />
        <LogsWidget className="col-span-12" order={10} />
      </main>
    </div>
  );
}
