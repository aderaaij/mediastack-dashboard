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
