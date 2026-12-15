import React from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import voData from "../../../public/childrens-day/vo/chalk/lines.json";
import { AiTag, BrandEnd, CHALK, PHOTOS, SAFFRON, Soundtrack, Subtitles, asset, clamp, ease, f, placeLines, type VoData } from "../kit";
import { DREAMS, DREAM_SEC, END_START, FINALE, INTRO, LINES } from "./script";

const CHALK_WHITE = "rgba(250,250,245,0.94)";
const DOODLES: Record<string, string[]> = {
  plane: [
    "M60 225 L335 165 Q372 158 366 180 L332 198 L62 236 Z",
    "M185 192 L128 92 L158 86 L236 182",
    "M205 208 L156 305 L186 310 L256 202",
    "M80 224 L58 172 L80 169 L110 218",
    "M250 120 Q290 110 310 125 M270 300 Q300 290 330 300",
  ],
  heart: ["M200 330 C 60 240 60 120 140 110 C 175 105 195 130 200 150 C 205 130 225 105 260 110 C 340 120 340 240 200 330 Z", "M200 180 L200 262", "M160 221 L240 221", "M60 90 L75 70 M340 80 L325 60 M350 300 L370 315"],
  book: ["M200 120 Q140 90 70 110 L70 300 Q140 280 200 310 Q260 280 330 300 L330 110 Q260 90 200 120 Z", "M200 120 L200 310", "M95 150 Q140 140 180 155", "M95 190 Q140 180 180 195", "M220 155 Q260 140 305 150", "M220 195 Q260 180 305 190", "M95 230 Q140 220 180 235"],
  pencil: ["M90 310 L110 250 L290 70 L330 110 L150 290 Z", "M110 250 L150 290", "M270 90 L310 130", "M90 310 L102 280 L120 298 Z", "M320 260 L332 290 L365 292 L340 312 L348 345 L320 327 L292 345 L300 312 L275 292 L308 290 Z"],
};

/** Chalkboard: deep green slate, dust, soft centre light, wooden frame. */
const Board: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 65% at 50% 45%, #2f4a3c 0%, #213529 60%, #17261d 100%)" }}>
    <svg width="100%" height="100%" style={{ position: "absolute", opacity: 0.18, mixBlendMode: "screen" }}>
      <filter id="dust">
        <feTurbulence type="fractalNoise" baseFrequency="0.012 0.04" numOctaves={3} seed={7} />
        <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 -0.3" />
      </filter>
      <rect width="100%" height="100%" filter="url(#dust)" />
    </svg>
    <AbsoluteFill style={{ boxShadow: "inset 0 0 0 26px #7b4f2c, inset 0 0 0 30px #5a3820, inset 0 0 120px rgba(0,0,0,0.55)" }} />
    {children}
  </AbsoluteFill>
);

/** Rough-edged chalk strokes that draw themselves over `dur` frames. */
const Doodle: React.FC<{ name: string; x: number; y: number; size: number; delay?: number; dur?: number; opacity?: number }> = ({ name, x, y, size, delay = 0, dur = 34, opacity = 1 }) => {
  const frame = useCurrentFrame();
  const paths = DOODLES[name];
  return (
    <svg viewBox="0 0 400 400" width={size} height={size} style={{ position: "absolute", left: x, top: y, opacity, overflow: "visible" }}>
      <filter id={`rough-${name}`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={3} />
        <feDisplacementMap in="SourceGraphic" scale={4} />
      </filter>
      {paths.map((d, i) => {
        const s = delay + (i * dur) / paths.length;
        const p = interpolate(frame, [s, s + dur / paths.length + 4], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
        return <path key={i} d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} stroke={CHALK_WHITE} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" filter={`url(#rough-${name})`} />;
      })}
    </svg>
  );
};

/** Handwritten chalk line revealed left to right, like it is being written. */
const ChalkText: React.FC<{ text: string; size: number; delay?: number; dur?: number; color?: string; top: number; underline?: boolean }> = ({ text, size, delay = 0, dur = 24, color = CHALK_WHITE, top, underline }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + dur], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const u = interpolate(frame, [delay + dur, delay + dur + 10], [0, 1], { ...clamp, easing: ease });
  return (
    <div style={{ position: "absolute", left: 0, top, width: 1080, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ fontFamily: CHALK, fontWeight: 700, fontSize: size, color, lineHeight: 1.1, textAlign: "center", clipPath: `inset(-20% ${(1 - p) * 100}% -20% 0)`, textShadow: "0 0 2px rgba(255,255,255,0.5)", padding: "0 60px" }}>{text}</div>
      {underline && (
        <svg width={520} height={30} style={{ marginTop: 4 }}>
          <path d="M10 18 Q260 2 510 16" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - u} stroke={SAFFRON} strokeWidth={7} strokeLinecap="round" fill="none" />
        </svg>
      )}
    </div>
  );
};

