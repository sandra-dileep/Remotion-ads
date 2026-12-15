import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, interpolate, random, useCurrentFrame } from "remotion";
import voData from "../../../public/childrens-day/vo/tribute/lines.json";
import { AiTag, BrandEnd, Grain, HINDI, KenBurns, Rise, SERIF, SERIF_ITALIC, Soundtrack, asset, clamp, f, placeLines, type VoData } from "../kit";
import { BEATS, END_START, LINES } from "./script";

const ROSE = "#C1121F";
const GOLD = "#F2D49B";
const XF = 14; // dissolve length, frames

/** Rose petals drifting down with a gentle sway. */
const Petals: React.FC<{ seed: string; count?: number }> = ({ seed, count = 18 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: count }).map((_, i) => {
        const r = (k: string) => random(`${seed}${k}${i}`);
        const speed = 2.2 + r("v") * 2.4;
        const y = ((r("y") * 2200 + frame * speed) % 2200) - 200;
        const x = r("x") * 1080 + Math.sin(frame / (18 + r("p") * 14) + i) * 60;
        const s = 22 + r("s") * 26;
        return (
          <svg key={i} width={s} height={s * 1.3} viewBox="0 0 20 26" style={{ position: "absolute", left: x, top: y, rotate: `${frame * (1 + r("r") * 2) + r("a") * 360}deg`, opacity: 0.85, filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.25))" }}>
            <path d="M10 0 C 20 6 18 20 10 26 C 2 20 0 6 10 0 Z" fill={i % 3 ? ROSE : "#E5383B"} />
          </svg>
        );
      })}
    </AbsoluteFill>
  );
};

/** Warm cinematic grade over picture. */
const Grade: React.FC = () => (
  <>
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(40,20,5,0.62) 0%, rgba(40,20,5,0) 36%)" }} />
    <AbsoluteFill style={{ background: "rgba(255,170,90,0.08)", mixBlendMode: "soft-light" }} />
  </>
);

/** Hindi line in serif, English translation in italic below; both rise in softly. */
const Verse: React.FC<{ hi: string; en: string; big?: boolean }> = ({ hi, en, big }) => (
  <div style={{ position: "absolute", left: 72, top: big ? 700 : 290, width: 936, textAlign: "center" }}>
    <Rise delay={6} dur={22}>
      <div style={{ fontFamily: HINDI, fontSize: big ? 96 : 76, lineHeight: 1.35, color: big ? GOLD : "#fff", textShadow: "0 4px 24px rgba(0,0,0,0.45)" }}>{hi}</div>
    </Rise>
    <Rise delay={16} dur={22}>
      <div style={{ marginTop: 18, fontFamily: big ? SERIF : SERIF_ITALIC, fontSize: big ? 44 : 42, letterSpacing: big ? "0.08em" : "0.01em", color: "rgba(255,255,255,0.88)", textShadow: "0 2px 16px rgba(0,0,0,0.5)" }}>{en}</div>
    </Rise>
  </div>
);

/** Fade a shot in over the previous one. */
const Dissolve: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: interpolate(frame, [0, XF], [0, 1], clamp) }}>{children}</AbsoluteFill>;
};

const Shot0: React.FC = () => (
  <AbsoluteFill>
    <KenBurns src={asset("nehru.png")} dur={f(5.5)} dir={-1} focusY={40} zoom={0.12} />
    <Grade />
    <Verse hi={BEATS[0].hi} en={BEATS[0].en} />
  </AbsoluteFill>
);

const Shot1: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Dissolve>
      <AbsoluteFill style={{ background: "#6b5833" }}>
        <AbsoluteFill style={{ scale: 1.0 + 0.05 * (frame / f(5)), translate: "0px 120px" }}>
          <OffthreadVideo src={asset("salute.mp4")} trimBefore={f(2.2)} muted playbackRate={0.85} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </AbsoluteFill>
        <Grade />
        <Verse hi={BEATS[1].hi} en={BEATS[1].en} />
      </AbsoluteFill>
    </Dissolve>
  );
};

