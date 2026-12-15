/** "My kid's career plans this week": deadpan dad read, fast day-by-day cuts. */
import type { VoLineDef } from "../kit";

export const VOICE = { voice: "en-IN-PrabhatNeural", rate: "+0%", pitch: "-2%" };
export const BPM = 128;
const BEAT = 60 / BPM;

export const DAYS = [
  { day: "Monday", photo: "pilot", joke: "cleared for takeoff from the sofa" },
  { day: "Tuesday", photo: "doctor", joke: "treated 3 teddy bears. all survived" },
  { day: "Wednesday", photo: "soldier", joke: "now commands the whole family" },
  { day: "Thursday", photo: "coder", joke: "fixed the TV remote. somehow" },
  { day: "Friday", photo: "teacher", joke: "gave dad homework" },
  { day: "Saturday", photo: "designer", joke: "redesigned the walls. in crayon" },
] as const;

export const HOOK = 3.4;
export const DAY_SEC = BEAT * 4;
export const SUNDAY = HOOK + DAYS.length * DAY_SEC;
export const END_START = SUNDAY + 5.0;
export const TOTAL = END_START + 4.0;

export const LINES: VoLineDef[] = [
  { id: "W1", at: 0.25, text: "My six-year-old's career plans this week:", rate: "+6%" },
  { id: "W2", at: SUNDAY + 0.15, text: "Sunday? All of them.", rate: "-4%" },
  { id: "W3", at: SUNDAY + 1.7, text: "So we made every dream real." },
  { id: "W4", at: END_START + 0.4, text: "Pickle. One photo, every dream.", rate: "+2%" },
];
