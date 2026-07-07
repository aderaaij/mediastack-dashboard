import { ARR, BAZARR_API_KEY, BAZARR_PORT, serviceUrl } from "../config.js";
import { getJson, type Params } from "../http.js";

export type ArrName = keyof typeof ARR;

export async function arrGet<T>(service: ArrName, path: string, params?: Params): Promise<T> {
  const { port, apiKey, apiVersion } = ARR[service];
  return getJson<T>(serviceUrl(port, `/api/${apiVersion}${path}`), {
    headers: { "X-Api-Key": apiKey },
    params,
  });
}

// Bazarr wants the non-standard all-caps X-API-KEY header.
export async function bazarrGet<T>(path: string, params?: Params): Promise<T> {
  return getJson<T>(serviceUrl(BAZARR_PORT, `/api${path}`), {
    headers: { "X-API-KEY": BAZARR_API_KEY },
    params,
  });
}

export interface ArrHealthItem {
  type: string;
  message: string;
}

export interface ArrSystemStatus {
  version?: string;
}

export interface ArrDiskSpace {
  path: string;
  freeSpace: number;
  totalSpace: number;
}

export interface ArrQueuePage {
  totalRecords: number;
}

export interface ArrTagDetail {
  id: number;
  label: string;
  movieIds?: number[];
  seriesIds?: number[];
}
