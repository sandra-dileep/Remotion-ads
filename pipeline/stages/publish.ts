import { writeFileSync } from "node:fs";
import path from "node:path";
import { config } from "../config";
import { fileUrl, reelDir, type ReelState } from "../state";

const graph = (p: string) => `https://graph.facebook.com/${config.graphVersion}/${p}`;

const graphCall = async <T>(url: string, init?: RequestInit): Promise<T> => {
  const res = await fetch(url, init);
  const body = (await res.json()) as T & { error?: { message: string } };
  if (!res.ok || body.error) throw new Error(`Graph API ${res.status}: ${body.error?.message ?? "unknown"}`);
  return body;
};

export const buildCaption = (s: ReelState): string => {
  const base = s.approval?.caption?.trim() || s.script!.caption;
  const tags = s.script!.hashtags.map((h) => `#${h.replace(/^#/, "")}`).join(" ");
  return `${base}\n\n${tags}\n\n${config.disclosure}`;
};

/** Per-reel record: script, assets, licence + consent IDs and approver name. Required by the compliance checklist. */
const writeRecord = (s: ReelState) =>
  writeFileSync(
    path.join(reelDir(s.id), "record.json"),
    JSON.stringify(
      {
        reelId: s.id,
        template: s.template,
        script: s.script,
        selectedHook: s.script?.hooks[s.selectedHook],
        musicLicenceId: s.musicLicenceId,
        consentIds: s.consentIds,
        approver: s.approval?.decidedBy,
        approvedAt: s.approval?.decidedAt,
        qa: s.qa,
        files: s.files,
      },
      null,
      2,
    ),
  );

/**
 * Instagram Graph API Reels flow: create container -> poll until FINISHED -> media_publish.
 * Dry run unless PUBLISH_LIVE=true and IG credentials are set. The video must be reachable at
 * PUBLIC_BASE_URL (or move renders to S3/GCS and swap the URL). The platform AI label is not set
 * by this API: apply it per Meta's current options (the end card and caption already disclose AI).
 */
export const publishReel = async (s: ReelState): Promise<NonNullable<ReelState["publish"]>> => {
  writeRecord(s);
  const caption = buildCaption(s);
  const live = !!(config.publishLive && config.igUserId && config.igAccessToken);
  if (!live) {
    console.log(`[publish] DRY RUN ${s.id}\n${caption}`);
    return { dryRun: true, publishedAt: new Date().toISOString() };
  }
  const videoUrl = fileUrl(s.files.video!, config.publicBaseUrl);
  const container = await graphCall<{ id: string }>(graph(`${config.igUserId}/media`), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ media_type: "REELS", video_url: videoUrl, caption, share_to_feed: true, access_token: config.igAccessToken }),
  });
  for (let i = 0; i < 60; i++) {
    const st = await graphCall<{ status_code: string }>(
      graph(`${container.id}?fields=status_code&access_token=${encodeURIComponent(config.igAccessToken)}`),
    );
    if (st.status_code === "FINISHED") break;
    if (st.status_code === "ERROR" || st.status_code === "EXPIRED") throw new Error(`container ${st.status_code}`);
    if (i === 59) throw new Error("container processing timed out");
    await new Promise((r) => setTimeout(r, 5000));
  }
  const pub = await graphCall<{ id: string }>(graph(`${config.igUserId}/media_publish`), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ creation_id: container.id, access_token: config.igAccessToken }),
  });
  const info = await graphCall<{ permalink?: string }>(
    graph(`${pub.id}?fields=permalink&access_token=${encodeURIComponent(config.igAccessToken)}`),
  );
  return { dryRun: false, mediaId: pub.id, permalink: info.permalink, publishedAt: new Date().toISOString() };
};