const Shot2: React.FC = () => {
  const frame = useCurrentFrame();
  const swap = interpolate(frame, [f(2.0), f(2.0) + XF], [0, 1], clamp);
  return (
    <Dissolve>
      <AbsoluteFill>
        <KenBurns src={asset("dreamer.png")} dur={f(5)} focusY={45} />
        <AbsoluteFill style={{ opacity: swap }}>
          <KenBurns src={asset("family.png")} dur={f(3)} dir={-1} focusY={30} />
        </AbsoluteFill>
        <Grade />
        <Verse hi={BEATS[2].hi} en={BEATS[2].en} />
      </AbsoluteFill>
    </Dissolve>
  );
};

const Shot3: React.FC = () => (
  <Dissolve>
    <AbsoluteFill style={{ background: "#120a06" }}>
      <KenBurns src={asset("nehru.png")} dur={f(4.5)} focusY={40} zoom={0.06} style={{ filter: "blur(18px) brightness(0.45) saturate(1.2)" }} />
      <Petals seed="end" count={26} />
      <div style={{ position: "absolute", left: 0, top: 500, width: 1080, display: "flex", justifyContent: "center" }}>
        <Rise delay={2} dur={16}>
          <svg width={120} height={120} viewBox="0 0 24 24">
            <circle cx="12" cy="9" r="6" fill={ROSE} />
            <path d="M12 3 C 15 5 15 9 12 11 C 9 9 9 5 12 3 Z" fill="#E5383B" />
            <path d="M12 15 L12 23 M12 19 Q 16 17 17 14 M12 20 Q 8 18 7 16" stroke="#2D6A4F" strokeWidth={1.4} fill="none" />
          </svg>
        </Rise>
      </div>
      <Verse hi={BEATS[3].hi} en={BEATS[3].en} big />
      <div style={{ position: "absolute", left: 0, top: 1180, width: 1080, textAlign: "center" }}>
        <Rise delay={30} dur={20}>
          <div style={{ fontFamily: SERIF_ITALIC, fontSize: 30, color: "rgba(242,212,155,0.8)", letterSpacing: "0.04em" }}>Remembering Pandit Jawaharlal Nehru · Chacha Nehru</div>
        </Rise>
      </div>
    </AbsoluteFill>
  </Dissolve>
);

export const NehruTribute: React.FC = () => {
  const lines = placeLines(LINES, voData as VoData);
  const seq = (from: number, to: number) => ({ from: f(from), durationInFrames: f(to - from) + XF });
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence name="Buds in a garden" {...seq(BEATS[0].from, BEATS[0].to)}>
        <Shot0 />
      </Sequence>
      <Sequence name="Nurture with love" {...seq(BEATS[1].from, BEATS[1].to)}>
        <Shot1 />
      </Sequence>
      <Sequence name="Future of tomorrow" {...seq(BEATS[2].from, BEATS[2].to)}>
        <Shot2 />
      </Sequence>
      <Sequence name="Greeting" {...seq(BEATS[3].from, BEATS[3].to)}>
        <Shot3 />
      </Sequence>
      <Sequence {...seq(0, BEATS[2].to)} layout="none">
        <Petals seed="all" count={12} />
      </Sequence>
      <Sequence name="End" from={f(END_START)}>
        <Dissolve>
          <BrandEnd line="Celebrate every little dream" button="Try Pickle" />
        </Dissolve>
      </Sequence>
      <Sequence from={0} durationInFrames={f(END_START)} layout="none">
        <Grain opacity={0.08} vignette={0.4} />
        <AiTag />
      </Sequence>
      <Soundtrack music="dreamy" lines={lines} voDir="vo/tribute" fadeOutAt={END_START + 3.6} level={0.36} />
    </AbsoluteFill>
  );
};
