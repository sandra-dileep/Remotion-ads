/**
 * Children's Day main ad (v2, 26.875 s): timeline in seconds.
 * Music is 96 BPM (one beat = 0.625 s); every cut and reveal below sits on a beat.
 * Cue times must match pipeline/childrens-day-audio.py (the score is written to this sheet).
 */

export const FPS = 30;
export const BPM = 96;
export const BEAT = 60 / BPM; // 0.625 s

/** One career shot = 2 beats (1.25 s). */
export const CAREER_SEC = BEAT * 2;

export const CAREERS = [
  { src: "teacher.png", role: "Teacher", focusY: 30 },
  { src: "pilot.png", role: "Pilot", focusY: 30 },
  { src: "doctor.png", role: "Doctor", focusY: 40 },
  { src: "designer.png", role: "Designer", focusY: 45 },
  { src: "athlete.png", role: "Champion", focusY: 35 },
] as const;

const HOOK_END = 6 * BEAT; // 3.75
const MONTAGE_END = HOOK_END + CAREERS.length * CAREER_SEC; // 10.0
/** Build the timeline from beat counts, so a language cut can give its longer lines more room. */
const build = (demoBeats: number, familyBeats: number, saluteBeats: number, endBeats: number) => {
  const demoEnd = MONTAGE_END + demoBeats * BEAT;
  const salute = demoEnd + familyBeats * BEAT;
  const end = salute + saluteBeats * BEAT;
  return {
    hook: { start: 0, end: HOOK_END },
    montage: { start: HOOK_END, end: MONTAGE_END },
    demo: { start: MONTAGE_END, end: demoEnd },
    payoff: { start: demoEnd, end },
    end: { start: end, end: end + endBeats * BEAT },
    /** family -> salute cut inside the payoff */
    saluteAt: salute,
  };
};
export type Timeline = ReturnType<typeof build>;

/** English: demo 17.5, salute 20.0, end card 22.5 -> 26.875 s. */
export const T = build(12, 4, 4, 7);
/** Hindi: result held 1 beat longer, family 5 beats, end card 9 beats -> 29.375 s (lines are longer). */
export const T_HI = build(13, 5, 4, 9);

/**
 * The product demo is the real app screen recording (screen-recordings/childrens-day/), cut down.
 * Each segment plays `from`..`to` seconds of the recording, back to back, starting at the demo start.
 */
export const REC = [
  { from: 3.0, to: 5.9, frames: 60 }, // Children's Day gallery, tap "Little Teacher Dream"
  { from: 6.95, to: 8.7, frames: 38 }, // template page, "Choose child's photo", pick her photo
  { from: 9.6, to: 11.5, frames: 44 }, // upload finishes ("Image Upload Success"), tap Create Now
  { from: 13.95, to: 14.85, frames: 27 }, // "Generating your image..."
] as const;

/** Events inside the demo, in frames from the demo's start (10.0 s). */
export const DEMO = {
  tap: 59, // Teacher template tapped (11.97 s)
  pick: 97, // child's photo picked from recent uploads (13.23 s)
  uploaded: 107, // "Image Upload Success" (13.57 s)
  create: 134, // "Create Now" pressed (14.47 s)
  generating: 142, // "Generating your image..." (14.73 s)
  reveal: 169, // generated result revealed (beat 9, 15.63 s), held to 17.5 s
};

/** Family -> salute cut inside the payoff, seconds (English). */
export const SALUTE_AT = T.saluteAt;

export const TOTAL_SEC = T.end.end;

/**
 * Narration (Edge neural voice via pipeline/childrens-day-vo.ts): unhurried, warm, with room
 * between lines. Long sentences are split at their natural pause so each half lands on its action.
 * `at` = planned start in seconds; a line that overruns pushes the next one later.
 */
export const VOICE = { voice: "en-IN-NeerjaExpressiveNeural", rate: "-4%", pitch: "+0Hz" };
export const LINES = [
  { id: "V1", at: 0.5, text: "Every child... has a big dream.", rate: "-8%", pitch: "-2Hz" },
  { id: "V2", at: 4.2, text: "This Children's Day, show them who they could become.", rate: "-4%" },
  { id: "V3", at: 10.3, text: "Just choose a template,", rate: "-3%" },
  { id: "V4", at: 12.2, text: "and add one photo.", rate: "-3%" },
  { id: "V5", at: 15.7, text: "And watch their dream... come true.", rate: "-5%", pitch: "+2Hz" },
  { id: "V6", at: 18.225, text: "Celebrate their dreams.", rate: "-5%" },
  { id: "V7", at: 20.525, text: "Happy Children's Day!", rate: "-2%", pitch: "+3Hz" },
  { id: "V8", at: 22.925, text: "Create their dreams with Pickle.", rate: "-4%" },
  { id: "V9", at: 25.125, text: "Try it now.", rate: "+0%", pitch: "+2Hz" },
] as const;
