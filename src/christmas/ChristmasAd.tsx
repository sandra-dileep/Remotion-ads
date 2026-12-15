/**
 * Pickle Christmas ad, 30 s, 1080x1920. Built on the reference reels (references/christmas) in four looks,
 * English or Hindi:
 *   bokeh    gift-camera    nutcracker pulls an iPhone running Pickle (camera erased from the footage), zoom into the app
 *   flatlay  tree-flatlay   flat-lay tree assembles, app demo, results collage
 *   magic    letter-reveal  letter opens, templates pop out, zoom into one, app demo
 *   phone    phone-showcase reference phone screen swapped for the Pickle recording
 *
 *   0.0 hook   4.5 app: Christmas grid   14.5 template + Create Now   19.5 results   26.2 logo + store badges
 */
import React from "react";
import { AbsoluteFill, Freeze, Img, OffthreadVideo, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { loadFont as loadScript } from "@remotion/google-fonts/KaushanScript";
import { loadFont as loadJosefin } from "@remotion/google-fonts/JosefinSans";
import { loadFont as loadCormorant } from "@remotion/google-fonts/CormorantGaramond";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadPlayfair } from "@remotion/google-fonts/PlayfairDisplay";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";
import { HINDI, clamp, ease, placeLines, type VoData } from "../childrens-day/kit";
import enVo from "../../public/christmas/vo/en/lines.json";
import hiVo from "../../public/christmas/vo/hi/lines.json";
import giftTrack from "./giftTrack.json";
import { FPS, PK, PK_CAPS, PK_MARK, PK_RESULT, T, TEXT, linesFor, type AdStyle, type Cap, type Lang } from "./script";

const { fontFamily: SCRIPT } = loadScript("normal", { weights: ["400"], subsets: ["latin"] });
const { fontFamily: SANS } = loadJosefin("normal", { weights: ["400", "600"], subsets: ["latin"] });
const { fontFamily: CORM } = loadCormorant("normal", { weights: ["500", "600", "700"], subsets: ["latin"] });

const { fontFamily: MONT } = loadMontserrat("normal", { weights: ["600", "800"], subsets: ["latin"] });


const { fontFamily: INTER } = loadInter("normal", { weights: ["600"], subsets: ["latin"] });
const { fontFamily: PLAY } = loadPlayfair("italic", { weights: ["500"], subsets: ["latin"] });

const f = (s: number) => Math.round(s * FPS);
const asset = (p: string) => staticFile(`christmas/${p}`);
const tpl = (n: string) => asset(`tpl/${n}.webp`);

const IMG = {
  gift: "the-gift-box-stack-1795170817257",
  cart: "christmas-cart-1795170893697",
  pop: "confetti-pop-1795174618631",
  orn: "christmas-reflection-in-a-silver-ornament-1795174857086",
  glow: "christmas-glow-1795158366857",
  snow: "snowman-christmas-buddy",
  fairy: "fairy-lights-in-her-hands-1795174807077",
  wonder: "christmas-wonder-1795087726197",
  bauble: "inside-the-bauble-1795170994242",
  portrait: "christmas-portrait-1795084120710",
};
const COLLAGE = [IMG.portrait, IMG.wonder, IMG.bauble, IMG.fairy, IMG.orn, IMG.glow];
const CARDS = [IMG.cart, IMG.pop, IMG.orn, IMG.glow, IMG.snow];

/* ---------- design system ---------- */

const GOLD = "#f4c76a";
const GOLD_TEXT: React.CSSProperties = {
  backgroundImage: "linear-gradient(180deg,#ffffff 0%,#fff3d6 55%,#f2cf86 100%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
};

const useSp = (delaySec = 0, config = { damping: 14, stiffness: 110 }) => {
  const fr = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: fr - Math.round(delaySec * fps), fps, config });
};

/** Eyebrow (small tracked caps between gold hairlines) + gold-foil headline. Fades up, no bounce. */
const Headline: React.FC<{ cap: Cap; lang: Lang; top?: number; size?: number }> = ({ cap, lang, top = 232, size }) => {
  const fr = useCurrentFrame();
  const hi = lang === "hi";
  const e = (d: number) => interpolate(fr, [d, d + 18], [0, 1], { ...clamp, easing: ease });
  const a = e(0);
  const b = e(7);
  const line = (dir: number): React.CSSProperties => ({ width: 84 * a, height: 1.5, background: `linear-gradient(${dir}deg, transparent, ${GOLD})` });
  return (
    <div style={{ position: "absolute", left: 60, top, width: 960, textAlign: "center" }}>
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 22, opacity: a, translate: `0px ${(1 - a) * 12}px` }}>
        <i style={line(90)} />
        <span style={{ fontFamily: hi ? HINDI : SANS, fontWeight: 600, fontSize: hi ? 32 : 26, letterSpacing: hi ? "0.1em" : "0.42em", textTransform: "uppercase", color: GOLD, textShadow: "0 2px 12px rgba(0,0,0,0.6)" }}>{cap.eyebrow}</span>
        <i style={line(270)} />
      </div>
      <div
        style={{
          marginTop: 20,
          fontFamily: hi ? HINDI : SCRIPT,
          fontWeight: 400,
          fontSize: size ?? (hi ? 76 : 96),
          lineHeight: hi ? 1.5 : 1.18,
          padding: hi ? "0.14em 0 0.06em" : undefined, // Devanagari matras rise above the line box; background-clip: text would cut them
          letterSpacing: "0",
          opacity: b,
          translate: `0px ${(1 - b) * 22}px`,
          filter: `blur(${(1 - b) * 8}px) drop-shadow(0 5px 18px rgba(0,0,0,0.5))`,
          ...GOLD_TEXT,
        }}
      >
        {cap.text}
      </div>
    </div>
  );
};

/** Double hairline gold frame around the whole video. */

/** "Dynamic caption" reel style: a few words at a time, each popping in as it is spoken. Plain words in Inter semi-bold white,
 *  the key word of each phrase in Playfair italic, soft gold. Stacked and centred, kept compact. */
