import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { config } from "./config";
import { miscDirFor, templateOfReel } from "./outputs";
import type { ReelProps, ReelScript, TemplateMeta } from "../src/shared/types";

export type ReelStatus =
  | "queued"
  | "generating"
  | "qa_failed"
  | "awaiting_approval"
  | "approved"
  | "rejected"
  | "published"
  | "publish_failed"
  | "error";

export interface QaResult {
  name: string;
  passed: boolean;
  detail: string;
  skipped?: boolean;
}

export interface ReelState {
  id: string;
  status: ReelStatus;
  createdAt: string;
  updatedAt: string;
  timeline: Record<string, string>;
  template: TemplateMeta;
  selectedHook: number;
  consentIds: string[];
  musicLicenceId?: string;
  script?: ReelScript;
  props?: ReelProps;
  files: { video?: string; poster?: string; manifest?: string };
  qa?: { passed: boolean; results: QaResult[] };
  approval?: {
    decidedBy?: string;
    decidedAt?: string;
    decision?: "approved" | "rejected";
    reason?: string;
    caption?: string;
  };
  publish?: { mediaId?: string; permalink?: string; publishedAt?: string; dryRun: boolean };
  insights?: Record<string, number>;
  insightsPulledAt?: string;
  error?: string;
}

/** Working folder of one reel: references/<templateId>/misc/<reelId>/ (state, audio, showcase, render, QA frames). */
export const reelDir = (id: string) => path.join(miscDirFor(templateOfReel(id)), id);
const statePath = (id: string) => path.join(reelDir(id), "state.json");

/** Random suffix: video files are served publicly (Instagram must fetch them), so ids must not be guessable. */
export const newReelId = (t: TemplateMeta) =>
  `${t.templateId}-${Date.now().toString(36)}-${randomBytes(6).toString("hex")}`.replace(
    /[^a-zA-Z0-9_-]/g,
    "",
  );

/** Inverse of fileUrl for URLs on this server. */
export const urlToPath = (url: string): string => {
  const rel = decodeURIComponent(new URL(url).pathname.replace(/^\/files\//, ""));
  // output/ and references/ live next to data/, not inside it.
  return /^(output|references)\//.test(rel) ? path.join(config.root, rel) : path.join(config.dataDir, rel);
};

export const createState = (id: string, template: TemplateMeta): ReelState => {
  mkdirSync(reelDir(id), { recursive: true });
  const now = new Date().toISOString();
  const s: ReelState = {
    id,
    status: "queued",
    createdAt: now,
    updatedAt: now,
    timeline: { triggered: now },
    template,
    selectedHook: 0,
    consentIds: [],
    files: {},
  };
  writeFileSync(statePath(id), JSON.stringify(s, null, 2));
  return s;
};

export const loadState = (id: string): ReelState => {
  if (!existsSync(statePath(id))) throw new Error(`unknown reel ${id}`);
  return JSON.parse(readFileSync(statePath(id), "utf8"));
};

export const saveState = (id: string, patch: Partial<ReelState>): ReelState => {
  const s = { ...loadState(id), ...patch, updatedAt: new Date().toISOString() };
  writeFileSync(statePath(id), JSON.stringify(s, null, 2));
  return s;
};

export const mark = (id: string, stage: string): void => {
  const s = loadState(id);
  saveState(id, { timeline: { ...s.timeline, [stage]: new Date().toISOString() } });
};

export const listStates = (): ReelState[] => {
  if (!existsSync(config.referencesDir)) return [];
  return readdirSync(config.referencesDir)
    .flatMap((t) => {
      const misc = miscDirFor(t);
      return existsSync(misc) ? readdirSync(misc) : [];
    })
    .filter((d) => existsSync(statePath(d)))
    .map(loadState);
};

const underRoot = (p: string) => [config.outputDir, config.referencesDir].some((d) => p.startsWith(d + path.sep));

/** URL under the pipeline file server for a path inside data/, output/ or references/ (the latter two are served as /files/output/... and /files/references/...). */
export const fileUrl = (absPath: string, base = `http://localhost:${config.port}`): string =>
  `${base}/files/${path
    .relative(underRoot(absPath) ? config.root : config.dataDir, absPath)
    .split(path.sep)
    .map(encodeURIComponent)
    .join("/")}`;
