/**
 * Children's Day main ad, v2 (26.875 s, 1080x1920 @ 30 fps), narrated (see LINES in ./script.ts).
 *
 *   0.0   Hook     schoolgirl daydreams, thought bubble draws in, camera dives into the bubble
 *   3.75  Careers  Teacher / Pilot / Doctor / Designer / Champion, 1.25 s each
 *  10.0   Demo     real app screen recording: template -> photo -> generating, then the result (the highlight)
 *  17.5   Payoff   family celebration: "Celebrate Their Dreams."
 *  20.0   Salute   full-frame salute clip, no copy
 *  22.5   End      logo, Try Now, store badges, www.pickleit.ai ("Create their dreams with Pickle" is voice-only)
 *
 * Two languages from one edit: <ChildrensDay lang="en" /> and lang="hi" (Hindi copy, Devanagari type,
 * Hindi narration from ./hindi/script.ts, end card held 1.875 s longer for the longer Hindi lines).
 *
 * Timing lives in ./script.ts; the score (public/childrens-day/v2) is written to the same cue sheet.
 * v1 is kept in references/childrens-day/misc/backup-childrens-day-v1/.
 */
import React from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { loadFont } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadMukta } from "@remotion/google-fonts/Mukta";
import { CAREERS, CAREER_SEC, DEMO, LINES, REC, T, T_HI, type Timeline } from "./script";
import { DEMO_HI, LINES as LINES_HI, REC_HI } from "./hindi/script";
import { placeLines, type VoData } from "./kit";
import voData from "../../public/childrens-day/vo/lines.json";
/** Hindi narration: ElevenLabs "Kanika – Warm, Pleasant & Engaging", split per line from one take. */
import voDataHi from "../../public/childrens-day/vo/hindi-eleven/lines.json";

const { fontFamily } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["latin"] });
const { fontFamily: mukta } = loadMukta("normal", { weights: ["500", "600", "700", "800"], subsets: ["devanagari", "latin"] });
const FONT = `${fontFamily}, 'Helvetica Neue', Arial, sans-serif`;
/** Hindi: Latin (e.g. "Pickle") stays in the brand sans, Devanagari falls through to Mukta. */
const FONT_HI = `${fontFamily}, ${mukta}, 'Helvetica Neue', Arial, sans-serif`;

export type Lang = "en" | "hi";
const LangCtx = React.createContext<Lang>("en");
const useLang = () => React.useContext(LangCtx);
/** Timeline per language: the Hindi cut gives its longer lines more room after the demo. */
const TL: Record<Lang, Timeline> = { en: T, hi: T_HI };
const useT = () => TL[useLang()];
export const totalSec = (lang: Lang) => TL[lang].end.end;

/* ---------- design tokens ---------- */

const INK = "#17161F";
const CREAM = "#FFF8EF";
const WARM = "#FFE9CC";
const ACCENT = "#FFC247"; // emphasis on photos / dark backgrounds
const BRAND = "#FF161F"; // Pickle red (from the logo), emphasis on light backgrounds
const TYPE_EN = {
  font: FONT,
  hero: { fontFamily: FONT, fontSize: 92, fontWeight: 800, lineHeight: 1.06, letterSpacing: "-0.025em" },
  role: { fontFamily: FONT, fontSize: 120, fontWeight: 800, lineHeight: 1.0, letterSpacing: "-0.03em" },
  title: { fontFamily: FONT, fontSize: 78, fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.025em" },
  step: { fontFamily: FONT, fontSize: 38, fontWeight: 700, lineHeight: 1.2, letterSpacing: "-0.01em" },
  track: "0.2em",
};
/** Devanagari needs taller lines (matras above and below) and no negative tracking (keeps the headline bar joined). */
const TYPE_HI: typeof TYPE_EN = {
  font: FONT_HI,
  hero: { fontFamily: FONT_HI, fontSize: 90, fontWeight: 800, lineHeight: 1.3, letterSpacing: "0" },
  role: { fontFamily: FONT_HI, fontSize: 116, fontWeight: 800, lineHeight: 1.25, letterSpacing: "0" },
  title: { fontFamily: FONT_HI, fontSize: 78, fontWeight: 800, lineHeight: 1.3, letterSpacing: "0" },
  step: { fontFamily: FONT_HI, fontSize: 40, fontWeight: 700, lineHeight: 1.3, letterSpacing: "0" },
  track: "0.04em",
};
const useTy = () => (useLang() === "hi" ? TYPE_HI : TYPE_EN);
/** Instagram Reels safe area: keep copy inside x 72..1008, y 220..1540. */
const SAFE = { left: 80, top: 250, bottom: 1540 };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const f = (sec: number) => Math.round(sec * 30);
const asset = (name: string) => staticFile(`childrens-day/${name}`);
const SHADOW = "0 2px 24px rgba(0,0,0,0.35)";

/** Critically damped spring 0 -> 1 (no overshoot), `dur` frames long. */
const useEase = (delay: number, dur: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 200 }, durationInFrames: dur });
};

