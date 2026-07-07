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
