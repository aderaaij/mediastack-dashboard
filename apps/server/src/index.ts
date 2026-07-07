import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { PORT, WEB_DIST } from "./config.js";
import { api } from "./routes.js";
import { startSpeedSampler } from "./speed.js";

startSpeedSampler();

const app = new Hono();

app.get("/healthz", (c) => c.json({ ok: true }));
app.route("/api", api);

// Built SPA (WEB_DIST is relative to the process cwd; absent in dev, where
// Vite serves the app and proxies /api here).
app.use("*", serveStatic({ root: WEB_DIST }));
app.get("*", serveStatic({ path: `${WEB_DIST}/index.html` }));

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: String(err) }, 500);
});

serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log(`mediastack-dashboard API on :${info.port}`);
});
