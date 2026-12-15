import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { config } from "../config";
import { fileUrl } from "../state";
import { templateOfReel, templateVideoDir } from "../outputs";
import type { MusicMood } from "../../src/shared/types";

export interface Track {
  id: string;
  mood: MusicMood;
  bpm: number;
  file: string;
  licence: string;
}

export const loadLibrary = (): Track[] =>
  JSON.parse(readFileSync(path.join(config.dataDir, "music", "library.json"), "utf8"));

/** Licence lookup used by both selection and the QA check. */
export const findTrack = (id: string): Track | undefined =>
  id === "TEMPLATE-AUDIO"
    ? { id, mood: "upbeat", bpm: 0, file: "", licence: "USER-SUPPLIED, you confirm rights" }
    : loadLibrary().find((t) => t.id === id);

/** Pick a licensed track by mood; BPM drives beat-synced cuts. Deterministic per reel. */
export const pickMusic = (mood: MusicMood, reelId: string, own?: { bpm?: number }) => {
  // templates/<id>/video/audio/music.(mp3|wav): your own track, licence tracked as TEMPLATE-AUDIO.
  const mine = ["mp3", "wav", "m4a"].map((e) => path.join(templateVideoDir(templateOfReel(reelId)), "audio", `music.${e}`)).find(existsSync);
  if (mine) {
    const dest = path.join(config.dataDir, "brand", `template-music${path.extname(mine)}`);
    mkdirSync(path.dirname(dest), { recursive: true });
    copyFileSync(mine, dest);
    return { src: fileUrl(dest), bpm: own?.bpm ?? 120, trackId: "TEMPLATE-AUDIO" };
  }
  const lib = loadLibrary();
  const pool = lib.filter((t) => t.mood === mood);
  const candidates = pool.length ? pool : lib;
  const track = candidates[[...reelId].reduce((a, c) => a + c.charCodeAt(0), 0) % candidates.length];
  return { src: fileUrl(path.join(config.dataDir, track.file)), bpm: track.bpm, trackId: track.id };
};