/* ---------- type ---------- */

/** A line that rises out of a mask: the one text entrance used across the ad. */
const LineUp: React.FC<{ children: React.ReactNode; delay?: number; dur?: number; out?: number; style?: React.CSSProperties }> = ({ children, delay = 0, dur = 20, out, style }) => {
  const frame = useCurrentFrame();
  const p = useEase(delay, dur);
  const o = out === undefined ? 1 : interpolate(frame, [out, out + 12], [1, 0], clamp);
  return (
    <div style={{ overflow: "hidden", paddingTop: "0.15em", marginTop: "-0.15em", paddingBottom: "0.15em", marginBottom: "-0.15em", ...style }}>
      <div style={{ translate: `0px ${(1 - p) * 105}%`, opacity: Math.min(1, p * 2.5) * o }}>{children}</div>
    </div>
  );
};

const Em: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = ACCENT }) => <span style={{ color }}>{children}</span>;

/* ---------- copy ---------- */

const COPY = {
  en: {
    hook: [<>Every child has</>, <>a <Em>big dream.</Em></>],
    roles: ["Teacher", "Pilot", "Doctor", "Designer", "Champion"],
    demo: [<>One Photo.</>, <Em color={BRAND}>Every Dream.</Em>],
    steps: ["Choose a template", "Add a photo", "Get their creation"],
    payoff: [<>Celebrate</>, <>Their <Em>Dreams.</Em></>],
    cta: "Try Now",
    available: "Available on",
  },
  hi: {
    hook: [<>हर बच्चे का</>, <>एक <Em>बड़ा सपना</Em> होता है।</>],
    roles: ["शिक्षिका", "पायलट", "डॉक्टर", "डिज़ाइनर", "चैंपियन"],
    demo: [<>एक फ़ोटो।</>, <Em color={BRAND}>हर सपना।</Em>],
    steps: ["टेम्पलेट चुनें", "फ़ोटो जोड़ें", "उनका सपना देखें"],
    payoff: [<>सपनों का</>, <><Em>जश्न</Em> मनाइए।</>],
    cta: "अभी आज़माएं",
    available: "उपलब्ध है",
  },
};
const useCopy = () => COPY[useLang()];

/* ---------- picture ---------- */

/** Full-bleed still with a gentle, face-safe drift (max 6 % zoom). */
const Still: React.FC<{ src: string; dur: number; dir?: number; focusY?: number }> = ({ src, dur, dir = 1, focusY = 40 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, dur], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `50% ${focusY}%`, scale: 1.02 + 0.045 * p, translate: `${dir * (p - 0.5) * 18}px 0px` }} />
    </AbsoluteFill>
  );
};

