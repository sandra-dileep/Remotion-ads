import React from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { DISCLOSURE_BOX, SCENE_TIMING, TITLE_BOX, beatCuts } from "../shared/layout";
import { CtaBlock, Disclosure, FONT, INK, TextBlock, clamp, ease } from "./common";

/** Light tint of the accent colour: white areas of a figure photo (multiply blend) take this colour. */
export const tint = (hex: string, amount = 0.86): string => {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  return `rgb(${mix((n >> 16) & 255)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`;
};

/** Soft studio backdrop: bright centre fading to the tint. White figure photos multiply into it. */
export const studioBg = (accent: string, amount = 0.88): string =>
  `radial-gradient(ellipse 85% 60% at 50% 42%, #ffffff 0%, ${tint(accent, Math.min(0.97, amount + 0.06))} 48%, ${tint(accent, amount - 0.08)} 100%)`;

const CREAM = "radial-gradient(ellipse 85% 60% at 50% 42%, #fff 0%, #f3ede2 55%, #e4dccd 100%)";
const COOL = "radial-gradient(ellipse 85% 60% at 50% 42%, #fff 0%, #eceaf6 55%, #d9d6ec 100%)";
const backdrops = (accent: string) => [studioBg(accent, 0.88), CREAM, studioBg(accent, 0.76), COOL];

/** A figure photo shot on white: multiply turns the white into the backdrop colour. */
const Figure: React.FC<{ src: string; scale?: number }> = ({ src, scale = 1 }) => (
  <div style={{ position: "absolute", left: 40, top: 532, width: 1000, height: 930, display: "flex", alignItems: "center", justifyContent: "center" }}>
    <div style={{ position: "absolute", bottom: 6, width: 520, height: 60, borderRadius: "50%", background: "radial-gradient(ellipse at center, rgba(20,20,28,0.22) 0%, rgba(20,20,28,0) 70%)" }} />
    <Img src={src} style={{ width: "100%", height: "100%", objectFit: "contain", mixBlendMode: "multiply", scale }} />
  </div>
);

type Kind = "none" | "right" | "left" | "up" | "circle" | "zoom";

/** How a new look arrives over the previous one. p runs 0 -> 1. */
const arrive = (kind: Kind, p: number): React.CSSProperties => {
  switch (kind) {
    case "none":
      return {};
    case "right":
      return { translate: `${(1 - p) * 100}% 0%` };
    case "left":
      return { translate: `${-(1 - p) * 100}% 0%` };
    case "up":
      return { translate: `0% ${(1 - p) * 100}%` };
    case "circle":
      return { clipPath: `circle(${p * 150}% at 50% 62%)` };
    default:
      return { scale: 1.35 - 0.35 * p, opacity: Math.min(1, p * 2.2) };
  }
};

const LookLayer: React.FC<{ src: string; bg: string; kind: Kind; accent: string }> = ({ src, bg, kind, accent }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, 9], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={arrive(kind, p)}>
      <AbsoluteFill style={{ background: bg }} />
      <Figure src={src} scale={1.1 - 0.1 * interpolate(f, [0, 18], [0, 1], { ...clamp, easing: ease })} />
      <AbsoluteFill style={{ background: accent, opacity: interpolate(f, [0, 4], [0.3, 0], clamp) }} />
    </AbsoluteFill>
  );
};

const pick = <T,>(a: T[], i: number): T => a[((i % a.length) + a.length) % a.length];

const Chip: React.FC<{ text: string; style?: React.CSSProperties }> = ({ text, style }) => (
  <div
    style={{
      position: "absolute",
      padding: "8px 18px",
      borderRadius: 999,
      background: INK,
      color: "#fff",
      fontFamily: FONT,
      fontWeight: 700,
      fontSize: 22,
      letterSpacing: "0.16em",
      textTransform: "uppercase",
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {text}
  </div>
);

/** The user's own photo: small badge that says "this is the one photo going in". */
const PhotoBadge: React.FC<{ src: string; frame: number }> = ({ src, frame }) => {
  const p = interpolate(frame, [8, 22], [0, 1], { ...clamp, easing: Easing.bezier(0.34, 1.5, 0.64, 1) });
  return (
    <div style={{ position: "absolute", left: 72, top: 1120, width: 220, height: 260, scale: p, opacity: Math.min(1, p * 2), transformOrigin: "0% 100%" }}>
      <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 30, border: "7px solid #fff", boxShadow: "0 18px 44px rgba(20,20,28,0.3)" }} />
      <Chip text="Your photo" style={{ left: 18, bottom: -16, fontSize: 18, whiteSpace: "nowrap" }} />
    </div>
  );
};

