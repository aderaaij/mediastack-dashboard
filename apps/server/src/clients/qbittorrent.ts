import { QBITTORRENT_PASSWORD, QBITTORRENT_PORT, QBITTORRENT_USERNAME, serviceUrl } from "../config.js";
import { TIMEOUT_MS } from "../config.js";
import { withParams, type Params } from "../http.js";

// qBittorrent's WebUI API authenticates with a session cookie; keep one
// SID per process and re-login once on 403.
let sid: string | null = null;

async function login(): Promise<string> {
  const res = await fetch(serviceUrl(QBITTORRENT_PORT, "/api/v2/auth/login"), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ username: QBITTORRENT_USERNAME, password: QBITTORRENT_PASSWORD }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  // Success is 200 "Ok." on older versions, 204 with an empty body on newer
  // ones; the session cookie is SID or QBT_SID_<port>. Trust 2xx + cookie.
  const body = (await res.text()).trim();
  const cookie = res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .find((c) => /(^|_)SID[^=]*=/i.test(c ?? ""));
  if (!res.ok || !cookie) throw new Error(`qBittorrent login failed: ${body || res.status}`);
  return cookie;
}

export async function qbitGet<T>(path: string, params?: Params): Promise<T> {
  sid ??= await login();
  let res = await fetch(withParams(serviceUrl(QBITTORRENT_PORT, `/api/v2${path}`), params), {
    headers: { Cookie: sid },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (res.status === 403) {
    sid = await login();
    res = await fetch(withParams(serviceUrl(QBITTORRENT_PORT, `/api/v2${path}`), params), {
      headers: { Cookie: sid },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  }
  if (!res.ok) throw new Error(`qBittorrent GET ${path} → ${res.status}`);
  return (await res.json()) as T;
}

async function post(path: string, data: Record<string, string>): Promise<Response> {
  sid ??= await login();
  const doPost = () =>
    fetch(serviceUrl(QBITTORRENT_PORT, `/api/v2${path}`), {
      method: "POST",
      headers: { Cookie: sid!, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(data),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  let res = await doPost();
  if (res.status === 403) {
    sid = await login();
    res = await doPost();
  }
  return res;
}

/**
 * qBittorrent 5.x (WebAPI 2.11) renamed pause/resume to stop/start; try the
 * new path first and fall back for older versions.
 */
export async function qbitTorrentAction(action: "pause" | "resume", hashes: string): Promise<void> {
  const paths = action === "pause" ? ["/torrents/stop", "/torrents/pause"] : ["/torrents/start", "/torrents/resume"];
  for (const path of paths) {
    const res = await post(path, { hashes });
    if (res.ok) return;
    if (res.status !== 404) throw new Error(`qBittorrent ${path} → ${res.status}`);
  }
  throw new Error(`qBittorrent ${action}: no known endpoint accepted the request`);
}

export async function qbitDeleteTorrent(hash: string, deleteFiles: boolean): Promise<void> {
  const res = await post("/torrents/delete", { hashes: hash, deleteFiles: String(deleteFiles) });
  if (!res.ok) throw new Error(`qBittorrent delete → ${res.status}`);
}

export interface QbitTransferInfo {
  connection_status: string;
  dl_info_speed: number;
  up_info_speed: number;
}

export interface QbitTorrent {
  hash: string;
  name: string;
  state: string;
  progress: number;
  size: number;
  dlspeed: number;
  eta: number;
  category?: string;
}
