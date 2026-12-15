/** Shared building blocks: type, photo, transitions, frames, CTA. All motion is frame-driven. */
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT, SHOTS, img, type ShotKey } from "./theme";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** expo-out: fast start, long settle. Used for UI and type. */
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
/** gentle in-out for camera moves */
export const easeCam = Easing.bezier(0.45, 0, 0.25, 1);

/* ---------- photo ---------- */

/**
 * Full-bleed photo with a slow camera move anchored on the child's face, so faces stay in frame.
 * zoom: [start, end] scale; drift: px of vertical parallax over the shot.
 */
export const Photo: React.FC<{ shot: ShotKey; dur: number; zoom?: [number, number]; drift?: number; style?: React.CSSProperties }> = ({ shot, dur, zoom = [1.08, 1.0], drift = 0, style }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, dur], [0, 1], { ...clamp, easing: easeCam });
  const [fx, fy] = SHOTS[shot].focus;
  return (
    <AbsoluteFill style={{ overflow: "hidden", ...style }}>
      <Img
        src={img(shot)}
        style={{ width: "100%", height: "100%", objectFit: "cover", transformOrigin: `${fx * 100}% ${fy * 100}%`, scale: zoom[0] + (zoom[1] - zoom[0]) * p, translate: `0px ${drift * (p - 0.5)}px` }}
      />
    </AbsoluteFill>
  );
};

export const Shade: React.FC<{ top?: number; bottom?: number; bottomSpan?: number }> = ({ top = 0, bottom = 0.72, bottomSpan = 46 }) => (
  <>
    {top > 0 && <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(20,14,8,${top}) 0%, rgba(20,14,8,0) 30%)` }} />}
    <AbsoluteFill style={{ background: `linear-gradient(0deg, rgba(20,14,8,${bottom}) 0%, rgba(20,14,8,${bottom * 0.55}) ${bottomSpan * 0.45}%, rgba(20,14,8,0) ${bottomSpan}%)` }} />
  </>
);

/** Warm golden light: a soft bloom that drifts slowly across the frame. */
export const GoldenLight: React.FC<{ dur: number; strength?: number; from?: [number, number]; to?: [number, number] }> = ({ dur, strength = 0.38, from = [85, 5], to = [65, 18] }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, dur], [0, 1], clamp);
  const x = from[0] + (to[0] - from[0]) * p;
  const y = from[1] + (to[1] - from[1]) * p;
  return <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 45% at ${x}% ${y}%, rgba(255,214,150,${strength}) 0%, rgba(255,190,110,0) 70%)`, mixBlendMode: "screen", pointerEvents: "none" }} />;
};

/* ---------- type ---------- */

type Line = { text: string; em?: boolean };

/**
 * Headline: each line rises out of its own mask (no bounce), then holds still to be read.
 * `em` lines/words render in gold italic. Use "*word*" inside a line to emphasise one word.
 */