/** Hook: one photo, four looks. Burgundy and navy twins of the same pose give an outfit-change match cut. */
export const LookHook: React.FC<{ poses: string[]; before?: string; text: string; accent: string }> = ({ poses, before, text, accent }) => {
  const frame = useCurrentFrame();
  const bgs = backdrops(accent);
  const looks = [
    { src: pick(poses, 0), kind: "none" as Kind, len: 23 },
    { src: pick(poses, 3), kind: "circle" as Kind, len: 23 },
    { src: pick(poses, 5), kind: "left" as Kind, len: 22 },
    { src: pick(poses, 2), kind: "up" as Kind, len: 22 },
  ];
  let t = 0;
  const starts = looks.map((l) => {
    const s = t;
    t += l.len;
    return s;
  });
  return (
    <AbsoluteFill style={{ background: bgs[0] }}>
      {looks.map((l, i) => (
        <Sequence key={i} name={`Look ${i + 1}`} from={starts[i]} durationInFrames={120}>
          <LookLayer src={l.src} bg={bgs[i % bgs.length]} kind={l.kind} accent={accent} />
        </Sequence>
      ))}
      <TextBlock box={TITLE_BOX} text={text} accent={accent} scene="S1" tone="light" />
      <div style={{ position: "absolute", left: 72, top: 568, display: "flex", gap: 10 }}>
        {looks.map((l, i) => (
          <div key={i} style={{ width: 96, height: 7, borderRadius: 4, background: "rgba(20,20,28,0.14)", overflow: "hidden" }}>
            <div style={{ width: `${interpolate(frame, [starts[i], starts[i] + l.len], [0, 100], clamp)}%`, height: "100%", background: accent }} />
          </div>
        ))}
      </div>
      {before && <PhotoBadge src={before} frame={frame} />}
    </AbsoluteFill>
  );
};

const STEPS = [
  { title: "Pick", sub: "Choose a template" },
  { title: "Upload", sub: "Add your photo" },
  { title: "Create", sub: "Tap once" },
];

/** Vertical step list beside the phone; the active step is filled with the accent colour. */
const StepList: React.FC<{ active: number; accent: string; template: string }> = ({ active, accent, template }) => (
  <div style={{ position: "absolute", left: 72, top: 640, width: 470, fontFamily: FONT }}>
    <div style={{ position: "absolute", left: 35, top: 40, width: 3, height: 300, background: "rgba(255,255,255,0.2)" }} />
    {STEPS.map((st, i) => {
      const on = i === active;
      const done = i < active;
      return (
        <div key={st.title} style={{ display: "flex", alignItems: "center", gap: 26, height: 150, opacity: on ? 1 : done ? 0.85 : 0.5 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              flex: "none",
              background: on ? accent : done ? "#fff" : "rgba(255,255,255,0.18)",
              color: done ? INK : "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: 34,
              boxShadow: on ? `0 12px 34px ${accent}88` : "none",
              scale: on ? 1.1 : 1,
            }}
          >
            {done ? "✓" : i + 1}
          </div>
          <div style={{ color: "#fff" }}>
            <div style={{ fontWeight: 800, fontSize: 52, letterSpacing: "-0.02em", lineHeight: 1.05 }}>{st.title}</div>
            <div style={{ fontWeight: 500, fontSize: 28, opacity: 0.78, marginTop: 4 }}>{i === 0 ? template : st.sub}</div>
          </div>
        </div>
      );
    })}
  </div>
);

/** The full app screen (uncropped) in a phone frame beside a step list. */
export const AppFlowScene: React.FC<{ src: string; segments: { startSec: number; rate: number; seconds: number }[]; template: string; text: string; accent: string }> = ({ src, segments, template, text, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const W = 400;
  const H = Math.round((W * 3840) / 1728);
  const enter = interpolate(frame, [0, 14], [0, 1], { ...clamp, easing: ease });
  // 0-3s: template intro (no step active); then Pick / Upload / Create follow the clip.
  const intro = Math.round(3 * fps);
  const step = frame < intro ? -1 : frame < 4.7 * fps ? 0 : frame < 6.3 * fps ? 1 : 2;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, #15151e 10%, ${accent} 130%)` }}>
      <StepList active={step} accent={accent} template={template} />
      <div
        style={{
          position: "absolute",
          left: 1080 - 72 - (W + 16),
          top: 548,
          width: W + 16,
          height: H + 16,
          borderRadius: 58,
          background: "#0b0b10",
          padding: 8,
          boxShadow: "0 40px 90px rgba(0,0,0,0.55), inset 0 0 0 2px rgba(255,255,255,0.22)",
          translate: `0px ${(1 - enter) * 90}px`,
          opacity: enter,
          scale: 0.97 + 0.03 * enter,
        }}
      >
        <div style={{ position: "relative", width: W, height: H, borderRadius: 50, overflow: "hidden", background: "#000" }}>
          {segments.map((sg, i) => {
            const from = Math.round(segments.slice(0, i).reduce((a, x) => a + x.seconds, 0) * fps);
            return (
              <Sequence key={i} name={`App clip ${i + 1}`} from={from} durationInFrames={Math.max(1, Math.round(sg.seconds * fps))} layout="none">
                <OffthreadVideo
                  src={src}
                  trimBefore={Math.round(sg.startSec * fps)}
                  playbackRate={sg.rate}
                  muted
                  style={{ position: "absolute", left: 0, top: 0, width: W, height: H, objectFit: "cover" }}
                />
              </Sequence>
            );
          })}
        </div>
      </div>
      <Sequence durationInFrames={intro} layout="none">
        <TextBlock box={TITLE_BOX} text={template} accent={accent} scene="S2" kicker="New on Pickle" tone="dark" />
      </Sequence>
      <Sequence from={intro} layout="none">
        <TextBlock box={TITLE_BOX} text={text} accent={accent} scene="S2" tone="dark" />
      </Sequence>
    </AbsoluteFill>
  );
};

