/**
 * Children's Day campaign kit: fonts, palette, motion helpers and audio wiring shared by every
 * ad in the campaign, so all cuts read as one brand.
 */
import React from "react";
import { AbsoluteFill, Easing, Img, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { loadFont as loadBaloo } from "@remotion/google-fonts/Baloo2";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadKalam } from "@remotion/google-fonts/Kalam";
import { loadFont as loadFraunces } from "@remotion/google-fonts/Fraunces";
import { loadFont as loadTiro } from "@remotion/google-fonts/TiroDevanagariHindi";

const { fontFamily: baloo } = loadBaloo("normal", { weights: ["600", "700", "800"], subsets: ["latin", "devanagari"] });
const { fontFamily: inter } = loadInter("normal", { weights: ["500", "600", "700", "800"], subsets: ["latin"] });
const { fontFamily: kalam } = loadKalam("normal", { weights: ["400", "700"], subsets: ["latin"] });
const { fontFamily: fraunces } = loadFraunces("normal", { weights: ["400", "600"], subsets: ["latin"] });
const { fontFamily: frauncesItalic } = loadFraunces("italic", { weights: ["400"], subsets: ["latin"] });
const { fontFamily: tiro } = loadTiro("normal", { weights: ["400"], subsets: ["devanagari", "latin"] });

export const DISPLAY = `${baloo}, 'Helvetica Neue', Arial, sans-serif`;
export const BODY = `${inter}, 'Helvetica Neue', Arial, sans-serif`;
export const CHALK = `${kalam}, 'Comic Sans MS', cursive`;
export const SERIF = `${fraunces}, Georgia, serif`;
export const SERIF_ITALIC = `${frauncesItalic}, Georgia, serif`;
export const HINDI = `${tiro}, ${baloo}, serif`;

export const INK = "#1B1B2F";
export const CREAM = "#FFF6E6";
export const SAFFRON = "#FFB703";
export const CORAL = "#FB5607";
export const BLUE = "#3A86FF";
export const PINK = "#FF006E";
export const GREEN = "#2A9D8F";
export const PURPLE = "#8338EC";
export const PARTY = [SAFFRON, CORAL, BLUE, PINK, GREEN, PURPLE];

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = Easing.bezier(0.16, 1, 0.3, 1);
export const FPS = 30;
export const f = (sec: number) => Math.round(sec * FPS);
export const asset = (name: string) => staticFile(`childrens-day/${name}`);

/** The ten AI results in the campaign, with the dream each one shows. */
export const PHOTOS = {
  teacher: { src: "teacher.png", role: "Teacher", emoji: "📚", color: CORAL },
  pilot: { src: "pilot.png", role: "Pilot", emoji: "✈️", color: BLUE },
  soldier: { src: "soldier.png", role: "Army Officer", emoji: "🇮🇳", color: "#2D6A4F" },
  doctor: { src: "doctor.png", role: "Doctor", emoji: "🩺", color: "#06B6D4" },
  coder: { src: "coder.png", role: "Coder", emoji: "💻", color: PURPLE },
  designer: { src: "designer.png", role: "Designer", emoji: "🎨", color: PINK },
  athlete: { src: "athlete.png", role: "Champion", emoji: "🏅", color: "#F59E0B" },
  nehru: { src: "nehru.png", role: "Leader", emoji: "🌹", color: "#C1121F" },
  dreamer: { src: "dreamer.png", role: "Dreamer", emoji: "💭", color: SAFFRON },
  family: { src: "family.png", role: "Champion", emoji: "🏆", color: SAFFRON },
} as const;
export type PhotoKey = keyof typeof PHOTOS;

export const MUSIC = {
  upbeat: { file: "music/upbeat.wav", bpm: 118 },
  funny: { file: "music/funny.wav", bpm: 128 },
  dreamy: { file: "music/dreamy.wav", bpm: 92 },
  dramatic: { file: "music/dramatic.wav", bpm: 100 },
} as const;

/* ---------- voiceover ---------- */

export interface VoLineDef {
  id: string;
  /** planned start, seconds */
  at: number;
  text: string;
  /** Edge neural voice; falls back to the concept default */
  voice?: string;
  rate?: string;
  pitch?: string;
}
export type VoData = Record<string, { words: { word: string; start: number; end: number }[]; durationSec: number }>;
export type PlacedLine = VoLineDef & { start: number; end: number; words: { word: string; start: number; end: number }[] };

/** Lines start at their planned time; one that overruns pushes the next later so voices never overlap. */
export const placeLines = (lines: readonly VoLineDef[], vo: VoData): PlacedLine[] => {
  let cursor = 0;
  return lines
    .filter((l) => vo[l.id])
    .map((l) => {
      const v = vo[l.id];
      const start = Math.max(l.at, cursor);
      cursor = start + v.durationSec + 0.12;
      return { ...l, start, end: start + v.durationSec, words: v.words.map((w) => ({ ...w, start: w.start + start, end: w.end + start })) };
    });
};

