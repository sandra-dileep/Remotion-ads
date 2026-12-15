/** Short placements cut from the main Children's Day ad: 9s Story, 6s bumper, 10-slide carousel. */
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import mainVo from "../../../public/childrens-day/vo/lines.json";
import { AiTag, BODY, BrandEnd, CORAL, CREAM, DISPLAY, Flash, INK, PHOTOS, Pill, PopWords, SAFFRON, Scrim, Soundtrack, asset, arrive, clamp, ease, f, placeLines, type Arrive, type PhotoKey, type VoData } from "../kit";

const BEAT = 60 / 118;

/** "Future ___" name tag that stamps in. `still` renders it fully settled (carousel). */
const FutureTag: React.FC<{ k: PhotoKey; top: number; still?: boolean; size?: number }> = ({ k, top, still, size = 104 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = PHOTOS[k];
  const s = still ? 1 : spring({ frame: frame - 4, fps, config: { damping: 10, stiffness: 190, mass: 0.6 } });
  return (
    <div style={{ position: "absolute", left: 72, top, rotate: "-4deg", scale: s, transformOrigin: "0% 100%", opacity: Math.min(1, s * 2) }}>
      <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: size * 0.5, color: "#fff", lineHeight: 1, marginLeft: 8, textShadow: "0 3px 16px rgba(0,0,0,0.4)" }}>Future</div>
      <div style={{ display: "inline-flex", alignItems: "center", gap: 18, marginTop: 6, padding: "6px 34px 2px", borderRadius: 26, background: p.color, color: "#fff", fontFamily: DISPLAY, fontWeight: 800, fontSize: size, lineHeight: 1.1, boxShadow: "0 18px 40px rgba(0,0,0,0.3)" }}>
        {p.role}
        <span style={{ fontSize: size * 0.73 }}>{p.emoji}</span>
      </div>
    </div>
  );
};

const Shot: React.FC<{ k: PhotoKey; kind: Arrive; len: number }> = ({ k, kind, len }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, 8], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={arrive(kind, p)}>
      <Img src={asset(PHOTOS[k].src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 35%", scale: 1.04 + 0.06 * (frame / len) }} />
      <Scrim top={0.3} bottom={0.65} />
      <FutureTag k={k} top={1150} />
    </AbsoluteFill>
  );
};

/* ---------- 9s Story ---------- */

const STORY_KIDS: PhotoKey[] = ["pilot", "doctor", "soldier", "coder", "athlete"];
const STORY_EACH = BEAT * 1.5;
const STORY_HOOK = 2.6;
const STORY_END = STORY_HOOK + STORY_KIDS.length * STORY_EACH;
export const STORY_TOTAL = STORY_END + 2.6;

export const Story9: React.FC = () => {
  const vo = mainVo as VoData;
  const lines = placeLines(
    [
      { id: "L1", at: 0.3, text: "" },
      { id: "L7", at: STORY_END + 0.3, text: "" },
    ],
    vo,
  );
  const kinds: Arrive[] = ["pop", "right", "circle", "up", "zoom"];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence name="Hook" durationInFrames={f(STORY_HOOK)}>
        <AbsoluteFill>
          <OffthreadVideo src={asset("dreamer.mp4")} trimBefore={f(4.4)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          <Scrim top={0} bottom={0.75} />
          <div style={{ position: "absolute", left: 72, top: 1060, width: 936 }}>
            <Pill delay={2}>🎈 Children's Day</Pill>
            <div style={{ height: 22 }} />
            <PopWords text="Every child has a big dream." size={108} delay={5} highlight={["big", "dream."]} stagger={2} />
          </div>
        </AbsoluteFill>
      </Sequence>
      {STORY_KIDS.map((k, i) => (
        <Sequence key={k} name={k} from={f(STORY_HOOK + i * STORY_EACH)} durationInFrames={f(STORY_EACH) + 1}>
          <Shot k={k} kind={kinds[i]} len={f(STORY_EACH)} />
        </Sequence>
      ))}
      <Sequence name="End" from={f(STORY_END)}>
        <BrandEnd line="Turn their photo into their dream" button="Try now" />
      </Sequence>
      <Flash at={f(STORY_HOOK)} />
      <Sequence from={f(STORY_HOOK)} durationInFrames={f(STORY_END - STORY_HOOK)} layout="none">
        <AiTag />
      </Sequence>
      <Soundtrack music="upbeat" lines={lines} voDir="vo" fadeOutAt={STORY_TOTAL} sfx={STORY_KIDS.map((_, i) => ({ file: "pop.wav", at: STORY_HOOK + i * STORY_EACH + 0.13, volume: 0.25 }))} />
    </AbsoluteFill>
  );
};

