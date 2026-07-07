/** API contract shared between the Hono BFF and the React app. */

export type ServiceName =
  | "sonarr"
  | "radarr"
  | "prowlarr"
  | "readarr"
  | "bazarr"
  | "seerr"
  | "sabnzbd"
  | "qbittorrent"
  | "gluetun";

export interface ServiceStatus {
  name: ServiceName;
  label: string;
  up: boolean;
  /** Failing health checks reported by the service itself (arr apps). */
  issues: number;
  version?: string;
  detail?: string;
}

export interface OverviewResponse {
  services: ServiceStatus[];
}

export interface VpnStatus {
  connected: boolean;
  publicIp?: string;
  country?: string;
  city?: string;
  /** Reachability of the clients routed through the tunnel. */
  sabReachable: boolean;
  qbitReachable: boolean;
}

export interface DiskSpace {
  path: string;
  freeBytes: number;
  totalBytes: number;
}

export interface DiskResponse {
  disks: DiskSpace[];
}

export interface SabQueueItem {
  id: string;
  name: string;
  status: string;
  /** 0–100 */
  percentage: number;
  sizeLeft: string;
  size: string;
  timeLeft: string;
}

export interface SabQueue {
  status: string;
  paused: boolean;
  speedBps: number;
  items: SabQueueItem[];
}

export interface TorrentItem {
  hash: string;
  name: string;
  state: string;
  /** 0–1 */
  progress: number;
  sizeBytes: number;
  dlSpeedBps: number;
  etaSeconds: number;
  category?: string;
}

export interface QbitQueue {
  connectionStatus: string;
  dlSpeedBps: number;
  upSpeedBps: number;
  downloading: TorrentItem[];
  seedingCount: number;
}

export interface QueueResponse {
  sabnzbd: SabQueue | null;
  qbittorrent: QbitQueue | null;
}

export interface CalendarEntry {
  kind: "episode" | "movie";
  title: string;
  subtitle?: string;
  /** ISO date (yyyy-mm-dd) the entry airs/releases. */
  date: string;
  hasFile: boolean;
}

export interface CalendarResponse {
  entries: CalendarEntry[];
}

export interface SweepCounts {
  processed: number;
  skipped: number;
}

export interface SweepResponse {
  movies: SweepCounts;
  series: SweepCounts;
}

export type ContainerHealth = "healthy" | "unhealthy" | "starting" | "none";

export interface ContainerInfo {
  id: string;
  name: string;
  image: string;
  state: string;
  health: ContainerHealth;
  /** Docker's human status, e.g. "Up 3 hours (healthy)". */
  status: string;
  cpuPct: number | null;
  memBytes: number | null;
}

export interface ContainersResponse {
  containers: ContainerInfo[];
}

export interface LogSource {
  kind: "file" | "container";
  name: string;
  sizeBytes?: number;
  modifiedAt?: string;
}

export interface LogsListResponse {
  sources: LogSource[];
}

export interface LogTailResponse {
  kind: "file" | "container";
  name: string;
  lines: string[];
}

export interface HistoryEntry {
  source: "sonarr" | "radarr" | "sabnzbd";
  title: string;
  event: string;
  date: string;
  detail?: string;
}

export interface HistoryResponse {
  entries: HistoryEntry[];
}

export interface SpeedSample {
  /** Unix ms. */
  t: number;
  dlBps: number;
  upBps: number;
}

export interface SpeedHistoryResponse {
  samples: SpeedSample[];
}

export interface SeerrRequestItem {
  id: number;
  title: string;
  type: "movie" | "tv";
  requestedBy?: string;
  createdAt?: string;
}

export interface RequestsResponse {
  pending: SeerrRequestItem[];
}

export interface ActionResult {
  ok: boolean;
  detail?: string;
}
