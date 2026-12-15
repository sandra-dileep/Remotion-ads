import {
  CAPTION_BOX,
  CTA_BOX,
  DISCLOSURE_BOX,
  SCENE_TIMING,
  TITLE_BOX,
  placeVoiceovers,
  type TextBlockManifest,
} from "./layout";
import type { ReelProps, SceneId } from "./types";

/** Every piece of on-screen text with its box and time window. Used by the QA safe-zone check. */
export const buildTextManifest = (props: ReelProps): TextBlockManifest[] => {
  const out: TextBlockManifest[] = [];
  for (const s of props.script) {
    const t = SCENE_TIMING[s.id as SceneId];
    out.push({
      scene: s.id,
      kind: s.id === "S5" ? "cta" : "title",
      text: s.on_screen_text,
      box: s.id === "S5" ? CTA_BOX : TITLE_BOX,
      startSec: t.start,
      endSec: t.end,
    });
  }
  for (const v of placeVoiceovers(props.voiceovers)) {
    if (v.id === "S5") continue;
    out.push({
      scene: v.id,
      kind: "caption",
      text: v.absWords.map((w) => w.word).join(" "),
      box: CAPTION_BOX,
      startSec: v.startSec,
      endSec: v.endSec,
    });
  }
  if (props.disclosure.trim()) {
  out.push({
      scene: "S5",
      kind: "disclosure",
      text: props.disclosure,
      box: DISCLOSURE_BOX,
      startSec: SCENE_TIMING.S5.start,
      endSec: SCENE_TIMING.S5.end,
    });
  }
  return out;
};
