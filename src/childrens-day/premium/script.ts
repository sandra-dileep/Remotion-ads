/**
 * Voiceover for "Every Dream Starts Small". Warm female narrator; each line has its own
 * delivery (rate / pitch) to match the scene's feeling. Start times per cut live in theme.ts.
 *
 *   npm run cd:vo -- premium
 */
import type { VoLineDef } from "../kit";

export const VOICE = { voice: "en-IN-NeerjaExpressiveNeural", rate: "-8%", pitch: "-1%" };

export const LINES: VoLineDef[] = [
  // hook: soft, intimate, unhurried
  { id: "V1", at: 0, text: "Every little dream... deserves to shine.", rate: "-14%", pitch: "-3%" },
  // dreams: gentle wonder, rising questions
  { id: "V2", at: 0, text: "Will he fly the skies?", rate: "-6%", pitch: "+3%" },
  { id: "V3", at: 0, text: "Heal the world?", rate: "-6%", pitch: "+3%" },
  { id: "V4", at: 0, text: "Inspire young minds?", rate: "-6%", pitch: "+3%" },
  // demo: clear and reassuring
  { id: "V5", at: 0, text: "With Pickle, just pick a template, and add one photo.", rate: "-4%", pitch: "+0%" },
  { id: "V6", at: 0, text: "Then watch their dream come to life.", rate: "-8%", pitch: "+2%" },
  // payoff: warm, emotional
  { id: "V7", at: 0, text: "This Children's Day, make their dreams unforgettable.", rate: "-10%", pitch: "-2%" },
  // tribute: bright, heartfelt
  { id: "V9", at: 0, text: "Happy Children's Day!", rate: "-10%", pitch: "+2%" },
  // CTA: confident, friendly
  { id: "V8", at: 0, text: "Create yours now, on Pickle.", rate: "-4%", pitch: "+0%" },
  // condensed cut: one-line demo
  { id: "V5S", at: 0, text: "One photo. Every future, imagined.", rate: "-8%", pitch: "+1%" },
];
