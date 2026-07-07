import { Hono } from "hono";
import type {
  CalendarEntry,
  CalendarResponse,
  DiskResponse,
  OverviewResponse,
  QueueResponse,
  ServiceStatus,
  SweepCounts,
  SweepResponse,
  VpnStatus,
} from "@mediastack/shared";
import {
  arrGet,
  bazarrGet,
  type ArrDiskSpace,
  type ArrHealthItem,
  type ArrName,
  type ArrSystemStatus,
  type ArrTagDetail,
} from "./clients/arr.js";
import { gluetunPublicIp } from "./clients/gluetun.js";
import { sabApi, type SabQueueData } from "./clients/sabnzbd.js";
import { qbitGet, type QbitTorrent, type QbitTransferInfo } from "./clients/qbittorrent.js";
import { seerrStatus } from "./clients/seerr.js";

export const api = new Hono();

const ARR_LABELS: Record<ArrName, string> = {
  sonarr: "Sonarr",
  radarr: "Radarr",
  prowlarr: "Prowlarr",
  readarr: "Readarr",
};

async function arrStatus(name: ArrName): Promise<ServiceStatus> {
  try {
    const [health, status] = await Promise.all([
      arrGet<ArrHealthItem[]>(name, "/health"),
      arrGet<ArrSystemStatus>(name, "/system/status"),
    ]);
    return { name, label: ARR_LABELS[name], up: true, issues: health.length, version: status.version };
  } catch (err) {
    return { name, label: ARR_LABELS[name], up: false, issues: 0, detail: String(err) };
  }
}

api.get("/overview", async (c) => {
  const services = await Promise.all([
    arrStatus("sonarr"),
    arrStatus("radarr"),
    arrStatus("prowlarr"),
    arrStatus("readarr"),
    bazarrGet<{ data?: { bazarr_version?: string } }>("/system/status")
      .then(
        (s): ServiceStatus => ({
          name: "bazarr",
          label: "Bazarr",
          up: true,
          issues: 0,
          version: s.data?.bazarr_version,
        }),
      )
      .catch((err): ServiceStatus => ({ name: "bazarr", label: "Bazarr", up: false, issues: 0, detail: String(err) })),
    seerrStatus()
      .then((s): ServiceStatus => ({ name: "seerr", label: "Seerr", up: true, issues: 0, version: s.version }))
      .catch((err): ServiceStatus => ({ name: "seerr", label: "Seerr", up: false, issues: 0, detail: String(err) })),
    sabApi<{ version?: string }>({ mode: "version" })
      .then((s): ServiceStatus => ({ name: "sabnzbd", label: "SABnzbd", up: true, issues: 0, version: s.version }))
      .catch(
        (err): ServiceStatus => ({ name: "sabnzbd", label: "SABnzbd", up: false, issues: 0, detail: String(err) }),
      ),
    qbitGet<QbitTransferInfo>("/transfer/info")
      .then(
        (info): ServiceStatus => ({
          name: "qbittorrent",
          label: "qBittorrent",
          up: true,
          issues: info.connection_status === "connected" ? 0 : 1,
          detail: info.connection_status,
        }),
      )
      .catch(
        (err): ServiceStatus => ({
          name: "qbittorrent",
          label: "qBittorrent",
          up: false,
          issues: 0,
          detail: String(err),
        }),
      ),
    gluetunPublicIp()
      .then(
        (ip): ServiceStatus => ({
          name: "gluetun",
          label: "Gluetun",
          up: Boolean(ip.public_ip),
          issues: 0,
          detail: ip.public_ip,
        }),
      )
      .catch(
        (err): ServiceStatus => ({ name: "gluetun", label: "Gluetun", up: false, issues: 0, detail: String(err) }),
      ),
  ]);
  return c.json({ services } satisfies OverviewResponse);
});

api.get("/vpn", async (c) => {
  const [ip, sab, qbit] = await Promise.all([
    gluetunPublicIp().catch(() => null),
    sabApi<{ version?: string }>({ mode: "version" }).catch(() => null),
    qbitGet<QbitTransferInfo>("/transfer/info").catch(() => null),
  ]);
  return c.json({
    connected: Boolean(ip?.public_ip),
    publicIp: ip?.public_ip,
    country: ip?.country,
    city: ip?.city,
    sabReachable: sab !== null,
    qbitReachable: qbit !== null,
  } satisfies VpnStatus);
});

api.get("/disk", async (c) => {
  const spaces = await arrGet<ArrDiskSpace[]>("radarr", "/diskspace");
  // The container sees one volume mounted at several paths (/, /config,
  // /data) — collapse by size fingerprint, preferring the /data mount name.
  const byVolume = new Map<string, ArrDiskSpace>();
  for (const d of spaces) {
    const key = `${d.totalSpace}:${d.freeSpace}`;
    const existing = byVolume.get(key);
    if (!existing || (d.path.startsWith("/data") && !existing.path.startsWith("/data"))) byVolume.set(key, d);
  }
  const disks = [...byVolume.values()]
    .sort((a, b) => b.totalSpace - a.totalSpace)
    .map((d) => ({ path: d.path, freeBytes: d.freeSpace, totalBytes: d.totalSpace }));
  return c.json({ disks } satisfies DiskResponse);
});