const Captions: React.FC<{ lines: ReturnType<typeof placeLines>; lang: Lang; hidden?: (t: number) => boolean }> = ({ lines, lang, hidden }) => {
  const t = useCurrentFrame() / FPS;
  const hi = lang === "hi";
  type W = { word: string; start: number; end: number };
  const chunks: { words: W[]; start: number; end: number }[] = [];
  for (const l of lines) {
    let cur: W[] = [];
    l.words.forEach((w, i) => {
      cur.push(w);
      const len = cur.map((x) => x.word).join(" ").length;
      if (cur.length >= 4 || len >= 22 || /[.!?।,]$/.test(w.word) || i === l.words.length - 1) {
        chunks.push({ words: cur, start: cur[0].start - 0.05, end: cur[cur.length - 1].end + 0.3 });
        cur = [];
      }
    });
  }
  chunks.forEach((c, i) => {
    const n = chunks[i + 1];
    if (n && c.end > n.start) c.end = n.start;
  });
  const c = chunks.find((x) => t >= x.start && t < x.end);
  if (!c || hidden?.(t)) return null;
  const o = interpolate(t, [c.end - 0.1, c.end], [1, 0], clamp);
  const clean = (w: string) => w.replace(/[.,!?।]+$/, "");
  // key word: the longest one (ties -> the later one)
  let key = 0;
  c.words.forEach((w, i) => { if (clean(w.word).length >= clean(c.words[key].word).length) key = i; });
  if (c.words.length < 2) key = -1;
  return (
    <>
      <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0) 24%)", opacity: o }} />
      <div style={{ position: "absolute", left: 120, top: 1560, width: 840, minHeight: 170, display: "flex", justifyContent: "center", alignItems: "baseline", flexWrap: "wrap", gap: "0 16px", opacity: o }}>
        {c.words.map((w, i) => {
          const k = interpolate(t, [w.start - 0.06, w.start + 0.14], [0, 1], { ...clamp, easing: ease });
          const isKey = i === key && !hi;
          return (
            <span
              key={i}
              style={{
                fontFamily: hi ? HINDI : isKey ? PLAY : INTER,
                fontStyle: isKey ? "italic" : "normal",
                fontWeight: isKey ? 500 : hi ? 400 : 600,
                fontSize: hi ? 56 : isKey ? 70 : 48,
                lineHeight: isKey ? 1.0 : 1.2,
                letterSpacing: isKey ? "0" : "-0.02em",
                color: isKey ? "#f7dc8a" : "#ffffff",
                opacity: k,
                translate: `0px ${(1 - k) * 14}px`,
                scale: String(0.92 + 0.08 * k),
                textShadow: isKey ? "0 3px 12px rgba(0,0,0,0.6)" : "0 3px 14px rgba(0,0,0,0.65)",
              }}
            >
              {clean(w.word)}
            </span>
          );
        })}
      </div>
    </>
  );
};

/** Fades a scene in and out over its own Sequence. */
const Scene: React.FC<{ from: number; to: number; fade?: number; children: React.ReactNode }> = ({ from, to, fade = 0.3, children }) => (
  <Sequence from={f(from)} durationInFrames={f(to - from)} name={`scene ${from}-${to}`}>
    <Fader dur={f(to - from)} fade={f(fade)}>{children}</Fader>
  </Sequence>
);
const Fader: React.FC<{ dur: number; fade: number; children: React.ReactNode }> = ({ dur, fade, children }) => {
  const fr = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: interpolate(fr, [0, fade, dur - fade, dur], [0, 1, 1, 0], clamp) }}>{children}</AbsoluteFill>;
};

/** Template image with a thin gold border. */
const Photo: React.FC<{ name: string; w: number; h: number; radius?: number; border?: string; style?: React.CSSProperties }> = ({ name, w, h, radius = 30, border = "2px solid rgba(244,199,106,0.9)", style }) => (
  <div style={{ width: w, height: h, borderRadius: radius, overflow: "hidden", border, boxSizing: "border-box", boxShadow: "0 28px 70px rgba(0,0,0,0.5), 0 0 40px rgba(244,199,106,0.18)", background: "#222", ...style }}>
    <Img src={tpl(name)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
  </div>
);

/* ---------- iPhone + app recording ---------- */

const PH_W = 548;
const PH_H = 1128;
const SCREEN_W = 520;
const SCREEN_H = 1100;
const DEMO_SCALE = 0.88;
const CENTER_Y = 985;

const IPhone: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ position: "relative", width: PH_W, height: PH_H }}>
    <div style={{ position: "absolute", left: -4, top: 230, width: 5, height: 70, borderRadius: 3, background: "#4a4a52" }} />
    <div style={{ position: "absolute", left: -4, top: 330, width: 5, height: 110, borderRadius: 3, background: "#4a4a52" }} />
    <div style={{ position: "absolute", right: -4, top: 300, width: 5, height: 150, borderRadius: 3, background: "#4a4a52" }} />
    <div
      style={{
        width: PH_W,
        height: PH_H,
        borderRadius: 82,
        padding: 14,
        boxSizing: "border-box",
        background: "linear-gradient(145deg,#8a8a92 0%,#2c2c32 16%,#141418 55%,#3c3c44 100%)",
        boxShadow: "0 0 0 2px #09090b, inset 0 0 0 2px rgba(255,255,255,0.22), 0 40px 100px rgba(0,0,0,0.6), 0 0 80px rgba(244,199,106,0.12)",
      }}
    >
      <div style={{ width: SCREEN_W, height: SCREEN_H, borderRadius: 68, overflow: "hidden", position: "relative", background: "#000" }}>
        {children}
        <div style={{ position: "absolute", top: 12, left: "50%", translate: "-50% 0", width: 104, height: 30, borderRadius: 15, background: "#000" }} />
      </div>
    </div>
  </div>
);

/** App recording (576x1280) scaled to the screen, status bar cropped off. */
const Rec: React.FC<{ file: string; rate?: number }> = ({ file, rate = 1 }) => (
  <OffthreadVideo src={asset(`media/${file}`)} playbackRate={rate} muted style={{ position: "absolute", left: 0, top: 0, width: SCREEN_W, height: (SCREEN_W * 1280) / 576 }} />
);

