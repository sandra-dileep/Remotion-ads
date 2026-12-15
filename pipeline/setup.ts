/**
 * One-off setup: creates the mock model pool, licensed music library and brand logo,
 * plus the preview assets Remotion Studio needs. Safe to re-run.
 *   npm run setup
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { config } from "./config";
import { logoSvg, mockMusic, mockSfx, mockSpeech, personSvg } from "./mock/assets";

const write = (p: string, data: string | Buffer) => {
  mkdirSync(path.dirname(p), { recursive: true });
  writeFileSync(p, data);
};

const MOODS = [
  { mood: "upbeat", bpm: 118, root: 110 },
  { mood: "dreamy", bpm: 92, root: 98 },
  { mood: "dramatic", bpm: 100, root: 82.4 },
  { mood: "funny", bpm: 128, root: 130.8 },
] as const;

export const runSetup = () => {
  // Consented model pool. Replace with real, signed-release photos (see Legal section).
  const pool = Array.from({ length: 6 }, (_, i) => {
    const id = `model-${i + 1}`;
    write(
      path.join(config.dataDir, "pool", `${id}.svg`),
      personSvg({ seed: id, styled: false, accent: "#888", label: "original" }),
    );
    return { id, consentId: `RELEASE-${1000 + i}`, file: `pool/${id}.svg` };
  });
  write(path.join(config.dataDir, "pool", "models.json"), JSON.stringify(pool, null, 2));

  // Licensed music library with mood + BPM tags.
  const library = MOODS.map((m) => {
    const id = `TRACK-${m.mood.toUpperCase()}`;
    write(path.join(config.dataDir, "music", `${id}.wav`), mockMusic(m.bpm, 22, m.root, m.mood));
    return { id, mood: m.mood, bpm: m.bpm, file: `music/${id}.wav`, licence: "MOCK-LICENCE" };
  });
  write(path.join(config.dataDir, "music", "library.json"), JSON.stringify(library, null, 2));

  for (const n of ["whoosh", "pop", "hit", "chime"] as const) write(path.join(config.dataDir, "sfx", `${n}.wav`), mockSfx(n));

  write(path.join(config.dataDir, "brand", "logo.svg"), logoSvg(config.brandColor, config.appName[0]));

  // Remotion Studio preview assets.
  const pub = path.join(config.root, "public", "preview");
  write(path.join(pub, "original.svg"), personSvg({ seed: "p1", styled: false, accent: "#888", label: "original" }));
  for (let i = 1; i <= 4; i++) {
    write(path.join(pub, `result${i}.svg`), personSvg({ seed: `p${i}`, styled: true, accent: "#ff3d81", label: "template result" }));
  }
  write(path.join(pub, "logo.svg"), logoSvg(config.brandColor, config.appName[0]));
  write(path.join(pub, "music.wav"), mockMusic(120, 22, 110));
  for (const [id, line] of [
    ["S1", "Tried the Glow Up trend yet?"],
    ["S2", "Here's how to do it in one tap."],
    ["S3", "Glow Up Template"],
    ["S4", "No editing skills. Ready in seconds."],
    ["S5", "Try the Glow Up template free. Link in bio."],
  ]) {
    write(path.join(pub, `vo-${id}.wav`), mockSpeech(line).wav);
  }
  console.log("setup done: pool, music library, logo, studio preview assets");
};

if (process.argv[1]?.endsWith("setup.ts")) runSetup();
