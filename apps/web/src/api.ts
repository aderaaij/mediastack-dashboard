import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ActionResult,
  CalendarResponse,
  ContainersResponse,
  DiskResponse,
  HistoryResponse,
  LogsListResponse,
  LogTailResponse,
  OverviewResponse,
  QueueResponse,
  RequestsResponse,
  SpeedHistoryResponse,
  SweepResponse,
  VpnStatus,
} from "@mediastack/shared";

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} → ${res.status}`);
  return (await res.json()) as T;
}

async function postJson(path: string, body?: unknown): Promise<ActionResult> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? "{}" : JSON.stringify(body),
  });
  const result = (await res.json().catch(() => ({ ok: false }))) as ActionResult;
  if (!res.ok || !result.ok) throw new Error(result.detail ?? `${path} → ${res.status}`);
  return result;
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

export const useContainers = () =>
  useQuery({
    queryKey: ["containers"],
    queryFn: () => fetchJson<ContainersResponse>("/api/containers"),
    refetchInterval: 20_000,
  });

export const useLogSources = () =>
  useQuery({ queryKey: ["logs"], queryFn: () => fetchJson<LogsListResponse>("/api/logs"), refetchInterval: 60_000 });

export const useLogTail = (kind: "file" | "container", name: string) =>
  useQuery({
    queryKey: ["logtail", kind, name],
    queryFn: () =>
      fetchJson<LogTailResponse>(`/api/logs/tail?kind=${kind}&name=${encodeURIComponent(name)}&lines=200`),
    refetchInterval: 30_000,
    enabled: name !== "",
  });

export const useHistory = () =>
  useQuery({
    queryKey: ["history"],
    queryFn: () => fetchJson<HistoryResponse>("/api/history"),
    refetchInterval: 60_000,
  });

export const useSpeed = () =>
  useQuery({
    queryKey: ["speed"],
    queryFn: () => fetchJson<SpeedHistoryResponse>("/api/speed"),
    refetchInterval: 15_000,
  });

export const useRequests = () =>
  useQuery({
    queryKey: ["requests"],
    queryFn: () => fetchJson<RequestsResponse>("/api/requests"),
    refetchInterval: 60_000,
  });

function useInvalidatingMutation<TVars>(fn: (vars: TVars) => Promise<ActionResult>, keys: string[]) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => keys.forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] })),
  });
}

export const useSabQueueAction = () =>
  useInvalidatingMutation(
    (action: "pause" | "resume") => postJson("/api/actions/sab/queue", { action }),
    ["queue"],
  );

export const useSabDelete = () =>
  useInvalidatingMutation((id: string) => postJson("/api/actions/sab/delete", { id }), ["queue"]);

export const useQbitAction = () =>
  useInvalidatingMutation(
    (vars: { hash: string; action: "pause" | "resume" }) => postJson("/api/actions/qbit/torrent", vars),
    ["queue"],
  );

export const useQbitDelete = () =>
  useInvalidatingMutation(
    (vars: { hash: string; deleteFiles?: boolean }) => postJson("/api/actions/qbit/delete", vars),
    ["queue"],
  );

export const useSeerrDecision = () =>
  useInvalidatingMutation(
    (vars: { id: number; decision: "approve" | "decline" }) =>
      postJson(`/api/actions/seerr/${vars.id}/${vars.decision}`),
    ["requests"],
  );
