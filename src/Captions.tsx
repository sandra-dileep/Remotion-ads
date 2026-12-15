import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { CAPTION_BOX, SCENE_TIMING, type PlacedAudio } from "./shared/layout";
import { FONT } from "./scenes/common";

interface Sentence {
  words: { word: string; start: number; end: number }[];
  start: number;
  end: number;
}

/** Splits each scene's spoken words into sentences, so captions read as whole phrases ("Every pose. Every vibe."). */
const toSentences = (placed: PlacedAudio[]): Sentence[] => {
  const out: Sentence[] = [];
  for (const p of placed) {
    if (p.id === "S5") continue;
    let cur: Sentence["words"] = [];
    p.absWords.forEach((w, i) => {
      cur.push(w);
      const chars = cur.map((x) => x.word).join(" ").length;
      // long sentences break at commas so each caption stays on one line
      const clause = /,$/.test(w.word) && chars >= 14;
      if (/[.!?]$/.test(w.word) || clause || i === p.absWords.length - 1) {
        out.push({ words: cur, start: cur[0].start - 0.05, end: cur[cur.length - 1].end + 0.3 });
        cur = [];
      }
    });
  }
  // a sentence never runs into the next one
  out.forEach((s, i) => {
    const next = out[i + 1];
    if (next && s.end > next.start) s.end = next.start;
  });
  return out;
};

/** Scenes with a dark background get white subtitles; light scenes get ink-coloured ones. */
const DARK_SCENES = new Set(["S2", "S5"]);

/**
 * Standard subtitles: one clean line of the spoken phrase, low in the frame, no box or highlight.
 * Text colour follows the background so it stays readable without a backing bar.
 */
export const Captions: React.FC<{ placed: PlacedAudio[]; accent: string }> = ({ placed }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (t >= SCENE_TIMING.S5.start) return null;
  const s = toSentences(placed).find((x) => t >= x.start && t < x.end);
  if (!s) return null;

  const scene = (Object.keys(SCENE_TIMING) as (keyof typeof SCENE_TIMING)[]).find((k) => t >= SCENE_TIMING[k].start && t < SCENE_TIMING[k].end) ?? "S1";
  const dark = DARK_SCENES.has(scene);
  const fade = Math.min(
    interpolate(t, [s.start, s.start + 0.1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
    interpolate(t, [s.end - 0.1, s.end], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
  );
  const text = s.words.map((w) => w.word).join(" ");
  return (
    <div
      style={{
        position: "absolute",
        left: CAPTION_BOX.x,
        top: CAPTION_BOX.y,
        width: CAPTION_BOX.w,
        height: CAPTION_BOX.h,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: fade,
        fontFamily: FONT,
        fontWeight: 600,
        fontSize: text.length > 34 ? 40 : 46,
        letterSpacing: "-0.005em",
        whiteSpace: "nowrap",
        color: dark ? "#ffffff" : "#14141c",
        textShadow: dark ? "0 2px 10px rgba(0,0,0,0.55)" : "0 1px 12px rgba(255,255,255,0.9)",
      }}
    >
      {text}
    </div>
  );
};
