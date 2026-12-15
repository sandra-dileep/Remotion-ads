export type SceneId = "S1" | "S2" | "S3" | "S4" | "S5";

export const SCENE_IDS: readonly SceneId[] = ["S1", "S2", "S3", "S4", "S5"];

/** Metadata fired by the admin panel when a template is published. */
export interface TemplateMeta {
  templateId: string;
  templateName: string;
  trendName: string;
  styleKeywords: string[];
  category: string;
  hashtags: string[];
  /** CSS hex colour, e.g. "#ff3d81" */
  accentColor: string;
  usageCountToday?: number;
  /** BPM of template/audio/music.* if you supply your own track. */
  musicBpm?: number;
  /** Where scene 2 starts inside the app recording. */
  recordingStartSec?: number;
  recordingRate?: number;
  /** Add whoosh / pop / hit sound effects on cuts. Off by default. */
  soundEffects?: boolean;
  /** Force the music mood (overrides the script's choice). */
  musicMood?: MusicMood;
  /** Edge neural voice name, e.g. "en-IN-PrabhatNeural". */
  voice?: string;
  /** Voice speed relative to normal, e.g. "-5%", "+0%", "+10%". */
  voiceRate?: string;
  /** Scene-2 cut list from the app recording: where each piece starts, its playback speed and how long it plays on screen. */
  recordingSegments?: { startSec: number; rate: number; seconds: number }[];
}

export interface SceneScript {
  id: SceneId;
  voiceover: string;
  on_screen_text: string;
}

export type MusicMood = "upbeat" | "dreamy" | "dramatic" | "funny";

export interface ReelScript {
  trend_name: string;
  template_name: string;
  hooks: string[];
  scenes: SceneScript[];
  music_mood: MusicMood;
  caption: string;
  hashtags: string[];
  cta: string;
}

export interface WordTiming {
  word: string;
  /** seconds from the start of the scene's audio file */
  start: number;
  end: number;
}

export interface SceneAudio {
  id: SceneId;
  /** URL of the audio file (served by the pipeline file server) */
  src: string;
  durationSec: number;
  words: WordTiming[];
}

export interface ShowcaseItem {
  modelId: string;
  /** Plain "before" photo. Absent for lookbook-style templates that only have outputs. */
  original?: string;
  result: string;
}

export type ReelProps = {
  appName: string;
  logoSrc: string;
  trendName: string;
  templateName: string;
  accentColor: string;
  cta: string;
  script: SceneScript[];
  showcase: ShowcaseItem[];
  voiceovers: SceneAudio[];
  music: { src: string; bpm: number; trackId: string };
  /** On-screen AI disclosure text; empty = not shown. */
  disclosure: string;
  /** Lookbook templates: the full output sheet (shown in the reveal scene). */
  sheet?: string;
  /** Real app screen recording for scene 2 (otherwise a drawn phone mock-up is used). */
  recording?: { src: string; segments: { startSec: number; rate: number; seconds: number }[] };
  /** The photo a user uploaded in the app recording (the "before"). */
  beforePhoto?: string;
  /** The app-generated result sheet from that photo (the "after"). */
  resultSheet?: string;
  /** Figures cut from the result sheet, same pose order as `showcase`: an outfit-change twin of each pose. */
  altPoses?: string[];
  /** Sound effects placed on the timeline (whooshes on wipes, pops on headlines, hits on cuts). */
  sfx?: { src: string; atSec: number; volume: number }[];
  /** "Available on" App Store / Google Play badges image for the end card. */
  storeBadges?: string;
  /** Logo splash animation for the end card (otherwise logo + app name). */
  splash?: { src: string };
};
