import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Minimal .env loader (no dependency).
const envFile = path.join(root, ".env");
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const env = (k: string, d = ""): string => process.env[k] ?? d;
const port = Number(env("PORT", "4300"));

/**
 * Every external service falls back to a local mock when its key is missing, so
 * `npm run pipeline:demo` works with an empty .env. The mode is logged per stage.
 */
export const config = {
  root,
  dataDir: path.join(root, "data"),
  /** templates/<templateId>/{image,video}: the template definitions. */
  templatesDir: path.join(root, "templates"),
  /** references/<templateId>/: sample / reference images and reels. */
  referencesDir: path.join(root, "references"),
  /** screen-recordings/<templateId>/: app screen recordings per template. */
  screenDir: path.join(root, "screen-recordings"),
  /** output/<templateId>/<id>_vNN_<timestamp>.mp4; intermediates go to references/<templateId>/misc/. */
  outputDir: path.join(root, "output"),
  /** app-assets/: common app files (logo, splash, recording). Searched before brandSourceDir. */
  appAssetsDir: path.join(root, "app-assets"),
  /** Common brand files (logo, icon, splash, old ad) live in data/brand/source. */
  brandSourceDir: path.join(root, "data", "brand", "source"),
  /** Edge neural voice used when no ElevenLabs key is set (free, no key). */
  ttsVoice: env("TTS_VOICE", "en-IN-NeerjaNeural"),
  /** Edge voice speed, e.g. "+15%". Reel scenes are short, so a brisk pace keeps lines inside them. */
  ttsRate: env("TTS_RATE", "+10%"),
  /** Allow placeholder tones when the voice service fails (offline demos only). */
  ttsMockFallback: env("TTS_MOCK_FALLBACK") === "true",
  port,
  publicBaseUrl: env("PUBLIC_BASE_URL", `http://localhost:${port}`),
  webhookSecret: env("WEBHOOK_SECRET"),

  appName: env("APP_NAME", "Pickle"),
  brandColor: env("BRAND_COLOR", "#ff3d81"),
  disclosure: env("AI_DISCLOSURE", "Made with AI"),
  /** Show the disclosure line on the end card. Off by default; it still goes in the posting caption. */
  showDisclosureOnVideo: env("SHOW_AI_DISCLOSURE_ON_VIDEO") === "true",

  anthropicKey: env("ANTHROPIC_API_KEY"),
  anthropicModel: env("ANTHROPIC_MODEL", "claude-sonnet-5-5"),

  elevenKey: env("ELEVENLABS_API_KEY"),
  elevenVoiceId: env("ELEVENLABS_VOICE_ID", "21m00Tcm4TlvDq8ikWAM"),

  /** POST {templateId, imageUrl} -> {outputUrl}. Your own template engine. */
  templateEngineUrl: env("TEMPLATE_ENGINE_URL"),

  slackWebhookUrl: env("SLACK_WEBHOOK_URL"),
  /** Guards the review page and webhook-triggered decisions. Set a long random value in production. */
  reviewToken: env("REVIEW_TOKEN", "dev-review-token"),
  /** Optional: GET ?utm_campaign=<reelId> -> {clicks, installs}. Your link tracker / attribution. */
  linkTrackerUrl: env("LINK_TRACKER_URL"),
  spellWordlist: env("SPELLCHECK_WORDLIST"),

  igUserId: env("IG_USER_ID"),
  igAccessToken: env("IG_ACCESS_TOKEN"),
  graphVersion: env("IG_GRAPH_VERSION", "v21.0"),

  /** Real posting only happens when both are set; otherwise publish is a dry run. */
  publishLive: env("PUBLISH_LIVE") === "true",

  insightsDelayHours: Number(env("INSIGHTS_DELAY_HOURS", "48")),
  frameQaSampleSec: 1,
};

export type Mode = "live" | "mock";
export const modes = () => ({
  script: config.anthropicKey ? "live" : "mock",
  voiceover: config.elevenKey ? "elevenlabs" : `edge-neural (${config.ttsVoice})${config.ttsMockFallback ? ", mock fallback" : ""}`,
  showcase: config.templateEngineUrl ? "live" : "mock",
  frameQa: config.anthropicKey ? "live" : "skipped",
  approval: config.slackWebhookUrl ? "slack" : "console",
  publish: config.publishLive && config.igUserId && config.igAccessToken ? "live" : "dry-run",
});
