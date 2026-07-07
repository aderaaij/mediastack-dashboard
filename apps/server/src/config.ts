const env = (key: string, fallback = ""): string => process.env[key] ?? fallback;
const port = (key: string, fallback: number): number => Number(process.env[key] ?? fallback);

export const PORT = port("PORT", 8899);
export const NAS_HOST = env("NAS_HOST", "192.168.1.100");
export const WEB_DIST = env("WEB_DIST", "public");
export const TIMEOUT_MS = 10_000;

export interface ArrService {
  port: number;
  apiKey: string;
  apiVersion: "v1" | "v3";
}

// Prowlarr and Readarr are on API v1, the rest on v3.
export const ARR: Record<"sonarr" | "radarr" | "prowlarr" | "readarr", ArrService> = {
  sonarr: { port: port("SONARR_PORT", 8989), apiKey: env("SONARR_API_KEY"), apiVersion: "v3" },
  radarr: { port: port("RADARR_PORT", 7878), apiKey: env("RADARR_API_KEY"), apiVersion: "v3" },
  prowlarr: { port: port("PROWLARR_PORT", 9696), apiKey: env("PROWLARR_API_KEY"), apiVersion: "v1" },
  readarr: { port: port("READARR_PORT", 8787), apiKey: env("READARR_API_KEY"), apiVersion: "v1" },
};

export const BAZARR_PORT = port("BAZARR_PORT", 6767);
export const BAZARR_API_KEY = env("BAZARR_API_KEY");

export const SEERR_PORT = port("SEERR_PORT", 5055);
export const SEERR_API_KEY = env("SEERR_API_KEY");

export const SABNZBD_PORT = port("SABNZBD_PORT", 8080);
export const SABNZBD_API_KEY = env("SABNZBD_API_KEY");

export const QBITTORRENT_PORT = port("QBITTORRENT_PORT", 8090);
export const QBITTORRENT_USERNAME = env("QBITTORRENT_USERNAME", "admin");
export const QBITTORRENT_PASSWORD = env("QBITTORRENT_PASSWORD");

export const GLUETUN_PORT = port("GLUETUN_PORT", 8005);

export const DOCKER_SOCK = env("DOCKER_SOCK", "/var/run/docker.sock");
export const LOGS_DIR = env("LOGS_DIR", "/logs");

export const serviceUrl = (servicePort: number, path: string): string =>
  `http://${NAS_HOST}:${servicePort}${path}`;
