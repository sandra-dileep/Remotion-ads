import { writeFileSync } from "node:fs";
import path from "node:path";
import { config } from "../config";
import { listStates, saveState, type ReelState } from "../state";

const METRICS = ["views", "reach", "shares", "saved", "ig_reels_avg_watch_time", "ig_reels_video_view_total_time"];

const pullInsights = async (s: ReelState, mock: boolean): Promise<Record<string, number>> => {
  if (mock || !s.publish?.mediaId) {
    // Deterministic fake numbers so the learning loop can be demonstrated without a live account.
    const seed = [...s.id].reduce((a, c) => a + c.charCodeAt(0), 0);
    const views = 1000 + (seed % 9000);
    return { views, reach: Math.round(views * 0.8), shares: seed % 90, saved: seed % 140, ig_reels_avg_watch_time: 4000 + (seed % 9000), clicks: seed % 60, installs: seed % 15 };
  }
  const url = `https://graph.facebook.com/${config.graphVersion}/${s.publish.mediaId}/insights?metric=${METRICS.join(",")}&access_token=${encodeURIComponent(config.igAccessToken)}`;
  const res = await fetch(url);
  const body = (await res.json()) as { data?: { name: string; values: { value: number }[] }[]; error?: { message: string } };
  if (!res.ok || !body.data) throw new Error(`insights: ${body.error?.message ?? res.status}`);
  const out: Record<string, number> = {};
  for (const m of body.data) out[m.name] = m.values[0]?.value ?? 0;
  if (config.linkTrackerUrl) {
    const t = await fetch(`${config.linkTrackerUrl}?utm_campaign=${encodeURIComponent(s.id)}`);
    if (t.ok) Object.assign(out, (await t.json()) as { clicks: number; installs: number });
  }
  return out;
};

export interface LearnedExample {
  reelId: string;
  hook: string;
  musicMood: string;
  watchThrough: number;
  sharesPlusSavesPer1k: number;
}

/**
 * After INSIGHTS_DELAY_HOURS, pull plays, watch-through, shares, saves and clicks per published reel,
 * tag by hook variant and music mood, and write data/learnings.json. The top performers are read
 * back into the next script prompt as style examples.
 */
export const learn = async (opts: { mock?: boolean } = {}): Promise<LearnedExample[]> => {
  const due = Date.now() - config.insightsDelayHours * 3600_000;
  for (const s of listStates()) {
    if (s.status !== "published" || s.insights) continue;
    const at = Date.parse(s.publish?.publishedAt ?? "");
    if (!opts.mock && !(at <= due)) continue;
    try {
      saveState(s.id, { insights: await pullInsights(s, !!opts.mock), insightsPulledAt: new Date().toISOString() });
    } catch (e) {
      console.error(`insights failed for ${s.id}: ${(e as Error).message}`);
    }
  }
  const examples: LearnedExample[] = listStates()
    .filter((s) => s.insights && s.script)
    .map((s) => {
      const i = s.insights!;
      const durationMs = 20_000;
      return {
        reelId: s.id,
        hook: s.script!.hooks[s.selectedHook],
        musicMood: s.script!.music_mood,
        watchThrough: Math.min(1, (i.ig_reels_avg_watch_time ?? 0) / durationMs),
        sharesPlusSavesPer1k: ((i.shares ?? 0) + (i.saved ?? 0)) / Math.max(1, (i.views ?? 1) / 1000),
      };
    })
    .sort((a, b) => b.watchThrough - a.watchThrough);
  writeFileSync(path.join(config.dataDir, "learnings.json"), JSON.stringify({ updatedAt: new Date().toISOString(), examples: examples.slice(0, 10) }, null, 2));
  return examples;
};
