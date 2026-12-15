/** Chacha Nehru tribute: Hindi narration (calm, slow), English subtitles on screen. */
import type { VoLineDef } from "../kit";

export const VOICE = { voice: "hi-IN-MadhurNeural", rate: "-12%", pitch: "-2%" };

export const BEATS = [
  { from: 0, to: 5, hi: "बच्चे बगीचे की कलियों जैसे होते हैं", en: "Children are like buds in a garden." },
  { from: 5, to: 9.6, hi: "उन्हें प्यार से सँवारिए", en: "Nurture them with love," },
  { from: 9.6, to: 14.2, hi: "वही कल का भविष्य हैं", en: "for they are the future of tomorrow." },
  { from: 14.2, to: 18.4, hi: "बाल दिवस की हार्दिक शुभकामनाएँ", en: "Happy Children's Day · 14 November" },
] as const;
export const END_START = 18.4;
export const TOTAL = END_START + 3.8;

export const LINES: VoLineDef[] = [
  { id: "T1", at: 0.6, text: "बच्चे, बगीचे की कलियों जैसे होते हैं।" },
  { id: "T2", at: 5.4, text: "उन्हें प्यार से सँवारिए।" },
  { id: "T3", at: 10.0, text: "क्योंकि वही, कल का भविष्य हैं।" },
  { id: "T4", at: 14.6, text: "बाल दिवस की हार्दिक शुभकामनाएँ।" },
];
