import http from "node:http";
import { DOCKER_SOCK, TIMEOUT_MS } from "../config.js";

// Read-only Docker Engine API client over the unix socket. Only GETs are
// issued here — the socket is mounted, but this process never mutates
// container state.
function dockerRequest(path: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      // Unversioned paths use the daemon's own API version — Synology's
      // Docker lags several versions behind current.
      { socketPath: DOCKER_SOCK, path, method: "GET", timeout: TIMEOUT_MS },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => {
          const body = Buffer.concat(chunks);
          if ((res.statusCode ?? 500) >= 400) {
            reject(new Error(`docker GET ${path} → ${res.statusCode}: ${body.toString().slice(0, 200)}`));
          } else {
            resolve(body);
          }
        });
      },
    );
    req.on("error", reject);
    req.on("timeout", () => req.destroy(new Error(`docker GET ${path} timed out`)));
    req.end();
  });
}

async function dockerGet<T>(path: string): Promise<T> {
  return JSON.parse((await dockerRequest(path)).toString()) as T;
}

export interface DockerContainer {
  Id: string;
  Names: string[];
  Image: string;
  State: string;
  Status: string;
}

export async function listContainers(): Promise<DockerContainer[]> {
  return dockerGet<DockerContainer[]>("/containers/json?all=true");
}

interface DockerStats {
  cpu_stats: { cpu_usage: { total_usage: number }; system_cpu_usage?: number; online_cpus?: number };
  precpu_stats: { cpu_usage: { total_usage: number }; system_cpu_usage?: number };
  memory_stats: { usage?: number; stats?: { inactive_file?: number; cache?: number } };
}

export async function containerStats(id: string): Promise<{ cpuPct: number | null; memBytes: number | null }> {
  const s = await dockerGet<DockerStats>(`/containers/${id}/stats?stream=false`);
  let cpuPct: number | null = null;
  const cpuDelta = s.cpu_stats.cpu_usage.total_usage - s.precpu_stats.cpu_usage.total_usage;
  const sysDelta = (s.cpu_stats.system_cpu_usage ?? 0) - (s.precpu_stats.system_cpu_usage ?? 0);
  if (sysDelta > 0 && cpuDelta >= 0) cpuPct = (cpuDelta / sysDelta) * (s.cpu_stats.online_cpus ?? 1) * 100;
  const usage = s.memory_stats.usage;
  const reclaimable = s.memory_stats.stats?.inactive_file ?? s.memory_stats.stats?.cache ?? 0;
  const memBytes = usage !== undefined ? Math.max(usage - reclaimable, 0) : null;
  return { cpuPct, memBytes };
}

/**
 * Container logs arrive stdout/stderr-multiplexed in 8-byte-header frames
 * (unless the container runs with a TTY, in which case the stream is raw).
 */
export async function containerLogs(id: string, tail: number): Promise<string[]> {
  const raw = await dockerRequest(`/containers/${id}/logs?stdout=true&stderr=true&tail=${tail}`);
  const text = looksMultiplexed(raw) ? demux(raw) : raw.toString("utf8");
  return text.split("\n").filter((l) => l.length > 0);
}

function looksMultiplexed(buf: Buffer): boolean {
  if (buf.length < 8) return false;
  const type = buf[0]!;
  return (type === 0 || type === 1 || type === 2) && buf[1] === 0 && buf[2] === 0 && buf[3] === 0;
}

function demux(buf: Buffer): string {
  const parts: string[] = [];
  let offset = 0;
  while (offset + 8 <= buf.length) {
    const size = buf.readUInt32BE(offset + 4);
    parts.push(buf.subarray(offset + 8, offset + 8 + size).toString("utf8"));
    offset += 8 + size;
  }
  return parts.join("");
}
