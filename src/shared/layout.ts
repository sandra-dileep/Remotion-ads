import type { SceneAudio, SceneId, WordTiming } from "./types";

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

/** Instagram UI overlays: keep every text box clear of these bands. */
export const SAFE_TOP = 250;
export const SAFE_BOTTOM = 350;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Fixed text boxes. QA reads these from the manifest; the scenes render inside them. */
export const TITLE_BOX: Box = { x: 72, y: 262, w: 936, h: 268 };
/** Subtitles sit low, inside Instagram's bottom UI band by choice (the safe-zone check reports, not blocks, this). */
export const CAPTION_BOX: Box = { x: 40, y: 1610, w: 1000, h: 70 };
export const CTA_BOX: Box = { x: 60, y: 1180, w: 960, h: 260 };

/** Fixed storyboard timing, seconds. */
export const SCENE_TIMING: Record<SceneId, { start: number; end: number }> = {
  S1: { start: 0, end: 3 },
  S2: { start: 3, end: 10 },
  S3: { start: 10, end: 14 },
  S4: { start: 14, end: 17 },
  S5: { start: 17, end: 20 },
};

/**
 * Seconds a scene's voiceover is shifted from the scene start. Negative = the line pre-laps into the
 * previous scene (lets narration run continuously, like a real ad read).
 */
export const VO_OFFSET: Partial<Record<SceneId, number>> = { S4: -1.3, S5: -0.9 };

export const TOTAL_SECONDS = 20;
export const TOTAL_FRAMES = TOTAL_SECONDS * FPS;

/** Max spoken words per scene (about 2.5 words per second). */
export const WORD_LIMITS: Record<SceneId, number> = {
  S1: 5,
  S2: 22,
  S3: 7,
  S4: 9,
  S5: 9,
};

export interface PlacedAudio extends SceneAudio {
  /** absolute start in the reel, seconds */
  startSec: number;
  endSec: number;
  absWords: WordTiming[];
}

/**
 * Voiceovers start at their scene's start; a line that overruns pushes the next one later
 * so two voices never overlap.
 */
export const placeVoiceovers = (voiceovers: SceneAudio[]): PlacedAudio[] => {
  let cursor = 0;
  return voiceovers.map((v) => {
    const startSec = Math.max(SCENE_TIMING[v.id].start + 0.1 + (VO_OFFSET[v.id] ?? 0), cursor);
    const endSec = startSec + v.durationSec;
    cursor = endSec + 0.1;
    return {
      ...v,
      startSec,
      endSec,
      absWords: v.words.map((w) => ({
        word: w.word,
        start: w.start + startSec,
        end: w.end + startSec,
      })),
    };
  });
};

/**
 * Cut points inside [startSec, endSec] snapped to the music beat grid (beat 0 = music start).
 * Returns `count + 1` boundaries, first = startSec, last = endSec.
 */
export const beatCuts = (
  bpm: number,
  count: number,
  startSec: number,
  endSec: number,
): number[] => {
  const beat = 60 / bpm;
  const snap = (t: number) => Math.round(t / beat) * beat;
  const span = endSec - startSec;
  const cuts = [startSec];
  for (let i = 1; i < count; i++) {
    const t = snap(startSec + (span * i) / count);
    cuts.push(Math.min(Math.max(t, cuts[cuts.length - 1] + beat), endSec - beat));
  }
  cuts.push(endSec);
  return cuts;
};

export interface TextBlockManifest {
  scene: SceneId;
  kind: "title" | "caption" | "cta" | "disclosure";
  text: string;
  box: Box;
  startSec: number;
  endSec: number;
}

export const isInsideSafeZone = (b: Box): boolean =>
  b.y >= SAFE_TOP && b.y + b.h <= HEIGHT - SAFE_BOTTOM && b.x >= 0 && b.x + b.w <= WIDTH;

export const DISCLOSURE_BOX: Box = { x: 60, y: 1470, w: 960, h: 90 };
