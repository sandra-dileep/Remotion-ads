import React from "react";
import { AbsoluteFill, Easing, Img, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import voData from "../../../public/childrens-day/vo/guess/lines.json";
import { AiTag, BODY, BrandEnd, CORAL, Confetti, DISPLAY, Flash, INK, PHOTOS, Pill, PopWords, SAFFRON, Scrim, Soundtrack, asset, clamp, ease, f, placeLines, type VoData } from "../kit";
import { ASK_START, BPM, END_START, HOOK, LINES, RAPID, RAPID_EACH, RAPID_START, REVEAL_AT, ROUNDS, ROUND_SEC } from "./script";

const BEAT = 60 / BPM;
const STRIPES = `repeating-linear-gradient(135deg, ${SAFFRON} 0 60px, #FFC533 60px 120px)`;

/** Hook: three frosted "mystery cards" fan out over a sunburst. */
const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cards = ["pilot", "doctor", "designer"] as const;
  return (
    <AbsoluteFill style={{ background: STRIPES }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 55%, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0) 60%)" }} />
      {cards.map((c, i) => {
        const s = spring({ frame: frame - 6 - i * 4, fps, config: { damping: 12, stiffness: 120 } });
        const rot = (i - 1) * 12 * s;
        return (
          <div key={c} style={{ position: "absolute", left: 540 - 190, top: 700, width: 380, height: 600, borderRadius: 36, overflow: "hidden", border: "10px solid #fff", boxShadow: "0 30px 70px rgba(80,40,0,0.35)", rotate: `${rot}deg`, translate: `${(i - 1) * 250 * s}px ${(1 - s) * 500 + Math.abs(i - 1) * 40}px`, zIndex: i === 1 ? 2 : 1 }}>
            <Img src={asset(PHOTOS[c].src)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "blur(26px) saturate(0.6) brightness(1.1)", scale: 1.2 }} />
            <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", fontFamily: DISPLAY, fontWeight: 800, fontSize: 220, color: "#fff", textShadow: "0 8px 30px rgba(0,0,0,0.25)" }}>?</AbsoluteFill>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 0, top: 290, width: 1080 }}>
        <PopWords text="Guess the dream 👀" size={124} color={INK} align="center" highlight={["dream"]} hlColor={CORAL} delay={2} />
        <div style={{ height: 18 }} />
        <div style={{ display: "flex", justifyContent: "center" }}>
          <Pill bg={INK} color="#fff" delay={12} origin="50% 50%">Children's Day edition</Pill>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Beat-locked 3-2-1 ring. `start` is the frame the countdown begins. */
const Countdown: React.FC<{ start: number }> = ({ start }) => {
  const frame = useCurrentFrame();
  const beatF = BEAT * 30;
  const k = Math.floor((frame - start) / beatF);
  if (k < 0 || k > 2) return null;
  const local = (frame - start - k * beatF) / beatF;
  const pop = interpolate(local, [0, 0.25], [1.5, 1], { ...clamp, easing: ease });
  return (
    <div style={{ position: "absolute", left: 540 - 130, top: 830, width: 260, height: 260, borderRadius: 130, background: "rgba(255,255,255,0.92)", display: "flex", alignItems: "center", justifyContent: "center", scale: pop, boxShadow: "0 20px 60px rgba(0,0,0,0.3)" }}>
      <svg width={260} height={260} style={{ position: "absolute", rotate: "-90deg" }}>
        <circle cx={130} cy={130} r={118} stroke={CORAL} strokeWidth={14} fill="none" strokeDasharray={2 * Math.PI * 118} strokeDashoffset={2 * Math.PI * 118 * local} strokeLinecap="round" />
      </svg>
      <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 170, color: INK, lineHeight: 1, marginTop: 20 }}>{3 - k}</div>
    </div>
  );
};

const Round: React.FC<{ i: number }> = ({ i }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const r = ROUNDS[i];
  const p = PHOTOS[r.photo];
  const rev = f(REVEAL_AT);
  const clear = interpolate(frame, [rev - 2, rev + 6], [0, 1], { ...clamp, easing: ease });
  const tag = spring({ frame: frame - rev - 2, fps, config: { damping: 9, stiffness: 200, mass: 0.6 } });
  const enter = interpolate(frame, [0, 10], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ background: "#000", clipPath: `circle(${enter * 120}% at 50% 50%)` }}>
      <AbsoluteFill style={{ scale: 1.15 - 0.1 * clear + 0.03 * (frame / (ROUND_SEC * 30)) }}>
        <Img src={asset(p.src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 35%", filter: `blur(${(1 - clear) * 40}px) saturate(${0.5 + 0.5 * clear}) brightness(${1.05 - 0.05 * clear})` }} />
      </AbsoluteFill>
      <Scrim top={0.5} bottom={0.65} />
      {/* round header */}
      <div style={{ position: "absolute", left: 72, top: 270, display: "flex", alignItems: "center", gap: 16 }}>
        <Pill bg="#fff" color={INK} size={28}>Round {i + 1} / 3</Pill>
      </div>
      {/* hint card */}
      <div style={{ position: "absolute", left: 72, top: 360, width: 936 }}>
        <PopWords text={`Hint: ${r.hint} ${r.hintEmoji}`} size={84} delay={3} highlight={["Hint"]} />
      </div>
      {frame < rev && <Countdown start={f(1.4)} />}
      {frame >= rev - 1 && (
        <div style={{ position: "absolute", left: 72, top: 1170, rotate: "-4deg", scale: tag, transformOrigin: "0% 100%", opacity: Math.min(1, tag * 2) }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 52, color: "#fff", marginLeft: 8, textShadow: "0 3px 16px rgba(0,0,0,0.45)" }}>It's a…</div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 18, padding: "6px 34px 2px", borderRadius: 26, background: p.color, color: "#fff", fontFamily: DISPLAY, fontWeight: 800, fontSize: r.photo === "designer" ? 92 : 112, lineHeight: 1.1, boxShadow: "0 18px 40px rgba(0,0,0,0.3)" }}>
            {r.photo === "designer" ? "Fashion Designer" : p.role}
            <span style={{ fontSize: 76 }}>{p.emoji}</span>
          </div>
        </div>
      )}
      <Flash at={rev} strength={0.8} />
      <Confetti seed={`g${i}`} x={540} y={1150} count={60} delay={rev + 2} />
    </AbsoluteFill>
  );
};

/** Bonus: four more answers, one per beat. */
const Rapid: React.FC = () => {
  const frame = useCurrentFrame();
  const len = RAPID_EACH * 30;
  const k = Math.min(RAPID.length - 1, Math.floor(frame / len));
  const p = PHOTOS[RAPID[k]];
  const local = frame - k * len;
  const s = interpolate(local, [0, 6], [1.25, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Img src={asset(p.src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 35%", scale: s }} />
      <Scrim top={0.5} bottom={0.6} />
      <div style={{ position: "absolute", left: 0, top: 290, width: 1080, textAlign: "center", fontFamily: DISPLAY, fontWeight: 800, fontSize: 72, color: "#fff", textShadow: "0 4px 24px rgba(0,0,0,0.4)" }}>Bonus round ⚡</div>
      <div style={{ position: "absolute", left: 0, top: 1200, width: 1080, display: "flex", justifyContent: "center" }}>
        <div style={{ padding: "8px 36px 2px", borderRadius: 26, background: p.color, color: "#fff", fontFamily: DISPLAY, fontWeight: 800, fontSize: 104, scale: interpolate(local, [0, 5], [0.6, 1], { ...clamp, easing: Easing.out(Easing.back(2)) }) }}>
          {p.role} {p.emoji}
        </div>
      </div>
      <Flash at={Math.round(k * len)} strength={k ? 0.6 : 0} />
    </AbsoluteFill>
  );
};

/** Engagement ask: comment prompt with a bouncing finger. */
const Ask: React.FC = () => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame / 4) * 14;
  const tiles = ["teacher", "pilot", "soldier", "doctor", "coder", "designer"] as const;
  return (
    <AbsoluteFill style={{ background: STRIPES }}>
      <div style={{ position: "absolute", left: 60, top: 640, width: 960, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 18 }}>
        {tiles.map((t, i) => {
          const s = interpolate(frame, [i * 2, i * 2 + 10], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
          return <Img key={t} src={asset(PHOTOS[t].src)} style={{ width: "100%", height: 400, objectFit: "cover", borderRadius: 24, border: "6px solid #fff", scale: s, rotate: `${(i % 2 ? 1 : -1) * 2}deg`, boxShadow: "0 14px 34px rgba(80,40,0,0.25)" }} />;
        })}
      </div>
      <div style={{ position: "absolute", left: 0, top: 290, width: 1080 }}>
        <PopWords text="What's YOUR child's dream?" size={96} color={INK} align="center" highlight={["YOUR"]} hlColor={CORAL} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 1520 - 60 + bob, width: 1080, textAlign: "center", fontFamily: BODY, fontWeight: 800, fontSize: 44, color: INK }}>Tell us in the comments 👇</div>
    </AbsoluteFill>
  );
};

export const GuessTheDream: React.FC = () => {
  const lines = placeLines(LINES, voData as VoData);
  const seq = (from: number, to: number) => ({ from: f(from), durationInFrames: f(to - from) });
  const sfx = [
    ...ROUNDS.flatMap((_, i) => [
      ...[0, 1, 2].map((b) => ({ file: "pop.wav", at: HOOK + i * ROUND_SEC + 1.4 + b * BEAT, volume: 0.22 })),
      { file: "chime.wav", at: HOOK + i * ROUND_SEC + REVEAL_AT, volume: 0.35 },
    ]),
    ...RAPID.map((_, i) => ({ file: "whoosh.wav", at: RAPID_START + i * RAPID_EACH - 0.15, volume: 0.25 })),
    { file: "whoosh.wav", at: HOOK - 0.2, volume: 0.3 },
  ];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence name="Hook" {...seq(0, HOOK)}>
        <Hook />
      </Sequence>
      {ROUNDS.map((_, i) => (
        <Sequence key={i} name={`Round ${i + 1}`} {...seq(HOOK + i * ROUND_SEC, HOOK + (i + 1) * ROUND_SEC)}>
          <Round i={i} />
        </Sequence>
      ))}
      <Sequence name="Bonus" {...seq(RAPID_START, ASK_START)}>
        <Rapid />
      </Sequence>
      <Sequence name="Ask" {...seq(ASK_START, END_START)}>
        <Ask />
      </Sequence>
      <Sequence name="End" from={f(END_START)}>
        <BrandEnd line="Turn their dream into a photo" button="Try Pickle" />
      </Sequence>
      <Sequence {...seq(HOOK, ASK_START)} layout="none">
        <AiTag />
      </Sequence>
      <Soundtrack music="upbeat" lines={lines} voDir="vo/guess" fadeOutAt={END_START + 3.4} sfx={sfx} />
    </AbsoluteFill>
  );
};
