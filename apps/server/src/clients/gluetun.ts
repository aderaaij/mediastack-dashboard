import { GLUETUN_PORT, serviceUrl } from "../config.js";
import { getJson } from "../http.js";

export interface GluetunPublicIp {
  public_ip?: string;
  country?: string;
  city?: string;
  region?: string;
}

// The public IP endpoint is the reliable connectivity indicator; gluetun's
// /v1/openvpn/status reports "stopped" under WireGuard even when healthy.
export async function gluetunPublicIp(): Promise<GluetunPublicIp> {
  return getJson<GluetunPublicIp>(serviceUrl(GLUETUN_PORT, "/v1/publicip/ip"));
}
