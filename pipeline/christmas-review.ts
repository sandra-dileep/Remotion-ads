/**
 * Contact sheet of the Christmas ads for review: stills at key moments, tiled per ad.
 *   npx tsx pipeline/christmas-review.ts            all 8
 *   npx tsx pipeline/christmas-review.ts bokeh-en   just these ids
 * Output: references/christmas/misc/review/<id>.jpg
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import sharp from "sharp";
import { miscDirFor } from "./outputs";
import { STYLES } from "../src/christmas/script";

const ROOT = path.join(import.meta.dirname, "..");
const OUT = path.join(miscDirFor("christmas"), "review");
mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);
const ids = STYLES.flatMap((s) => (["en", "hi"] as const).map((l) => `${s}-${l}`)).filter((id) => !only.length || only.includes(id));
const TIMES = process.env.TIMES ? process.env.TIMES.split(",").map(Number) : [4.0, 4.7, 5.1, 5.4, 5.8, 6.4, 17, 22, 28.5];

const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), publicDir: path.join(ROOT, "public") });
for (const id of ids) {
  const composition = await selectComposition({ serveUrl, id: `XM-${id}` });
  const files: string[] = [];
  for (const [i, t] of TIMES.entries()) {
    const file = path.join(OUT, `${id}-${i}.jpg`);
    await renderStill({ serveUrl, composition, frame: Math.round(t * composition.fps), output: file, scale: 0.3, imageFormat: "jpeg" });
    files.push(file);
  }
  const tiles = await Promise.all(files.map((x) => sharp(x).toBuffer()));
  const meta = await sharp(tiles[0]).metadata();
  await sharp({ create: { width: meta.width! * tiles.length, height: meta.height!, channels: 3, background: "#000" } })
    .composite(tiles.map((input, k) => ({ input, left: k * meta.width!, top: 0 })))
    .jpeg({ quality: 85 })
    .toFile(path.join(OUT, `${id}.jpg`));
  console.log(`${id}.jpg`);
}
process.exit(0);