const Scrim: React.FC<{ top?: number; bottom?: number }> = ({ top = 0, bottom = 0.6 }) => (
  <>
    {top > 0 && <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(8,8,20,${top}) 0%, rgba(8,8,20,0) 32%)` }} />}
    {bottom > 0 && <AbsoluteFill style={{ background: `linear-gradient(0deg, rgba(8,8,20,${bottom}) 0%, rgba(8,8,20,${bottom * 0.5}) 22%, rgba(8,8,20,0) 46%)` }} />}
  </>
);

/* ---------- transitions ---------- */

type Kind = "bubble" | "push-left" | "wipe-up" | "wipe-diag" | "push-up" | "wipe-right" | "fade" | "none";

/** Incoming layer style for transition progress p (0 -> 1). */
const enter = (k: Kind, p: number): React.CSSProperties => {
  const edge = (deg: number) => {
    const x = -25 + p * 125;
    const m = `linear-gradient(${deg}deg, #000 ${x}%, transparent ${x + 25}%)`;
    return { maskImage: m, WebkitMaskImage: m };
  };
  switch (k) {
    case "bubble":
      return { clipPath: `circle(${Math.max(0, p) * 135}% at 72% 13%)`, scale: 1.12 - 0.12 * p };
    case "push-left":
      return { translate: `${(1 - p) * 100}% 0px`, boxShadow: "-40px 0 80px rgba(0,0,0,0.35)" };
    case "push-up":
      return { translate: `0px ${(1 - p) * 100}%`, boxShadow: "0 -40px 80px rgba(0,0,0,0.3)" };
    case "wipe-up":
      return { ...edge(0), translate: `0px ${(1 - p) * 60}px` };
    case "wipe-diag":
      return { ...edge(65), scale: 1.04 - 0.04 * p };
    case "wipe-right":
      return { ...edge(90) };
    case "fade":
      return { opacity: p, scale: 1.03 - 0.03 * p };
    default:
      return {};
  }
};

/** Outgoing layer style while the next layer (of kind k) comes in: a little parallax, never a hard stop. */
const exit = (k: Kind, q: number): React.CSSProperties => {
  switch (k) {
    case "push-left":
      return { translate: `${-q * 28}% 0px`, filter: `brightness(${1 - 0.25 * q})` };
    case "push-up":
      return { translate: `0px ${-q * 22}%`, filter: `brightness(${1 - 0.25 * q})` };
    case "wipe-up":
    case "wipe-diag":
    case "wipe-right":
      return { scale: 1 + 0.03 * q };
    default:
      return {};
  }
};

/**
 * One layer of the edit: enters with `kind` over `inDur` frames (starting at frame 0 of its
 * Sequence) and, if `next` is set, drifts out while the next layer enters at `outAt`.
 */
const Layer: React.FC<{ kind: Kind; inDur: number; next?: Kind; outAt?: number; outDur?: number; children: React.ReactNode }> = ({ kind, inDur, next, outAt = 1e9, outDur = 8, children }) => {
  const frame = useCurrentFrame();
  const p = useEase(0, inDur);
  const q = next ? interpolate(frame, [outAt, outAt + outDur], [0, 1], { ...clamp, easing: inOut }) : 0;
  return <AbsoluteFill style={{ overflow: "hidden", ...enter(kind, kind === "bubble" ? interpolate(frame, [0, inDur], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) }) : p), ...(next ? exit(next, q) : {}) }}>{children}</AbsoluteFill>;
};

/* ---------- 1. hook ---------- */

const HOOK_DIVE = 18; // frames: camera pushes into the bubble while the first career opens out of it

const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const dur = f(T.hook.end);
  const dive = interpolate(frame, [dur - HOOK_DIVE, dur], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const ty = useTy();
  const copy = useCopy();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ scale: 1 + 0.035 * (frame / dur) + 0.6 * dive, transformOrigin: "72% 13%" }}>
        <OffthreadVideo src={asset("dreamer.mp4")} trimBefore={f(3.2)} playbackRate={1.2} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </AbsoluteFill>
      <Scrim bottom={0.7} />
      <div style={{ position: "absolute", left: SAFE.left, top: 1190, width: 920, ...ty.hero, color: "#fff", textShadow: SHADOW }}>
        <LineUp delay={14} out={dur - 30}>{copy.hook[0]}</LineUp>
        <LineUp delay={24} out={dur - 30}>
          {copy.hook[1]}
        </LineUp>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- 2. careers ---------- */

const CAREER_IN: Kind[] = ["bubble", "push-left", "wipe-up", "wipe-diag", "push-up"];
const TR = 12; // transition length between careers, frames

