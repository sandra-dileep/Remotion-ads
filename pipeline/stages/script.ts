import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { config } from "../config";
import { SCENE_IDS, type MusicMood, type ReelScript, type TemplateMeta } from "../../src/shared/types";
import { WORD_LIMITS } from "../../src/shared/layout";

export const BANNED_WORDS = [
  "guaranteed",
  "best in the world",
  "#1",
  "number one",
  "cure",
  "free money",
  "competitor",
];

export const SYSTEM_PROMPT = `You write scripts for 15-20 second Instagram Reels advertising an AI photo/video template app.
Audience: Instagram users in India, 18-30. Tone: confident, modern, clean Indian English (light Hinglish allowed, never slang-heavy).
Follow the fixed 5-scene storyboard. Word limits per scene: ${(["S1","S2","S3","S4","S5"] as const).map((k) => `${k} ${WORD_LIMITS[k]}`).join(", ")}.
Never invent statistics, celebrity names, or claims about results. Do not mention competitors.
Return ONLY valid JSON matching the schema. No markdown, no commentary.`;

const SCHEMA_HINT = `{
  "trend_name": "string",
  "template_name": "string",
  "hooks": ["string", "string", "string"],
  "scenes": [{"id": "S1|S2|S3|S4|S5", "voiceover": "string", "on_screen_text": "string"}],
  "music_mood": "upbeat | dreamy | dramatic | funny",
  "caption": "string, max 150 characters",
  "hashtags": ["string"],
  "cta": "string"
}`;

const STORYBOARD = `Storyboard (on-screen text: headline of 2-4 words, sentence case, no emojis, no ALL CAPS, no exclamation marks).
The voice-over is ONE continuous, premium, energetic, conversational read across the scenes (not a reading of the on-screen text).
S1 (0-3s) opening pose. voiceover like "One photo. Endless possibilities!" on_screen_text like "One photo. Endless looks." S1.voiceover must equal hooks[0].
S2 (3-10s) app: the template, then the three steps. voiceover like "The viral AI Lookbook trend is now on Pickle! Pick your template, upload your photo, and let AI do the magic." on_screen_text like "Pick. Upload. Create."
S3 (10-14s) look montage. voiceover like "Discover stunning looks and effortless style." on_screen_text is the template name.
S4 (14-17s) grid of generated poses; the repeat-use selling point. voiceover like "And the best part? Try a new look anytime!" on_screen_text like "A new look, anytime."
S5 (17-20s) logo and CTA. voiceover like "Your photo, your style, your Pickle. Try it now!" on_screen_text "Download Pickle".
hooks: 2-3 alternative opening lines, max 5 words each.
Never claim unlimited or free use, speed guarantees or any number you were not given.`;

const wc = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Returns a list of problems; empty means valid. */
export const validateScript = (s: unknown): string[] => {
  const errs: string[] = [];
  const r = s as ReelScript;
  if (!r || typeof r !== "object") return ["not an object"];
  for (const k of ["trend_name", "template_name", "caption", "cta", "music_mood"] as const) {
    if (typeof r[k] !== "string" || !r[k]) errs.push(`missing ${k}`);
  }
  if (!Array.isArray(r.hooks) || r.hooks.length < 2 || r.hooks.length > 3) errs.push("hooks must have 2-3 items");
  else r.hooks.forEach((h, i) => wc(h) > WORD_LIMITS.S1 && errs.push(`hook ${i + 1} over ${WORD_LIMITS.S1} words`));
  if (!["upbeat", "dreamy", "dramatic", "funny"].includes(r.music_mood)) errs.push("bad music_mood");
  if (typeof r.caption === "string" && r.caption.length > 150) errs.push("caption over 150 chars");
  if (!Array.isArray(r.hashtags) || r.hashtags.length < 5 || r.hashtags.length > 15) errs.push("hashtags must number 5-15");
  if (!Array.isArray(r.scenes)) errs.push("scenes missing");
  else {
    for (const id of SCENE_IDS) {
      const sc = r.scenes.find((x) => x.id === id);
      if (!sc) errs.push(`scene ${id} missing`);
      else {
        if (typeof sc.voiceover !== "string" || typeof sc.on_screen_text !== "string") errs.push(`scene ${id} fields`);
        else if (wc(sc.voiceover) > WORD_LIMITS[id]) errs.push(`scene ${id} voiceover over ${WORD_LIMITS[id]} words`);
      }
    }
  }
  const blob = JSON.stringify(r).toLowerCase();
  for (const b of BANNED_WORDS) if (blob.includes(b)) errs.push(`banned term "${b}"`);
  return errs;
};

interface Learned {
  examples: { hook: string; musicMood: string; watchThrough: number }[];
}

