/**
 * Voiceover for the Children's Day campaign (src/childrens-day). One clip per line with word
 * timings for subtitles. Each concept's script exports VOICE (defaults) and LINES (per-line
 * voice / rate / pitch overrides).
 *
 *   npx tsx pipeline/childrens-day-vo.ts                 main ad, all lines
 *   npx tsx pipeline/childrens-day-vo.ts main L3         main ad, one line
 *   npx tsx pipeline/childrens-day-vo.ts guess           src/childrens-day/guess/script.ts -> public/childrens-day/vo/guess/
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

type Word = { word: string; start: number; end: number };
type Line = { id: string; text: string; voice?: string; rate?: string; pitch?: string };
type Voice = { voice: string; rate: string; pitch: string };

const ROOT = path.join(import.meta.dirname, "..");
const [concept = "main", ...only] = process.argv.slice(2);
const scriptFile = concept === "main" ? "src/childrens-day/script.ts" : `src/childrens-day/${concept}/script.ts`;
const OUT = path.join(ROOT, "public", "childrens-day", "vo", ...(concept === "main" ? [] : [concept]));
const mod = (await import(pathToFileURL(path.join(ROOT, scriptFile)).href)) as { LINES: readonly Line[]; VOICE?: Partial<Voice> };
const DEF: Voice = { voice: "en-IN-NeerjaNeural", rate: "+4%", pitch: "+0Hz", ...mod.VOICE };

const speak = async (line: Line, file: string): Promise<Word[]> => {
  const v = { ...DEF, ...Object.fromEntries(Object.entries({ voice: line.voice, rate: line.rate, pitch: line.pitch }).filter(([, x]) => x)) } as Voice;
  const tts = new MsEdgeTTS();
  await tts.setMetadata(v.voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3, { wordBoundaryEnabled: true });
  const { audioStream, metadataStream } = await tts.toStream(line.text, { rate: v.rate, pitch: v.pitch });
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
    const t = setTimeout(() => reject(new Error("Edge TTS timed out")), 20_000);
    audioStream.once("close", () => (clearTimeout(t), resolve()));
    audioStream.once("end", () => (clearTimeout(t), resolve()));
    audioStream.once("error", reject);
  });
  if (!audio.length || !words.length) throw new Error(`no audio for "${line.text}"`);
  // Edge drops punctuation from boundaries; restore it from the source text.
  const tokens = line.text.split(/\s+/).filter(Boolean);
  if (tokens.length === words.length) tokens.forEach((tk, i) => (words[i].word = tk));
  writeFileSync(file, Buffer.concat(audio));
  return words;
};

mkdirSync(OUT, { recursive: true });
const linesFile = path.join(OUT, "lines.json");
const out: Record<string, { words: Word[]; durationSec: number }> = only.length && existsSync(linesFile) ? JSON.parse(readFileSync(linesFile, "utf8")) : {};
for (const line of mod.LINES.filter((l) => !only.length || only.includes(l.id))) {
  let words: Word[] | undefined;
  for (let attempt = 1; !words; attempt++) {
    try {
      words = await speak(line, path.join(OUT, `${line.id}.mp3`));
    } catch (e) {
      if (attempt >= 5) throw e;
      await new Promise((r) => setTimeout(r, 2500 * attempt));
    }
  }
  out[line.id] = { words, durationSec: words[words.length - 1].end + 0.15 };
  console.log(`${concept}/${line.id}  ${out[line.id].durationSec.toFixed(2)}s  ${line.text}`);
  writeFileSync(linesFile, JSON.stringify(out, null, 2));
  await new Promise((r) => setTimeout(r, 700));
}
process.exit(0); // the TTS socket keeps node alive otherwise
