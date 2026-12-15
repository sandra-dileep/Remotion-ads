import React from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AiTag, BODY, PHOTOS, Soundtrack, asset, clamp, f, type PhotoKey } from "../kit";

/** No voiceover: this one reads like a teacher's own post (native IG text, no ad framing). */
const BEAT = 60 / 92;
const KIDS: PhotoKey[] = ["pilot", "doctor", "soldier", "teacher", "coder", "designer", "athlete"];
const EACH = BEAT * 1.5;
export const POV = { hook: 3.4, montage: 3.4 + KIDS.length * EACH };
const WALL = POV.montage;
const END = WALL + 3.6;
export const POV_TOTAL = END + 2.8;

/** Instagram "classic" text with a white background per line. */
const NativeText: React.FC<{ lines: string[]; top: number; delay?: number; size?: number; dark?: boolean }> = ({ lines, top, delay = 0, size = 46, dark }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 18, stiffness: 220 } });
  return (
    <div style={{ position: "absolute", left: 60, top, width: 960, display: "flex", flexDirection: "column", alignItems: "center", scale: 0.85 + 0.15 * s, opacity: Math.min(1, s * 2) }}>
      {lines.map((l, i) => (
        <div key={i} style={{ marginTop: i ? -6 : 0, padding: "8px 20px", borderRadius: 14, background: dark ? "rgba(0,0,0,0.78)" : "#fff", color: dark ? "#fff" : "#000", fontFamily: BODY, fontWeight: 700, fontSize: size, lineHeight: 1.3, textAlign: "center", letterSpacing: "-0.01em" }}>
          {l}
        </div>
      ))}
    </div>
  );
};

const Hook: React.FC = () => (
  <AbsoluteFill>
    <OffthreadVideo src={asset("dreamer.mp4")} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    <NativeText lines={["POV: you asked your class", "what they want to be", "when they grow up 🥹"]} top={300} delay={4} />
  </AbsoluteFill>
);

const Montage: React.FC = () => {
  const frame = useCurrentFrame();
  const len = EACH * 30;
  const k = Math.min(KIDS.length - 1, Math.floor(frame / len));
  const local = frame - k * len;
  const p = PHOTOS[KIDS[k]];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Img src={asset(p.src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 35%", scale: 1.06 - 0.06 * interpolate(local, [0, len], [0, 1], clamp) }} />
      <NativeText lines={["so I made their dreams real", "for Children's Day ✨"]} top={1250} delay={2} />
      <div style={{ position: "absolute", left: 0, top: 1150, width: 1080, display: "flex", justifyContent: "center" }}>
        <div key={k} style={{ padding: "8px 22px", borderRadius: 14, background: "rgba(0,0,0,0.72)", color: "#fff", fontFamily: BODY, fontWeight: 700, fontSize: 40, scale: interpolate(local, [0, 6], [0.8, 1], { ...clamp, easing: Easing.out(Easing.back(2)) }) }}>
          {p.role.toLowerCase()} {p.emoji}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Corkboard with all the dreams pinned up. */
const CORK = "radial-gradient(ellipse 90% 70% at 50% 45%, #d7a86e 0%, #c08a4f 70%, #a8733d 100%)";
const WALL_ITEMS: PhotoKey[] = ["pilot", "doctor", "teacher", "soldier", "athlete", "coder", "designer", "dreamer", "nehru"];
const Pinboard: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: CORK }}>
      {WALL_ITEMS.map((k, i) => {
        const c = i % 3;
        const r = Math.floor(i / 3);
        const s = interpolate(frame, [i * 3, i * 3 + 10], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
        return (
          <div key={k} style={{ position: "absolute", left: 70 + c * 320, top: 560 + r * 330, width: 290, padding: 12, paddingBottom: 40, background: "#fff", boxShadow: "0 12px 26px rgba(60,30,0,0.35)", rotate: `${((i * 37) % 9) - 4}deg`, scale: s }}>
            <div style={{ position: "absolute", left: "50%", top: -10, width: 26, height: 26, borderRadius: 13, translate: "-50% 0", background: ["#E63946", "#3A86FF", "#FFB703"][i % 3], boxShadow: "0 3px 5px rgba(0,0,0,0.35)" }} />
            <Img src={asset(PHOTOS[k].src)} style={{ width: "100%", height: 230, objectFit: "cover", objectPosition: "50% 30%", display: "block" }} />
          </div>
        );
      })}
      {children}
    </AbsoluteFill>
  );
};

const Wall: React.FC = () => (
  <Pinboard>
    <NativeText lines={["best Children's Day gift", "my class ever got 💛"]} top={300} delay={10} />
  </Pinboard>
);

const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 14, stiffness: 160 } });
  return (
    <Pinboard>
      <AbsoluteFill style={{ background: "rgba(40,20,0,0.35)" }} />
      <div style={{ position: "absolute", left: 240, top: 700, width: 600, padding: "40px 36px 36px", background: "#FFF3B0", boxShadow: "0 24px 50px rgba(0,0,0,0.4)", rotate: "-2deg", scale: s, textAlign: "center" }}>
        <div style={{ position: "absolute", left: "50%", top: -14, width: 34, height: 34, borderRadius: 17, translate: "-50% 0", background: "#E63946" }} />
        <Img src={asset("app-logo-trim.png")} style={{ width: 440, height: 118, objectFit: "contain", mixBlendMode: "multiply", marginTop: 20 }} />
        <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 36, color: "#1b1b2f", marginTop: 6 }}>made with Pickle ✨</div>
        <div style={{ fontFamily: BODY, fontWeight: 500, fontSize: 28, color: "rgba(27,27,47,0.6)", marginTop: 8 }}>one photo → their dream</div>
      </div>
      <div style={{ position: "absolute", left: 0, top: 1490, width: 1080, textAlign: "center", fontFamily: BODY, fontWeight: 600, fontSize: 22, letterSpacing: "0.2em", color: "rgba(255,255,255,0.75)" }}>MADE WITH AI</div>
    </Pinboard>
  );
};

export const PovTeacher: React.FC = () => {
  const seq = (from: number, to: number) => ({ from: f(from), durationInFrames: f(to - from) });
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence name="Hook" {...seq(0, POV.hook)}>
        <Hook />
      </Sequence>
      <Sequence name="Dreams" {...seq(POV.hook, WALL)}>
        <Montage />
      </Sequence>
      <Sequence name="Wall" {...seq(WALL, END)}>
        <Wall />
      </Sequence>
      <Sequence name="Outro" from={f(END)}>
        <Outro />
      </Sequence>
      <Sequence {...seq(POV.hook, END)} layout="none">
        <AiTag />
      </Sequence>
      <Soundtrack music="dreamy" fadeOutAt={POV_TOTAL} level={0.5} sfx={[{ file: "chime.wav", at: WALL, volume: 0.25 }]} />
    </AbsoluteFill>
  );
};