api.get("/queue", async (c) => {
  const [sab, transfer, downloading, seeding] = await Promise.all([
    sabApi<SabQueueData>({ mode: "queue" }).catch(() => null),
    qbitGet<QbitTransferInfo>("/transfer/info").catch(() => null),
    qbitGet<QbitTorrent[]>("/torrents/info", { filter: "downloading", limit: 30 }).catch(() => null),
    qbitGet<QbitTorrent[]>("/torrents/info", { filter: "seeding" }).catch(() => null),
  ]);

  const q = sab?.queue;
  return c.json({
    sabnzbd: q
      ? {
          status: q.status ?? "unknown",
          paused: Boolean(q.paused),
          speedBps: Number.parseFloat(q.kbpersec ?? "0") * 1024,
          items: (q.slots ?? []).slice(0, 20).map((s) => ({
            id: s.nzo_id,
            name: s.filename,
            status: s.status,
            percentage: Number.parseFloat(s.percentage) || 0,
            sizeLeft: s.sizeleft,
            size: s.size,
            timeLeft: s.timeleft,
          })),
        }
      : null,
    qbittorrent: transfer
      ? {
          connectionStatus: transfer.connection_status,
          dlSpeedBps: transfer.dl_info_speed,
          upSpeedBps: transfer.up_info_speed,
          downloading: (downloading ?? []).map((t) => ({
            hash: t.hash,
            name: t.name,
            state: t.state,
            progress: t.progress,
            sizeBytes: t.size,
            dlSpeedBps: t.dlspeed,
            etaSeconds: t.eta,
            category: t.category,
          })),
          seedingCount: seeding?.length ?? 0,
        }
      : null,
  } satisfies QueueResponse);
});

interface SonarrCalendarItem {
  title?: string;
  seasonNumber?: number;
  episodeNumber?: number;
  airDate?: string;
  airDateUtc?: string;
  hasFile?: boolean;
  series?: { title?: string };
}

interface RadarrCalendarItem {
  title?: string;
  hasFile?: boolean;
  inCinemas?: string;
  digitalRelease?: string;
  physicalRelease?: string;
}

const isoDate = (d: Date): string => d.toISOString().slice(0, 10);
const se = (s?: number, e?: number): string =>
  `S${String(s ?? 0).padStart(2, "0")}E${String(e ?? 0).padStart(2, "0")}`;

api.get("/calendar", async (c) => {
  const days = Math.min(Math.max(Number(c.req.query("days") ?? 7), 1), 30);
  const start = isoDate(new Date());
  const end = isoDate(new Date(Date.now() + days * 86_400_000));

  // Degrade to the surviving source on failure, but never silently — an
  // empty calendar and a broken one must be distinguishable in the logs.
  const logged = <T>(source: string) => (err: unknown): T[] => {
    console.warn(`calendar: ${source} failed:`, err);
    return [];
  };
  const [episodes, movies] = await Promise.all([
    arrGet<SonarrCalendarItem[]>("sonarr", "/calendar", { start, end, includeSeries: true }).catch(
      logged<SonarrCalendarItem>("sonarr"),
    ),
    arrGet<RadarrCalendarItem[]>("radarr", "/calendar", { start, end }).catch(logged<RadarrCalendarItem>("radarr")),
  ]);

  const entries: CalendarEntry[] = [
    ...episodes.map(
      (ep): CalendarEntry => ({
        kind: "episode",
        title: ep.series?.title ?? "Unknown series",
        subtitle: `${se(ep.seasonNumber, ep.episodeNumber)} · ${ep.title ?? ""}`,
        date: ep.airDate ?? ep.airDateUtc?.slice(0, 10) ?? start,
        hasFile: Boolean(ep.hasFile),
      }),
    ),
    ...movies.map((m): CalendarEntry => {
      // Radarr returns the movie once; surface whichever release date put it
      // in this window.
      const withinWindow = (d?: string) => d && d.slice(0, 10) >= start && d.slice(0, 10) <= end;
      const [date, label] = withinWindow(m.digitalRelease)
        ? [m.digitalRelease, "Digital release"]
        : withinWindow(m.physicalRelease)
          ? [m.physicalRelease, "Physical release"]
          : [m.inCinemas, "In cinemas"];
      return {
        kind: "movie",
        title: m.title ?? "Unknown movie",
        subtitle: label,
        date: date?.slice(0, 10) ?? start,
        hasFile: Boolean(m.hasFile),
      };
    }),
  ].sort((a, b) => a.date.localeCompare(b.date));

  return c.json({ entries } satisfies CalendarResponse);
});

api.get("/sweep", async (c) => {
  const [radarrTags, sonarrTags] = await Promise.all([
    arrGet<ArrTagDetail[]>("radarr", "/tag/detail"),
    arrGet<ArrTagDetail[]>("sonarr", "/tag/detail"),
  ]);
  const counts = (tags: ArrTagDetail[], ids: "movieIds" | "seriesIds"): SweepCounts => ({
    processed: tags.find((t) => t.label === "scoutarr")?.[ids]?.length ?? 0,
    skipped: tags.find((t) => t.label === "scoutarr-skip")?.[ids]?.length ?? 0,
  });
  return c.json({
    movies: counts(radarrTags, "movieIds"),
    series: counts(sonarrTags, "seriesIds"),
  } satisfies SweepResponse);
});
