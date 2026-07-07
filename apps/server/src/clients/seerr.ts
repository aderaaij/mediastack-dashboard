import { SEERR_API_KEY, SEERR_PORT, serviceUrl } from "../config.js";
import { TIMEOUT_MS } from "../config.js";
import { getJson } from "../http.js";

const headers = { "X-Api-Key": SEERR_API_KEY };

export interface SeerrStatus {
  version?: string;
}

export async function seerrStatus(): Promise<SeerrStatus> {
  return getJson<SeerrStatus>(serviceUrl(SEERR_PORT, "/api/v1/status"), { headers });
}

interface SeerrRawRequest {
  id: number;
  type?: string;
  createdAt?: string;
  media?: { tmdbId?: number; mediaType?: string };
  requestedBy?: { displayName?: string; plexUsername?: string };
}

// Seerr requests carry only TMDB ids; titles resolve via Seerr's own TMDB
// proxy. Cache them — titles never change.
const titleCache = new Map<string, string>();

async function resolveTitle(type: "movie" | "tv", tmdbId: number): Promise<string> {
  const key = `${type}:${tmdbId}`;
  const cached = titleCache.get(key);
  if (cached) return cached;
  const detail = await getJson<{ title?: string; name?: string }>(
    serviceUrl(SEERR_PORT, `/api/v1/${type}/${tmdbId}`),
    { headers },
  ).catch(() => null);
  const title = detail?.title ?? detail?.name ?? `tmdb:${tmdbId}`;
  titleCache.set(key, title);
  return title;
}

export interface PendingRequest {
  id: number;
  title: string;
  type: "movie" | "tv";
  requestedBy?: string;
  createdAt?: string;
}

export async function seerrPendingRequests(): Promise<PendingRequest[]> {
  const data = await getJson<{ results?: SeerrRawRequest[] }>(
    serviceUrl(SEERR_PORT, "/api/v1/request"),
    { headers, params: { filter: "pending", take: 20, sort: "added" } },
  );
  return Promise.all(
    (data.results ?? []).map(async (r) => {
      const type = (r.type ?? r.media?.mediaType) === "movie" ? ("movie" as const) : ("tv" as const);
      const tmdbId = r.media?.tmdbId;
      return {
        id: r.id,
        title: tmdbId ? await resolveTitle(type, tmdbId) : "Unknown title",
        type,
        requestedBy: r.requestedBy?.displayName ?? r.requestedBy?.plexUsername,
        createdAt: r.createdAt,
      };
    }),
  );
}

export async function seerrDecideRequest(requestId: number, decision: "approve" | "decline"): Promise<void> {
  const res = await fetch(serviceUrl(SEERR_PORT, `/api/v1/request/${requestId}/${decision}`), {
    method: "POST",
    headers,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Seerr ${decision} ${requestId} → ${res.status}`);
}
