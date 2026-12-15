/**
 * "Every Dream Starts Small": premium Children's Day ad for Pickle.
 * Design tokens, assets and the two cut timelines (18s hero, 12s condensed).
 */
import { staticFile } from "remotion";
import { loadFont as loadFraunces } from "@remotion/google-fonts/Fraunces";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadKalam } from "@remotion/google-fonts/Kalam";

const { fontFamily: fraunces } = loadFraunces("normal", { weights: ["500", "600"], subsets: ["latin"] });
const { fontFamily: frauncesItalic } = loadFraunces("italic", { weights: ["500", "600"], subsets: ["latin"] });
const { fontFamily: inter } = loadInter("normal", { weights: ["500", "600", "700"], subsets: ["latin"] });
const { fontFamily: kalam } = loadKalam("normal", { weights: ["400"], subsets: ["latin"] });

export const FONT = {
  display: `${fraunces}, Georgia, serif`,
  displayItalic: `${frauncesItalic}, Georgia, serif`,
  ui: `${inter}, 'Helvetica Neue', Arial, sans-serif`,
  chalk: `${kalam}, cursive`,
};

export const C = {
  /** official Pickle red, sampled from the logo */
  brand: "#F5121C",
  ink: "#1E1A16",
  paper: "#FBF6EE",
  paperDeep: "#F1E6D3",
  gold: "#E9B65C",
  goldSoft: "#F7DDA8",
  chalk: "rgba(252,250,244,0.95)",
  chalkGreen: "#2F4A3C",
};

export const FPS = 30;
export const W = 1080;
export const H = 1920;
/** Reels UI bands: keep text between SAFE.top and H - SAFE.bottom. */
export const SAFE = { top: 250, bottom: 380, side: 72 };

/** One child across the whole ad. focus = face position (0-1) for crops and push-ins. */
export const SHOTS = {
  school: { src: "school.png", focus: [0.42, 0.32] },
  /** his plain, everyday photo: the one photo a parent uploads */
  original: { src: "original.png", focus: [0.5, 0.14] },
  pilot: { src: "pilot.png", focus: [0.47, 0.17] },
  doctor: { src: "doctor.png", focus: [0.5, 0.26] },
  teacher: { src: "teacher.png", focus: [0.48, 0.19] },
  soldier: { src: "soldier.png", focus: [0.45, 0.18] },
  coder: { src: "coder.png", focus: [0.45, 0.22] },
  designer: { src: "designer.png", focus: [0.48, 0.27] },
  champion: { src: "champion.png", focus: [0.43, 0.23] },
  family: { src: "family.png", focus: [0.5, 0.33] },
  nehru: { src: "nehru.png", focus: [0.45, 0.2] },
} as const;
export type ShotKey = keyof typeof SHOTS;
export const img = (k: ShotKey) => staticFile(`childrens-day/single/${SHOTS[k].src}`);
export const brandAsset = (name: string) => staticFile(`childrens-day/${name}`);

export type CutId = "long" | "short";

/** Scene windows in seconds. */
export interface Timeline {
  hook: [number, number];
  dreams: [number, number];
  demo: [number, number];
  payoff: [number, number];
  salute: [number, number];
  end: [number, number];
  total: number;
  /** demo step moments as fractions of the demo body: [add photo, transform, more results] */
  demoBeats: [number, number, number];
  /** voiceover line ids (src/childrens-day/premium/script.ts) and their start, seconds */
  vo: { id: string; at: number }[];
}

export const TIMELINES: Record<CutId, Timeline> = {
  /** hero cut: paced for the narration; the demo ends on a ~3s hold of every portrait */
  long: {
    hook: [0, 4.5],
    dreams: [4.5, 11.1],
    demo: [11.1, 20.6],
    payoff: [20.6, 25.0],
    salute: [25.0, 28.0],
    end: [28.0, 32.1],
    total: 32.1,
    demoBeats: [0.31, 0.46, 0.66],
    vo: [
      { id: "V1", at: 0.5 },
      { id: "V2", at: 4.95 },
      { id: "V3", at: 7.15 },
      { id: "V4", at: 9.35 },
      { id: "V5", at: 11.4 },
      { id: "V6", at: 15.5 },
      { id: "V7", at: 20.9 },
      { id: "V9", at: 25.6 },
      { id: "V8", at: 28.6 },
    ],
  },
  /** condensed cut */
  short: {
    hook: [0, 3.5],
    dreams: [3.5, 6.5],
    demo: [6.5, 12.0],
    payoff: [12.0, 13.8],
    salute: [13.8, 15.8],
    end: [15.8, 18.7],
    total: 18.7,
    demoBeats: [0.22, 0.38, 0.56],
    vo: [
      { id: "V1", at: 0.25 },
      { id: "V5S", at: 6.95 },
      { id: "V9", at: 14.15 },
      { id: "V8", at: 16.25 },
    ],
  },
};

/** Scene-to-scene overlap (frames) so every cut is a motivated transition, never a hard cut. */
export const OVERLAP = 20;