const CareerShot: React.FC<{ i: number; inDur: number; life: number }> = ({ i, inDur, life }) => {
  const c = CAREERS[i];
  const bar = useEase(inDur, 18);
  const ty = useTy();
  const copy = useCopy();
  return (
    <AbsoluteFill>
      <Still src={asset(c.src)} dur={life} dir={i % 2 ? -1 : 1} focusY={c.focusY} />
      <Scrim bottom={0.62} />
      <div style={{ position: "absolute", left: SAFE.left, top: 1290, color: "#fff", textShadow: SHADOW }}>
        <div style={{ width: 64, height: 6, borderRadius: 3, background: ACCENT, marginBottom: 22, scale: `${bar} 1`, transformOrigin: "0% 50%" }} />
        <LineUp delay={inDur} dur={18} style={{ ...ty.role }}>
          {copy.roles[i]}
        </LineUp>
      </div>
    </AbsoluteFill>
  );
};

/** Montage shots, each a Layer; the timeline positions come from the parent. */
const careerSlots = () =>
  CAREERS.map((_, i) => {
    const cut = f(T.montage.start + i * CAREER_SEC);
    const inDur = i === 0 ? HOOK_DIVE : TR;
    const from = cut - inDur;
    const nextCut = f(T.montage.start + (i + 1) * CAREER_SEC);
    const nextIn = i < CAREERS.length - 1 ? TR : TR + 2;
    const outAt = nextCut - nextIn - from;
    return { i, from, inDur, outAt, outDur: nextIn, dur: outAt + nextIn + 2 };
  });

/* ---------- 3. product demo ---------- */

const PRE = 14; // demo panel slides up over the last career during the 14 frames before the demo starts
const PY = 470;
const RESULT = { x: 240, y: 448, w: 600, h: 1066 };

type Seg = { readonly from: number; readonly to: number; readonly frames: number };
type Flow = {
  src: string;
  segs: readonly Seg[];
  /** screen width on canvas; height follows the recording's aspect ratio */
  sw: number;
  ratio: number;
  demo: { tap: number; pick: number; uploaded: number; create: number; generating: number; reveal: number };
  /** tap points (template, photo, create) and the blurred "generating" preview, as fractions of the recorded screen */
  taps: { x: number; y: number }[];
  gen: { x: number; y: number; w: number; h: number };
};
/** Real app screen recordings, one per language. */
const FLOW: Record<Lang, Flow> = {
  en: { src: "v2/app-flow.mp4", segs: REC, sw: 470, ratio: 2282 / 1124, demo: DEMO, taps: [{ x: 0.75, y: 0.35 }, { x: 0.1, y: 0.59 }, { x: 0.5, y: 0.9 }], gen: { x: 0.33, y: 0.31, w: 0.37, h: 0.29 } },
  hi: { src: "v2/app-flow-hi.mp4", segs: REC_HI, sw: 450, ratio: 2320 / 1126, demo: DEMO_HI, taps: [{ x: 0.25, y: 0.32 }, { x: 0.12, y: 0.61 }, { x: 0.5, y: 0.895 }], gen: { x: 0.33, y: 0.317, w: 0.34, h: 0.24 } },
};
const useFlow = () => {
  const flow = FLOW[useLang()];
  const sw = flow.sw;
  const sh = Math.round(sw * flow.ratio);
  return { ...flow, sw, sh, px: (1080 - sw) / 2 };
};

const Phone: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => {
  const { px, sw, sh } = useFlow();
  return (
    <div style={{ position: "absolute", left: px - 12, top: PY - 12, width: sw + 24, height: sh + 24, borderRadius: 62, background: "#0E0E13", padding: 12, boxShadow: "0 60px 120px rgba(90,50,0,0.28), 0 10px 30px rgba(0,0,0,0.18)", ...style }}>
      <div style={{ position: "relative", width: sw, height: sh, borderRadius: 50, overflow: "hidden", background: "#fff" }}>{children}</div>
    </div>
  );
};

/**
 * The real app recording, cut to its key moments (segments in ./script.ts REC). The first segment
 * starts `lead` frames early so the screen is live while the phone slides in; the last one runs on
 * under the reveal.
 */
