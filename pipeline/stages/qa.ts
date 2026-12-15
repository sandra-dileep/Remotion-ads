import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { config } from "../config";
import { measureLoudness, probe, run } from "../ff";
import { reelDir, urlToPath, type QaResult, type ReelState } from "../state";
import { BANNED_WORDS, validateScript } from "./script";
import { findTrack } from "./music";
import { HEIGHT, WIDTH, FPS, isInsideSafeZone, placeVoiceovers, SAFE_BOTTOM, SAFE_TOP, type TextBlockManifest } from "../../src/shared/layout";

type Check = (s: ReelState) => Promise<Omit<QaResult, "name">> | Omit<QaResult, "name">;

const manifestOf = (s: ReelState) =>
  JSON.parse(readFileSync(s.files.manifest!, "utf8")) as {
    textBlocks: TextBlockManifest[];
    voiceovers: { id: string; startSec: number; words: { word: string; start: number }[] }[];
  };

const textsOf = (s: ReelState): string[] => [
  ...s.props!.script.map((x) => x.on_screen_text),
  ...s.props!.script.map((x) => x.voiceover),
  s.script!.caption,
];

const duration: Check = async (s) => {
  const p = await probe(s.files.video!);
  return { passed: p.durationSec >= 15 && p.durationSec <= 30, detail: `${p.durationSec.toFixed(2)}s (need 15-30s)` };
};

const resolution: Check = async (s) => {
  const p = await probe(s.files.video!);
  const ok = p.width === WIDTH && p.height === HEIGHT && Math.round(p.fps ?? 0) === FPS && p.videoCodec === "h264" && p.hasAudio;
  return { passed: ok, detail: `${p.width}x${p.height} @ ${p.fps?.toFixed(2)}fps ${p.videoCodec}, audio=${p.hasAudio}` };
};

const loudness: Check = async (s) => {
  const l = await measureLoudness(s.files.video!);
  const ok = Math.abs(l.integrated - -14) <= 1.5 && l.truePeak <= -1;
  return { passed: ok, detail: `${l.integrated.toFixed(1)} LUFS, true peak ${l.truePeak.toFixed(1)} dBTP (need -14 ±1.5, peak ≤ -1)` };
};

const voiceSync: Check = async (s) => {
  const m = manifestOf(s);
  const placed = placeVoiceovers(s.props!.voiceovers);
  const problems: string[] = [];
  for (const v of placed) {
    const actual = (await probe(urlToPath(v.src))).durationSec;
    const lastEnd = v.words.at(-1)?.end ?? 0;
    if (lastEnd > actual + 0.1) problems.push(`${v.id}: last word ends ${lastEnd.toFixed(2)}s but audio is ${actual.toFixed(2)}s`);
    const mv = m.voiceovers.find((x) => x.id === v.id);
    v.absWords.forEach((w, i) => {
      const d = Math.abs((mv?.words[i]?.start ?? Infinity) - w.start);
      if (d > 0.1) problems.push(`${v.id} word ${i + 1}: caption off by ${(d * 1000).toFixed(0)}ms`);
    });
    if (v.endSec > 20) problems.push(`${v.id}: voiceover runs past the 20s reel`);
  }
  return { passed: !problems.length, detail: problems.join("; ") || "caption timings within 100 ms of TTS timestamps" };
};

const safeZone: Check = (s) => {
  const blocks = manifestOf(s).textBlocks;
  // Subtitles are deliberately placed low; they are reported below, not counted as failures.
  const low = blocks.filter((b) => b.kind === "caption" && !isInsideSafeZone(b.box));
  const bad = blocks.filter((b) => b.kind !== "caption" && !isInsideSafeZone(b.box));
  return {
    passed: !bad.length,
    detail: bad.length
      ? `outside safe zone: ${bad.map((b) => `${b.scene}/${b.kind}`).join(", ")}`
      : `${blocks.length - low.length} text blocks inside y ${SAFE_TOP}..${HEIGHT - SAFE_BOTTOM}` +
        (low.length ? `; subtitles placed lower by choice (may sit under Instagram's caption text)` : ""),
  };
};

