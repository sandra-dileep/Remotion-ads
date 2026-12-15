import React from "react";
import { AbsoluteFill, Easing, Img, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import voData from "../../../public/childrens-day/vo/week/lines.json";
import { AiTag, BODY, BrandEnd, CORAL, Confetti, DISPLAY, Flash, INK, PHOTOS, Scrim, Soundtrack, asset, clamp, ease, f, placeLines, type VoData } from "../kit";
import { DAYS, DAY_SEC, END_START, HOOK, LINES, SUNDAY } from "./script";

const RED = "#E63946";

/** Hook: a notes-app card; the title types itself, the list waits. */
const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const title = "My 6-year-old's career plans this week:";
  const chars = Math.floor(interpolate(frame, [6, 44], [0, title.length], clamp));
  const card = spring({ frame, fps, config: { damping: 15, stiffness: 140 } });
  const caret = Math.floor(frame / 8) % 2 === 0;
  return (
    <AbsoluteFill style={{ background: "#F4F1EA" }}>
      <div style={{ position: "absolute", left: 80, top: 420, width: 920, height: 1000, borderRadius: 44, background: "#fff", boxShadow: "0 30px 80px rgba(0,0,0,0.12)", padding: "56px 60px", scale: 0.9 + 0.1 * card, opacity: card, rotate: `${(1 - card) * -3}deg` }}>
        <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 26, color: "#E0A000", letterSpacing: "0.04em" }}>‹ Notes</div>
        <div style={{ marginTop: 34, fontFamily: BODY, fontWeight: 800, fontSize: 70, lineHeight: 1.12, color: INK, letterSpacing: "-0.02em" }}>
          {title.slice(0, chars)}
          <span style={{ opacity: caret ? 1 : 0, color: "#E0A000", fontWeight: 400 }}>|</span>
        </div>
        {DAYS.map((d, i) => (
          <div key={d.day} style={{ marginTop: i ? 14 : 44, display: "flex", gap: 16, alignItems: "center", fontFamily: BODY, fontSize: 36, color: "rgba(27,27,47,0.28)" }}>
            <div style={{ width: 30, height: 30, borderRadius: 15, border: "3px solid rgba(27,27,47,0.2)" }} />
            {d.day}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Tear-off calendar page that drops in from the top. */
const CalendarPage: React.FC<{ day: string; idx: number }> = ({ day, idx }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 10, stiffness: 170, mass: 0.7 } });
  return (
    <div style={{ position: "absolute", left: 72, top: 262, width: 330, borderRadius: 26, overflow: "hidden", background: "#fff", boxShadow: "0 20px 50px rgba(0,0,0,0.35)", translate: `0px ${(1 - s) * -420}px`, rotate: `${-5 + (idx % 2) * 3}deg` }}>
      <div style={{ background: RED, color: "#fff", fontFamily: BODY, fontWeight: 800, fontSize: 30, letterSpacing: "0.14em", textTransform: "uppercase", textAlign: "center", padding: "14px 0" }}>{day}</div>
      <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 120, lineHeight: 1.05, color: INK, textAlign: "center", padding: "10px 0 0" }}>{String(9 + idx).padStart(2, "0")}</div>
      <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 22, letterSpacing: "0.2em", color: "rgba(27,27,47,0.5)", textAlign: "center", paddingBottom: 18 }}>NOVEMBER</div>
    </div>
  );
};