/* ---------- 6s bumper ---------- */

const BUMP_KIDS: PhotoKey[] = ["pilot", "doctor", "designer"];
const BUMP_EACH = BEAT * 2;
const BUMP_END = BUMP_KIDS.length * BUMP_EACH + 0.4;
export const BUMPER_TOTAL = 6;

export const Bumper6: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {BUMP_KIDS.map((k, i) => (
        <Sequence key={k} name={k} from={f(i * BUMP_EACH)} durationInFrames={f(BUMP_EACH + (i === BUMP_KIDS.length - 1 ? 0.4 : 0)) + 1}>
          <Shot k={k} kind={i ? "right" : "pop"} len={f(BUMP_EACH)} />
        </Sequence>
      ))}
      <div style={{ position: "absolute", left: 72, top: 270, opacity: interpolate(frame, [0, 6, f(BUMP_END) - 6, f(BUMP_END)], [0, 1, 1, 0], clamp) }}>
        <Pill bg="#fff" color={INK}>🎈 Happy Children's Day</Pill>
      </div>
      <Sequence name="End" from={f(BUMP_END)}>
        <BrandEnd line="One photo. Any dream." button="Try Pickle" />
      </Sequence>
      <Sequence durationInFrames={f(BUMP_END)} layout="none">
        <AiTag />
      </Sequence>
      <Soundtrack music="upbeat" fadeOutAt={BUMPER_TOTAL} level={0.4} sfx={BUMP_KIDS.map((_, i) => ({ file: "pop.wav", at: i * BUMP_EACH + 0.13, volume: 0.28 }))} />
    </AbsoluteFill>
  );
};

/* ---------- carousel (1080 x 1350, one frame per slide) ---------- */

const SLIDE_KIDS: PhotoKey[] = ["teacher", "pilot", "soldier", "doctor", "coder", "designer", "athlete"];
export const CAROUSEL_SLIDES = SLIDE_KIDS.length + 3;

const Dots: React.FC<{ i: number; light?: boolean }> = ({ i, light }) => (
  <div style={{ position: "absolute", left: 0, bottom: 44, width: 1080, display: "flex", justifyContent: "center", gap: 10 }}>
    {Array.from({ length: CAROUSEL_SLIDES }).map((_, k) => (
      <div key={k} style={{ width: k === i ? 34 : 12, height: 12, borderRadius: 6, background: k === i ? CORAL : light ? "rgba(27,27,47,0.18)" : "rgba(255,255,255,0.6)", boxShadow: "0 1px 4px rgba(0,0,0,0.3)" }} />
    ))}
  </div>
);

