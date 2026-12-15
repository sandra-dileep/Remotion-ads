/**
 * Voice-over for the Christmas ad (src/christmas). One clip per line with word timings.
 *
 *   npx tsx pipeline/christmas-vo.ts en
 *   npx tsx pipeline/christmas-vo.ts hi
 *
 * Writes public/christmas/vo/<lang>/<id>.mp3 + lines.json (Edge neural voices, no key needed).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { VOICE, allLines, type Lang } from "../src/christmas/script";

type Word = { word: string; start: number; end: number };
const lang = (process.argv[2] ?? "en") as Lang;
const v = VOICE[lang];
const OUT = path.join(import.meta.dirname, "..", "public", "christmas", "vo", lang);
mkdirSync(OUT, { recursive: true });

const speak = async (text: string, file: string): Promise<Word[]> => {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(v.voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3, { wordBoundaryEnabled: true });
  const { audioStream, metadataStream } = await tts.toStream(text, { rate: v.rate, pitch: v.pitch });
  const audio: Buffer[] = [];
  const words: Word[] = [];
  metadataStream?.on("data", (d: Buffer) => {
    try {
      for (const m of JSON.parse(d.toString()).Metadata ?? [])
        if (m.Type === "WordBoundary") words.push({ word: m.Data.text.Text, start: m.Data.Offset / 1e7, end: (m.Data.Offset + m.Data.Duration) / 1e7 });
    } catch {
      /* keepalive chunk */
    }
  });
  audioStream.on("data", (d: Buffer) => audio.push(d));
  await new Promise<void>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("Edge TTS timed out")), 25_000);
    audioStream.once("close", () => (clearTimeout(t), resolve()));
    audioStream.once("end", () => (clearTimeout(t), resolve()));
    audioStream.once("error", reject);
  });
  if (!audio.length || !words.length) throw new Error(`no audio for "${text}"`);
  const tokens = text.split(/\s+/).filter(Boolean);
  if (tokens.length === words.length) tokens.forEach((tk, i) => (words[i].word = tk));
  writeFileSync(file, Buffer.concat(audio));
  return words;
};

const out: Record<string, { words: Word[]; durationSec: number }> = {};
// Gift-cart lines (P0-P4) are the supplied ElevenLabs takes (English and Hindi) (pipeline/christmas-vo-eleven.py): keep them, never re-synthesise
const prev = existsSync(path.join(OUT, "lines.json")) ? JSON.parse(readFileSync(path.join(OUT, "lines.json"), "utf8")) : {};
for (const line of allLines(lang)) {
  if (/^P\d$/.test(line.id) && prev[line.id]) { out[line.id] = prev[line.id]; continue; }
  let words: Word[] | undefined;
  for (let attempt = 1; !words; attempt++) {
    try {
      words = await speak(line.text, path.join(OUT, `${line.id}.mp3`));
    } catch (e) {
      if (attempt >= 5) throw e;
      await new Promise((r) => setTimeout(r, 2500 * attempt));
    }
  }
  out[line.id] = { words, durationSec: words[words.length - 1].end + 0.15 };
  console.log(`${lang}/${line.id}  ${out[line.id].durationSec.toFixed(2)}s  ${line.text}`);
  writeFileSync(path.join(OUT, "lines.json"), JSON.stringify(out, null, 2));
  await new Promise((r) => setTimeout(r, 700));
}
writeFileSync(path.join(OUT, "lines.json"), JSON.stringify(out, null, 2));
process.exit(0);
