import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { config } from "../config";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { probe, run } from "../ff";
import { mockSpeech } from "../mock/assets";
import { fileUrl, reelDir } from "../state";
import { templateOfReel, templateVideoDir } from "../outputs";
import { SCENE_TIMING, VO_OFFSET } from "../../src/shared/layout";
import type { SceneAudio, SceneId, SceneScript, WordTiming } from "../../src/shared/types";

/** Characters -> words with start/end seconds, from ElevenLabs character-level alignment. */
const charsToWords = (
  chars: string[],
  starts: number[],
  ends: number[],
): WordTiming[] => {
  const words: WordTiming[] = [];
  let cur = "";
  let s = 0;
  let e = 0;
  chars.forEach((c, i) => {
    if (/\s/.test(c)) {
      if (cur) words.push({ word: cur, start: s, end: e });
      cur = "";
    } else {
      if (!cur) s = starts[i];
      cur += c;
      e = ends[i];
    }
  });
  if (cur) words.push({ word: cur, start: s, end: e });
  return words;
};

const wavDuration = (buf: Buffer): number => buf.readUInt32LE(40) / buf.readUInt32LE(28);

/** mp3 duration from the last alignment timestamp (ElevenLabs returns no separate duration). */
type Synth = { file: string; durationSec: number; words: WordTiming[] };

/** One Edge request: audio + word boundaries for a single sentence (or a whole line). */
const edgeOnce = async (text: string, file: string, rate: string, voice: string): Promise<{ words: WordTiming[] }> => {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3, { wordBoundaryEnabled: true });
  const { audioStream, metadataStream } = await tts.toStream(text, { rate });
  const audio: Buffer[] = [];
  const words: WordTiming[] = [];
  metadataStream?.on("data", (d: Buffer) => {
    try {
      for (const m of JSON.parse(d.toString()).Metadata ?? [])
        if (m.Type === "WordBoundary")
          words.push({ word: m.Data.text.Text, start: m.Data.Offset / 1e7, end: (m.Data.Offset + m.Data.Duration) / 1e7 });
    } catch {
      /* non-JSON keepalive chunk */
    }
  });
  audioStream.on("data", (d: Buffer) => audio.push(d));
  await new Promise<void>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("Edge TTS timed out")), 20_000);
    const done = () => (clearTimeout(t), resolve());
    audioStream.once("close", done);
    audioStream.once("end", done);
    audioStream.once("error", reject);
  });
  if (!audio.length || !words.length) throw new Error("Edge TTS returned no audio");
  // Edge strips punctuation from word boundaries; put it back so captions can split into sentences.
  const tokens = text.split(/\s+/).filter(Boolean);
  if (tokens.length === words.length) tokens.forEach((tk, i) => (words[i].word = tk));
  writeFileSync(file, Buffer.concat(audio));
  return { words };
};

/** Pause between sentences. Edge's own sentence pause is ~0.9s, too slow for a 20s ad read. */
const SENTENCE_GAP = 0.22;

/**
 * Free Microsoft Edge neural voice with word boundaries. Unofficial endpoint: fine for drafts, use ElevenLabs
 * for production. Multi-sentence lines are spoken one sentence per request and joined with a short gap, so
 * each sentence keeps its natural ending but the read stays tight.
 */
