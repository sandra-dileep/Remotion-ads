import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { config } from "../config";
import { measureLoudness, run } from "../ff";
import { reelDir } from "../state";
import { placeVoiceovers } from "../../src/shared/layout";
import { buildTextManifest } from "../../src/shared/manifest";
import type { ReelProps } from "../../src/shared/types";

let bundled: Promise<string> | undefined;
/** Bundle once per process; every reel reuses it (props carry all per-reel data). */
const getBundle = () =>
  (bundled ??= bundle({ entryPoint: path.join(config.root, "src", "index.ts") }));

export interface AssembleResult {
  video: string;
  poster: string;
  manifest: string;
}

/**
 * Remotion renders the fixed storyboard with slots filled, then audio is normalised to about
 * -14 LUFS (two-pass loudnorm, video stream copied) so the loudness QA check measures the delivered file.
 */
export const assemble = async (reelId: string, props: ReelProps): Promise<AssembleResult> => {
  const dir = path.join(reelDir(reelId), "render");
  mkdirSync(dir, { recursive: true });
  const raw = path.join(dir, "raw.mp4");
  const video = path.join(dir, "reel.mp4");
  const poster = path.join(dir, "poster.jpg");
  const manifest = path.join(dir, "manifest.json");

  const serveUrl = await getBundle();
  const composition = await selectComposition({ serveUrl, id: "Reel", inputProps: props });
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    audioCodec: "aac",
    outputLocation: raw,
    inputProps: props,
    crf: 18,
    pixelFormat: "yuv420p",
  });

  const l = await measureLoudness(raw, "I=-14:TP=-2:LRA=11");
  const af =
    `loudnorm=I=-14:TP=-2:LRA=11:measured_I=${l.integrated}:measured_TP=${l.truePeak}` +
    `:measured_LRA=${l.lra}:measured_thresh=${l.threshold}:offset=${l.offset}:linear=true`;
  await run("ffmpeg", [
    "-y", "-hide_banner", "-i", raw, "-c:v", "copy", "-af", af, "-ar", "48000", "-c:a", "aac", "-b:a", "192k",
    "-movflags", "+faststart", video,
  ]);
  rmSync(raw);
  await run("ffmpeg", ["-y", "-hide_banner", "-ss", "5.5", "-i", video, "-frames:v", "1", "-q:v", "3", poster]);

  writeFileSync(
    manifest,
    JSON.stringify(
      {
        textBlocks: buildTextManifest(props),
        voiceovers: placeVoiceovers(props.voiceovers).map((v) => ({
          id: v.id,
          startSec: v.startSec,
          endSec: v.endSec,
          words: v.absWords,
        })),
        musicTrackId: props.music.trackId,
        bpm: props.music.bpm,
      },
      null,
      2,
    ),
  );
  return { video, poster, manifest };
};