/** A taped polaroid that drops onto the board and develops from white. */
const Polaroid: React.FC<{ src: string; w: number; x: number; y: number; rot: number; delay: number; develop?: number }> = ({ src, w, x, y, rot, delay, develop = 30 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 14, stiffness: 120 } });
  const dev = interpolate(frame, [delay + 4, delay + 4 + develop], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const h = w * 1.25;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, padding: w * 0.045, paddingBottom: w * 0.16, background: "#fbfaf6", boxShadow: "0 24px 50px rgba(0,0,0,0.45)", rotate: `${rot + (1 - s) * 14}deg`, scale: 0.6 + 0.4 * s, opacity: Math.min(1, s * 2.5), translate: `0px ${(1 - s) * -160}px` }}>
      <div style={{ position: "absolute", left: "50%", top: -18, width: w * 0.32, height: 44, translate: "-50% 0", rotate: "-3deg", background: "rgba(255,236,170,0.75)", boxShadow: "0 2px 6px rgba(0,0,0,0.15)" }} />
      <Img src={src} style={{ width: "100%", height: h, objectFit: "cover", objectPosition: "50% 30%", display: "block", filter: `brightness(${1 + (1 - dev) * 1.6}) saturate(${dev}) contrast(${0.7 + 0.3 * dev})` }} />
    </div>
  );
};

/** Intro: the dreamer video; the camera dives into her chalk thought bubble. */
const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const dive0 = f(2.2);
  const dive = interpolate(frame, [dive0 - 14, dive0], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  return (
    <AbsoluteFill>
      <Board>
        <Doodle name="pencil" x={90} y={1180} size={200} delay={dive0 + 4} dur={20} opacity={0.5} />
        <Doodle name="plane" x={770} y={1160} size={220} delay={dive0 + 8} dur={20} opacity={0.5} />
        <ChalkText text="When I grow up, I want to be…" size={92} top={640} delay={dive0 + 2} dur={26} underline />
      </Board>
      {frame < dive0 + 6 && (
        <AbsoluteFill style={{ opacity: interpolate(frame, [dive0 - 2, dive0 + 6], [1, 0], clamp) }}>
          <AbsoluteFill style={{ scale: 1 + 0.04 * (frame / dive0) + 2.6 * dive, transformOrigin: "78% 10%" }}>
            <OffthreadVideo src={asset("dreamer.mp4")} trimBefore={f(4.6)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </AbsoluteFill>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

const POS = [
  { x: 170, y: 520, rot: -5 },
  { x: 580, y: 545, rot: 4 },
  { x: 160, y: 960, rot: 3 },
  { x: 590, y: 985, rot: -4 },
];

const Dream: React.FC<{ i: number }> = ({ i }) => {
  const frame = useCurrentFrame();
  const d = DREAMS[i];
  const move = interpolate(frame, [34, 50], [0, 1], { ...clamp, easing: ease });
  return (
    <Board>
      <ChalkText text={`Some want to ${d.word}.`} size={100} top={300} delay={2} dur={20} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", translate: `${move * (i % 2 ? 470 : -150)}px ${move * 700}px`, scale: 1 - 0.55 * move }}>
        <Doodle name={d.doodle} x={240} y={560} size={600} delay={4} dur={30} />
      </div>
      <Polaroid src={asset(PHOTOS[d.photo].src)} w={500} x={i % 2 ? 180 : 400} y={500} rot={i % 2 ? -4 : 4} delay={38} />
      {/* small chalk sparkles */}
      {[0, 1, 2].map((k) => {
        const p = interpolate(frame, [50 + k * 5, 62 + k * 5], [0, 1], clamp);
        return <div key={k} style={{ position: "absolute", left: 200 + random(`s${i}${k}`) * 680, top: 470 + random(`t${i}${k}`) * 820, fontFamily: CHALK, fontSize: 60, color: SAFFRON, opacity: p * (1 - interpolate(frame, [80, 100], [0, 1], clamp)), scale: p }}>✦</div>;
      })}
    </Board>
  );
};

/** Finale: all four dreams pinned to the board, chalk greeting. */
const Finale: React.FC = () => (
  <Board>
    <ChalkText text="Happy Children's Day" size={104} top={290} delay={2} dur={22} color="#FFE7A3" underline />
    {DREAMS.map((d, i) => (
      <Polaroid key={d.photo} src={asset(PHOTOS[d.photo].src)} w={330} x={POS[i].x} y={POS[i].y} rot={POS[i].rot} delay={4 + i * 4} develop={6} />
    ))}
  </Board>
);

export const ChalkDreams: React.FC = () => {
  const lines = placeLines(LINES, voData as VoData);
  const seq = (from: number, to: number) => ({ from: f(from), durationInFrames: f(to - from) });
  const sfx = DREAMS.map((_, i) => ({ file: "chime.wav", at: INTRO + i * DREAM_SEC + 1.3, volume: 0.18 }));
  return (
    <AbsoluteFill style={{ background: "#17261d" }}>
      <Sequence name="Intro" {...seq(0, INTRO)}>
        <Intro />
      </Sequence>
      {DREAMS.map((d, i) => (
        <Sequence key={d.photo} name={`Dream: ${d.word}`} {...seq(INTRO + i * DREAM_SEC, INTRO + (i + 1) * DREAM_SEC)}>
          <Dream i={i} />
        </Sequence>
      ))}
      <Sequence name="Finale" {...seq(FINALE, END_START)}>
        <Finale />
      </Sequence>
      <Sequence name="End" from={f(END_START)}>
        <BrandEnd line="Bring their dreams to life" button="Try Pickle" />
      </Sequence>
      <Sequence {...seq(INTRO, END_START)} layout="none">
        <AiTag top={1500} />
      </Sequence>
      <Subtitles lines={lines} font={CHALK} size={50} hidden={(t) => t < 2.2 || (t >= INTRO && t < FINALE) || t >= END_START} />
      <Soundtrack music="dreamy" lines={lines} voDir="vo/chalk" fadeOutAt={END_START + 3.6} sfx={sfx} level={0.34} />
    </AbsoluteFill>
  );
};