const Ripple: React.FC<{ x: number; y: number; at: number }> = ({ x, y, at }) => {
  const t = useCurrentFrame() / FPS - at;
  if (t < 0 || t > 0.9) return null;
  const k = t / 0.9;
  return (
    <>
      <div style={{ position: "absolute", left: x - 70 * (0.4 + k), top: y - 70 * (0.4 + k), width: 140 * (0.4 + k), height: 140 * (0.4 + k), borderRadius: 999, border: "5px solid rgba(255,255,255,0.9)", opacity: 1 - k }} />
      <div style={{ position: "absolute", left: x - 26, top: y - 26, width: 52, height: 52, borderRadius: 52, background: "rgba(255,255,255,0.75)", opacity: 1 - k * 0.6 }} />
    </>
  );
};

/** Covers the recording's Android status bar (debug icon, odd clock) with a clean iOS-style one, so the header sits below the island. */
const StatusBand: React.FC<{ light: boolean; from: number; to: number }> = ({ light, from, to }) => (
  <Sequence from={f(from)} durationInFrames={Math.max(1, f(to - from))} layout="none">
    <div style={{ position: "absolute", left: 0, top: 0, width: SCREEN_W, height: light ? 96 : 56, background: light ? "linear-gradient(180deg,#4a0711 0%,rgba(74,7,17,0.85) 45%,rgba(74,7,17,0) 100%)" : "#fff" }}>
      <span style={{ position: "absolute", left: 44, top: 13, fontFamily: SANS, fontWeight: 600, fontSize: 21, color: light ? "#fff" : "#111" }}>9:41</span>
      <div style={{ position: "absolute", right: 40, top: 19, display: "flex", gap: 7, alignItems: "center" }}>
        {[8, 12, 16, 20].map((h) => <i key={h} style={{ width: 5, height: h, borderRadius: 1.5, background: light ? "#fff" : "#111", alignSelf: "flex-end" }} />)}
        <i style={{ marginLeft: 6, width: 34, height: 17, borderRadius: 5, border: `1.6px solid ${light ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.5)"}`, position: "relative", display: "block" }}>
          <i style={{ position: "absolute", inset: 2, right: 6, borderRadius: 2, background: light ? "#fff" : "#111" }} />
        </i>
      </div>
    </div>
  </Sequence>
);

/** What plays on the phone: the Christmas grid scrolling, then a template's Create Now screen. Frames are absolute (render at root level). */
const DemoScreen: React.FC<{ gridAt: number; gridRate: number; flowStart?: number; flowRate?: number }> = ({ gridAt, gridRate, flowStart = T.flowStart, flowRate = 1 }) => (
  <>
    <Sequence from={f(gridAt)} durationInFrames={f(flowStart - gridAt)} layout="none"><Rec file="grid.mp4" rate={gridRate} /></Sequence>
    <Sequence from={f(flowStart)} layout="none"><Rec file="flow.mp4" rate={flowRate} /></Sequence>
    <StatusBand light={false} from={gridAt} to={flowStart} />
    <StatusBand light from={flowStart} to={flowStart + 60} />
    <Ripple x={SCREEN_W / 2} y={1030} at={flowStart + 3.1 / flowRate} />
  </>
);

/* ---------- reference footage as the backdrop ---------- */

const REF: Record<Exclude<AdStyle, "bokeh" | "pika">, { file: string; from: number; use: number; sharpUntil: number }> = {
  flatlay: { file: "tree-clean.mp4", from: 0, use: 6.9, sharpUntil: 5.0 },
  magic: { file: "letter.mp4", from: 2.0, use: 4.4, sharpUntil: 5.3 },
  // the reference phone is the demo phone: stay sharp until the results
  phone: { file: "phone.mp4", from: 0, use: 22.5, sharpUntil: T.results },
  // Santa drops a gift, hands open it; the footage holds on the open box while the phone rises out of it
  unbox: { file: "santa.mp4", from: 0, use: 6.4, sharpUntil: 7.0 },
};

/** Footage that plays for `use` seconds, then holds its last frame. */
const Footage: React.FC<{ file: string; from?: number; use: number }> = ({ file, from = 0, use }) => {
  const vid = <OffthreadVideo src={asset(`ref/${file}`)} trimBefore={f(from)} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />;
  return (
    <>
      <Sequence from={0} durationInFrames={f(use)} layout="none">{vid}</Sequence>
      <Sequence from={f(use)} layout="none"><Freeze frame={f(use) - 2}>{vid}</Freeze></Sequence>
    </>
  );
};

const RefBackdrop: React.FC<{ style: Exclude<AdStyle, "bokeh" | "pika"> }> = ({ style }) => {
  const t = useCurrentFrame() / FPS;
  const r = REF[style];
  const k = interpolate(t, [r.sharpUntil - 0.3, r.sharpUntil + 0.3], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <AbsoluteFill style={{ filter: `blur(${k * 22}px)`, scale: String(1 + k * 0.06 + t * 0.002) }}>
        <Footage file={r.file} from={r.from} use={r.use} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `rgba(0,0,0,${k * 0.5})` }} />
    </AbsoluteFill>
  );
};

/* ---------- app demo for flatlay / magic / phone ---------- */

const Demo: React.FC<{ style: Exclude<AdStyle, "bokeh" | "pika"> }> = ({ style }) => {
  const t = useCurrentFrame() / FPS;
  const enterAt = style === "magic" ? 5.2 : style === "flatlay" ? 5.6 : T.gridStart;
  const end = T.results + 0.3;
  const { fps } = useVideoConfig();
  const sp = spring({ frame: Math.round((t - enterAt) * fps), fps, config: style === "flatlay" ? { damping: 10, stiffness: 100 } : { damping: 16, stiffness: 90 } });
  if (t < enterAt || t > end) return null;
  const out = interpolate(t, [end - 0.4, end], [1, 0], clamp);
  const big = style === "phone";
  const base = big ? 1.25 : DEMO_SCALE;
  const enter: React.CSSProperties =
    style === "flatlay" ? { translate: `0px ${(1 - sp) * -1500}px`, rotate: `${(1 - sp) * -6}deg`, scale: String(base) }
    : style === "magic" ? { scale: String(base * (1.45 - 0.45 * sp)), opacity: Math.min(1, sp * 2) }
    : { opacity: Math.min(1, sp * 2), scale: String(base) };
  return (
    <div style={{ position: "absolute", left: 540 - PH_W / 2, top: (big ? 990 : CENTER_Y) - PH_H / 2, opacity: out, ...enter }}>
      <IPhone><DemoScreen gridAt={enterAt} gridRate={1.5} /></IPhone>
    </div>
  );
};