export const Headline: React.FC<{ lines: (string | Line)[]; size: number; color?: string; delay?: number; stagger?: number; align?: "left" | "center"; emColor?: string; shimmerAt?: number }> = ({
  lines,
  size,
  color = "#fff",
  delay = 0,
  stagger = 5,
  align = "left",
  emColor = C.goldSoft,
  shimmerAt,
}) => {
  const frame = useCurrentFrame();
  const dark = color === "#fff";
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: align === "center" ? "center" : "flex-start" }}>
      {lines.map((raw, i) => {
        const l: Line = typeof raw === "string" ? { text: raw } : raw;
        const p = interpolate(frame, [delay + i * stagger, delay + i * stagger + 26], [0, 1], { ...clamp, easing: easeOut });
        const parts = l.text.split(/(\*[^*]+\*)/).filter(Boolean);
        return (
          <div key={i} style={{ overflow: "hidden", paddingBottom: size * 0.12, marginBottom: -size * 0.08 }}>
            <div style={{ translate: `0px ${(1 - p) * size * 1.1}px`, opacity: p, fontFamily: FONT.display, fontWeight: 500, fontSize: size, lineHeight: 1.08, letterSpacing: "-0.02em", color, textAlign: align, textShadow: dark ? "0 2px 30px rgba(0,0,0,0.35)" : "none", whiteSpace: "nowrap" }}>
              {parts.map((part, k) => {
                const em = l.em || part.startsWith("*");
                const t = part.replace(/\*/g, "");
                if (!em) return <span key={k}>{t}</span>;
                // a soft light passes once across the emphasised word
                const shining = shimmerAt !== undefined && frame >= shimmerAt && frame <= shimmerAt + 22;
                const sh = shining ? interpolate(frame, [shimmerAt, shimmerAt + 22], [-20, 120], clamp) : 0;
                return (
                  <span
                    key={k}
                    style={{
                      fontFamily: FONT.displayItalic,
                      fontWeight: 500,
                      color: emColor,
                      backgroundImage: shining ? `linear-gradient(100deg, ${emColor} ${sh - 18}%, #FFF4DC ${sh}%, ${emColor} ${sh + 18}%)` : undefined,
                      WebkitBackgroundClip: shining ? "text" : undefined,
                      backgroundClip: shining ? "text" : undefined,
                      WebkitTextFillColor: shining ? "transparent" : undefined,
                    }}
                  >
                    {t}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Small spaced caps label. */
export const Eyebrow: React.FC<{ children: React.ReactNode; color?: string; delay?: number }> = ({ children, color = "rgba(255,255,255,0.85)", delay = 0 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 12], [0, 1], { ...clamp, easing: easeOut });
  return <div style={{ fontFamily: FONT.ui, fontWeight: 600, fontSize: 26, letterSpacing: "0.28em", textTransform: "uppercase", color, opacity: p, translate: `${(1 - p) * -16}px 0px` }}>{children}</div>;
};

/* ---------- transitions ---------- */

/**
 * Reveals its children behind a wide, feathered diagonal edge: the next dream drifts in like
 * light, with no visible cut line. dir 1 = left-to-right, -1 = right-to-left.
 */
export const SoftWipe: React.FC<{ children: React.ReactNode; dur?: number; dir?: 1 | -1 }> = ({ children, dur = 24, dir = 1 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, dur], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  // a wide feathered edge (45% of the frame) so the reveal reads as light, not a cut line
  const edge = -45 + p * 190;
  const angle = dir === 1 ? 115 : 245;
  const mask = `linear-gradient(${angle}deg, #000 ${edge - 45}%, transparent ${edge}%)`;
  return <AbsoluteFill style={p >= 1 ? undefined : { WebkitMaskImage: mask, maskImage: mask }}>{children}</AbsoluteFill>;
};

/** A restrained band of light that passes once across the frame (or a card). */
export const LightSweep: React.FC<{ at: number; dur?: number; strength?: number; color?: string }> = ({ at, dur = 20, strength = 0.55, color = "255,236,200" }) => {
  const frame = useCurrentFrame();
  if (frame < at || frame > at + dur) return null;
  const x = interpolate(frame, [at, at + dur], [-40, 140], { ...clamp, easing: Easing.inOut(Easing.quad) });
  return <AbsoluteFill style={{ background: `linear-gradient(105deg, rgba(${color},0) ${x - 22}%, rgba(${color},${strength}) ${x}%, rgba(${color},0) ${x + 22}%)`, mixBlendMode: "screen", pointerEvents: "none" }} />;
};

/* ---------- frames & UI ---------- */

/** A printed portrait: warm mat, thin gold frame, soft shadow. */
export const FramedPrint: React.FC<{ shot: ShotKey; w: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ shot, w, style, children }) => (
  <div style={{ position: "absolute", width: w, padding: w * 0.05, background: C.paper, border: `${Math.max(4, w * 0.014)}px solid ${C.gold}`, boxShadow: "0 30px 70px rgba(30,15,0,0.45), inset 0 0 0 1px rgba(0,0,0,0.05)", ...style }}>
    <div style={{ position: "relative", width: "100%", aspectRatio: "4 / 5", overflow: "hidden" }}>
      <Img src={img(shot)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `${SHOTS[shot].focus[0] * 100}% ${Math.max(0, SHOTS[shot].focus[1] * 100 - 6)}%` }} />
      {children}
    </div>
  </div>
);

/** Step rail for the demo: numbered chips, the active one filled in brand red. */
export const StepRail: React.FC<{ steps: string[]; active: number; top: number }> = ({ steps, active, top }) => (
  <div style={{ position: "absolute", left: 0, top, width: 1080, display: "flex", justifyContent: "center", gap: 12 }}>
    {steps.map((s, i) => {
      const on = i === active;
      const done = i < active;
      return (
        <div key={s} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 20px 12px 12px", borderRadius: 999, background: on ? C.brand : done ? "rgba(30,26,22,0.08)" : "rgba(30,26,22,0.04)", color: on ? "#fff" : done ? C.ink : "rgba(30,26,22,0.45)", fontFamily: FONT.ui, fontWeight: 600, fontSize: 27, whiteSpace: "nowrap", boxShadow: on ? `0 10px 26px ${C.brand}55` : "none" }}>
          <div style={{ width: 38, height: 38, borderRadius: 19, background: on ? "#fff" : done ? C.ink : "rgba(30,26,22,0.12)", color: on ? C.brand : "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 21 }}>{done ? "✓" : i + 1}</div>
          {s}
        </div>
      );
    })}
  </div>
);

/** Primary CTA button. */
export const Cta: React.FC<{ label: string; delay: number }> = ({ label, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 18, stiffness: 140 } });
  const glow = 0.35 + 0.15 * Math.sin((frame - delay) / 9);
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 16, padding: "30px 70px", borderRadius: 999, background: C.brand, color: "#fff", fontFamily: FONT.ui, fontWeight: 700, fontSize: 46, letterSpacing: "-0.01em", opacity: Math.min(1, s * 1.5), translate: `0px ${(1 - s) * 40}px`, boxShadow: `0 20px 50px rgba(245,18,28,${frame > delay + 20 ? glow : 0.35})` }}>
      {label}
      <span style={{ fontSize: 40 }}>→</span>
    </div>
  );
};
