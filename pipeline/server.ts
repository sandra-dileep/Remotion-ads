import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { timingSafeEqual } from "node:crypto";
import path from "node:path";
import { config, modes } from "./config";
import { decide, runPipeline } from "./pipeline";
import { fileUrl, listStates, loadState } from "./state";
import type { TemplateMeta } from "../src/shared/types";

const TYPES: Record<string, string> = {
  ".mp4": "video/mp4",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".wav": "audio/wav",
  ".png": "image/png",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
};

const safeEq = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const readBody = (req: IncomingMessage, limit = 100_000): Promise<string> =>
  new Promise((resolve, reject) => {
    let b = "";
    req.on("data", (d) => {
      b += d;
      if (b.length > limit) {
        reject(new Error("body too large"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(b));
    req.on("error", reject);
  });

const send = (res: ServerResponse, code: number, body: string, type = "text/html; charset=utf-8") => {
  res.writeHead(code, { "content-type": type });
  res.end(body);
};

/** Admin-panel webhook payload -> validated TemplateMeta. Strings end up in SVG/HTML/prompts, so they are checked. */
export const parseTemplate = (raw: unknown): TemplateMeta => {
  const b = raw as Record<string, unknown>;
  const str = (k: string, max = 80) => {
    const v = b?.[k];
    if (typeof v !== "string" || !v.trim() || v.length > max) throw new Error(`invalid ${k}`);
    return v.trim();
  };
  const list = (k: string) => {
    const v = b?.[k];
    if (!Array.isArray(v) || v.some((x) => typeof x !== "string" || x.length > 40)) throw new Error(`invalid ${k}`);
    return v as string[];
  };
  const accentColor = str("accentColor", 7);
  if (!/^#[0-9a-fA-F]{6}$/.test(accentColor)) throw new Error("accentColor must be #rrggbb");
  const usage = b.usageCountToday;
  return {
    templateId: str("templateId", 40).replace(/[^a-zA-Z0-9_-]/g, "_"),
    templateName: str("templateName"),
    trendName: str("trendName"),
    styleKeywords: list("styleKeywords"),
    category: str("category", 40),
    hashtags: list("hashtags"),
    accentColor,
    usageCountToday: typeof usage === "number" && usage >= 0 ? Math.floor(usage) : undefined,
    musicBpm: typeof b.musicBpm === "number" && b.musicBpm >= 60 && b.musicBpm <= 200 ? b.musicBpm : undefined,
    recordingRate: typeof b.recordingRate === "number" && b.recordingRate >= 0.5 && b.recordingRate <= 4 ? b.recordingRate : undefined,
    soundEffects: b.soundEffects === true ? true : undefined,
    musicMood: ["upbeat", "dreamy", "dramatic", "funny"].includes(b.musicMood as string) ? (b.musicMood as TemplateMeta["musicMood"]) : undefined,
    voice: typeof b.voice === "string" && /^[A-Za-z]{2}-[A-Za-z]{2}-\w+Neural$/.test(b.voice) ? b.voice : undefined,
    voiceRate: typeof b.voiceRate === "string" && /^[+-]\d{1,2}%$/.test(b.voiceRate) ? b.voiceRate : undefined,
    recordingSegments: Array.isArray(b.recordingSegments)
      ? (b.recordingSegments as { startSec: number; rate: number; seconds: number }[])
          .filter((x) => x && x.startSec >= 0 && x.rate >= 0.5 && x.rate <= 4 && x.seconds > 0 && x.seconds <= 10)
          .map((x) => ({ startSec: x.startSec, rate: x.rate, seconds: x.seconds }))
      : undefined,
    recordingStartSec: typeof b.recordingStartSec === "number" && b.recordingStartSec >= 0 ? b.recordingStartSec : undefined,
  };
};

// One render at a time: Remotion already uses every core.
let queue: Promise<unknown> = Promise.resolve();
export const enqueue = (t: TemplateMeta): void => {
  queue = queue.then(() => runPipeline(t)).catch((e) => console.error("pipeline crashed", e));
};

const serveFile = (req: IncomingMessage, res: ServerResponse, rel: string) => {
  const decoded = decodeURIComponent(rel);
  const top = decoded.match(/^(output|references)\//)?.[1];
  const base = top ? path.join(config.root, top) : config.dataDir;
  const abs = path.resolve(top ? config.root : config.dataDir, decoded);
  const ext = path.extname(abs).toLowerCase();
  if (!abs.startsWith(base + path.sep) || !TYPES[ext] || !existsSync(abs)) return send(res, 404, "not found", "text/plain");
  const size = statSync(abs).size;
  const m = req.headers.range?.match(/bytes=(\d*)-(\d*)/);
  const headers = { "content-type": TYPES[ext], "accept-ranges": "bytes", "access-control-allow-origin": "*" };
  if (m) {
    const start = m[1] ? Number(m[1]) : 0;
    const end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    res.writeHead(206, { ...headers, "content-range": `bytes ${start}-${end}/${size}`, "content-length": end - start + 1 });
    createReadStream(abs, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { ...headers, "content-length": size });
    createReadStream(abs).pipe(res);
  }
};

const reviewPage = (id: string): string => {
  const s = loadState(id);
  const token = esc(config.reviewToken);
  const video = fileUrl(s.files.video!, "");
  const qa = (s.qa?.results ?? [])
    .map((r) => `<tr><td>${r.skipped ? "⚠️" : r.passed ? "✅" : "❌"}</td><td>${esc(r.name)}</td><td>${esc(r.detail)}</td></tr>`)
    .join("");
  const hooks = (s.script?.hooks ?? [])
    .map((h, i) => `<label><input type="radio" name="hook" value="${i}" ${i === s.selectedHook ? "checked" : ""}> ${esc(h)}</label>`)
    .join("<br>");
  const actionable = s.status === "awaiting_approval";
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Review ${esc(s.template.templateName)}</title>
<style>body{font:16px system-ui;max-width:900px;margin:24px auto;padding:0 16px}video{width:300px;border-radius:12px;float:left;margin-right:24px}
table{border-collapse:collapse;width:100%;margin:12px 0}td{border-bottom:1px solid #ddd;padding:6px}textarea,input[type=text]{width:100%;padding:8px;box-sizing:border-box}
button{padding:10px 20px;font-size:16px;margin-right:8px;cursor:pointer}.a{background:#16a34a;color:#fff;border:0;border-radius:8px}.r{background:#dc2626;color:#fff;border:0;border-radius:8px}</style>
<h1>${esc(s.template.templateName)}</h1><p>Status: <b>${esc(s.status)}</b> · ${esc(s.id)}</p>
<video src="${esc(video)}" poster="${esc(fileUrl(s.files.poster!, ""))}" controls playsinline></video>
<div><h3>Automated checks</h3><table>${qa}</table></div><div style="clear:both"></div>
${
  actionable
    ? `<form method="post" action="/review/${esc(id)}/decision">
<input type="hidden" name="token" value="${token}">
<h3>Hook variant</h3>${hooks}
<h3>Caption</h3><textarea name="caption" rows="3" maxlength="150">${esc(s.script?.caption)}</textarea>
<h3>Reviewer</h3><input type="text" name="by" required placeholder="your name">
<h3>Rejection reason (required to reject)</h3><input type="text" name="reason" placeholder="e.g. face distorted in cut 2">
<p><button class="a" name="decision" value="approved">Approve and post</button><button class="r" name="decision" value="rejected">Reject</button></p></form>`
    : `<p>No action available in this status.</p>${s.publish ? `<p>Published ${esc(s.publish.permalink ?? (s.publish.dryRun ? "(dry run)" : ""))}</p>` : ""}`
}`;
};

const authed = (url: URL, bodyToken?: string) => safeEq(url.searchParams.get("token") ?? bodyToken ?? "", config.reviewToken);

export const startServer = (): Promise<ReturnType<typeof createServer>> =>
  new Promise((resolve) => {
    const server = createServer(async (req, res) => {
      const url = new URL(req.url ?? "/", "http://x");
      try {
        if (req.method === "GET" && url.pathname === "/health") return send(res, 200, JSON.stringify({ ok: true, modes: modes() }), "application/json");
        if (req.method === "GET" && url.pathname.startsWith("/files/")) return serveFile(req, res, url.pathname.slice(7));

        if (req.method === "POST" && url.pathname === "/webhook/template-published") {
          if (config.webhookSecret && !safeEq(String(req.headers["x-webhook-secret"] ?? ""), config.webhookSecret)) return send(res, 401, "unauthorized", "text/plain");
          let template: TemplateMeta;
          try {
            template = parseTemplate(JSON.parse(await readBody(req)));
          } catch (e) {
            return send(res, 400, JSON.stringify({ error: (e as Error).message }), "application/json");
          }
          enqueue(template);
          return send(res, 202, JSON.stringify({ accepted: true, template: template.templateId }), "application/json");
        }

        if (url.pathname === "/review" && req.method === "GET") {
          if (!authed(url)) return send(res, 401, "unauthorized", "text/plain");
          const rows = listStates()
            .map((s) => `<li><a href="/review/${esc(s.id)}?token=${encodeURIComponent(config.reviewToken)}">${esc(s.template.templateName)}</a> · ${esc(s.status)}</li>`)
            .join("");
          return send(res, 200, `<!doctype html><meta charset="utf-8"><h1>Reels</h1><ul>${rows}</ul>`);
        }

        const m = url.pathname.match(/^\/review\/([\w-]+)(\/decision)?$/);
        if (m) {
          if (req.method === "GET" && !m[2]) {
            if (!authed(url)) return send(res, 401, "unauthorized", "text/plain");
            return send(res, 200, reviewPage(m[1]));
          }
          if (req.method === "POST" && m[2]) {
            const form = new URLSearchParams(await readBody(req));
            if (!authed(url, form.get("token") ?? "")) return send(res, 401, "unauthorized", "text/plain");
            const decision = form.get("decision");
            if (decision !== "approved" && decision !== "rejected") return send(res, 400, "bad decision", "text/plain");
            const by = (form.get("by") ?? "").trim().slice(0, 80);
            if (!by) return send(res, 400, "reviewer name required", "text/plain");
            const hook = form.get("hook");
            const s = await decide(m[1], {
              decision,
              by,
              reason: form.get("reason") ?? undefined,
              hookIndex: hook !== null ? Number(hook) : undefined,
              caption: form.get("caption") ?? undefined,
            });
            res.writeHead(303, { location: `/review/${s.id}?token=${encodeURIComponent(config.reviewToken)}` });
            return res.end();
          }
        }
        send(res, 404, "not found", "text/plain");
      } catch (e) {
        send(res, 400, esc((e as Error).message), "text/plain");
      }
    });
    server.listen(config.port, () => {
      console.log(`pipeline server on :${config.port}  modes ${JSON.stringify(modes())}`);
      if (config.reviewToken === "dev-review-token") console.warn("WARNING: REVIEW_TOKEN is the dev default; set a long random value before exposing this server");
      if (!config.webhookSecret) console.warn("WARNING: WEBHOOK_SECRET not set; the webhook accepts any caller");
      resolve(server);
    });
  });
