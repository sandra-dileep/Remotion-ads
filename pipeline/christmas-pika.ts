/**
 * ONE Pika 2.5 image-to-video generation for the gift-cart ad (720p, 5 s ≈ $0.20). Never submits twice:
 * the job id is saved to references/christmas/misc/pika/job.json and re-used on re-run (only polls/downloads).
 *
 *   npx tsx pipeline/christmas-pika.ts          (needs PIKA_API_KEY in .env)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { miscDirFor } from "./outputs";

const ROOT = path.join(import.meta.dirname, "..");
const env = Object.fromEntries(readFileSync(path.join(ROOT, ".env"), "utf8").split("\n").filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "")]));
const KEY = (env.PIKA_API_KEY ?? "").replace(/\s+/g, "").replace(/^Bearer/i, "");
console.log("odd chars at", [...KEY].map((c, i) => (/[\w.\-]/.test(c) ? null : `${i}:${c}`)).filter(Boolean).join(" "));
console.log("key length", KEY.length, "plain chars", /^[\w.\-]+$/.test(KEY));
if (!KEY) throw new Error("PIKA_API_KEY missing in .env");
const API = "https://api.dev.pika.art";
const H = { "X-API-Key": KEY };
const DIR = path.join(miscDirFor("christmas"), "pika");
mkdirSync(DIR, { recursive: true });
const JOB = path.join(DIR, "job.json");

const PROMPT =
  "Cinematic macro shot of a Christmas living room, shallow depth of field. A red toy nutcracker soldier leans back and slowly pulls a small wooden wagon to the right across a glossy cream floor. " +
  "A modern smartphone stands upright in the wagon bed, its bright screen glowing softly and casting a gentle warm glow and a soft realistic contact shadow on the wooden wagon. " +
  "Warm golden fairy-light bokeh of a Christmas tree in the background, wrapped gifts, soft floor reflections. " +
  "Static camera with a very slow push-in. The phone is a rigid object: it stays upright, keeps its shape and its screen content unchanged. The wagon rolls smoothly on its wheels.";
const NEGATIVE = "pink camera, instant camera, morphing or bending phone, changing screen, blurry screen, text, watermark, logo, extra objects, extra limbs, flicker, camera shake, fast motion";

const j = async (r: Response) => {
  const t = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${r.url.replace(API, "")}: ${t.slice(0, 300)}`);
  return JSON.parse(t);
};

const bal = await j(await fetch(`${API}/billing/balance`, { headers: H })).catch((e) => ({ error: String(e) }));
console.log("balance (USD):", bal.balance_micro_usd != null ? bal.balance_micro_usd / 1e6 : JSON.stringify(bal).slice(0, 200));

let id: string;
if (existsSync(JOB)) {
  id = JSON.parse(readFileSync(JOB, "utf8")).id;
  console.log("resuming job", id);
} else {
  const img = readFileSync(path.join(DIR, "start-frame.png"));
  const up = await j(await fetch(`${API}/v1/media/uploads`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ content_type: "image/png", size_bytes: img.length }) }));
  const put = await fetch(up.upload_url, { method: "PUT", headers: up.headers, body: img });
  if (!put.ok) throw new Error(`upload PUT ${put.status}`);
  const sub = await j(await fetch(`${API}/v1/media/pika/pika-2.5/image-to-video`, {
    method: "POST",
    headers: { ...H, "Content-Type": "application/json", "Idempotency-Key": randomUUID() },
    body: JSON.stringify({ image: up.url, prompt: PROMPT, negative_prompt: NEGATIVE, resolution: "720p", duration_s: 5 }),
  }));
  id = sub.id;
  writeFileSync(JOB, JSON.stringify({ id, submitted: new Date().toISOString(), resolution: "720p", duration_s: 5, prompt: PROMPT, negative_prompt: NEGATIVE }, null, 2));
  console.log("submitted", id, sub.status);
}

for (;;) {
  const job = await j(await fetch(`${API}/v1/media/jobs/${id}`, { headers: H }));
  if (job.status === "completed") {
    const url = job.output?.video?.url;
    const v = await fetch(url, { headers: H });
    const buf = Buffer.from(await v.arrayBuffer());
    const out = path.join(DIR, "gift-pika.mp4");
    writeFileSync(out, buf);
    console.log("done", out, buf.length, "bytes", JSON.stringify(job.billing ?? {}));
    break;
  }
  if (["failed", "cancelled"].includes(job.status)) throw new Error(`job ${job.status}: ${JSON.stringify(job.error)}`);
  console.log(job.status);
  await new Promise((r) => setTimeout(r, 8000));
}