/** Music bed (ducks ~7 dB under narration, fades in/out) plus the narration clips. */
export const Soundtrack: React.FC<{
  music: keyof typeof MUSIC;
  lines?: PlacedLine[];
  voDir?: string;
  fadeOutAt: number;
  level?: number;
  sfx?: { file: string; at: number; volume?: number }[];
}> = ({ music, lines = [], voDir = "vo", fadeOutAt, level = 0.3, sfx = [] }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      <Audio
        src={asset(MUSIC[music].file)}
        loop
        volume={(fr) => {
          const t = fr / fps;
          const talking = Math.max(0, ...lines.map((l) => Math.min(interpolate(t, [l.start - 0.12, l.start + 0.05], [0, 1], clamp), interpolate(t, [l.end, l.end + 0.35], [1, 0], clamp))));
          const base = interpolate(t, [0, 0.25, fadeOutAt - 0.7, fadeOutAt], [0, 1, 1, 0], clamp);
          return level * base * (1 - 0.55 * talking);
        }}
      />
      {sfx.map((s, i) => (
        <Sequence key={`sfx${i}`} name={`sfx ${s.file}`} from={Math.max(0, f(s.at))} durationInFrames={f(1.6)}>
          <Audio src={asset(s.file)} volume={s.volume ?? 0.3} />
        </Sequence>
      ))}
      {lines.map((l) => (
        <Sequence key={l.id} name={`VO ${l.id}`} from={f(l.start)} durationInFrames={Math.ceil((l.end - l.start) * fps) + 3}>
          <Audio src={asset(`${voDir}/${l.id}.mp3`)} volume={1} />
        </Sequence>
      ))}
    </>
  );
};

/** One clean subtitle line of the phrase being spoken; `hidden` mutes it where a headline already says it. */
export const Subtitles: React.FC<{ lines: PlacedLine[]; top?: number; hidden?: (t: number) => boolean; font?: string; size?: number; color?: string }> = ({
  lines,
  top = 1452,
  hidden,
  font = BODY,
  size = 44,
  color = "#fff",
}) => {
  const t = useCurrentFrame() / FPS;
  const phrases: { text: string; start: number; end: number }[] = [];
  for (const l of lines) {
    let cur: PlacedLine["words"] = [];
    l.words.forEach((w, i) => {
      cur.push(w);
      const len = cur.map((x) => x.word).join(" ").length;
      if (/[.!?।]$/.test(w.word) || (/,$/.test(w.word) && len > 14) || i === l.words.length - 1) {
        phrases.push({ text: cur.map((x) => x.word).join(" "), start: cur[0].start - 0.05, end: cur[cur.length - 1].end + 0.3 });
        cur = [];
      }
    });
  }
  phrases.forEach((p, i) => {
    const n = phrases[i + 1];
    if (n && p.end > n.start) p.end = n.start;
  });
  const p = phrases.find((x) => t >= x.start && t < x.end);
  if (!p || hidden?.(t)) return null;
  const o = Math.min(interpolate(t, [p.start, p.start + 0.1], [0, 1], clamp), interpolate(t, [p.end - 0.1, p.end], [1, 0], clamp));
  return (
    <div style={{ position: "absolute", left: 40, top, width: 1000, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ fontFamily: font, fontWeight: 700, fontSize: p.text.length > 36 ? size * 0.86 : size, color, textShadow: "0 2px 12px rgba(0,0,0,0.7)", textAlign: "center", whiteSpace: "nowrap" }}>{p.text}</div>
    </div>
  );
};

/* ---------- type ---------- */

/** Headline whose words bounce up one after another. */
export const PopWords: React.FC<{
  text: string;
  size: number;
  color?: string;
  delay?: number;
  highlight?: string[];
  hlColor?: string;
  align?: "left" | "center";
  font?: string;
  weight?: number;
  stagger?: number;
  shadow?: boolean;
}> = ({ text, size, color = "#fff", delay = 0, highlight = [], hlColor = SAFFRON, align = "left", font = DISPLAY, weight = 800, stagger = 3, shadow }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sh = shadow ?? color === "#fff";
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: `0 ${size * 0.24}px`, justifyContent: align === "center" ? "center" : "flex-start", fontFamily: font, fontWeight: weight, fontSize: size, lineHeight: 1.04, letterSpacing: "-0.01em" }}>
      {text.split(" ").map((w, i) => {
        const s = spring({ frame: frame - delay - i * stagger, fps, config: { damping: 11, stiffness: 160, mass: 0.7 } });
        const hl = highlight.includes(w.replace(/[^\w'ऀ-ॿ]/g, ""));
        return (
          <span key={i} style={{ display: "inline-block", color: hl ? hlColor : color, translate: `0px ${(1 - s) * size * 0.7}px`, scale: 0.6 + 0.4 * s, opacity: Math.min(1, s * 1.8), textShadow: sh ? "0 4px 24px rgba(0,0,0,0.35)" : "none" }}>
            {w}
          </span>
        );
      })}
    </div>
  );
};

/** Soft fade-and-rise for calm, editorial text (tribute, chalk). */
export const Rise: React.FC<{ children: React.ReactNode; delay?: number; dur?: number; dist?: number; style?: React.CSSProperties }> = ({ children, delay = 0, dur = 18, dist = 30, style }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + dur], [0, 1], { ...clamp, easing: ease });
  return <div style={{ opacity: p, translate: `0px ${(1 - p) * dist}px`, filter: `blur(${(1 - p) * 6}px)`, ...style }}>{children}</div>;
};

