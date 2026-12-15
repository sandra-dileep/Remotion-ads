/** Guess the Dream: blurred photo, hint, 3-2-1 on the beat, reveal. Playful game-show read. */
import type { VoLineDef } from "../kit";

export const VOICE = { voice: "en-IN-NeerjaExpressiveNeural", rate: "+8%", pitch: "+4%" };
export const BPM = 118;
const BEAT = 60 / BPM;

export const ROUNDS = [
  { photo: "pilot", hint: "Loves the sky", hintEmoji: "☁️" },
  { photo: "doctor", hint: "Fixes every boo-boo", hintEmoji: "🩹" },
  { photo: "designer", hint: "Draws all day", hintEmoji: "✏️" },
] as const;
export const RAPID = ["teacher", "coder", "soldier", "athlete"] as const;

export const HOOK = 2.8;
/** hint shows, then a 3-2-1 on three beats, reveal on the fourth */
export const ROUND_SEC = 4.6;
export const REVEAL_AT = 1.4 + 3 * BEAT;
export const RAPID_START = HOOK + ROUNDS.length * ROUND_SEC;
export const RAPID_EACH = BEAT;
export const ASK_START = RAPID_START + RAPID.length * RAPID_EACH + 0.3;
export const END_START = ASK_START + 3.4;
export const TOTAL = END_START + 3.6;

const r = (i: number) => HOOK + i * ROUND_SEC;
export const LINES: VoLineDef[] = [
  { id: "G1", at: 0.25, text: "Can you guess their dream job?" },
  { id: "G2", at: r(0) + 0.2, text: "Hint: loves the sky." },
  { id: "G3", at: r(0) + REVEAL_AT + 0.05, text: "A pilot!", pitch: "+8%" },
  { id: "G4", at: r(1) + 0.2, text: "Fixes every boo-boo." },
  { id: "G5", at: r(1) + REVEAL_AT + 0.05, text: "A doctor!", pitch: "+8%" },
  { id: "G6", at: r(2) + 0.2, text: "Draws all day long." },
  { id: "G7", at: r(2) + REVEAL_AT + 0.05, text: "A fashion designer!", pitch: "+8%" },
  { id: "G8", at: ASK_START + 0.1, text: "What's your child's dream? Tell us below!" },
  { id: "G9", at: END_START + 0.4, text: "Then make it real, on Pickle.", rate: "+2%" },
];
