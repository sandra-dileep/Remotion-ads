/**
 * Renders the Children's Day campaign to output/childrens-day/<name>_vNN_<timestamp>.mp4: every video at -14 LUFS (Instagram
 * loudness) and the carousel as PNG slides.
 *
 *   npx tsx pipeline/childrens-day-render.ts                  everything
 *   npx tsx pipeline/childrens-day-render.ts CD-CareerWeek    just these ids
 */
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { measureLoudness, run } from "./ff";
import { miscDirFor, outputDirFor, outputName } from "./outputs";

const ROOT = path.join(import.meta.dirname, "..");
const TEMPLATE = "childrens-day";
const OUT = outputDirFor(TEMPLATE);
const MISC = miscDirFor(TEMPLATE);

const VIDEOS: Record<string, string> = {
  ChildrensDay: "01-main-dream-careers",
  "ChildrensDay-Hindi": "01-main-dream-careers-hindi",
  "CD-GuessTheDream": "02-guess-the-dream",
  "CD-CareerWeek": "03-career-week",
  "CD-ChalkDreams": "04-chalk-dreams",
  "CD-NehruTribute": "05-nehru-tribute-hindi",
  "CD-PovTeacher": "06-pov-teacher",
  "CD-Story9": "07-story-9s",
  "CD-Bumper6": "08-bumper-6s",
  "CD-DreamsStartSmall-Hero": "10-every-dream-starts-small-hero",
  "CD-DreamsStartSmall-Short": "11-every-dream-starts-small-short",
};

const only = process.argv.slice(2);
const pick = (id: string) => !only.length || only.includes(id);

mkdirSync(OUT, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), publicDir: path.join(ROOT, "public") });

for (const [id, name] of Object.entries(VIDEOS).filter(([id]) => pick(id))) {
  const composition = await selectComposition({ serveUrl, id });
  mkdirSync(MISC, { recursive: true });
  const raw = path.join(MISC, `${name}.raw.mp4`);
  const versioned = outputName(TEMPLATE, name);
  const final = path.join(OUT, `${versioned}.mp4`);
  const t0 = Date.now();
  await renderMedia({ composition, serveUrl, codec: "h264", audioCodec: "aac", crf: 18, pixelFormat: "yuv420p", outputLocation: raw });
  const l = await measureLoudness(raw, "I=-14:TP=-2:LRA=11");
  const af = `loudnorm=I=-14:TP=-2:LRA=11:measured_I=${l.integrated}:measured_TP=${l.truePeak}:measured_LRA=${l.lra}:measured_thresh=${l.threshold}:offset=${l.offset}:linear=true`;
  await run("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", "-i", raw, "-c:v", "copy", "-af", af, "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", final]);
  rmSync(raw);
  const after = await measureLoudness(final, "I=-14:TP=-2:LRA=11");
  console.log(`${versioned}.mp4  ${(composition.durationInFrames / composition.fps).toFixed(1)}s  ${after.integrated} LUFS  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}

if (pick("CD-Carousel")) {
  const composition = await selectComposition({ serveUrl, id: "CD-Carousel" });
  const dir = path.join(MISC, outputName(TEMPLATE, "09-carousel"));
  mkdirSync(dir, { recursive: true });
  for (let i = 0; i < composition.durationInFrames; i++)
    await renderStill({ serveUrl, composition, frame: i, imageFormat: "png", output: path.join(dir, `slide-${String(i + 1).padStart(2, "0")}.png`) });
  console.log(`${path.basename(dir)}/  ${composition.durationInFrames} slides (1080x1350)`);
}
process.exit(0);