/* ---------- gift-camera: iPhone riding the wagon, then zoom into the app ---------- */

const PH0 = 0.408; // phone size on the wagon relative to its full size
const GIFT = (() => {
  const fs = giftTrack.frames;
  return fs.map((_, i) => {
    const w = fs.slice(Math.max(0, i - 3), i + 4).filter((x) => x.vis);
    if (!fs[i].vis || !w.length) return null;
    return { xr: w.reduce((a, x) => a + x.xr, 0) / w.length, yb: w.reduce((a, x) => a + x.yb, 0) / w.length };
  });
})();
const GIFT_USE = giftTrack.frames.length / giftTrack.fps;
const SINK = 170; // how far the phone sits down inside the wagon (phone px, before the 0.41 scale)
const ZOOM_AT = 4.9;
const ZOOM_DUR = 1.25;

export const GiftHero: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const last = giftTrack.frames.length - 1;
  const i = Math.min(last, Math.round(t * FPS));
  const tr = GIFT[i] ?? (t > 1 ? GIFT[last] : null);
  // comp px: footage is 720x1280 shown at 1.5x; phone is ~362 camera-px wide, so its centre is 181 left of the right edge
  const px = tr ? (tr.xr - 181) * 1.5 : -500;
  const py = tr ? tr.yb * 1.5 - (PH_H * PH0) / 2 + 6 : 980;
  const u = interpolate(t, [ZOOM_AT, ZOOM_AT + ZOOM_DUR], [0, 1], { ...clamp, easing: ease });
  const Z = 1 + u * (DEMO_SCALE / PH0 - 1);
  const k = interpolate(t, [ZOOM_AT, ZOOM_AT + 0.6], [0, 1], clamp);
  const end = T.results + 0.3;
  const out = interpolate(t, [end - 0.4, end], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", transform: `translate(${(540 - Z * px) * u}px, ${(CENTER_Y - Z * py) * u}px) scale(${Z})` }}>
        <div style={{ position: "absolute", inset: 0, filter: `blur(${k * 22}px)` }}>
          <Footage file="gift-clean.mp4" use={GIFT_USE - 0.05} />
        </div>
        <AbsoluteFill style={{ background: `rgba(0,0,0,${k * 0.5})` }} />
        {tr && t < end ? (
          <div style={{ position: "absolute", left: px - PH_W / 2, top: py - PH_H / 2 + SINK * PH0 * (1 - u), scale: String(PH0), opacity: out, clipPath: `inset(0px 0px ${SINK * (1 - u)}px 0px)` }}>
            <IPhone><DemoScreen gridAt={3.0} gridRate={1.35} /></IPhone>
            <div style={{ position: "absolute", left: 0, right: 0, bottom: SINK * (1 - u) - 150, height: 150, background: "linear-gradient(180deg, rgba(20,8,0,0), rgba(20,8,0,0.55))", borderRadius: "0 0 70px 70px", opacity: 1 - u }} />
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/* ---------- letter-reveal: templates pop out of the envelope ---------- */

const POP_AT = 2.9;
const POP_ZOOM_AT = 4.3;
const POP_CARDS = [
  { n: IMG.cart, ang: -26, dx: -340, dy: -330 },
  { n: IMG.glow, ang: -13, dx: -175, dy: -460 },
  { n: IMG.gift, ang: 0, dx: 0, dy: -520 },
  { n: IMG.snow, ang: 13, dx: 175, dy: -460 },
  { n: IMG.orn, ang: 26, dx: 340, dy: -330 },
];
const PopCard: React.FC<{ i: number }> = ({ i }) => {
  const t = useCurrentFrame() / FPS;
  const c = POP_CARDS[i];
  const e = interpolate(t, [POP_AT + i * 0.1, POP_AT + i * 0.1 + 0.8], [0, 1], { ...clamp, easing: ease });
  const z = interpolate(t, [POP_ZOOM_AT, POP_ZOOM_AT + 0.75], [0, 1], { ...clamp, easing: ease });
  const center = i === 2;
  const w = 330;
  const h = 586;
  const mx = 540;
  const my = 1150;
  const x = mx + c.dx * e * (1 - z * (center ? 1 : -0.35));
  const y = my + c.dy * e + (center ? z * (960 + h / 2 - (my + c.dy)) : z * 120);
  const sc = (0.32 + 0.68 * e) * (center ? 1 + z * 2.55 : 1 - z * 0.15);
  const fadeAll = interpolate(t, [4.95, 5.35], [1, 0], clamp);
  const o = Math.min(1, e * 3) * (center ? fadeAll : Math.max(0, 1 - z * 1.6) * fadeAll);
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - h, rotate: `${c.ang * e * (1 - z * (center ? 1 : 0))}deg`, scale: String(sc), transformOrigin: "50% 100%", opacity: o, zIndex: center ? 5 : 3 - Math.abs(i - 2) }}>
      <Photo name={c.n} w={w} h={h} radius={26} />
    </div>
  );
};
const Sparkles: React.FC<{ x: number; y: number; at: number }> = ({ x, y, at }) => {
  const t = useCurrentFrame() / FPS - at;
  if (t < 0 || t > 1.8) return null;
  return (
    <>
      {Array.from({ length: 36 }).map((_, i) => {
        const a = random(`sa${i}`) * Math.PI * 2;
        const d = (80 + random(`sd${i}`) * 460) * (1 - Math.exp(-t * 2.6));
        const s = 5 + random(`ss${i}`) * 11;
        return <div key={i} style={{ position: "absolute", left: x + Math.cos(a) * d - s / 2, top: y + Math.sin(a) * d * 0.8 - t * 40 - s / 2, width: s, height: s, borderRadius: s, background: i % 3 ? "#ffe9a8" : "#fff", boxShadow: "0 0 14px #ffd36a", opacity: Math.max(0, 1 - t / 1.8) }} />;
      })}
    </>
  );
};
const LetterPop: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  if (t < POP_AT - 0.1 || t > 5.7) return null;
  return (
    <AbsoluteFill>
      <Sparkles x={540} y={1100} at={POP_AT} />
      {POP_CARDS.map((_, i) => <PopCard key={i} i={i} />)}
    </AbsoluteFill>
  );
};



