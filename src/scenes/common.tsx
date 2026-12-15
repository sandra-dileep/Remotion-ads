import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/Inter";
import type { Box } from "../shared/layout";
import type { SceneId } from "../shared/types";

const { fontFamily } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["latin"] });
export const FONT = `${fontFamily}, 'Helvetica Neue', Arial, sans-serif`;

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = Easing.bezier(0.16, 1, 0.3, 1);

/** Small label above each headline: gives every scene a clear role. */
export const KICKERS: Record<SceneId, string> = {
  S1: "Now trending",
  S2: "How it works",
  S3: "The looks",
  S4: "The result",
  S5: "Your turn",
};

export const INK = "#14141c";

/**
 * Scene headline, left-aligned editorial style: kicker pill, then the headline with each word
 * rising out of a mask.
 * `tone` is the background it sits on: "dark" = white text over a soft scrim, "light" = ink text.
 */
export const TextBlock: React.FC<{
  box: Box;
  text: string;
  accent: string;
  scene?: SceneId;
  /** Overrides the scene's default kicker label. */
  kicker?: string;
  tone?: "dark" | "light";
  size?: number;
}> = ({ box, text, accent, scene, kicker, tone = "dark", size = 90 }) => {
  const frame = useCurrentFrame();
  const words = text.split(/\s+/).filter(Boolean);
  const dark = tone === "dark";
  const fade = interpolate(frame, [0, 10], [0, 1], { ...clamp, easing: ease });
  const fg = dark ? "#fff" : INK;
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: "100%",
          height: box.y + box.h + 100,
          background: dark
            ? "linear-gradient(180deg, rgba(8,8,14,0.66) 0%, rgba(8,8,14,0.36) 62%, rgba(8,8,14,0) 100%)"
            : "linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.82) 62%, rgba(255,255,255,0) 100%)",
          opacity: fade,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: box.x,
          top: box.y,
          width: box.w,
          height: box.h,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "flex-start",
          gap: 20,
          fontFamily: FONT,
        }}
      >
        {scene && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "10px 22px 10px 18px",
              borderRadius: 999,
              background: dark ? "rgba(255,255,255,0.16)" : `${accent}1f`,
              color: dark ? "#fff" : accent,
              fontWeight: 700,
              fontSize: 26,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              opacity: fade,
              translate: `${(1 - fade) * -24}px 0px`,
            }}
          >
            <span style={{ width: 14, height: 14, borderRadius: 7, background: accent }} />
            {kicker ?? KICKERS[scene]}
          </div>
        )}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            columnGap: 26,
            rowGap: 0,
            fontWeight: 800,
            fontSize: size,
            lineHeight: 1.06,
            letterSpacing: "-0.03em",
            color: fg,
            textShadow: dark ? "0 4px 28px rgba(0,0,0,0.45)" : "none",
          }}
        >
          {words.map((w, i) => {
            const p = interpolate(frame, [5 + i * 3, 19 + i * 3], [0, 1], { ...clamp, easing: ease });
            const last = i === words.length - 1;
            const breakAfter = !last && text.length > 22 && /[.!?]$/.test(w);
            return (
              <React.Fragment key={i}>
              <span style={{ display: "inline-block", overflow: "hidden", paddingBottom: 10, marginBottom: -10 }}>
                <span
                  style={{
                    display: "inline-block",
                    translate: `0px ${(1 - p) * 112}%`,
                  }}
                >
                  {w}
                </span>
              </span>
              {breakAfter && <span style={{ flexBasis: "100%", height: 0 }} />}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </>
  );
};

/** Row of step chips; the active step is filled with the accent colour. */
export const StepChips: React.FC<{ steps: string[]; active: number; accent: string; x: number; y: number }> = ({ steps, active, accent, x, y }) => (
  <div style={{ position: "absolute", left: x, top: y, display: "flex", gap: 14, fontFamily: FONT }}>
    {steps.map((s, i) => {
      const on = i === active;
      const done = i < active;
      return (
        <div
          key={s}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "12px 24px 12px 14px",
            borderRadius: 999,
            background: on ? accent : "rgba(255,255,255,0.14)",
            color: "#fff",
            opacity: on || done ? 1 : 0.7,
            fontWeight: 700,
            fontSize: 30,
            scale: on ? 1.06 : 1,
            boxShadow: on ? `0 10px 30px ${accent}66` : "none",
          }}
        >
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              background: on ? "#fff" : "rgba(255,255,255,0.22)",
              color: on ? accent : "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
              fontWeight: 800,
            }}
          >
            {done ? "✓" : i + 1}
          </span>
          {s}
        </div>
      );
    })}
  </div>
);

/** End-card call to action: accent button plus the supporting line. */
export const CtaBlock: React.FC<{ box: Box; button: string; sub: string; accent: string; delay?: number }> = ({ box, button, sub, accent, delay = 8 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: Easing.bezier(0.34, 1.4, 0.64, 1) });
  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 22,
        fontFamily: FONT,
        opacity: Math.min(1, p),
        scale: 0.9 + 0.1 * p,
      }}
    >
      <div
        style={{
          background: accent,
          color: "#fff",
          fontWeight: 800,
          fontSize: 50,
          letterSpacing: "-0.01em",
          padding: "14px 50px",
          borderRadius: 999,
          boxShadow: `0 12px 34px ${accent}77`,
        }}
      >
        {button}
      </div>
      <div style={{ color: "rgba(255,255,255,0.92)", fontWeight: 500, fontSize: 32, letterSpacing: "0.02em" }}>{sub}</div>
    </div>
  );
};

/** Small, quiet "Made with AI" line. */
export const Disclosure: React.FC<{ box: Box; text: string; tone?: "dark" | "light" }> = ({ box, text, tone = "dark" }) => (
  <div
    style={{
      position: "absolute",
      left: box.x,
      top: box.y,
      width: box.w,
      height: box.h,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: FONT,
      fontWeight: 500,
      fontSize: 32,
      letterSpacing: "0.18em",
      textTransform: "uppercase",
      color: tone === "dark" ? "rgba(255,255,255,0.7)" : "rgba(20,20,28,0.6)",
    }}
  >
    {text}
  </div>
);
