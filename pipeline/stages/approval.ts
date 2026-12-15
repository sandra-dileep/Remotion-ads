import { config } from "../config";
import { fileUrl, type ReelState } from "../state";

export const reviewUrl = (id: string) =>
  `${config.publicBaseUrl}/review/${id}?token=${encodeURIComponent(config.reviewToken)}`;

const post = async (text: string, blocks?: unknown[]) => {
  console.log(`[review-channel] ${text.replace(/\n/g, " | ")}`);
  if (!config.slackWebhookUrl) return;
  const res = await fetch(config.slackWebhookUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text, blocks }),
  });
  if (!res.ok) console.error(`slack post failed: ${res.status}`);
};

/** Reviewer gets the video, QA summary and a link to the review page (hook variant, caption, approve/reject). */
export const requestApproval = async (s: ReelState): Promise<void> => {
  const skipped = s.qa?.results.filter((r) => r.skipped).map((r) => `${r.name}: ${r.detail}`) ?? [];
  const link = reviewUrl(s.id);
  await post(`Reel ready for review: ${s.template.templateName} (${s.id})`, [
    { type: "section", text: { type: "mrkdwn", text: `*Reel ready for review:* ${s.template.templateName}\nAll ${s.qa?.results.length} automated checks passed.${skipped.length ? `\n:warning: Not automated, check by eye:\n• ${skipped.join("\n• ")}` : ""}` } },
    { type: "section", text: { type: "mrkdwn", text: `<${fileUrl(s.files.video!, config.publicBaseUrl)}|Watch the reel>` } },
    { type: "actions", elements: [{ type: "button", text: { type: "plain_text", text: "Review: approve or reject" }, url: link, style: "primary" }] },
  ]);
};

export const reportQaFailure = async (s: ReelState): Promise<void> => {
  const failed = s.qa!.results.filter((r) => !r.passed);
  await post(`Reel BLOCKED by QA: ${s.template.templateName} (${s.id})\n${failed.map((r) => `- ${r.name}: ${r.detail}`).join("\n")}`);
};

export const reportError = async (id: string, templateName: string, err: unknown): Promise<void> => {
  await post(`Reel pipeline error: ${templateName} (${id})\n${(err as Error).message}`);
};

export const reportPublished = async (s: ReelState): Promise<void> => {
  await post(`Reel ${s.publish?.dryRun ? "(dry run) " : ""}published: ${s.template.templateName} (${s.id}) ${s.publish?.permalink ?? ""}`);
};
