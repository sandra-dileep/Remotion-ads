/**
 * Renders the Christmas ads (src/christmas) to output/christmas/<name>_vNN_<timestamp>.mp4 at -14 LUFS,
 * each with a caption .txt. Raw renders go to references/christmas/misc/.
 *
 *   npx tsx pipeline/christmas-render.ts              all 8 (4 looks x en/hi)
 *   npx tsx pipeline/christmas-render.ts bokeh-en     just these
 */
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { measureLoudness, run } from "./ff";
import { miscDirFor, outputDirFor, outputName } from "./outputs";
import { STYLES, type AdStyle, type Lang } from "../src/christmas/script";

const ROOT = path.join(import.meta.dirname, "..");
const TEMPLATE = "christmas";
const SLUG: Record<AdStyle, string> = { bokeh: "gift-camera", flatlay: "tree-flatlay", magic: "letter-reveal", phone: "phone-showcase", unbox: "santa-unboxing", pika: "gift-cart-pika" };
const CAPTION: Record<Lang, string> = {
  en: "Turn one photo into magical Christmas portraits with Pickle. Pick a template, add your photo, tap Create. Download Pickle today.",
  hi: "पिकल से एक फ़ोटो को बनाइए जादुई क्रिसमस पोर्ट्रेट। टेम्पलेट चुनिए, फ़ोटो जोड़िए, क्रिएट दबाइए। आज ही पिकल डाउनलोड कीजिए।",
};
const meta = JSON.parse(readFileSync(path.join(ROOT, "templates", TEMPLATE, "video", "template.json"), "utf8")) as { hashtags: string[] };

const only = process.argv.slice(2);
const jobs = STYLES.flatMap((s) => (["en", "hi"] as const).map((l) => ({ style: s, lang: l, id: `${s}-${l}` }))).filter((j) => !only.length || only.includes(j.id));
const MISC = miscDirFor(TEMPLATE);
mkdirSync(MISC, { recursive: true });
mkdirSync(outputDirFor(TEMPLATE), { recursive: true });
const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), publicDir: path.join(ROOT, "public") });

for (const j of jobs) {
  const t0 = Date.now();
  const composition = await selectComposition({ serveUrl, id: `XM-${j.id}`, timeoutInMilliseconds: 180000 });
  const raw = path.join(MISC, `${j.id}.raw.mp4`);
  await renderMedia({ composition, serveUrl, codec: "h264", audioCodec: "aac", crf: 18, pixelFormat: "yuv420p", outputLocation: raw, timeoutInMilliseconds: 180000 });
  const name = outputName(TEMPLATE, `${TEMPLATE}-${SLUG[j.style]}-${j.lang}`);
  const final = path.join(outputDirFor(TEMPLATE), `${name}.mp4`);
  const l = await measureLoudness(raw, "I=-14:TP=-2:LRA=11");
  const af = `loudnorm=I=-14:TP=-2:LRA=11:measured_I=${l.integrated}:measured_TP=${l.truePeak}:measured_LRA=${l.lra}:measured_thresh=${l.threshold}:offset=${l.offset}:linear=true`;
  await run("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", "-i", raw, "-c:v", "copy", "-af", af, "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", final]);
  rmSync(raw);
  writeFileSync(path.join(outputDirFor(TEMPLATE), `${name}.txt`), `${CAPTION[j.lang]}\n\n${meta.hashtags.map((h) => `#${h}`).join(" ")}\n\nMade with AI\n`);
  const after = await measureLoudness(final, "I=-14:TP=-2:LRA=11");
  console.log(`${name}.mp4  ${(composition.durationInFrames / composition.fps).toFixed(1)}s  ${after.integrated} LUFS  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
process.exit(0);
