# mediastack-dashboard

Single-pane dashboard for the ArdenVault media stack: VPN tunnel status, storage,
download queues, service health, the space-saver sweep, and the upcoming calendar.

React SPA (Vite + TanStack Query + Tailwind) behind a thin Hono BFF that holds the
service API keys server-side and normalizes each service's API quirks. One container,
no auth — Tailscale/LAN is the trust boundary, same model as
[mcp-mediastack](https://github.com/aderaaij/mcp-mediastack).

## Development

```bash
pnpm install
cp .env.example .env   # fill in keys (same values as the MCP_* vars on the NAS)
pnpm dev               # Hono on :8899, Vite on :5173 (proxies /api)
```

Open http://localhost:5173. `pnpm build` builds both apps; `pnpm typecheck` checks
all workspaces.

## Architecture

- `apps/web` — React SPA. All data flows through TanStack Query hooks in `src/api.ts`
  with per-endpoint polling intervals (queues 5s, VPN 30s, health 60s, disk 5m).
- `apps/server` — Hono BFF. `src/clients/` wraps each service; `src/routes.ts` exposes
  `/api/{overview,vpn,disk,queue,calendar,sweep}`. Bundled by tsup into a single file.
- `packages/shared` — the API contract types used by both sides.

Service quirks handled in the BFF (ported from mcp-mediastack):

- Bazarr wants `X-API-KEY` (all caps); the arr apps use `X-Api-Key`.
- Prowlarr and Readarr are on `/api/v1`; Sonarr and Radarr on `/api/v3`.
- qBittorrent uses cookie-session auth (`SID`), re-login on 403.
- Gluetun's `/v1/openvpn/status` reports "stopped" under WireGuard even when healthy —
  only `/v1/publicip/ip` is trusted as the connectivity signal.
- Empty query params are never sent (several services misparse them).

## Deployment (Synology)

Image is published to `ghcr.io/aderaaij/mediastack-dashboard:latest` on push to main.
Add to your stack's `docker-compose.yml`:

```yaml
  mediastack-dashboard:
    image: ghcr.io/aderaaij/mediastack-dashboard:latest
    container_name: mediastack-dashboard
    restart: unless-stopped
    labels:
      - org.hotio.pullio.update=${PULLIO_UPDATE}
      - org.hotio.pullio.notify=${PULLIO_NOTIFY}
      - org.hotio.pullio.discord.webhook=${PULLIO_DISCORD_WEBHOOK}
    ports:
      - 8899:8899
    network_mode: synobridge
    environment:
      - NAS_HOST=192.168.1.100
      - SONARR_API_KEY=${MCP_SONARR_API_KEY}
      - RADARR_API_KEY=${MCP_RADARR_API_KEY}
      - SABNZBD_API_KEY=${MCP_SABNZBD_API_KEY}
      - PROWLARR_API_KEY=${MCP_PROWLARR_API_KEY}
      - READARR_API_KEY=${MCP_READARR_API_KEY}
      - BAZARR_API_KEY=${MCP_BAZARR_API_KEY}
      - SEERR_API_KEY=${MCP_SEERR_API_KEY}
      - QBITTORRENT_USERNAME=${MCP_QBITTORRENT_USERNAME}
      - QBITTORRENT_PASSWORD=${MCP_QBITTORRENT_PASSWORD}
```

Then `docker-compose up -d mediastack-dashboard` and open
`http://<your-nas-host>:8899` (LAN IP or Tailscale MagicDNS name).
