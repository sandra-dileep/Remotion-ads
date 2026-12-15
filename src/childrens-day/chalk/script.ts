/** Chalk Dreams: chalk doodles draw themselves, then develop into the photo. Soft storyteller read. */
import type { VoLineDef } from "../kit";

export const VOICE = { voice: "en-IN-NeerjaExpressiveNeural", rate: "-8%", pitch: "-2%" };
export const BPM = 92;

export const DREAMS = [
  { photo: "pilot", doodle: "plane", word: "fly" },
  { photo: "doctor", doodle: "heart", word: "heal" },
  { photo: "teacher", doodle: "book", word: "teach" },
  { photo: "designer", doodle: "pencil", word: "create" },
] as const;

export const INTRO = 3.8;
export const DREAM_SEC = 3.4;
export const FINALE = INTRO + DREAMS.length * DREAM_SEC;
export const END_START = FINALE + 4.0;
export const TOTAL = END_START + 3.8;

const d = (i: number) => INTRO + i * DREAM_SEC;
export const LINES: VoLineDef[] = [
  { id: "C1", at: 0.5, text: "Every child carries a chalkboard full of dreams." },
  { id: "C2", at: d(0) + 0.3, text: "Some want to fly." },
  { id: "C3", at: d(1) + 0.3, text: "Some want to heal." },
  { id: "C4", at: d(2) + 0.3, text: "Some want to teach." },
  { id: "C5", at: d(3) + 0.3, text: "And some, just want to create." },
  { id: "C6", at: FINALE + 0.4, text: "This Children's Day, let them see it." },
  { id: "C7", at: END_START + 0.4, text: "Pickle. Bring their dreams to life." },
];