/** Beat-synced cuts; each cut is a different pose and arrives a different way. */
export const LookCuts: React.FC<{ poses: string[]; bpm: number; text: string; accent: string }> = ({ poses, bpm, text, accent }) => {
  const { fps } = useVideoConfig();
  const { start, end } = SCENE_TIMING.S3;
  const cuts = beatCuts(bpm, 4, start, end);
  const bgs = backdrops(accent);
  const kinds: Kind[] = ["right", "circle", "up", "zoom"];
  const order = [1, 4, 6, 3];
  const src = (i: number) => pick(poses, order[i]);
  const frame = useCurrentFrame();
  const idx = cuts.slice(1).findIndex((c) => frame < (c - start) * fps);
  const cur = idx < 0 ? 3 : idx;
  return (
    <AbsoluteFill style={{ background: bgs[1] }}>
      {cuts.slice(0, -1).map((t, i) => (
        <Sequence key={i} name={`Look ${i + 1}`} from={Math.round((t - start) * fps)} durationInFrames={Math.max(1, Math.round((end - t) * fps))}>
          <LookLayer src={src(i)} bg={bgs[(i + 1) % bgs.length]} kind={kinds[i]} accent={accent} />
        </Sequence>
      ))}
      <TextBlock box={TITLE_BOX} text={text} accent={accent} scene="S3" tone="light" />
      <div style={{ position: "absolute", left: 72, top: 1330, fontFamily: FONT, fontWeight: 800, fontSize: 40, color: INK, letterSpacing: "0.06em" }}>
        {String(cur + 1).padStart(2, "0")}
        <span style={{ opacity: 0.35 }}> / 04</span>
      </div>
    </AbsoluteFill>
  );
};

/** Before -> after: the uploaded photo, then the app's looks pop in around it as a grid. */
export const BeforeAfter: React.FC<{ before?: string; poses: string[]; text: string; accent: string }> = ({ before, poses, text, accent }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [30, 48], [0, 1], { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const pop = interpolate(frame, [0, 12], [0, 1], { ...clamp, easing: Easing.bezier(0.34, 1.4, 0.64, 1) });
  const lerp = (a: number, b: number) => a + (b - a) * t;
  const cells = poses.slice(0, 6);
  return (
    <AbsoluteFill style={{ background: CREAM }}>
      {cells.map((src, i) => {
        const c = i % 3;
        const r = Math.floor(i / 3);
        const base = before ? 38 : 6;
        const p = interpolate(frame, [base + i * 4, base + 18 + i * 4], [0, 1], { ...clamp, easing: Easing.bezier(0.34, 1.3, 0.64, 1) });
        return (
          <div
            key={i}
            style={{ position: "absolute", left: 40 + c * 335, top: 560 + r * 450, width: 335, height: 450, opacity: Math.min(1, p * 1.6), scale: 0.78 + 0.22 * p, translate: `0px ${(1 - p) * 70}px`, mixBlendMode: "multiply" }}
          >
            <Img src={src} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
          </div>
        );
      })}
      {before && (
        <div
          style={{
            position: "absolute",
            left: lerp(350, 62),
            top: lerp(720, 1190),
            width: lerp(380, 190),
            height: lerp(520, 235),
            scale: pop,
            opacity: Math.min(1, pop * 2),
          }}
        >
          <Img src={before} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: lerp(48, 28), border: "7px solid #fff", boxShadow: "0 24px 60px rgba(20,20,28,0.35)" }} />
          <Chip text="Your photo" style={{ left: 16, bottom: -16, fontSize: lerp(22, 17) }} />
        </div>
      )}
      <TextBlock box={TITLE_BOX} text={text} accent={accent} scene="S4" tone="light" />
    </AbsoluteFill>
  );
};

/** End card: the app's splash animation with its sound, a "Try now" button and the store badges. */
export const SplashEnd: React.FC<{ splash: string; badges?: string; text: string; disclosure: string; accent: string }> = ({ splash, badges, text, disclosure, accent }) => {
  const frame = useCurrentFrame();
  const b = interpolate(frame, [46, 62], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <OffthreadVideo src={splash} volume={1} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      <CtaBlock box={{ x: 60, y: 1120, w: 960, h: 150 }} button="Try now" sub={text} accent={accent} delay={34} />
      {badges && <Img src={badges} style={{ position: "absolute", left: (1080 - 400) / 2, top: 1290, width: 400, opacity: b, translate: `0px ${(1 - b) * 24}px` }} />}
      {disclosure && <Disclosure box={DISCLOSURE_BOX} text={disclosure} />}
    </AbsoluteFill>
  );
};
