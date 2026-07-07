import { SEERR_API_KEY, SEERR_PORT, serviceUrl } from "../config.js";
import { getJson } from "../http.js";

export interface SeerrStatus {
  version?: string;
}

export async function seerrStatus(): Promise<SeerrStatus> {
  return getJson<SeerrStatus>(serviceUrl(SEERR_PORT, "/api/v1/status"), {
    headers: { "X-Api-Key": SEERR_API_KEY },
  });
}
