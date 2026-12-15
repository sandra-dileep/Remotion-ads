/** Contact sheets for reviewing the Children's Day ads: tsx pipeline/childrens-day-review.ts <outDir> '{"CompId":[frames]}' */
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import sharp from "sharp";
import path from "node:path";
const S = process.argv[2];
const plan: Record<string, number[]> = JSON.parse(process.argv[3]);
const serveUrl = await bundle({ entryPoint: "/home/sandra/Ad reel/reel-pipeline/src/index.ts", publicDir: "/home/sandra/Ad reel/reel-pipeline/public" });
for (const [id, frames] of Object.entries(plan)) {
  const comp = await selectComposition({ serveUrl, id });
  const files: string[] = [];
  for (const fr of frames) {
    const out = path.join(S, `${id}-${fr}.jpg`);
    await renderStill({ serveUrl, composition: comp, frame: Math.min(fr, comp.durationInFrames - 1), output: out, scale: 0.3, imageFormat: "jpeg" });
    files.push(out);
  }
  const W = 270, H = Math.round((W * comp.height) / comp.width);
  const tiles = await Promise.all(files.map((x) => sharp(x).resize(W, H).toBuffer()));
  const cols = Math.min(6, tiles.length);
  await sharp({ create: { width: W * cols, height: H * Math.ceil(tiles.length / cols), channels: 3, background: "#777" } })
    .composite(tiles.map((t, i) => ({ input: t, left: (i % cols) * W, top: Math.floor(i / cols) * H })))
    .jpeg().toFile(path.join(S, `sheet-${id}.jpg`));
  console.log(id, comp.durationInFrames, "frames");
}
process.exit(0);