export const Pill: React.FC<{ children: React.ReactNode; bg?: string; color?: string; delay?: number; size?: number; origin?: string }> = ({ children, bg = SAFFRON, color = INK, delay = 0, size = 30, origin = "0% 50%" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 13, stiffness: 180 } });
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 10, padding: `${size * 0.32}px ${size * 0.8}px`, borderRadius: 999, background: bg, color, fontFamily: BODY, fontWeight: 800, fontSize: size, letterSpacing: "0.04em", textTransform: "uppercase", scale: s, opacity: Math.min(1, s * 2), transformOrigin: origin, boxShadow: "0 10px 30px rgba(0,0,0,0.18)", whiteSpace: "nowrap" }}>
      {children}
    </div>
  );
};

/* ---------- picture ---------- */

/** Full-bleed still with a slow Ken Burns drift. */
export const KenBurns: React.FC<{ src: string; dur: number; dir?: number; focusY?: number; zoom?: number; style?: React.CSSProperties }> = ({ src, dur, dir = 1, focusY = 40, zoom = 0.1, style }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, dur], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `50% ${focusY}%`, scale: 1.04 + zoom * p, translate: `${dir * (p - 0.5) * 30}px 0px`, ...style }} />
    </AbsoluteFill>
  );
};

export const Scrim: React.FC<{ top?: number; bottom?: number; topSpan?: number; bottomSpan?: number }> = ({ top = 0.55, bottom = 0.6, topSpan = 34, bottomSpan = 38 }) => (
  <>
    <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(10,10,25,${top}) 0%, rgba(10,10,25,0) ${topSpan}%)` }} />
    <AbsoluteFill style={{ background: `linear-gradient(0deg, rgba(10,10,25,${bottom}) 0%, rgba(10,10,25,0) ${bottomSpan}%)` }} />
  </>
);

export type Arrive = "pop" | "right" | "circle" | "up" | "left" | "zoom" | "diag" | "none";
export const arrive = (k: Arrive, p: number): React.CSSProperties => {
  switch (k) {
    case "right":
      return { translate: `${(1 - p) * 100}% 0%` };
    case "left":
      return { translate: `${-(1 - p) * 100}% 0%` };
    case "up":
      return { translate: `0% ${(1 - p) * 100}%` };
    case "circle":
      return { clipPath: `circle(${p * 120}% at 50% 35%)` };
    case "diag":
      return { clipPath: `polygon(0 0, ${p * 200}% 0, 0 ${p * 200}%)` };
    case "zoom":
      return { scale: 1.4 - 0.4 * p, opacity: Math.min(1, p * 2) };
    case "none":
      return {};
    default:
      return { opacity: Math.min(1, p * 2), scale: 1.08 - 0.08 * p };
  }
};

/* ---------- decoration ---------- */

/** Paper confetti burst from a point, deterministic per seed. */
export const Confetti: React.FC<{ seed: string; x?: number; y?: number; count?: number; delay?: number; colors?: string[] }> = ({ seed, x = 540, y = 700, count = 70, delay = 0, colors = PARTY }) => {
  const frame = useCurrentFrame() - delay;
  if (frame < 0) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: count }).map((_, i) => {
        const a = random(`${seed}a${i}`) * Math.PI * 2;
        const v = 18 + random(`${seed}v${i}`) * 26;
        const t = frame;
        const px = x + Math.cos(a) * v * t * 0.9;
        const py = y + Math.sin(a) * v * t * 0.9 - 14 * t + 0.9 * t * t;
        const rot = random(`${seed}r${i}`) * 360 + t * (8 + random(`${seed}s${i}`) * 14);
        const w = 14 + random(`${seed}w${i}`) * 14;
        const op = interpolate(t, [0, 3, 50, 70], [0, 1, 1, 0], clamp);
        return <div key={i} style={{ position: "absolute", left: px, top: py, width: w, height: w * 0.45, background: colors[i % colors.length], borderRadius: 3, rotate: `${rot}deg`, opacity: op }} />;
      })}
    </AbsoluteFill>
  );
};

/** Swinging paper bunting along the top edge. */
export const Bunting: React.FC<{ y?: number }> = ({ y = 0 }) => {
  const frame = useCurrentFrame();
  return (
    <svg width={1080} height={200} style={{ position: "absolute", left: 0, top: y }}>
      <path d="M -20 40 Q 540 130 1100 40" stroke="#7a5c3a" strokeWidth={3} fill="none" />
      {Array.from({ length: 11 }).map((_, i) => {
        const x = 30 + i * 102;
        const t = x / 1080;
        const cy = 40 + (1 - (2 * t - 1) ** 2) * 45;
        const sw = Math.sin(frame / 9 + i) * 6;
        return <polygon key={i} points={`${x - 34},${cy} ${x + 34},${cy} ${x},${cy + 78}`} fill={PARTY[i % PARTY.length]} transform={`rotate(${sw} ${x} ${cy})`} />;
      })}
    </svg>
  );
};

/** Quick flash that hides a hard cut. `at` is a frame in the parent's timeline. */
export const Flash: React.FC<{ at: number; color?: string; strength?: number }> = ({ at, color = "#fff", strength = 1 }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [at - 3, at, at + 6], [0, strength, 0], clamp);
  return o > 0 ? <AbsoluteFill style={{ background: color, opacity: o }} /> : null;
};

/** Small AI disclosure tag while generated photos are on screen. */
export const AiTag: React.FC<{ top?: number; right?: number }> = ({ top = 1510, right = 72 }) => (
  <div style={{ position: "absolute", right, top, padding: "6px 14px", borderRadius: 10, background: "rgba(0,0,0,0.4)", color: "rgba(255,255,255,0.9)", fontFamily: BODY, fontWeight: 600, fontSize: 20, letterSpacing: "0.06em" }}>AI-generated images</div>
);

/** Film grain + vignette for a premium, less "digital" finish. */
export const Grain: React.FC<{ opacity?: number; vignette?: number }> = ({ opacity = 0.07, vignette = 0.35 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width="100%" height="100%" style={{ position: "absolute", opacity, mixBlendMode: "overlay" }}>
        <filter id={`g${frame % 4}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame % 4} />
        </filter>
        <rect width="100%" height="100%" filter={`url(#g${frame % 4})`} />
      </svg>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 70% at 50% 50%, transparent 55%, rgba(0,0,0,${vignette}) 100%)` }} />
    </AbsoluteFill>
  );
};

/** Pickle brand lock-up for short cuts: logo pops, CTA button, store badges, AI disclosure. */
export const BrandEnd: React.FC<{ line?: string; button?: string; bg?: string; dark?: boolean }> = ({ line = "Turn their photo into their dream", button = "Try now", bg, dark = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({ frame, fps, config: { damping: 12, stiffness: 140 } });
  const btn = spring({ frame: frame - 10, fps, config: { damping: 12, stiffness: 160 } });
  const fg = dark ? "#fff" : INK;
  return (
    <AbsoluteFill style={{ background: bg ?? (dark ? `radial-gradient(ellipse 80% 60% at 50% 45%, #2a2440 0%, #0d0b16 100%)` : `radial-gradient(ellipse 80% 60% at 50% 45%, #fff 0%, ${CREAM} 60%, #FFE2B8 100%)`), alignItems: "center", justifyContent: "center" }}>
      <Img src={asset("app-logo-trim.png")} style={{ width: 620, height: 166, objectFit: "contain", scale: logo, marginTop: -120, mixBlendMode: dark ? "normal" : "multiply", borderRadius: dark ? 24 : 0 }} />
      <Rise delay={8} style={{ marginTop: 70, fontFamily: DISPLAY, fontWeight: 800, fontSize: 64, color: fg, textAlign: "center", width: 900, lineHeight: 1.08 }}>
        {line}
      </Rise>
      <div style={{ marginTop: 44, padding: "22px 64px", borderRadius: 999, background: CORAL, color: "#fff", fontFamily: BODY, fontWeight: 800, fontSize: 42, scale: btn, boxShadow: `0 18px 44px ${CORAL}66` }}>{button}</div>
      <Rise delay={18} style={{ marginTop: 40 }}>
        <Img src={asset("store-badges.png")} style={{ width: 420, borderRadius: 28, boxShadow: "0 16px 40px rgba(0,0,0,0.25)" }} />
      </Rise>
      <div style={{ position: "absolute", top: 1490, fontFamily: BODY, fontWeight: 600, fontSize: 22, letterSpacing: "0.2em", textTransform: "uppercase", color: fg, opacity: 0.6 }}>Made with AI</div>
    </AbsoluteFill>
  );
};
