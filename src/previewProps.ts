import { staticFile } from "remotion";
import type { ReelProps, SceneAudio } from "./shared/types";

const SPEECH: Record<string, string> = {
  S1: "Tried the Glow Up yet?",
  S2: "Pick the Glow Up template. Add your photo. Tap create.",
  S3: "Every pose. Every vibe.",
  S4: "No editing skills. Ready in seconds.",
  S5: "Try Pickle now.",
};

// Mirrors the mock TTS pace (2.5 words/s) so Studio previews look like a real render.
const audio = (id: keyof typeof SPEECH): SceneAudio => {
  const words = SPEECH[id].split(/\s+/);
  const per = 0.4;
  return {
    id: id as SceneAudio["id"],
    src: staticFile(`preview/vo-${id}.wav`),
    durationSec: words.length * per + 0.1,
    words: words.map((word, i) => ({ word, start: i * per, end: i * per + per * 0.85 })),
  };
};

/** Studio-only sample props. Run `npm run setup` once to create the files they point at. */
export const previewProps: ReelProps = {
  appName: "Pickle",
  logoSrc: staticFile("preview/logo.svg"),
  trendName: "Glow Up",
  templateName: "Glow Up Template",
  accentColor: "#ff3d81",
  cta: "Download Pickle",
  disclosure: "",
  script: [
    { id: "S1", voiceover: SPEECH.S1, on_screen_text: "One photo. Endless looks." },
    { id: "S2", voiceover: SPEECH.S2, on_screen_text: "Pick. Upload. Create." },
    { id: "S3", voiceover: SPEECH.S3, on_screen_text: "Glow Up Template" },
    { id: "S4", voiceover: SPEECH.S4, on_screen_text: "Ready in seconds." },
    { id: "S5", voiceover: SPEECH.S5, on_screen_text: "Download Pickle" },
  ],
  showcase: [1, 2, 3, 4].map((i) => ({
    modelId: `model-${i}`,
    original: staticFile("preview/original.svg"),
    result: staticFile(`preview/result${i}.svg`),
  })),
  voiceovers: (["S1", "S2", "S3", "S4", "S5"] as const).map(audio),
  music: { src: staticFile("preview/music.wav"), bpm: 120, trackId: "PREVIEW" },
};
