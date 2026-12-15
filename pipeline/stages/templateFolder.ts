import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { config } from "../config";
import { spawnSync } from "node:child_process";
import { RenderInternals } from "@remotion/renderer";
import { templateReferencesDir, templateImageDir, templateScreenDir, templateVideoDir } from "../outputs";
import type { TemplateMeta } from "../../src/shared/types";

const ffmpegPath = () => RenderInternals.getExecutablePath({ type: "ffmpeg", indent: false, logLevel: "error", binariesDirectory: null });

let badgeJob: Promise<void> | undefined;

const IMG = /\.(webp|png|jpe?g)$/i;

/** templates/<templateId>/video/template.json */
export const loadFolderTemplate = (templateId: string): TemplateMeta | undefined => {
  const f = path.join(templateVideoDir(templateId), "template.json");
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as TemplateMeta) : undefined;
};

/** True when templates/<id>/video/template.json matches this reel's template. Returns the first template image, if any. */
export const folderSheet = (t: TemplateMeta): string | undefined => {
  const meta = loadFolderTemplate(t.templateId);
  if (!meta || meta.templateId !== t.templateId) return undefined;
  const files = [templateImageDir(t.templateId), templateVideoDir(t.templateId), path.join(templateVideoDir(t.templateId), "humans")]
    .filter(existsSync)
    .flatMap((d) => readdirSync(d).filter((n) => IMG.test(n)).map((n) => path.join(d, n)));
  return files[0];
};

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Finds each figure on a light-background sheet: threshold non-white, max-pool 4x4,
 * dilate, flood-fill, bounding boxes in reading order.
 */
const findFigures = async (file: string): Promise<{ boxes: Box[]; width: number; height: number }> => {
  const { data, info } = await sharp(file).flatten({ background: "#fff" }).greyscale().raw().toBuffer({ resolveWithObject: true });
  const POOL = 4;
  const gw = Math.ceil(info.width / POOL);
  const gh = Math.ceil(info.height / POOL);
  let grid = new Uint8Array(gw * gh);
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++) if (data[y * info.width + x] < 235) grid[Math.floor(y / POOL) * gw + Math.floor(x / POOL)] = 1;
  // dilate to join a figure's separate parts (arms, bag, shoes)
  const R = 6;
  const dil = new Uint8Array(gw * gh);
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++)
      if (grid[y * gw + x])
        for (let dy = -R; dy <= R; dy++)
          for (let dx = -R; dx <= R; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < gw && ny < gh) dil[ny * gw + nx] = 1;
          }
  grid = dil;
  const seen = new Uint8Array(gw * gh);
  const boxes: Box[] = [];
  for (let s = 0; s < grid.length; s++) {
    if (!grid[s] || seen[s]) continue;
    const stack = [s];
    seen[s] = 1;
    let minX = gw, minY = gh, maxX = 0, maxY = 0;
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % gw;
      const y = (i - x) / gw;
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
        const j = ny * gw + nx;
        if (grid[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
      }
    }
    const box = { x: Math.max(0, (minX + R) * POOL), y: Math.max(0, (minY + R) * POOL), w: 0, h: 0 };
    box.w = Math.min(info.width - box.x, (maxX - minX + 1 - 2 * R) * POOL);
    box.h = Math.min(info.height - box.y, (maxY - minY + 1 - 2 * R) * POOL);
    // ignore specks and stray text
    if (box.w > info.width * 0.06 && box.h > info.height * 0.15) boxes.push(box);
  }
  // reading order: rows by top edge (tolerance 30% of tallest), then left to right
  const rowTol = Math.max(...boxes.map((b) => b.h), 0) * 0.3;
  boxes.sort((a, b) => (Math.abs(a.y - b.y) > rowTol ? a.y - b.y : a.x - b.x));
  return { boxes, width: info.width, height: info.height };
};

/** Cuts every figure on a light-background sheet into outDir/pose-N.png. */
export const cropFigures = async (sheetFile: string, outDir: string): Promise<string[]> => {
  mkdirSync(outDir, { recursive: true });
  const { boxes, width, height } = await findFigures(sheetFile);
  const out: string[] = [];
  for (const [i, b] of boxes.entries()) {
    const pad = 12;
    const left = Math.max(0, b.x - pad);
    const top = Math.max(0, b.y - pad);
    const file = path.join(outDir, `pose-${i + 1}.png`);
    await sharp(sheetFile)
      .flatten({ background: "#fff" })
      .extract({ left, top, width: Math.min(width - left, b.w + 2 * pad), height: Math.min(height - top, b.h + 2 * pad) })
      .png()
      .toFile(file);
    out.push(file);
  }
  return out;
};

