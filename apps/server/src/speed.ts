import type { SpeedSample } from "@mediastack/shared";
import { sabApi, type SabQueueData } from "./clients/sabnzbd.js";
import { qbitGet, type QbitTransferInfo } from "./clients/qbittorrent.js";

// In-memory ring buffer: one sample per 10s, one hour retained. Restarts
// lose the history — acceptable for a glanceable sparkline.
const INTERVAL_MS = 10_000;
const MAX_SAMPLES = 360;
const samples: SpeedSample[] = [];

async function sample(): Promise<void> {
  const [sab, qbit] = await Promise.all([
    sabApi<SabQueueData>({ mode: "queue" }).catch(() => null),
    qbitGet<QbitTransferInfo>("/transfer/info").catch(() => null),
  ]);
  samples.push({
    t: Date.now(),
    dlBps: Number.parseFloat(sab?.queue?.kbpersec ?? "0") * 1024 + (qbit?.dl_info_speed ?? 0),
    upBps: qbit?.up_info_speed ?? 0,
  });
  if (samples.length > MAX_SAMPLES) samples.splice(0, samples.length - MAX_SAMPLES);
}

export function startSpeedSampler(): void {
  void sample();
  setInterval(() => void sample(), INTERVAL_MS).unref();
}

export function getSpeedSamples(): SpeedSample[] {
  return samples;
}
