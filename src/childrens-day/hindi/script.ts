/**
 * Hindi version of the Children's Day main ad: narration lines (same timeline as ../script.ts).
 * "Pickle" is spelled पिकल in the narration so the Hindi voice pronounces it correctly;
 * on screen it stays as the Latin brand name.
 */
export const VOICE = { voice: "hi-IN-SwaraNeural", rate: "+0%", pitch: "+0Hz" };

export const LINES = [
  { id: "H1", at: 0.4, text: "हर बच्चे का एक बड़ा सपना होता है।", rate: "-4%", pitch: "-2Hz" },
  { id: "H2", at: 4.1, text: "इस बाल दिवस, उन्हें दिखाइए कि वो क्या बन सकते हैं।", rate: "+0%" },
  { id: "H3", at: 10.1, text: "बस एक टेम्पलेट चुनिए,", rate: "+0%" },
  { id: "H4", at: 12.4, text: "और एक फ़ोटो जोड़िए।", rate: "+0%" },
  { id: "H5", at: 15.65, text: "देखिए, उनका सपना सच होते हुए।", rate: "+0%", pitch: "+2Hz" },
  { id: "H6", at: 18.9, text: "सपनों का जश्न मनाइए।", rate: "+0%" },
  { id: "H7", at: 21.5, text: "बाल दिवस की शुभकामनाएँ!", rate: "+0%", pitch: "+3Hz" },
  { id: "H8", at: 24.15, text: "पिकल के साथ, उनके सपने बनाइए।", rate: "+0%" },
  { id: "H9", at: 27.35, text: "अभी आज़माइए।", rate: "+2%", pitch: "+2Hz" },
] as const;

/**
 * Hindi product demo: the real Hindi app recording (screen-recordings/childrens-day/baaldivashindirecord.MP4), transcoded to
 * public/childrens-day/v2/app-flow-hi.mp4 with the status bar cropped off (1126 x 2320).
 * Segments play `from`..`to` seconds of that file back to back from the demo start.
 */
export const REC_HI = [
  { from: 0.5, to: 1.98, frames: 38 }, // बाल दिवस gallery, tap "Little Teacher Dream"
  { from: 2.45, to: 3.4, frames: 24 }, // template page
  { from: 4.25, to: 6.02, frames: 35 }, // "बच्चे की फ़ोटो चुनें", pick her photo
  { from: 6.1, to: 7.3, frames: 24 }, // upload -> "इमेज अपलोड सफल"
  { from: 8.75, to: 9.45, frames: 20 }, // tap बनाएं
  { from: 11.0, to: 11.93, frames: 28 }, // "आपकी इमेज बनाई जा रही है..."
] as const;

/** Events in frames from the demo start (same beats as the English cut where it matters). */
export const DEMO_HI = { tap: 37, pick: 96, uploaded: 113, create: 135, generating: 141, reveal: 169 };
