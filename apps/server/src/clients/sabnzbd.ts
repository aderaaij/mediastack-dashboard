import { SABNZBD_API_KEY, SABNZBD_PORT, serviceUrl } from "../config.js";
import { getJson, type Params } from "../http.js";

export async function sabApi<T>(params: Params): Promise<T> {
  return getJson<T>(serviceUrl(SABNZBD_PORT, "/api"), {
    params: { apikey: SABNZBD_API_KEY, output: "json", ...params },
  });
}

export interface SabQueueSlot {
  nzo_id: string;
  filename: string;
  status: string;
  percentage: string;
  size: string;
  sizeleft: string;
  timeleft: string;
}

export interface SabQueueData {
  queue?: {
    status?: string;
    paused?: boolean;
    kbpersec?: string;
    slots?: SabQueueSlot[];
  };
}
