/** Start frame for the Pika generation: the cleaned wagon scene with the Pickle phone sitting in the wagon. */
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { miscDirFor } from "./outputs";
const ROOT = path.join(import.meta.dirname, "..");
const t = Number(process.argv[2] ?? 3.6);
const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), publicDir: path.join(ROOT, "public") });
const composition = await selectComposition({ serveUrl, id: "XM-gift-still" });
const output = path.join(miscDirFor("christmas"), "pika", "start-frame.png");
await renderStill({ serveUrl, composition, frame: Math.round(t * 30), output, imageFormat: "png", timeoutInMilliseconds: 120000 });
console.log(output);
