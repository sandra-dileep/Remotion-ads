import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { config } from "../config";
import { personSvg } from "../mock/assets";
import { fileUrl, reelDir } from "../state";
import { assetPoses, cropFigures, cropPoseFiles, folderSheet } from "./templateFolder";
import type { ShowcaseItem, TemplateMeta } from "../../src/shared/types";

interface PoolModel {
  id: string;
  consentId: string;
  file: string;
}

const SHOWCASE_COUNT = 5;

/**
 * Runs the template on 4-6 photos from the consented model pool. Only pool photos are ever used,
 * never real user uploads. Live mode calls TEMPLATE_ENGINE_URL: POST {templateId, imageUrl} -> {outputUrl}.
 */
export const generateShowcase = async (
  reelId: string,
  t: TemplateMeta,
): Promise<{ items: ShowcaseItem[]; consentIds: string[]; sheet?: string }> => {
  // Best source: separate, clean pose images in references/<templateId>/ (pose1.png ... pose7.png).
  const poseFiles = folderSheet(t) ? assetPoses(t.templateId) : [];
  if (poseFiles.length >= 3) {
    const dir = path.join(reelDir(reelId), "showcase");
    const poses = await cropPoseFiles(poseFiles, dir);
    return {
      items: poses.map((p, i) => ({ modelId: `pose-${i + 1}`, result: fileUrl(p) })),
      consentIds: poseFiles.map((f) => `TEMPLATE-ASSET:${path.basename(f)}`),
    };
  }
  // Fallback: lookbook sheet from template/ cut into one image per figure.
  const sheetFile = folderSheet(t);
  if (sheetFile) {
    const dir = path.join(reelDir(reelId), "showcase");
    mkdirSync(dir, { recursive: true });
    const poses = await cropFigures(sheetFile, dir);
    if (poses.length < 3) throw new Error(`found only ${poses.length} figures in ${path.basename(sheetFile)}`);
    const sheetCopy = path.join(dir, `sheet${path.extname(sheetFile).toLowerCase() === ".webp" ? ".png" : path.extname(sheetFile)}`);
    await (await import("sharp")).default(sheetFile).flatten({ background: "#fff" }).png().toFile(sheetCopy);
    return {
      items: poses.map((p, i) => ({ modelId: `pose-${i + 1}`, result: fileUrl(p) })),
      consentIds: [`TEMPLATE-ASSET:${path.basename(sheetFile)}`],
      sheet: fileUrl(sheetCopy),
    };
  }

  const pool: PoolModel[] = JSON.parse(
    readFileSync(path.join(config.dataDir, "pool", "models.json"), "utf8"),
  );
  const dir = path.join(reelDir(reelId), "showcase");
  mkdirSync(dir, { recursive: true });
  const chosen = pool.slice(0, Math.min(SHOWCASE_COUNT, pool.length));
  if (chosen.length < 4) throw new Error("model pool needs at least 4 consented photos");

  const items = await Promise.all(
    chosen.map(async (m): Promise<ShowcaseItem> => {
      const ext = path.extname(m.file);
      const originalAbs = path.join(dir, `${m.id}-original${ext}`);
      copyFileSync(path.join(config.dataDir, m.file), originalAbs);

      let resultAbs: string;
      if (config.templateEngineUrl) {
        const res = await fetch(config.templateEngineUrl, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ templateId: t.templateId, imageUrl: fileUrl(originalAbs) }),
        });
        if (!res.ok) throw new Error(`template engine ${res.status}`);
        const { outputUrl } = (await res.json()) as { outputUrl: string };
        const img = await fetch(outputUrl);
        if (!img.ok) throw new Error(`template output fetch ${img.status}`);
        resultAbs = path.join(dir, `${m.id}-result.jpg`);
        writeFileSync(resultAbs, Buffer.from(await img.arrayBuffer()));
      } else {
        resultAbs = path.join(dir, `${m.id}-result.svg`);
        writeFileSync(
          resultAbs,
          personSvg({ seed: m.id, styled: true, accent: t.accentColor, label: t.templateName }),
        );
      }
      return { modelId: m.id, original: fileUrl(originalAbs), result: fileUrl(resultAbs) };
    }),
  );
  return { items, consentIds: chosen.map((m) => m.consentId) };
};