/** Separate, clean pose images: trim the white margin and write outDir/pose-N.png. */
export const cropPoseFiles = async (files: string[], outDir: string): Promise<string[]> => {
  mkdirSync(outDir, { recursive: true });
  const out: string[] = [];
  for (const [i, f] of files.entries()) {
    const file = path.join(outDir, `pose-${i + 1}.png`);
    await sharp(f).flatten({ background: "#fff" }).trim({ background: "#fff", threshold: 12 }).extend({ top: 12, bottom: 12, left: 12, right: 12, background: "#fff" }).png().toFile(file);
    out.push(file);
  }
  return out;
};

/** assets/<templateId>/pose1.png ... pose7.png (also "pose 7.png"): separate, clean figure images, sorted by number. */
export const assetPoses = (templateId: string): string[] => {
  const dir = templateReferencesDir(templateId);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .map((n) => ({ n, k: n.match(/^pose\s*(\d+)\.(png|jpe?g|webp)$/i) }))
    .filter((x) => x.k)
    .sort((a, b) => Number(a.k![1]) - Number(b.k![1]))
    .map((x) => path.join(dir, x.n));
};

/**
 * Copies the app logo, recording and splash into data/brand so the file server can stream them.
 * Common files (logo, splash, old ad) come from data/brand/source; the app screen recording from
 * screen-recordings/<templateId>/.
 */
export const prepareBrand = (templateId?: string): { logo?: string; recording?: string; splash?: string; badges?: string } => {
  const dir = path.join(config.dataDir, "brand");
  mkdirSync(dir, { recursive: true });
  // First folder that has a match wins.
  const pick = (srcDirs: string[], re: RegExp | RegExp[], dest: string) => {
    for (const srcDir of srcDirs.filter(existsSync)) {
      const names = readdirSync(srcDir);
      const f = [re].flat().map((r) => names.find((n) => r.test(n))).find(Boolean);
      if (!f) continue;
      const to = path.join(dir, dest);
      copyFileSync(path.join(srcDir, f), to);
      return to;
    }
    return undefined;
  };
  const src = config.brandSourceDir;
  const common = [config.appAssetsDir, src];
  // App Store / Google Play badges + URL, cut from the last frame of the earlier ad (native 1080p, black background).
  const oldAdDir = common.find((d) => existsSync(d) && readdirSync(d).some((n) => /old.*ad.*\.mp4$/i.test(n)));
  const oldAd = oldAdDir ? readdirSync(oldAdDir).find((n) => /old.*ad.*\.mp4$/i.test(n)) : undefined;
  const badges = path.join(dir, "store-badges.png");
  if (oldAd && !existsSync(badges)) {
    const frame = path.join(dir, "old-ad-last.jpg");
    spawnSync(ffmpegPath(), ["-y", "-hide_banner", "-loglevel", "error", "-ss", "29.6", "-i", path.join(oldAdDir!, oldAd), "-frames:v", "1", "-q:v", "2", frame]);
    if (existsSync(frame)) badgeJob = sharp(frame).extract({ left: 380, top: 1535, width: 320, height: 185 }).png().toFile(badges).then(() => undefined);
  }
  return {
    badges,
    logo: pick(common, /logo\.(png|svg)$/i, "app-logo" + (common.some((d) => existsSync(path.join(d, "pickle_logo.svg"))) ? ".svg" : ".png")),
    // the template's own screen recording first, then a common one in app-assets
    recording: pick(
      [...(templateId ? [templateScreenDir(templateId)] : []), config.appAssetsDir],
      [/^actual.*\.(mov|mp4)$/i, /recording\.(mp4|mov)$/i, /\.(mov|mp4)$/i],
      "app-recording.mp4",
    ),
    splash: pick(common, /splash.*\.webm$/i, "app-splash.webm"),
  };
};

export const prepareBrandAsync = async (templateId?: string) => {
  const b = prepareBrand(templateId);
  await badgeJob;
  return b;
};
