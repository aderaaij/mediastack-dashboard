import { Hono } from "hono";
import type { ActionResult } from "@mediastack/shared";
import { sabApi } from "./clients/sabnzbd.js";
import { qbitDeleteTorrent, qbitTorrentAction } from "./clients/qbittorrent.js";
import { seerrDecideRequest } from "./clients/seerr.js";

// Deliberately API-level only: these talk to the services' own APIs and can
// never touch container lifecycle (that stays with restart_vpn_stack.sh).
export const actions = new Hono();

const ok = (detail?: string): ActionResult => ({ ok: true, detail });

actions.post("/sab/queue", async (c) => {
  const { action } = await c.req.json<{ action: "pause" | "resume" }>();
  if (action !== "pause" && action !== "resume") return c.json({ ok: false, detail: "bad action" }, 400);
  await sabApi({ mode: action });
  return c.json(ok(`sabnzbd ${action}d`));
});

actions.post("/sab/delete", async (c) => {
  const { id } = await c.req.json<{ id: string }>();
  if (!id) return c.json({ ok: false, detail: "missing id" }, 400);
  await sabApi({ mode: "queue", name: "delete", value: id });
  return c.json(ok(`deleted ${id}`));
});

actions.post("/qbit/torrent", async (c) => {
  const { hash, action } = await c.req.json<{ hash: string; action: "pause" | "resume" }>();
  if (!hash || (action !== "pause" && action !== "resume")) return c.json({ ok: false, detail: "bad request" }, 400);
  await qbitTorrentAction(action, hash);
  return c.json(ok(`${action}d ${hash}`));
});

actions.post("/qbit/delete", async (c) => {
  const { hash, deleteFiles } = await c.req.json<{ hash: string; deleteFiles?: boolean }>();
  if (!hash) return c.json({ ok: false, detail: "missing hash" }, 400);
  await qbitDeleteTorrent(hash, Boolean(deleteFiles));
  return c.json(ok(`deleted ${hash}`));
});

actions.post("/seerr/:id/:decision", async (c) => {
  const id = Number(c.req.param("id"));
  const decision = c.req.param("decision");
  if (!Number.isInteger(id) || (decision !== "approve" && decision !== "decline")) {
    return c.json({ ok: false, detail: "bad request" }, 400);
  }
  await seerrDecideRequest(id, decision);
  return c.json(ok(`${decision}d request ${id}`));
});