const allowlist = (s: ReelState) =>
  new Set(
    [s.template.templateName, s.template.trendName, config.appName, ...s.template.hashtags, ...s.template.styleKeywords]
      .join(" ")
      .toLowerCase()
      .match(/[a-z']+/g) ?? [],
  );

const spelling: Check = (s) => {
  const issues: string[] = [];
  const blob = textsOf(s).join(" \n ");
  for (const b of BANNED_WORDS) if (blob.toLowerCase().includes(b)) issues.push(`banned term "${b}"`);
  if (/(.)\1{3,}/.test(blob)) issues.push("repeated characters");
  if (/ {2,}/.test(blob)) issues.push("double spaces");
  let note = "banned-word list only";
  if (config.spellWordlist && existsSync(config.spellWordlist)) {
    const dict = new Set(readFileSync(config.spellWordlist, "utf8").toLowerCase().split(/\s+/));
    const allow = allowlist(s);
    const unknown = [...new Set(blob.toLowerCase().match(/[a-z']{3,}/g) ?? [])].filter((w) => !dict.has(w) && !allow.has(w));
    if (unknown.length) issues.push(`unknown words: ${unknown.join(", ")}`);
    note = "word list + banned terms";
  }
  return { passed: !issues.length, detail: issues.join("; ") || `clean (${note}; set SPELLCHECK_WORDLIST for full spelling)` };
};

const brand: Check = (s) => {
  const logoPath = urlToPath(s.props!.logoSrc);
  const blocks = manifestOf(s).textBlocks;
  const missing: string[] = [];
  if (!existsSync(logoPath)) missing.push("logo file");
  if (!blocks.some((b) => b.scene === "S5" && b.kind === "cta" && b.text.trim())) missing.push("CTA text");
  if (s.props!.disclosure.trim() && !blocks.some((b) => b.kind === "disclosure" && b.text.trim())) missing.push("AI disclosure");
  return { passed: !missing.length, detail: missing.length ? `missing: ${missing.join(", ")}` : "logo and CTA on end card" };
};

const faceQuality: Check = async (s) => {
  if (!config.anthropicKey) return { passed: true, skipped: true, detail: "skipped: no ANTHROPIC_API_KEY, reviewer must check faces" };
  const dir = path.join(reelDir(s.id), "qa-frames");
  mkdirSync(dir, { recursive: true });
  await run("ffmpeg", ["-y", "-hide_banner", "-i", s.files.video!, "-r", `1/${config.frameQaSampleSec}`, "-vf", "scale=360:-2", "-q:v", "4", path.join(dir, "f%02d.jpg")]);
  const frames = readdirSync(dir).filter((f) => f.endsWith(".jpg")).sort();
  const content: unknown[] = frames.flatMap((f, i) => [
    { type: "text", text: `Frame ${i + 1} (t=${i * config.frameQaSampleSec}s)` },
    { type: "image", source: { type: "base64", media_type: "image/jpeg", data: readFileSync(path.join(dir, f)).toString("base64") } },
  ]);
  content.push({ type: "text", text: 'List frames with distorted, duplicated or melted faces, or cropped/illegible text. Reply ONLY JSON: {"issues":[{"frame":1,"problem":"..."}]}. Empty array if none.' });
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": config.anthropicKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: config.anthropicModel, max_tokens: 800, messages: [{ role: "user", content }] }),
  });
  if (!res.ok) return { passed: false, detail: `vision QA call failed: ${res.status}` };
  const body = (await res.json()) as { content: { text?: string }[] };
  const txt = body.content.map((c) => c.text ?? "").join("");
  try {
    const { issues } = JSON.parse(txt.replace(/^```(?:json)?|```$/g, "").trim()) as { issues: { frame: number; problem: string }[] };
    return { passed: !issues.length, detail: issues.length ? issues.map((i) => `frame ${i.frame}: ${i.problem}`).join("; ") : `${frames.length} frames checked, no issues` };
  } catch {
    return { passed: false, detail: "vision QA returned unparseable output" };
  }
};

const musicLicence: Check = (s) => {
  const t = findTrack(s.props!.music.trackId);
  return { passed: !!t, detail: t ? `${t.id} licensed (${t.licence})` : `track ${s.props!.music.trackId} not in licensed library` };
};

const scriptSchema: Check = (s) => {
  const errs = validateScript(s.script);
  const hook = s.props!.script.find((x) => x.id === "S1")?.voiceover;
  if (hook !== s.script!.hooks[s.selectedHook]) errs.push("S1 voiceover does not match the selected hook");
  return { passed: !errs.length, detail: errs.join("; ") || "JSON valid, word limits met" };
};

export const CHECKS: [string, Check][] = [
  ["Duration", duration],
  ["Resolution and frame rate", resolution],
  ["Audio loudness", loudness],
  ["Voiceover sync", voiceSync],
  ["Safe zone", safeZone],
  ["Spelling and banned words", spelling],
  ["Brand elements", brand],
  ["Face quality", faceQuality],
  ["Music licence", musicLicence],
  ["Script schema", scriptSchema],
];

/** Runs every check (no short-circuit, so the review channel gets all failures at once). */
export const runQa = async (s: ReelState): Promise<{ passed: boolean; results: QaResult[] }> => {
  const results: QaResult[] = [];
  for (const [name, check] of CHECKS) {
    try {
      results.push({ name, ...(await check(s)) });
    } catch (e) {
      results.push({ name, passed: false, detail: `check crashed: ${(e as Error).message}` });
    }
  }
  return { passed: results.every((r) => r.passed), results };
};