/* ---------- gift-cart-pika: generated clip (Pika) of the nutcracker pulling a wagon that carries the Pickle phone, zoom into the app ---------- */

const PK_FROM = 1.45; // supplied Pika clip (output (2).mp4): starts after its glitchy first screen, as the nutcracker pulls the wagon in
const PK_USE = 4.45; // plays clip 1.45 -> 5.9 s, then holds on the phone
const PK_ZOOM_AT = 4.45;
const PK_ZOOM_DUR = 1.15;
const PK_PH0 = 0.6; // clip phone width relative to the full-size phone
/** Everything on screen is timed from the spoken words, so the text, the app and the voice always agree. */
const pkSchedule = (lines: ReturnType<typeof placeLines>, lang: Lang) => {
  const L = (id: string) => lines.find((l) => l.id === id)!;
  const [p0, p1, p2, p3] = [L("P0"), L("P1"), L("P2"), L("P3")];
  const w = (key: string) => p2.words.find((x) => x.word.normalize("NFC").replace(/\u093C/g, "").toLowerCase().replace(/[^\p{L}\p{M}]/gu, "").startsWith(key))?.start ?? p2.start;
  const dAt = w(PK_MARK[lang].d) - 0.1;
  const eAt = w(PK_MARK[lang].e) - 0.1;
  return {
    a: [0.2, p0.end + 0.25],
    b: [p1.start - 0.1, p2.start - 0.1],
    c: [p2.start - 0.1, dAt],
    d: [dAt, eAt],
    e: [eAt, p3.start - 0.3],
    results: p3.start - 0.15,
    flow: dAt - 0.25,
    tap: eAt + 0.55,
  };
};
type PkSched = ReturnType<typeof pkSchedule>;

