import { appendFileSync, copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { config, modes } from "./config";
import { outputDirFor, outputName } from "./outputs";
import { createState, loadState, mark, newReelId, reelDir, saveState, type ReelState } from "./state";
import { generateScript } from "./stages/script";
import { generateShowcase } from "./stages/showcase";
import { generateVoiceovers } from "./stages/voiceover";
import { pickMusic } from "./stages/music";
import { assemble } from "./stages/assemble";
import { runQa } from "./stages/qa";
import { reportError, reportPublished, reportQaFailure, requestApproval } from "./stages/approval";
import { publishReel } from "./stages/publish";
import { fileUrl } from "./state";
import { buildSfx } from "./stages/sfx";
import { prepareBrandAsync } from "./stages/templateFolder";
import { SCENE_TIMING } from "../src/shared/layout";
import type { ReelProps, SceneId, TemplateMeta } from "../src/shared/types";

const log = (id: string, msg: string) => console.log(`[${id}] ${msg}`);

/** Copies the rendered reel (+ caption and hashtags) to output/<templateId>/<templateId>_vNN_<timestamp>.mp4. */
const exportFinal = (s: ReelState): void => {
  const dir = outputDirFor(s.template.templateId);
  mkdirSync(dir, { recursive: true });
  const name = `${outputName(s.template.templateId)}${s.qa?.passed ? "" : "-QA-FAILED"}`;
  copyFileSync(s.files.video!, path.join(dir, `${name}.mp4`));
  const tags = s.script!.hashtags.map((h) => `#${h.replace(/^#/, "")}`).join(" ");
  writeFileSync(path.join(dir, `${name}.txt`), `${s.script!.caption}\n\n${tags}\n\n${config.disclosure}\n`);
  log(s.id, `final reel: ${path.join(dir, `${name}.mp4`)}`);
};

export const renderAndCheck = async (id: string): Promise<ReelState> => {
  const s = loadState(id);
  const r = await assemble(id, s.props!);
  mark(id, "rendered");
  saveState(id, { files: { video: r.video, poster: r.poster, manifest: r.manifest } });
  const qa = await runQa(loadState(id));
  mark(id, "qa_done");
  const next = saveState(id, { qa, status: qa.passed ? "awaiting_approval" : "qa_failed" });
  exportFinal(next);
  log(id, qa.passed ? "QA passed" : `QA FAILED: ${qa.results.filter((x) => !x.passed).map((x) => x.name).join(", ")}`);
  return next;
};

/**
 * Trigger -> [showcase || script] -> [voiceover || music] -> assembly -> automated QA -> human gate.
 * Returns once the reel is awaiting approval (or blocked). Publishing happens in `decide`.
 */
export const runPipeline = async (template: TemplateMeta): Promise<string> => {
  const id = newReelId(template);
  createState(id, template);
  log(id, `modes ${JSON.stringify(modes())}`);
  try {
    saveState(id, { status: "generating" });
    const [showcase, script] = await Promise.all([generateShowcase(id, template), generateScript(template)]);
    mark(id, "showcase_script_done");
    if (template.musicMood) script.music_mood = template.musicMood;
    saveState(id, { script, consentIds: showcase.consentIds });

    const brand = await prepareBrandAsync(template.templateId);
    const hook = script.hooks[0];
    const [voiceovers, music] = await Promise.all([
      generateVoiceovers(id, script.scenes, hook, { rate: template.voiceRate, voice: template.voice }),
      Promise.resolve(pickMusic(script.music_mood, id, { bpm: template.musicBpm })),
    ]);
    mark(id, "voiceover_music_done");

    const props: ReelProps = {
      appName: config.appName,
      logoSrc: fileUrl(brand.logo ?? path.join(config.dataDir, "brand", "logo.svg")),
      trendName: script.trend_name,
      templateName: script.template_name,
      accentColor: template.accentColor,
      cta: script.cta,
      disclosure: config.showDisclosureOnVideo ? config.disclosure : "",
      script: script.scenes.map((s) => ({ ...s, voiceover: s.id === "S1" ? hook : s.voiceover })),
      showcase: showcase.items,
      voiceovers,
      music,
      sheet: showcase.sheet,
      recording: brand.recording
        ? {
            src: fileUrl(brand.recording),
            segments: template.recordingSegments?.length
              ? template.recordingSegments
              : [{ startSec: template.recordingStartSec ?? 0, rate: template.recordingRate ?? 1, seconds: SCENE_TIMING.S2.end - SCENE_TIMING.S2.start }],
          }
        : undefined,
      sfx: !template.soundEffects ? [] : buildSfx(music.bpm, showcase.items[0].original ? Math.min(4, Math.max(3, showcase.items.length)) : 4),
      storeBadges: brand.badges ? fileUrl(brand.badges) : undefined,
      splash: brand.splash ? { src: fileUrl(brand.splash) } : undefined,
    };
    saveState(id, { props, musicLicenceId: music.trackId });

    const s = await renderAndCheck(id);
    if (s.status === "qa_failed") await reportQaFailure(s);
    else {
      await requestApproval(s);
      mark(id, "approval_requested");
    }
  } catch (e) {
    log(id, `ERROR ${(e as Error).message}`);
    saveState(id, { status: "error", error: (e as Error).message });
    await reportError(id, template.templateName, e);
  }
  return id;
};

export interface Decision {
  decision: "approved" | "rejected";
  by: string;
  reason?: string;
  hookIndex?: number;
  caption?: string;
}

/** Human gate. Approve may swap the hook variant (re-voices S1, re-renders, re-runs QA) before posting. */
export const decide = async (id: string, d: Decision): Promise<ReelState> => {
  let s = loadState(id);
  if (s.status !== "awaiting_approval") throw new Error(`reel is ${s.status}, not awaiting approval`);
  const approval = { decidedBy: d.by, decidedAt: new Date().toISOString(), decision: d.decision, reason: d.reason, caption: d.caption };

  if (d.decision === "rejected") {
    if (!d.reason?.trim()) throw new Error("a rejection needs a reason");
    appendFileSync(path.join(config.dataDir, "rejections.jsonl"), JSON.stringify({ reelId: id, template: s.template.templateName, by: d.by, reason: d.reason, at: approval.decidedAt }) + "\n");
    return saveState(id, { status: "rejected", approval });
  }

  if (d.caption && d.caption.length > 2200) throw new Error("caption too long");
  try {
    if (d.hookIndex !== undefined && d.hookIndex !== s.selectedHook) {
      const hook = s.script!.hooks[d.hookIndex];
      if (!hook) throw new Error("no such hook variant");
      const s1 = (await generateVoiceovers(id, s.script!.scenes.filter((x) => x.id === "S1"), hook, { rate: s.template.voiceRate, voice: s.template.voice }))[0];
      const props = {
        ...s.props!,
        script: s.props!.script.map((x) => (x.id === "S1" ? { ...x, voiceover: hook } : x)),
        voiceovers: s.props!.voiceovers.map((v) => (v.id === "S1" ? s1 : v)),
      };
      saveState(id, { props, selectedHook: d.hookIndex, status: "generating" });
      log(id, `hook variant ${d.hookIndex + 1} chosen, re-rendering`);
      s = await renderAndCheck(id);
      if (s.status === "qa_failed") {
        await reportQaFailure(s);
        return s;
      }
    }
    s = saveState(id, { approval, status: "approved" });
    mark(id, "approved");
    const publish = await publishReel(loadState(id));
    s = saveState(id, { publish, status: "published" });
    mark(id, "published");
    await reportPublished(s);
  } catch (e) {
    log(id, `publish ERROR ${(e as Error).message}`);
    s = saveState(id, { status: "publish_failed", error: (e as Error).message });
    await reportError(id, s.template.templateName, e);
  }
  return s;
};

/**
 * Replace the narration of an existing reel (all scenes, optional caption), then re-render and re-run QA.
 * Visuals, showcase, music and on-screen text stay as they are.
 */
export const revoice = async (id: string, lines: Partial<Record<SceneId, string>>, caption?: string): Promise<ReelState> => {
  const s = loadState(id);
  const scenes = s.script!.scenes.map((x) => (lines[x.id] !== undefined ? { ...x, voiceover: lines[x.id]! } : x));
  const hook = scenes.find((x) => x.id === "S1")!.voiceover;
  const hooks = s.script!.hooks.map((h, i) => (i === s.selectedHook ? hook : h));
  saveState(id, { status: "generating", script: { ...s.script!, scenes, hooks, ...(caption ? { caption } : {}) } });
  const voiceovers = await generateVoiceovers(id, scenes, hook, { rate: s.template.voiceRate, voice: s.template.voice });
  saveState(id, { props: { ...s.props!, script: scenes, voiceovers } });
  log(id, "re-voiced, re-rendering");
  return renderAndCheck(id);
};

export { reelDir };
