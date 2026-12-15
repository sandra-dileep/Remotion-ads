/**
 * Hindi narration for the Children's Day ad via ElevenLabs (natural, expressive voice).
 *
 * Needs ELEVENLABS_API_KEY in reel-pipeline/.env and a voice id:
 *   ELEVENLABS_VOICE_ID=<id from ElevenLabs > Voices > (your voice) > "ID">
 *
 *   npx tsx pipeline/childrens-day-vo-elevenlabs.ts           all lines
 *   npx tsx pipeline/childrens-day-vo-elevenlabs.ts H5 H6     just these
 *
 * Writes public/childrens-day/vo/hindi/<id>.mp3 + lines.json (the Hindi cut reads these); the
 * previous Edge takes are kept in public/childrens-day/vo/hindi-edge/ the first time it runs.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { LINES } from "../src/childrens-day/hindi/script";

const ROOT = path.join(import.meta.dirname, "..");
const OUT = process.env.VO_OUT ? path.resolve(process.env.VO_OUT) : path.join(ROOT, "public", "childrens-day", "vo", "hindi");
const BACKUP = path.join(ROOT, "public", "childrens-day", "vo", "hindi-edge");

const env = Object.fromEntries(
  (existsSync(path.join(ROOT, ".env")) ? readFileSync(path.join(ROOT, ".env"), "utf8") : "")
    .split("\n")
    .map((l) => l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/))
    .filter((m): m is RegExpMatchArray => !!m)
    .map((m) => [m[1], m[2].replace(/^["']|["']$/g, "")]),
);
const KEY = process.env.ELEVENLABS_API_KEY || env.ELEVENLABS_API_KEY;
const VOICE = process.env.ELEVENLABS_VOICE_ID || env.ELEVENLABS_VOICE_ID;
if (!KEY || !VOICE) {
  console.error("Set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID in reel-pipeline/.env");
  process.exit(1);
}

/** Warm, unhurried read; the greeting and the CTA a little brighter. */
const settings = (id: string) => ({
  stability: id === "H7" || id === "H9" ? 0.35 : 0.45,
  similarity_boost: 0.8,
  style: id === "H7" || id === "H9" ? 0.45 : 0.3,
  use_speaker_boost: true,
  speed: 0.95,
});

const only = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
if (!process.env.VO_OUT && !existsSync(BACKUP)) {
  mkdirSync(BACKUP, { recursive: true });
  for (const f of readdirSync(OUT)) copyFileSync(path.join(OUT, f), path.join(BACKUP, f));
}
const linesFile = path.join(OUT, "lines.json");
const out: Record<string, { words: { word: string; start: number; end: number }[]; durationSec: number }> = existsSync(linesFile) ? JSON.parse(readFileSync(linesFile, "utf8")) : {};

for (const line of LINES.filter((l) => !only.length || only.includes(l.id))) {
  // the narration spells the brand पिकल so the voice says "Pickle"
  const text = line.text.replace("...", ",");
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ text, model_id: "eleven_multilingual_v2", language_code: "hi", voice_settings: settings(line.id) }),
  });
  if (!res.ok) throw new Error(`${line.id}: ElevenLabs ${res.status} ${await res.text()}`);
  const j = (await res.json()) as { audio_base64: string; alignment?: { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] } };
  writeFileSync(path.join(OUT, `${line.id}.mp3`), Buffer.from(j.audio_base64, "base64"));
  const a = j.alignment;
  const first = a?.character_start_times_seconds[0] ?? 0;
  const last = a ? a.character_end_times_seconds[a.character_end_times_seconds.length - 1] : 2;
  out[line.id] = { words: [{ word: text, start: first, end: last }], durationSec: last + 0.15 };
  writeFileSync(linesFile, JSON.stringify(out, null, 2));
  console.log(`${line.id}  ${out[line.id].durationSec.toFixed(2)}s  ${line.text}`);
}