const PikaHero: React.FC<{ sc: PkSched }> = ({ sc }) => {
  const t = useCurrentFrame() / FPS;
  // phone centre at the end of the clip (768x1344 clip shown with object-fit: cover at 1.406x)
  const cx = 538;
  const cy = 845;
  const u = interpolate(t, [PK_ZOOM_AT, PK_ZOOM_AT + PK_ZOOM_DUR], [0, 1], { ...clamp, easing: ease });
  const Z = 1 + u * (DEMO_SCALE / PK_PH0 - 1);
  const k = interpolate(t, [PK_ZOOM_AT, PK_ZOOM_AT + 0.6], [0, 1], clamp);
  const o = interpolate(t, [PK_ZOOM_AT - 0.1, PK_ZOOM_AT + 0.35], [0, 1], clamp);
  const end = Math.min(sc.results + 0.3, sc.tap + 0.75); // phone leaves right after the Create Now tap
  const out = interpolate(t, [end - 0.35, end], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", transform: `translate(${(540 - Z * cx) * u}px, ${(CENTER_Y - Z * cy) * u}px) scale(${Z})` }}>
        <div style={{ position: "absolute", inset: 0, filter: `blur(${k * 22}px)` }}>
          <Footage file="gift-pika2.mp4" from={PK_FROM} use={PK_USE} />
        </div>
        <AbsoluteFill style={{ background: `rgba(0,0,0,${k * 0.5})` }} />
        {t > PK_ZOOM_AT - 0.15 && t < end ? (
          <div style={{ position: "absolute", left: cx - PH_W / 2, top: cy - PH_H / 2, scale: String(PK_PH0), opacity: o * out }}>
            <IPhone><DemoScreen gridAt={PK_ZOOM_AT - 0.3} gridRate={1.25} flowStart={sc.flow} flowRate={3.1 / (sc.tap - sc.flow)} /></IPhone>
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/* ---------- tree-flatlay: the reference tree assembles; polaroids of templates take the place of the food ---------- */

const FL_BOX = { x: 540, y: 1560 }; // the open gift box in the footage
// where the donuts / cookies sit once the tree is built (footage px x 1.5)
const FL_CARDS = [
  { n: IMG.orn, x: 306, y: 1230, r: -4, at: 2.95 },
  { n: IMG.gift, x: 540, y: 1218, r: 2, at: 3.13 },
  { n: IMG.snow, x: 768, y: 1233, r: 4, at: 3.31 },
  { n: IMG.cart, x: 419, y: 942, r: -3, at: 3.55 },
  { n: IMG.pop, x: 662, y: 942, r: 3, at: 3.73 },
  { n: IMG.glow, x: 540, y: 684, r: -2, at: 4.0 },
];
const FL_PICK = 1;
const FL_ZOOM = 4.7;
const FL_W = 170;

const Polaroid: React.FC<{ name: string; w: number }> = ({ name, w }) => (
  <div style={{ width: w, padding: `${w * 0.06}px ${w * 0.06}px ${w * 0.2}px`, boxSizing: "border-box", background: "linear-gradient(180deg,#fffaf0,#f3ead8)", borderRadius: 6, boxShadow: "0 22px 40px rgba(0,0,0,0.38), 0 2px 0 rgba(255,255,255,0.6) inset" }}>
    <div style={{ width: "100%", aspectRatio: "3 / 4", overflow: "hidden", borderRadius: 2, boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.08)" }}>
      <Img src={tpl(name)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    </div>
    <div style={{ marginTop: w * 0.035, textAlign: "center", fontFamily: CORM, fontWeight: 600, fontSize: w * 0.075, letterSpacing: "0.3em", textTransform: "uppercase", color: "#9a7a3a" }}>Christmas</div>
  </div>
);


const FlatPolaroids: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const { fps } = useVideoConfig();
  const z = interpolate(t, [FL_ZOOM, FL_ZOOM + 0.8], [0, 1], clamp);
  const ez = z * z * (3 - 2 * z);
  return (
    <AbsoluteFill>
      <Sparkles x={FL_BOX.x} y={FL_BOX.y - 40} at={2.9} />
      {FL_CARDS.map((c, i) => {
        if (t < c.at) return null;
        const sp = spring({ frame: Math.round((t - c.at) * fps), fps, config: { damping: 13, stiffness: 95 } });
        const picked = i === FL_PICK;
        const x = c.x * sp + FL_BOX.x * (1 - sp);
        const y = c.y * sp + FL_BOX.y * (1 - sp);
        const dim = picked ? interpolate(t, [5.35, 5.75], [1, 0], clamp) : interpolate(t, [FL_ZOOM - 0.05, FL_ZOOM + 0.45], [1, 0], clamp);
        return (
          <div key={i} style={{ position: "absolute", left: (picked ? x + (540 - x) * ez : x) - FL_W / 2, top: (picked ? y + (960 - y) * ez : y) - (FL_W * 1.43) / 2, opacity: dim * Math.min(1, sp * 3), rotate: `${c.r * sp * (1 - ez)}deg`, scale: String((0.4 + 0.6 * sp) * (picked ? 1 + ez * 2.1 : 1)), zIndex: picked ? 5 : 1 }}>
            <Polaroid name={c.n} w={FL_W} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ---------- santa-unboxing: an iPhone running Pickle rises out of the opened gift box ---------- */

const UB_AT = 5.4; // phone appears where the product sat in the reference
const UB_KEYS = [
  // t, centre y, phone height (px)
  [UB_AT, 1215, 600],
  [6.4, 1190, 660],
  [7.0, 1070, 820],
  [7.9, 985, PH_H * DEMO_SCALE],
] as const;
const UnboxPhone: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const end = T.results + 0.3;
  if (t < UB_AT || t > end) return null;
  const ts = UB_KEYS.map((k) => k[0]);
  const e = (i: 1 | 2) => interpolate(t, ts as unknown as number[], UB_KEYS.map((k) => k[i]) as number[], { ...clamp, easing: ease });
  const h = e(2);
  const cy = e(1);
  const op = Math.min(interpolate(t, [UB_AT, UB_AT + 0.1], [0, 1], clamp), interpolate(t, [end - 0.4, end], [1, 0], clamp));
  const tilt = interpolate(t, [UB_AT, 6.6], [-7, 0], { ...clamp, easing: ease });
  const glow = interpolate(t, [UB_AT, 6.9, 8], [0.2, 1, 0.45], clamp);
  return (
    <>
      <Sparkles x={540} y={1190} at={UB_AT} />
      <Sparkles x={540} y={1050} at={6.7} />
      <div style={{ position: "absolute", left: 540 - PH_W / 2, top: cy - PH_H / 2, opacity: op, rotate: `${tilt}deg`, scale: String(h / PH_H), filter: `drop-shadow(0 0 ${60 * glow}px rgba(255,205,120,${0.55 * glow}))` }}>
        <IPhone><DemoScreen gridAt={UB_AT} gridRate={1.5} /></IPhone>
      </div>
    </>
  );
};

/* ---------- results (19.5 - 26.4 s) ---------- */

const ResultsBokeh: React.FC<{ per?: number }> = ({ per = 1.3 }) => {
  const t = useCurrentFrame() / FPS;
  return (
    <>
      {CARDS.map((n, i) => {
        const local = t - i * per;
        const o = interpolate(local, [-0.15, 0.25, per - 0.1, per + 0.25], [0, 1, 1, i === CARDS.length - 1 ? 1 : 0], clamp);
        if (local < -0.2) return null;
        return (
          <div key={n} style={{ position: "absolute", left: 540 - 260, top: 510, opacity: o, scale: String(0.97 + Math.min(1, Math.max(0, local)) * 0.05) }}>
            <Photo name={n} w={520} h={924} />
          </div>
        );
      })}
    </>
  );
};
const CollageTile: React.FC<{ name: string; i: number }> = ({ name, i }) => {
  const s = useSp(0.15 + i * 0.28, { damping: 13, stiffness: 120 });
  const col = i % 3;
  const row = Math.floor(i / 3);
  return (
    <div style={{ position: "absolute", left: 90 + col * 310, top: 520 + row * 480 + (1 - s) * -700, rotate: `${[-4, 3, -3, 4, -3, 2][i]}deg`, opacity: Math.min(1, s * 3), scale: String(0.85 + 0.15 * s) }}>
      <Photo name={name} w={280} h={456} radius={12} border="7px solid #fff8ea" />
    </div>
  );
};
const FanCard: React.FC<{ name: string; i: number }> = ({ name, i }) => {
  const s = useSp(0.1 + i * 0.22, { damping: 14, stiffness: 100 });
  return (
    <div style={{ position: "absolute", left: 540 - 190, top: 1450 - 676, rotate: `${(i - 2) * 14 * s}deg`, transformOrigin: "50% 100%", opacity: Math.min(1, s * 2.5), zIndex: 10 - Math.abs(i - 2) }}>
      <Photo name={name} w={380} h={676} radius={24} />
    </div>
  );
};
const MiniPhone: React.FC<{ name: string; w?: number }> = ({ name, w = 300 }) => (
  <div style={{ width: w, height: w * 2.05, borderRadius: 48, padding: 9, boxSizing: "border-box", background: "linear-gradient(145deg,#8a8a92 0%,#2c2c32 16%,#141418 55%,#3c3c44 100%)", boxShadow: "0 30px 70px rgba(0,0,0,0.5), inset 0 0 0 2px rgba(255,255,255,0.2)" }}>
    <div style={{ width: "100%", height: "100%", borderRadius: 40, overflow: "hidden", position: "relative" }}>
      <Img src={tpl(name)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      <div style={{ position: "absolute", top: 10, left: "50%", translate: "-50% 0", width: 84, height: 24, borderRadius: 12, background: "#000" }} />
    </div>
  </div>
);
const PhoneTrioItem: React.FC<{ name: string; i: number }> = ({ name, i }) => {
  const s = useSp(0.1 + i * 0.25, { damping: 15, stiffness: 95 });
  return (
    <div style={{ position: "absolute", left: 60 + i * 330, top: (i === 1 ? 520 : 600) + (1 - s) * 1200 }}>
      <MiniPhone name={name} w={300} />
    </div>
  );
};
const Results: React.FC<{ style: AdStyle }> = ({ style }) =>
  style === "bokeh" ? <ResultsBokeh />
  : style === "pika" ? <ResultsBokeh per={2.1} />
  : style === "flatlay" ? <>{COLLAGE.map((n, i) => <CollageTile key={n} name={n} i={i} />)}</>
  : style === "magic" || style === "unbox" ? <><Sparkles x={540} y={1400} at={0.1} />{CARDS.map((n, i) => <FanCard key={n} name={n} i={i} />)}</>
  : <>{[IMG.glow, IMG.snow, IMG.orn].map((n, i) => <PhoneTrioItem key={n} name={n} i={i} />)}</>;

/* ---------- end card (26.2 - 30 s) ---------- */

const Snow: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <>
      {Array.from({ length: 46 }).map((_, i) => {
        const sz = 3 + random(`sn${i}`) * 7;
        const sp = 40 + random(`sv${i}`) * 70;
        const x = random(`sx${i}`) * 1080 + Math.sin(t * 0.8 + i) * 22;
        const y = ((random(`sy${i}`) * 2000 + t * sp) % 2000) - 40;
        return <i key={i} style={{ position: "absolute", left: x, top: y, width: sz, height: sz, borderRadius: sz, background: "#fff", opacity: 0.25 + random(`so${i}`) * 0.5, filter: sz > 7 ? "blur(1.5px)" : undefined }} />;
      })}
    </>
  );
};

const Badge: React.FC<{ kind: "apple" | "play"; at: number }> = ({ kind, at }) => {
  const s = useSp(at, { damping: 16, stiffness: 100 });
  const apple = kind === "apple";
  return (
    <div style={{ width: 372, height: 112, borderRadius: 28, display: "flex", alignItems: "center", gap: 20, padding: "0 28px", boxSizing: "border-box", background: "linear-gradient(160deg,#17110f 0%,#050404 100%)", border: "1.5px solid rgba(244,199,106,0.65)", boxShadow: "0 24px 50px rgba(0,0,0,0.55), 0 0 36px rgba(244,199,106,0.16), inset 0 1px 0 rgba(255,255,255,0.12)", opacity: s, translate: `0px ${(1 - s) * 30}px`, scale: String(0.94 + 0.06 * s) }}>
      {apple ? (
        <svg width="50" height="60" viewBox="0 0 384 512" fill="#fff"><path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" /></svg>
      ) : (
        <svg width="54" height="58" viewBox="0 0 54 58"><path d="M4 2 L32 29 L4 56 C2.5 55 2 53.5 2 52 V6 C2 4.5 2.5 3 4 2Z" fill="#00d3ff" /><path d="M4 2 C5 1.5 7 1.5 8.5 2.5 L40 20.5 L32 29Z" fill="#00f076" /><path d="M4 56 C5 56.5 7 56.5 8.5 55.5 L40 37.5 L32 29Z" fill="#ff3a44" /><path d="M40 20.5 L50 26 C52 27.5 52 30.5 50 32 L40 37.5 L32 29Z" fill="#ffd400" /></svg>
      )}
      <div style={{ color: "#fff", lineHeight: 1.05, whiteSpace: "nowrap" }}>
        <div style={{ fontFamily: SANS, fontWeight: 400, fontSize: 18, letterSpacing: "0.1em", textTransform: "uppercase", opacity: 0.8 }}>{apple ? "Download on the" : "Get it on"}</div>
        <div style={{ fontFamily: MONT, fontWeight: 600, fontSize: apple ? 40 : 38, marginTop: 6, letterSpacing: "-0.01em" }}>{apple ? "App Store" : "Google Play"}</div>
      </div>
    </div>
  );
};

const EndCard: React.FC<{ lang: Lang }> = ({ lang }) => {
  const fr = useCurrentFrame();
  const logo = useSp(0.1, { damping: 16, stiffness: 100 });
  const rule = interpolate(fr, [12, 40], [0, 1], { ...clamp, easing: ease });
  const tag = interpolate(fr, [34, 58], [0, 1], { ...clamp, easing: ease });
  const url = interpolate(fr, [60, 84], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 48% at 50% 40%, rgba(244,199,106,0.22) 0%, rgba(0,0,0,0) 70%), linear-gradient(180deg, rgba(12,4,3,0.72) 0%, rgba(8,3,2,0.86) 100%)" }} />
      <Snow />
      <Img src={asset("media/logo-light.png")} style={{ position: "absolute", top: 330, width: 560, opacity: logo, scale: String(0.92 + 0.08 * logo), translate: `0px ${(1 - logo) * 18}px`, filter: "drop-shadow(0 8px 28px rgba(0,0,0,0.55))" }} />
      {/* ornament divider */}
      <div style={{ position: "absolute", top: 575, display: "flex", alignItems: "center", gap: 18, opacity: rule }}>
        <i style={{ width: 190 * rule, height: 1.5, background: `linear-gradient(90deg, transparent, ${GOLD})` }} />
        <i style={{ width: 12, height: 12, rotate: "45deg", background: GOLD, boxShadow: `0 0 16px ${GOLD}` }} />
        <i style={{ width: 190 * rule, height: 1.5, background: `linear-gradient(270deg, transparent, ${GOLD})` }} />
      </div>
      <Headline cap={TEXT[lang].cta} lang={lang} top={650} size={lang === "hi" ? 96 : 118} />
      <div style={{ position: "absolute", top: 935, width: 900, textAlign: "center", fontFamily: CORM, fontStyle: "italic", fontWeight: 500, fontSize: 40, letterSpacing: "0.04em", color: "rgba(255,243,214,0.88)", opacity: tag, translate: `0px ${(1 - tag) * 10}px` }}>
        {lang === "hi" ? "हर तस्वीर बने खास" : "Your picture. Christmas perfect."}
      </div>
      <div style={{ position: "absolute", top: 1080, display: "flex", flexDirection: "column", gap: 28, alignItems: "center" }}>
        <Badge kind="apple" at={0.9} />
        <Badge kind="play" at={1.1} />
      </div>
      <div style={{ position: "absolute", top: 1480, fontFamily: SANS, fontWeight: 600, fontSize: 28, letterSpacing: "0.5em", paddingLeft: "0.5em", textTransform: "uppercase", color: GOLD, opacity: url, textShadow: "0 2px 12px rgba(0,0,0,0.6)" }}>pickleit.ai</div>
    </AbsoluteFill>
  );
};

/* ---------- audio ---------- */

const SFX: Record<AdStyle, { file: string; at: number; v?: number }[]> = {
  bokeh: [{ file: "shimmer", at: 0.2, v: 0.25 }, { file: "whoosh-soft", at: ZOOM_AT, v: 0.35 }],
  pika: [{ file: "shimmer", at: 0.2, v: 0.25 }, { file: "whoosh-soft", at: PK_ZOOM_AT, v: 0.35 }],
  flatlay: [2.95, 3.13, 3.31, 3.55, 3.73, 4.0].map((at, i) => ({ file: `pop-${(i % 3) + 1}`, at, v: 0.3 })),
  unbox: [{ file: "shimmer", at: 1.4, v: 0.25 }, { file: "pop-1", at: 3.2, v: 0.3 }, { file: "shimmer", at: UB_AT, v: 0.4 }, { file: "reveal", at: 6.7, v: 0.35 }, { file: "whoosh-1", at: 6.8, v: 0.3 }],
  magic: [{ file: "shimmer", at: 1.6, v: 0.3 }, { file: "reveal", at: POP_AT, v: 0.35 }, { file: "whoosh-1", at: POP_ZOOM_AT, v: 0.35 }],
  phone: [{ file: "whoosh-soft", at: 0.2, v: 0.3 }],
};
const Sound: React.FC<{ style: AdStyle; lang: Lang; lines: ReturnType<typeof placeLines>; sc: PkSched | null }> = ({ style, lang, lines, sc }) => {
  const { fps } = useVideoConfig();
  const music = style === "flatlay" || style === "phone" || style === "pika" ? "upbeat" : "dreamy";
  const sfx = [
    ...SFX[style],
    ...(style === "bokeh" || style === "pika" || style === "magic" || style === "unbox" ? [] : [{ file: "whoosh-1", at: T.gridStart - 0.1, v: 0.3 }]),
    { file: "tap", at: sc ? sc.tap : T.flowStart + 3.1, v: 0.45 },
    { file: "whoosh-soft", at: (sc ? sc.results : T.results) - 0.1, v: 0.3 },
    { file: "logo", at: T.cta + 0.1, v: 0.35 },
  ];
  return (
    <>
      <Audio
        src={asset(`music/${music}.wav`)}
        loop
        volume={(fr) => {
          const t = fr / fps;
          const talking = Math.max(0, ...lines.map((l) => Math.min(interpolate(t, [l.start - 0.12, l.start + 0.05], [0, 1], clamp), interpolate(t, [l.end, l.end + 0.35], [1, 0], clamp))));
          return 0.42 * interpolate(t, [0, 0.4, T.total - 1, T.total], [0, 1, 1, 0], clamp) * (1 - 0.55 * talking);
        }}
      />
      {sfx.map((s, i) => (
        <Sequence key={i} from={f(s.at)} durationInFrames={f(1.6)} name={`sfx ${s.file}`}>
          <Audio src={asset(`sfx/${s.file}.wav`)} volume={s.v ?? 0.3} />
        </Sequence>
      ))}
      {lines.map((l) => (
        <Sequence key={l.id} from={f(l.start)} durationInFrames={Math.ceil((l.end - l.start) * fps) + 3} name={`VO ${l.id}`}>
          <Audio src={asset(`vo/${lang}/${l.id}.mp3`)} volume={1} />
        </Sequence>
      ))}
    </>
  );
};

/* ---------- composition ---------- */

export const ChristmasAd: React.FC<{ style: AdStyle; lang: Lang }> = ({ style, lang }) => {
  const lines = placeLines(linesFor(lang, style), (lang === "hi" ? hiVo : enVo) as VoData);
  const tx = TEXT[lang];
  const phoneStyle = style === "phone";
  const sc = style === "pika" ? pkSchedule(lines, lang) : null;
  const demoStart = style === "bokeh" || style === "magic" ? 5.4 : style === "pika" ? 4.5 : style === "unbox" ? 7.5 : style === "flatlay" ? 5.7 : T.gridStart + 0.1;
  const hookEnd = sc ? sc.a[1] : style === "magic" ? 3.1 : style === "unbox" ? 4.6 : style === "flatlay" ? 4.6 : T.gridStart + 0.1;
  const step = (cap: Cap, from: number, to: number) => (
    <Scene from={from} to={to} fade={0.25}>
      <Headline cap={cap} lang={lang} top={phoneStyle ? 96 : 232} size={phoneStyle ? (lang === "hi" ? 58 : 70) : lang === "hi" ? 70 : 88} />
    </Scene>
  );
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {style === "bokeh" ? <GiftHero /> : sc ? <PikaHero sc={sc} /> : <RefBackdrop style={style as Exclude<AdStyle, "bokeh" | "pika">} />}
      {style === "flatlay" ? <FlatPolaroids /> : null}
      {style === "magic" ? <LetterPop /> : null}
      {style === "unbox" ? <UnboxPhone /> : style !== "bokeh" && style !== "pika" ? <Demo style={style} /> : null}
      <Scene from={0.2} to={hookEnd} fade={0.35}>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 32%)" }} />
        <Headline cap={style === "pika" ? PK_CAPS[lang].a : tx.hook[style]} lang={lang} />
      </Scene>
      {sc ? (
        <>
          {(["b", "c", "d", "e"] as const).map((k) => {
            const cap = PK_CAPS[lang][k];
            return (
              <Scene key={k} from={sc[k][0]} to={sc[k][1]} fade={0.25}>
                <Headline cap={cap} lang={lang} top={232} size={lang === "hi" ? (cap.text.length > 18 ? 58 : 70) : cap.text.length > 22 ? 66 : 88} />
              </Scene>
            );
          })}
          <Scene from={sc.results} to={PK.cta + 0.2} fade={0.3}>
            <Headline cap={PK_RESULT[lang]} lang={lang} size={lang === "hi" ? 62 : 70} />
            <Results style={style} />
          </Scene>
        </>
      ) : (
        <>
          {step(tx.grid, demoStart, T.flowStart)}
          {step(tx.flow, T.flowStart, T.results)}
          <Scene from={T.results} to={T.cta + 0.2} fade={0.3}>
            <Headline cap={tx.results} lang={lang} />
            <Results style={style} />
          </Scene>
        </>
      )}
      <Scene from={T.cta} to={T.total} fade={0.25}><EndCard lang={lang} /></Scene>
      <Captions lines={lines} lang={lang} hidden={(t) => phoneStyle && t > T.gridStart + 0.2 && t < T.results} />
      <Sound style={style} lang={lang} lines={lines} sc={sc} />
    </AbsoluteFill>
  );
};
