import { useQuery } from "@tanstack/react-query";
import type {
  CalendarResponse,
  DiskResponse,
  OverviewResponse,
  QueueResponse,
  SweepResponse,
  VpnStatus,
} from "@mediastack/shared";

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} → ${res.status}`);
  return (await res.json()) as T;
}

export const useVpn = () =>
  useQuery({ queryKey: ["vpn"], queryFn: () => fetchJson<VpnStatus>("/api/vpn"), refetchInterval: 30_000 });

export const useOverview = () =>
  useQuery({
    queryKey: ["overview"],
    queryFn: () => fetchJson<OverviewResponse>("/api/overview"),
    refetchInterval: 60_000,
  });

export const useDisk = () =>
  useQuery({ queryKey: ["disk"], queryFn: () => fetchJson<DiskResponse>("/api/disk"), refetchInterval: 300_000 });

export const useQueue = () =>
  useQuery({ queryKey: ["queue"], queryFn: () => fetchJson<QueueResponse>("/api/queue"), refetchInterval: 5_000 });

export const useCalendar = () =>
  useQuery({
    queryKey: ["calendar"],
    queryFn: () => fetchJson<CalendarResponse>("/api/calendar?days=7"),
    refetchInterval: 1_800_000,
  });

export const useSweep = () =>
  useQuery({ queryKey: ["sweep"], queryFn: () => fetchJson<SweepResponse>("/api/sweep"), refetchInterval: 300_000 });