const Day: React.FC<{ i: number }> = ({ i }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const d = DAYS[i];
  const p = PHOTOS[d.photo];
  const len = DAY_SEC * 30;
  const role = spring({ frame: frame - 4, fps, config: { damping: 10, stiffness: 200, mass: 0.6 } });
  const joke = interpolate(frame, [12, 20], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill>
      <Img src={asset(p.src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 35%", scale: 1.12 - 0.08 * interpolate(frame, [0, len], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) }) }} />
      <Scrim top={0.35} bottom={0.7} bottomSpan={45} />
      <CalendarPage day={d.day} idx={i} />
      <div style={{ position: "absolute", left: 72, top: 1130, scale: role, transformOrigin: "0% 100%", opacity: Math.min(1, role * 2) }}>
        <div style={{ display: "inline-flex", gap: 16, alignItems: "center", padding: "6px 30px 0", borderRadius: 24, background: p.color, color: "#fff", fontFamily: DISPLAY, fontWeight: 800, fontSize: 100, lineHeight: 1.12, boxShadow: "0 16px 40px rgba(0,0,0,0.3)" }}>
          {p.role}
          <span style={{ fontSize: 72 }}>{p.emoji}</span>
        </div>
      </div>
      <div style={{ position: "absolute", left: 72, top: 1300, width: 936, opacity: joke, translate: `0px ${(1 - joke) * 20}px` }}>
        <span style={{ fontFamily: BODY, fontWeight: 700, fontSize: 44, lineHeight: 1.45, color: INK, background: "#fff", padding: "6px 16px", borderRadius: 10, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>({d.joke})</span>
      </div>
    </AbsoluteFill>
  );
};

/** Sunday: every look slams in as a grid. */
const Sunday: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const head = spring({ frame, fps, config: { damping: 9, stiffness: 220, mass: 0.6 } });
  return (
    <AbsoluteFill style={{ background: INK }}>
      <div style={{ position: "absolute", left: 30, top: 520, width: 1020, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
        {DAYS.map((d, i) => {
          const s = interpolate(frame, [3 + i * 2, 11 + i * 2], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.8)) });
          return <Img key={d.day} src={asset(PHOTOS[d.photo].src)} style={{ width: "100%", height: 460, objectFit: "cover", borderRadius: 22, scale: s, opacity: Math.min(1, s * 2) }} />;
        })}
      </div>
      <div style={{ position: "absolute", left: 0, top: 262, width: 1080, textAlign: "center", scale: 0.5 + 0.5 * head, opacity: Math.min(1, head * 2) }}>
        <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 34, letterSpacing: "0.2em", color: RED, textTransform: "uppercase" }}>Sunday</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 132, color: "#fff", lineHeight: 1.05 }}>
          All of them<span style={{ color: CORAL }}>.</span>
        </div>
      </div>
      <Confetti seed="sun" x={540} y={1000} count={80} delay={14} />
    </AbsoluteFill>
  );
};

export const CareerWeek: React.FC = () => {
  const lines = placeLines(LINES, voData as VoData);
  const seq = (from: number, to: number) => ({ from: f(from), durationInFrames: f(to - from) });
  const sfx = [...DAYS.map((_, i) => ({ file: "pop.wav", at: HOOK + i * DAY_SEC + 0.12, volume: 0.28 })), { file: "hit.wav", at: SUNDAY, volume: 0.4 }, { file: "whoosh.wav", at: HOOK - 0.2, volume: 0.3 }];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence name="Hook" {...seq(0, HOOK)}>
        <Hook />
      </Sequence>
      {DAYS.map((d, i) => (
        <Sequence key={d.day} name={d.day} {...seq(HOOK + i * DAY_SEC, HOOK + (i + 1) * DAY_SEC + 0.02)}>
          <Day i={i} />
        </Sequence>
      ))}
      <Sequence name="Sunday" {...seq(SUNDAY, END_START)}>
        <Sunday />
      </Sequence>
      <Sequence name="End" from={f(END_START)}>
        <BrandEnd line="One photo. Every dream." button="Try Pickle" />
      </Sequence>
      {DAYS.map((_, i) => (
        <Flash key={i} at={f(HOOK + i * DAY_SEC)} strength={0.55} />
      ))}
      <Flash at={f(SUNDAY)} color={CORAL} strength={0.9} />
      <Sequence {...seq(HOOK, END_START)} layout="none">
        <AiTag />
      </Sequence>
      <Soundtrack music="funny" lines={lines} voDir="vo/week" fadeOutAt={END_START + 3.8} sfx={sfx} level={0.32} />
    </AbsoluteFill>
  );
};
