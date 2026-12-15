import path from "node:path";
import { config } from "../config";
import { fileUrl } from "../state";
import { FPS, SCENE_TIMING, beatCuts } from "../../src/shared/layout";
import type { ReelProps } from "../../src/shared/types";

/** Frames at which the hook swaps to its next look (see LookHook in src/scenes/lookbook.tsx). */
const HOOK_SWAPS = [23, 46, 68];

/**
 * Sound-effect cues, timed to what is on screen: whoosh into each wipe and each hook swap, pop as each
 * headline rises, a hit on every beat-synced cut in scene 3. The end card is left to the splash's own sound.
 */
export const buildSfx = (bpm: number, cuts: number): NonNullable<ReelProps["sfx"]> => {
  const url = (n: string) => fileUrl(path.join(config.dataDir, "sfx", `${n}.wav`));
  const ev: NonNullable<ReelProps["sfx"]> = [];
  const starts = [SCENE_TIMING.S2.start, SCENE_TIMING.S3.start, SCENE_TIMING.S4.start, SCENE_TIMING.S5.start];
  for (const b of starts) ev.push({ src: url("whoosh"), atSec: b - 0.28, volume: 0.45 });
  for (const f of HOOK_SWAPS) ev.push({ src: url("whoosh"), atSec: f / FPS - 0.12, volume: 0.28 });
  for (const s of [SCENE_TIMING.S1, SCENE_TIMING.S2, SCENE_TIMING.S3, SCENE_TIMING.S4]) ev.push({ src: url("pop"), atSec: s.start + (s.start === 0 ? 0.12 : 0.2), volume: 0.3 });
  for (const t of beatCuts(bpm, cuts, SCENE_TIMING.S3.start, SCENE_TIMING.S3.end).slice(1, -1)) {
    ev.push({ src: url("hit"), atSec: t, volume: 0.5 });
    ev.push({ src: url("whoosh"), atSec: t - 0.12, volume: 0.25 });
  }
  return ev;
};