const learnedExamples = (): string => {
  const p = path.join(config.dataDir, "learnings.json");
  if (!existsSync(p)) return "";
  const l = JSON.parse(readFileSync(p, "utf8")) as Learned;
  if (!l.examples?.length) return "";
  return `\nTop-performing past hooks (style reference only, do not copy):\n${l.examples
    .slice(0, 5)
    .map((e) => `- "${e.hook}" (mood ${e.musicMood}, watch-through ${(e.watchThrough * 100).toFixed(0)}%)`)
    .join("\n")}`;
};

const userPrompt = (t: TemplateMeta): string =>
  `${STORYBOARD}

Schema:
${SCHEMA_HINT}

Template metadata:
${JSON.stringify(
  {
    template_name: t.templateName,
    trend_name: t.trendName,
    style_keywords: t.styleKeywords,
    category: t.category,
    hashtags: t.hashtags,
    accent_colour: t.accentColor,
    todays_usage_count: t.usageCountToday ?? null,
  },
  null,
  2,
)}${learnedExamples()}`;

const callClaude = async (messages: { role: "user" | "assistant"; content: string }[]): Promise<string> => {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": config.anthropicKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: config.anthropicModel,
      max_tokens: 1500,
      system: SYSTEM_PROMPT,
      messages,
    }),
  });
  if (!res.ok) throw new Error(`Claude API ${res.status}: ${await res.text()}`);
  const body = (await res.json()) as { content: { type: string; text?: string }[] };
  return body.content.filter((c) => c.type === "text").map((c) => c.text).join("");
};

const parse = (raw: string): unknown => JSON.parse(raw.trim().replace(/^```(?:json)?|```$/g, ""));

const MOOD_BY_CATEGORY: Record<string, MusicMood> = {
  fashion: "dreamy",
  romantic: "dreamy",
  fantasy: "dramatic",
  comedy: "funny",
};

/** Deterministic fallback so the pipeline runs without an API key. */
export const mockScript = (t: TemplateMeta): ReelScript => {
  const count = t.usageCountToday ? `${t.usageCountToday} people tried this today` : "";
  const clip = (h: string) => (wc(h) <= WORD_LIMITS.S1 ? h : "Tried this trend yet?");
  const hooks = ["One photo. Endless possibilities!", clip(`Tried the ${t.trendName} yet?`), count && wc(count) <= WORD_LIMITS.S1 ? count : "Everyone's doing this one"];
  const tags = [...t.hashtags, "reels", "trending", "aiphoto", "viral", "photoedit"].filter((x, i, a) => a.indexOf(x) === i).slice(0, 8);
  return {
    trend_name: t.trendName,
    template_name: t.templateName,
    hooks,
    scenes: [
      { id: "S1", voiceover: hooks[0], on_screen_text: "One photo. Endless looks." },
      { id: "S2", voiceover: "The viral AI Lookbook trend is now on Pickle! Pick your template, upload your photo, and let AI do the magic.", on_screen_text: "Pick. Upload. Create." },
      { id: "S3", voiceover: "Discover stunning looks and effortless style.", on_screen_text: t.templateName },
      { id: "S4", voiceover: "And the best part? Try a new look anytime!", on_screen_text: "A new look, anytime." },
      { id: "S5", voiceover: "Your photo, your style, your Pickle. Try it now!", on_screen_text: "Download Pickle" },
    ],
    music_mood: MOOD_BY_CATEGORY[t.category.toLowerCase()] ?? "upbeat",
    caption: `${t.trendName}: one photo, one tap. Try it now in the app.`.slice(0, 150),
    hashtags: tags.map((x) => x.replace(/^#/, "")),
    cta: "Download Pickle",
  };
};

/** Generate, validate, retry once with the error appended, then throw so the reel is flagged for manual edit. */
export const generateScript = async (t: TemplateMeta): Promise<ReelScript> => {
  if (!config.anthropicKey) {
    const s = mockScript(t);
    const errs = validateScript(s);
    if (errs.length) throw new Error(`mock script invalid: ${errs.join("; ")}`);
    return s;
  }
  const messages: { role: "user" | "assistant"; content: string }[] = [{ role: "user", content: userPrompt(t) }];
  let lastErrs: string[] = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await callClaude(messages);
    try {
      const s = parse(raw) as ReelScript;
      s.scenes = s.scenes?.map((x) => x);
      lastErrs = validateScript(s);
      if (!lastErrs.length) {
        s.scenes.find((x) => x.id === "S1")!.voiceover = s.hooks[0];
        return s;
      }
    } catch (e) {
      lastErrs = [`JSON did not parse: ${(e as Error).message}`];
    }
    messages.push(
      { role: "assistant", content: raw },
      { role: "user", content: `Your JSON failed validation: ${lastErrs.join("; ")}. Return corrected JSON only.` },
    );
  }
  throw new Error(`script failed validation twice, needs manual edit: ${lastErrs.join("; ")}`);
};