const AppFlow: React.FC<{ total: number; lead: number }> = ({ total, lead }) => {
  const { src, segs } = useFlow();
  let at = lead;
  return (
    <>
      {segs.map((r, i) => {
        const rate = (r.to - r.from) / (r.frames / 30);
        const first = i === 0;
        const last = i === segs.length - 1;
        const from = first ? 0 : at;
        at += r.frames;
        const start = first ? Math.max(0, r.from - (lead / 30) * rate) : r.from;
        return (
          <Sequence key={i} from={from} durationInFrames={last ? total + lead - from : at - from} layout="none">
            <OffthreadVideo src={asset(src)} trimBefore={f(start)} playbackRate={rate} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          </Sequence>
        );
      })}
    </>
  );
};

const Step: React.FC<{ n: number; text: string; from: number; to: number; d: number }> = ({ n, text, from, to, d }) => {
  const ty = useTy();
  const { sh } = useFlow();
  if (d < from - 1 || d > to + 10) return null;
  const pin = interpolate(d, [from, from + 10], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const pout = interpolate(d, [to, to + 8], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  return (
    <div style={{ position: "absolute", left: 0, top: PY + sh + 40, width: 1080, display: "flex", justifyContent: "center", opacity: pin * (1 - pout), translate: `0px ${(1 - pin) * 18 - pout * 12}px` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, ...ty.step, color: INK }}>
        <span style={{ width: 46, height: 46, borderRadius: 23, background: BRAND, color: "#fff", fontFamily: FONT, fontSize: 24, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>{n}</span>
        {text}
      </div>
    </div>
  );
};

/** A finger-tap marker: a soft ring that presses in at `at`. */
const Tap: React.FC<{ x: number; y: number; at: number; d: number }> = ({ x, y, at, d }) => {
  const o = interpolate(d, [at - 10, at - 4, at + 6, at + 12], [0, 1, 1, 0], clamp);
  if (o <= 0) return null;
  const press = interpolate(d, [at - 4, at, at + 6], [1.15, 0.85, 1], clamp);
  const ring = interpolate(d, [at, at + 12], [0, 1], clamp);
  return (
    <>
      <div style={{ position: "absolute", left: x - 34, top: y - 34, width: 68, height: 68, borderRadius: 34, background: "rgba(255,255,255,0.5)", border: "3px solid rgba(255,255,255,0.95)", boxShadow: "0 6px 24px rgba(0,0,0,0.3)", opacity: o, scale: press }} />
      <div style={{ position: "absolute", left: x - 34, top: y - 34, width: 68, height: 68, borderRadius: 34, border: "3px solid #fff", opacity: (1 - ring) * o * (d >= at ? 1 : 0), scale: 1 + ring * 0.9 }} />
    </>
  );
};

const Demo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const d = frame - PRE; // frames since the demo start
  const { px: PX, sw: SW, sh: SH, demo: DM, taps, gen: GEN } = useFlow();
  const TT = useT();
  const total = f(TT.demo.end - TT.demo.start) + 2;
  const panel = useEase(0, PRE + 2);
  const phoneIn = spring({ frame: d + 2, fps, config: { damping: 200 }, durationInFrames: 16 });
  const reveal = spring({ frame: d - DM.reveal, fps, config: { damping: 200 }, durationInFrames: 24 });
  const sheen = interpolate(d, [DM.reveal + 12, DM.reveal + 36], [-0.4, 1.4], clamp);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  // the blurred "generating" preview on the phone grows into the finished result
  const g = { x: PX + GEN.x * SW, y: PY + GEN.y * SH, w: GEN.w * SW, h: GEN.h * SH };
  const R = { x: lerp(g.x, RESULT.x, reveal), y: lerp(g.y, RESULT.y, reveal), w: lerp(g.w, RESULT.w, reveal), h: lerp(g.h, RESULT.h, reveal) };
  const ty = useTy();
  const copy = useCopy();
  return (
    <AbsoluteFill style={{ translate: `0px ${(1 - panel) * 100}%`, background: `radial-gradient(ellipse 85% 60% at 50% 48%, #fff 0%, ${CREAM} 55%, ${WARM} 100%)`, boxShadow: "0 -40px 80px rgba(0,0,0,0.3)" }}>
      <div style={{ position: "absolute", left: 0, top: SAFE.top - 20, width: 1080, textAlign: "center", ...ty.title, color: INK }}>
        <LineUp delay={PRE + 4}>{copy.demo[0]}</LineUp>
        <LineUp delay={PRE + 12}>{copy.demo[1]}</LineUp>
      </div>

      <Phone style={{ translate: `0px ${(1 - phoneIn) * 220}px`, opacity: Math.min(1, phoneIn * 2), scale: 1 - 0.06 * reveal, filter: `brightness(${1 - 0.35 * reveal})` }}>
        <AppFlow total={total} lead={PRE} />
      </Phone>

      {taps.map((t, i) => (
        <Tap key={i} x={PX + t.x * SW} y={PY + t.y * SH} at={[DM.tap, DM.pick, DM.create][i]} d={d} />
      ))}

      <Step n={1} text={copy.steps[0]} from={4} to={DM.tap + 4} d={d} />
      <Step n={2} text={copy.steps[1]} from={DM.tap + 12} to={DM.create - 2} d={d} />
      <Step n={3} text={copy.steps[2]} from={DM.create + 4} to={DM.reveal - 4} d={d} />

      {/* generated result: grows out of the "generating" preview into the hero of the frame */}
      {reveal > 0 && (
        <>
          <div style={{ position: "absolute", left: RESULT.x - 120, top: RESULT.y - 80, width: RESULT.w + 240, height: RESULT.h + 160, borderRadius: 200, background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${ACCENT}88 0%, transparent 70%)`, opacity: reveal, filter: "blur(30px)" }} />
          <div style={{ position: "absolute", left: R.x, top: R.y, width: R.w, height: R.h, borderRadius: lerp(16, 40, reveal), overflow: "hidden", boxShadow: `0 50px 120px rgba(90,50,0,${0.35 * reveal})`, border: `${6 * reveal}px solid #fff`, opacity: Math.min(1, reveal * 3) }}>
            <Img src={asset("v2/teacher-result.png")} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 30%", scale: 1 + 0.035 * interpolate(d, [DM.reveal, total], [0, 1], clamp) }} />
            <AbsoluteFill style={{ background: `linear-gradient(110deg, transparent ${sheen * 100 - 18}%, rgba(255,255,255,0.35) ${sheen * 100}%, transparent ${sheen * 100 + 18}%)` }} />
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};

/* ---------- 4. payoff ---------- */

const PAY_PRE = 14;

const Payoff: React.FC = () => {
  const frame = useCurrentFrame();
  const TT = useT();
  const salute = f(TT.saluteAt - TT.payoff.start) + PAY_PRE - 16; // salute dissolves in over 16 frames
  const sp = interpolate(frame, [salute, salute + 16], [0, 1], { ...clamp, easing: inOut });
  const total = f(TT.payoff.end - TT.payoff.start) + PAY_PRE;
  const ty = useTy();
  const copy = useCopy();
  return (
    <Layer kind="wipe-right" inDur={PAY_PRE}>
      <Still src={asset("family.png")} dur={salute + 16} dir={-1} focusY={30} />
      <Scrim top={0.62} bottom={0} />
      <div style={{ position: "absolute", left: SAFE.left, top: SAFE.top, width: 920, ...ty.hero, color: "#fff", textShadow: SHADOW }}>
        <LineUp delay={PAY_PRE + 4} out={salute}>
          {copy.payoff[0]}
        </LineUp>
        <LineUp delay={PAY_PRE + 12} out={salute}>
          {copy.payoff[1]}
        </LineUp>
      </div>
      {sp > 0 && (
        <AbsoluteFill style={{ opacity: sp, overflow: "hidden" }}>
          {/* full frame: the clip's own studio backdrop, nothing added around it */}
          <AbsoluteFill style={{ scale: 1.0 + 0.03 * interpolate(frame, [salute, total], [0, 1], clamp) }}>
            <OffthreadVideo src={asset("salute.mp4")} trimBefore={f(2.6)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </AbsoluteFill>
        </AbsoluteFill>
      )}
    </Layer>
  );
};

/* ---------- 5. end card ---------- */

const END_PRE = 14;

const BADGE_H = 84;

const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const d = frame - END_PRE;
  const logo = useEase(END_PRE - 4, 22);
  const btn = useEase(END_PRE + 12, 18);
  const stores = useEase(END_PRE + 24, 18);
  const pulse = interpolate(d, [72, 82, 92], [1, 1.04, 1], clamp);
  const ty = useTy();
  const copy = useCopy();
  return (
    <Layer kind="wipe-up" inDur={END_PRE + 1}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 90% 55% at 50% 45%, #fff 0%, ${CREAM} 60%, ${WARM} 100%)` }}>
        <Img src={asset("app-logo-trim.png")} style={{ position: "absolute", top: 640, left: (1080 - 600) / 2, width: 600, height: 160, objectFit: "contain", mixBlendMode: "multiply", opacity: logo, translate: `0px ${(1 - logo) * 24}px`, scale: 0.97 + 0.03 * logo }} />
        <div style={{ position: "absolute", top: 900, left: 0, width: 1080, display: "flex", justifyContent: "center", opacity: btn, translate: `0px ${(1 - btn) * 20}px` }}>
          <div style={{ padding: "26px 88px", borderRadius: 999, background: BRAND, color: "#fff", fontFamily: ty.font, fontWeight: 700, fontSize: 46, boxShadow: `0 20px 50px ${BRAND}55`, scale: pulse }}>{copy.cta}</div>
        </div>
        <div style={{ position: "absolute", top: 1110, left: 0, width: 1080, display: "flex", flexDirection: "column", alignItems: "center", gap: 22, opacity: stores, translate: `0px ${(1 - stores) * 18}px` }}>
          <div style={{ fontFamily: ty.font, fontWeight: 600, fontSize: 26, letterSpacing: ty.track, textTransform: "uppercase", color: "rgba(23,22,31,0.55)" }}>{copy.available}</div>
          <div style={{ display: "flex", gap: 22, alignItems: "center" }}>
            <Img src={asset("v2/badge-app-store.svg")} style={{ height: BADGE_H, width: BADGE_H * (119.66407 / 40), display: "block" }} />
            <Img src={asset("v2/badge-google-play.png")} style={{ height: BADGE_H, width: BADGE_H * (564 / 168), display: "block" }} />
          </div>
          <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 30, letterSpacing: "0.02em", color: "rgba(23,22,31,0.7)" }}>www.pickleit.ai</div>
        </div>
      </AbsoluteFill>
    </Layer>
  );
};

/* ---------- sound ---------- */

type Cue = { file: string; at: number; volume: number; dur?: number };
const sfx = (name: string) => `v2/sfx/${name}.wav`;
const demoT = (fr: number) => T.demo.start + fr / 30;

const cuesFor = (lang: Lang): Cue[] => {
  const DM = FLOW[lang].demo;
  return [
    { file: sfx("shimmer"), at: 0.3, volume: 0.32 }, // thought bubble starts drawing
    ...CAREERS.map((_, i) => ({ file: sfx(`pop-${i + 1}`), at: T.montage.start + i * CAREER_SEC + 0.03, volume: 0.2 })), // title reveal
    { file: sfx("tap"), at: demoT(DM.tap), volume: 0.75 }, // template tapped
    { file: sfx("tap"), at: demoT(DM.pick), volume: 0.55 }, // photo picked
    { file: sfx("digital"), at: demoT(DM.uploaded), volume: 0.4 }, // upload success
    { file: sfx("tap"), at: demoT(DM.create), volume: 0.65 }, // create
    { file: sfx("reveal"), at: demoT(DM.reveal) - 0.5, volume: 0.5, dur: 2.6 }, // 0.5 s pre-swell in the file
    { file: sfx("logo"), at: TL[lang].end.start, volume: 0.45, dur: 2.6 },
  ];
};

const VO = {
  // music: bed level and how far it dips (0..1) while a line is spoken
  en: { lines: placeLines(LINES, voData as VoData), dir: "vo", ext: "mp3", score: "v2/score.wav", music: 0.82, duck: 0.5 },
  // Hindi: bed ~5 dB lower and ~10 dB dip under the voice so the narration stays clearly on top
  hi: { lines: placeLines(LINES_HI, voDataHi as VoData), dir: "vo/hindi-eleven", ext: "wav", score: "v2/score-hi.wav", music: 0.46, duck: 0.68 },
};

const Soundtrack: React.FC = () => {
  const { fps } = useVideoConfig();
  const lang = useLang();
  const end = totalSec(lang);
  const { lines: VO_LINES, dir, ext, score, music, duck: dip } = VO[lang];
  return (
    <>
      <Audio
        src={asset(score)}
        volume={(fr) => {
          const t = fr / fps;
          const fade = interpolate(t, [0, 0.15, end - 0.5, end], [0, 1, 1, 0], clamp);
          // make room (about -2.5 dB) for the reveal and logo accents
          const duck = (at: number) => interpolate(t, [at - 0.1, at, at + 0.6, at + 1.1], [0, 1, 1, 0], clamp);
          // narration: music ducks about 6 dB while a line is spoken, with smooth ramps
          const talking = Math.max(0, ...VO_LINES.map((l) => Math.min(interpolate(t, [l.start - 0.15, l.start + 0.05], [0, 1], clamp), interpolate(t, [l.end - 0.1, l.end + 0.35], [1, 0], clamp))));
          return music * fade * (1 - 0.25 * Math.max(duck(demoT(FLOW[lang].demo.reveal)), duck(TL[lang].end.start))) * (1 - dip * talking);
        }}
      />
      {VO_LINES.map((l) => (
        <Sequence key={l.id} name={`VO ${l.id}: ${l.text}`} from={f(l.start)} durationInFrames={Math.ceil((l.end - l.start) * fps) + 4}>
          <Audio src={asset(`${dir}/${l.id}.${ext}`)} volume={1} />
        </Sequence>
      ))}
      {cuesFor(lang).map((c, i) => (
        <Sequence key={i} name={`sfx ${c.file.split("/").pop()}`} from={f(c.at)} durationInFrames={f(c.dur ?? 1.4)}>
          <Audio src={asset(c.file)} volume={c.volume} />
        </Sequence>
      ))}
    </>
  );
};

/* ---------- composition ---------- */

export const ChildrensDay: React.FC<{ lang?: Lang }> = ({ lang = "en" }) => (
  <LangCtx.Provider value={lang}>
    <Edit />
  </LangCtx.Provider>
);

const Edit: React.FC = () => {
  const lang = useLang();
  const T = TL[lang];
  const slots = careerSlots();
  const demoFrom = f(T.demo.start) - PRE;
  const payFrom = f(T.payoff.start) - PAY_PRE;
  const endFrom = f(T.end.start) - END_PRE;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence name="Hook" durationInFrames={f(T.hook.end)}>
        <Hook />
      </Sequence>
      {slots.map((s) => (
        <Sequence key={s.i} name={CAREERS[s.i].role} from={s.from} durationInFrames={s.dur}>
          <Layer kind={CAREER_IN[s.i]} inDur={s.inDur} next={s.i < CAREERS.length - 1 ? CAREER_IN[s.i + 1] : "push-up"} outAt={s.outAt} outDur={s.outDur}>
            <CareerShot i={s.i} inDur={s.inDur} life={s.dur} />
          </Layer>
        </Sequence>
      ))}
      <Sequence name="Demo" from={demoFrom} durationInFrames={f(T.demo.end) - demoFrom + 2}>
        <Demo />
      </Sequence>
      <Sequence name="Payoff" from={payFrom} durationInFrames={f(T.payoff.end) - payFrom + 2}>
        <Payoff />
      </Sequence>
      <Sequence name="End card" from={endFrom} durationInFrames={f(totalSec(lang)) - endFrom}>
        <EndCard />
      </Sequence>
      <Soundtrack />
    </AbsoluteFill>
  );
};