const synthEdge = async (id: SceneId, text: string, dir: string, rate = config.ttsRate, voice = config.ttsVoice): Promise<Synth> => {
  const sentences = text.match(/[^.!?]+[.!?]+["')]*|[^.!?]+$/g)?.map((x) => x.trim()).filter(Boolean) ?? [text];
  const parts: { file: string; words: WordTiming[]; end: number }[] = [];
  for (const [i, sentence] of sentences.entries()) {
    if (i) await new Promise((r) => setTimeout(r, 600)); // stay under the endpoint's rate limit
    const f = path.join(dir, `vo-${id}-${i + 1}.mp3`);
    // The free endpoint rate-limits bursts (HTTP 429): retry each sentence with growing waits.
    let words: WordTiming[] | undefined;
    for (let attempt = 1; !words; attempt++) {
      try {
        ({ words } = await edgeOnce(sentence, f, rate, voice));
      } catch (e) {
        if (attempt >= 5) throw e;
        await new Promise((r) => setTimeout(r, 2500 * attempt));
      }
    }
    parts.push({ file: f, words, end: words[words.length - 1].end + 0.08 });
  }
  const file = path.join(dir, `vo-${id}.wav`);
  const filter =
    parts.map((p, i) => `[${i}:a]atrim=end=${p.end.toFixed(3)},apad=pad_dur=${i < parts.length - 1 ? SENTENCE_GAP : 0.15}[a${i}]`).join(";") +
    ";" + parts.map((_, i) => `[a${i}]`).join("") + `concat=n=${parts.length}:v=0:a=1[out]`;
  await run("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...parts.flatMap((p) => ["-i", p.file]), "-filter_complex", filter, "-map", "[out]", "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", file]);
  let offset = 0;
  const words: WordTiming[] = [];
  for (const p of parts) {
    for (const w of p.words) words.push({ word: w.word, start: w.start + offset, end: w.end + offset });
    offset += p.end + SENTENCE_GAP;
  }
  const fileDur = (await probe(file)).durationSec;
  return { file, durationSec: Math.min(fileDur, words[words.length - 1].end + 0.2), words };
};

/** templates/<id>/video/audio/S1.mp3 etc.: your own recording. Word times are spread evenly (no alignment data). */
const synthFromTemplate = async (id: SceneId, text: string, dir: string, templateId?: string): Promise<Synth | undefined> => {
  if (!templateId) return undefined;
  const src = ["mp3", "wav", "m4a"].map((e) => path.join(templateVideoDir(templateId), "audio", `${id}.${e}`)).find(existsSync);
  if (!src) return undefined;
  const file = path.join(dir, `vo-${id}${path.extname(src)}`);
  copyFileSync(src, file);
  const durationSec = (await probe(file)).durationSec;
  const ws = text.split(/\s+/).filter(Boolean);
  const per = (durationSec - 0.1) / Math.max(1, ws.length);
  return { file, durationSec, words: ws.map((word, i) => ({ word, start: i * per, end: (i + 1) * per * 0.9 })) };
};

export interface VoiceOpts {
  rate?: string;
  voice?: string;
  /** Template whose video/audio/ folder may hold your own recordings. */
  templateId?: string;
}

const synth = async (
  id: SceneId,
  text: string,
  dir: string,
  opts: VoiceOpts = {},
): Promise<Synth> => {
  const own = await synthFromTemplate(id, text, dir, opts.templateId);
  if (own) return own;
  if (!config.elevenKey) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const baseRate = opts.rate ?? config.ttsRate;
        const first = await synthEdge(id, text, dir, baseRate, opts.voice);
        // A line longer than its window: re-speak it a little faster (max +20%, still natural).
        const window = SCENE_TIMING[id].end - SCENE_TIMING[id].start - 0.2 - (VO_OFFSET[id] ?? 0);
        if (first.durationSec > window) {
          const base = 1 + (parseFloat(baseRate) || 0) / 100;
          const pct = Math.min(20, Math.ceil(((base * first.durationSec) / window) * 100 - 100));
          if (pct > (parseFloat(baseRate) || 0)) return await synthEdge(id, text, dir, `+${pct}%`, opts.voice);
        }
        return first;
      } catch (e) {
        if (attempt === 3) {
          // Never ship placeholder tones by accident: fail the reel unless mock fallback is explicitly allowed.
          if (!config.ttsMockFallback) throw new Error(`voiceover ${id} failed: ${(e as Error).message}`);
          console.warn(`[voiceover] ${(e as Error).message}; falling back to mock tones for ${id}`);
        } else await new Promise((r) => setTimeout(r, 5000 * attempt));
      }
    }
    const m = mockSpeech(text);
    const file = path.join(dir, `vo-${id}.wav`);
    writeFileSync(file, m.wav);
    return { file, durationSec: wavDuration(m.wav), words: m.words };
  }
  // ElevenLabs
  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${config.elevenVoiceId}/with-timestamps`,
    {
      method: "POST",
      headers: { "xi-api-key": config.elevenKey, "content-type": "application/json" },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2",
        voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.3 },
      }),
    },
  );
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
  const body = (await res.json()) as {
    audio_base64: string;
    alignment: {
      characters: string[];
      character_start_times_seconds: number[];
      character_end_times_seconds: number[];
    };
  };
  const a = body.alignment;
  const file = path.join(dir, `vo-${id}.mp3`);
  writeFileSync(file, Buffer.from(body.audio_base64, "base64"));
  const words = charsToWords(a.characters, a.character_start_times_seconds, a.character_end_times_seconds);
  const durationSec = (a.character_end_times_seconds.at(-1) ?? 0) + 0.15;
  return { file, durationSec, words };
};

/** One TTS call per scene with word-level timestamps for captions. Empty lines are skipped. */
export const generateVoiceovers = async (
  reelId: string,
  scenes: SceneScript[],
  hook: string,
  opts: VoiceOpts = {},
): Promise<SceneAudio[]> => {
  const dir = path.join(reelDir(reelId), "audio");
  mkdirSync(dir, { recursive: true });
  const lines = scenes
    .map((s) => ({ id: s.id, text: s.id === "S1" ? hook : s.voiceover }))
    .filter((l) => l.text.trim());
  // Sequential: the free Edge endpoint rate-limits (HTTP 429) parallel requests.
  const out: SceneAudio[] = [];
  for (const l of lines) {
    const r = await synth(l.id, l.text, dir, { ...opts, templateId: opts.templateId ?? templateOfReel(reelId) });
    out.push({ id: l.id, src: fileUrl(r.file), durationSec: r.durationSec, words: r.words });
  }
  return out;
};