export const Carousel: React.FC = () => {
  const i = useCurrentFrame();
  if (i === 0)
    return (
      <AbsoluteFill style={{ background: `repeating-linear-gradient(135deg, ${SAFFRON} 0 60px, #FFC533 60px 120px)` }}>
        <div style={{ position: "absolute", left: 60, top: 470, width: 960, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14 }}>
          {(["teacher", "pilot", "doctor", "designer"] as PhotoKey[]).map((k, n) => (
            <Img key={k} src={asset(PHOTOS[k].src)} style={{ width: "100%", height: 400, objectFit: "cover", borderRadius: 22, border: "6px solid #fff", rotate: `${(n % 2 ? 1 : -1) * 3}deg`, boxShadow: "0 14px 30px rgba(80,40,0,0.3)" }} />
          ))}
        </div>
        <div style={{ position: "absolute", left: 0, top: 120, width: 1080, textAlign: "center" }}>
          <div style={{ display: "inline-block", padding: "10px 26px", borderRadius: 999, background: INK, color: "#fff", fontFamily: BODY, fontWeight: 800, fontSize: 30, letterSpacing: "0.06em", textTransform: "uppercase" }}>🎈 Children's Day special</div>
          <div style={{ marginTop: 28, fontFamily: DISPLAY, fontWeight: 800, fontSize: 112, lineHeight: 1.02, color: INK }}>
            What will they <span style={{ color: CORAL }}>become?</span>
          </div>
        </div>
        <div style={{ position: "absolute", left: 0, top: 960, width: 1080, textAlign: "center", fontFamily: BODY, fontWeight: 800, fontSize: 44, color: INK }}>Swipe to see their dreams →</div>
        <Dots i={0} />
      </AbsoluteFill>
    );
  if (i <= SLIDE_KIDS.length) {
    const k = SLIDE_KIDS[i - 1];
    return (
      <AbsoluteFill>
        <Img src={asset(PHOTOS[k].src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 30%" }} />
        <Scrim top={0.25} bottom={0.7} bottomSpan={45} />
        <FutureTag k={k} top={950} still size={110} />
        <div style={{ position: "absolute", right: 48, top: 44, padding: "6px 14px", borderRadius: 10, background: "rgba(0,0,0,0.4)", color: "#fff", fontFamily: BODY, fontWeight: 600, fontSize: 20 }}>AI-generated</div>
        <Dots i={i} />
      </AbsoluteFill>
    );
  }
  if (i === SLIDE_KIDS.length + 1)
    return (
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 90% 60% at 50% 45%, #fff 0%, ${CREAM} 55%, #FFE2B8 100%)`, alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 104, lineHeight: 1.04, color: INK, width: 900 }}>
          How it <span style={{ color: CORAL }}>works</span>
        </div>
        {["Pick a dream template", "Add one photo of your child", "Get their dream portrait ✨"].map((s, n) => (
          <div key={s} style={{ marginTop: n ? 22 : 60, display: "flex", alignItems: "center", gap: 26, width: 820, padding: "26px 34px", borderRadius: 30, background: "#fff", boxShadow: "0 14px 34px rgba(80,40,0,0.12)", textAlign: "left" }}>
            <div style={{ width: 76, height: 76, borderRadius: 38, flex: "none", background: CORAL, color: "#fff", fontFamily: DISPLAY, fontWeight: 800, fontSize: 44, display: "flex", alignItems: "center", justifyContent: "center", paddingTop: 6 }}>{n + 1}</div>
            <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 42, color: INK }}>{s}</div>
          </div>
        ))}
        <Dots i={i} light />
      </AbsoluteFill>
    );
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 60% at 50% 45%, #fff 0%, ${CREAM} 60%, #FFE2B8 100%)`, alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      <Img src={asset("app-logo-trim.png")} style={{ width: 620, height: 166, objectFit: "contain", mixBlendMode: "multiply", marginBottom: 30 }} />
      <div style={{ marginTop: 20, fontFamily: DISPLAY, fontWeight: 800, fontSize: 76, lineHeight: 1.06, color: INK, width: 900 }}>Turn their photo into their dream</div>
      <div style={{ marginTop: 40, padding: "22px 64px", borderRadius: 999, background: CORAL, color: "#fff", fontFamily: BODY, fontWeight: 800, fontSize: 42 }}>Try Pickle today</div>
      <Img src={asset("store-badges.png")} style={{ marginTop: 40, width: 420, borderRadius: 28 }} />
      <div style={{ marginTop: 36, fontFamily: BODY, fontWeight: 600, fontSize: 22, letterSpacing: "0.2em", color: "rgba(27,27,47,0.55)" }}>MADE WITH AI · HAPPY CHILDREN'S DAY</div>
      <Dots i={i} light />
    </AbsoluteFill>
  );
};
