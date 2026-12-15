import { existsSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";
import { config } from "./config";

const p2 = (n: number) => String(n).padStart(2, "0");

/** 2026-11-13_18-46 (local time). */
export const stamp = (d = new Date()): string =>
  `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}_${p2(d.getHours())}-${p2(d.getMinutes())}`;

/** Reel ids are `<templateId>-<base36 time>-<hex>`; the template id may itself contain dashes. */
export const templateOfReel = (reelId: string): string => reelId.split("-").slice(0, -2).join("-");

export const templateVideoDir = (templateId: string) => path.join(config.templatesDir, templateId, "video");
export const templateImageDir = (templateId: string) => path.join(config.templatesDir, templateId, "image");
export const templateReferencesDir = (templateId: string) => path.join(config.referencesDir, templateId);
export const templateScreenDir = (templateId: string) => path.join(config.screenDir, templateId);
export const outputDirFor = (templateId: string) => path.join(config.outputDir, templateId);
/** Everything made along the way (reel state, audio, showcase, render, QA frames): references/<templateId>/misc. */
export const miscDirFor = (templateId: string) => path.join(templateReferencesDir(templateId), "misc");

/** Next version number for `base` in output/<templateId>/ (counts `<base>_vNN_*`). */
export const nextVersion = (templateId: string, base = templateId): number => {
  const dir = outputDirFor(templateId);
  if (!existsSync(dir)) return 1;
  const re = new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}_v(\\d+)_`);
  const seen = new Set<number>();
  for (const f of readdirSync(dir)) {
    const m = f.match(re);
    if (m) seen.add(Number(m[1]));
  }
  return seen.size ? Math.max(...seen) + 1 : 1;
};

/** `<base>_v03_2026-11-13_18-46` (no extension). Creates the output folder. */
export const outputName = (templateId: string, base = templateId, when = new Date()): string => {
  mkdirSync(outputDirFor(templateId), { recursive: true });
  return `${base}_v${p2(nextVersion(templateId, base))}_${stamp(when)}`;
};
