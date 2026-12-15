/**
 * The five scenes. Each receives `dur` (its length in frames, including `enter` frames of overlap
 * with the previous scene, where it plays its entry transition) so the 18s and 12s cuts share them.
 */
import React from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SoftWipe, Cta, Eyebrow, FramedPrint, GoldenLight, Headline, LightSweep, Photo, Shade, StepRail, clamp, easeCam, easeOut } from "./parts";
import { C, FONT, SHOTS, brandAsset, img, type ShotKey } from "./theme";

export interface SceneProps {
  dur: number;
  enter: number;
  /** demo only: [add photo, transform, more results] as fractions of the scene body */
  beats?: [number, number, number];
}

/* ---------- 1. Hook ---------- */

/** Close on his face as he daydreams, then ease back to reveal the chalk dream above him. */
export const HookScene: React.FC<SceneProps> = ({ dur }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, dur], [0, 1], { ...clamp, easing: easeCam });
  // origin glides from his face toward the thought bubble while the camera eases back
  const ox = 42 + 14 * p;
  const oy = 30 - 14 * p;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <Img src={img("school")} style={{ width: "100%", height: "100%", objectFit: "cover", transformOrigin: `${ox}% ${oy}%`, scale: 1.75 - 0.6 * p }} />
      </AbsoluteFill>
      <GoldenLight dur={dur} strength={0.32} from={[20, 10]} to={[35, 15]} />
      <Shade bottom={0.86} bottomSpan={50} />
      <div style={{ position: "absolute", left: 72, top: 1150, width: 936 }}>
        <Headline lines={["Every little", "*dream* deserves", "to shine."]} size={104} delay={4} stagger={5} shimmerAt={34} />
      </div>
    </AbsoluteFill>
  );
};

/* ---------- 2. Dreams ---------- */

const DREAMS: { shot: ShotKey; role: string }[] = [
  { shot: "pilot", role: "Pilot" },
  { shot: "doctor", role: "Doctor" },
  { shot: "teacher", role: "Teacher" },
];

const RoleTag: React.FC<{ role: string }> = ({ role }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [10, 28], [0, 1], { ...clamp, easing: easeOut });
  const u = interpolate(frame, [20, 38], [0, 1], { ...clamp, easing: easeOut });
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 18, opacity: p, translate: `${(1 - p) * -24}px 0px` }}>
      <Eyebrow>Future</Eyebrow>
      <div style={{ position: "relative", fontFamily: FONT.displayItalic, fontWeight: 500, fontSize: 64, color: C.goldSoft, lineHeight: 1 }}>
        {role}
        <svg width={260} height={18} style={{ position: "absolute", left: 0, bottom: -16 }}>
          <path d="M4 12 Q 120 2 254 9" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - u} stroke={C.chalk} strokeWidth={4} strokeLinecap="round" fill="none" />
        </svg>
      </div>
    </div>
  );
};

/** Three dream careers, each drawn in by a chalk swoosh. Headline stays put so it can be read. */
export const DreamsScene: React.FC<SceneProps> = ({ dur, enter }) => {
  const frame = useCurrentFrame();
  const each = Math.round((dur - enter) / DREAMS.length);
  const starts = DREAMS.map((_, i) => (i === 0 ? 0 : enter + i * each - 20));
  const textIn = interpolate(frame, [enter - 2, enter + 10], [0, 1], { ...clamp, easing: easeOut });
  return (
    <AbsoluteFill>
      {DREAMS.map((d, i) => (
        <Sequence key={d.shot} name={d.role} from={starts[i]} durationInFrames={dur - starts[i]}>
          <SoftWipe dur={i === 0 ? enter + 4 : 24} dir={i % 2 ? -1 : 1}>
            <Photo shot={d.shot} dur={each + 30} zoom={[1.05, 1.0]} drift={-16} />
            <Shade bottom={0.8} bottomSpan={44} />
            <div style={{ position: "absolute", left: 72, top: 1250 }}>
              <RoleTag role={d.role} />
            </div>
          </SoftWipe>
        </Sequence>
      ))}
      <div style={{ position: "absolute", left: 72, top: 1352, width: 936, opacity: textIn }}>
        <Headline lines={["What will they *become?*"]} size={82} delay={enter - 4} />
      </div>
    </AbsoluteFill>
  );
};

/* ---------- 3. Product demo ---------- */

const TEMPLATES: ShotKey[] = ["soldier", "pilot", "coder", "designer"];
const CARD = { w: 520, h: 693, x: (1080 - 520) / 2, y: 560 };
/** final wall: 3x3 cells of 3:4 portraits, pilot in the middle */
const GRID = { w: 260, h: 347, gap: 16, x: (1080 - (3 * 260 + 2 * 16)) / 2, y: 470 };
const cellAt = (i: number) => ({ x: GRID.x + (i % 3) * (GRID.w + GRID.gap), y: GRID.y + Math.floor(i / 3) * (GRID.h + GRID.gap) });
const CENTER = cellAt(4);
const WALL: (ShotKey | null)[] = ["doctor", "teacher", "soldier", "coder", null, "designer", "champion", "nehru", "school"];
/** pop-in order: nearest cells first */
const ORDER = [4, 1, 5, 2, 0, 3, 6, 7, 8];

/**
 * Pick a Children's Day template -> add one photo -> the portrait develops.
 * Opens on a match cut: the last dream shrinks into the photo card on warm paper.
 */
export const DemoScene: React.FC<SceneProps> = ({ dur, enter, beats = [0.3, 0.5, 0.68] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const body = dur - enter;
  const t1 = enter; // pick
  const t2 = enter + Math.round(body * beats[0]); // add photo
  const t3 = enter + Math.round(body * beats[1]); // transform
  const t4 = enter + Math.round(body * beats[2]); // more possibilities
  const step = frame < t2 ? 0 : frame < t3 ? 1 : 2;

  // match cut: teacher full-bleed -> card, then fades as the template row arrives
  const m = interpolate(frame, [0, enter + 6], [0, 1], { ...clamp, easing: easeCam });
  const lerp = (a: number, b: number) => a + (b - a) * m;
  const matchOut = interpolate(frame, [enter + 4, enter + 12], [1, 0], clamp);

  // step 1: template row
  const rowIn = interpolate(frame, [t1 - 2, t1 + 20], [0, 1], { ...clamp, easing: easeOut });
  const rowOut = interpolate(frame, [t2 - 8, t2 + 10], [0, 1], { ...clamp, easing: easeCam });
  const pickRing = interpolate(frame, [t1 + 30, t1 + 44], [0, 1], { ...clamp, easing: easeOut });

  // step 2: the photo card rises in
  const card = spring({ frame: frame - t2, fps, config: { damping: 22, stiffness: 80 } });
  const added = interpolate(frame, [t2 + 18, t2 + 30], [0, 1], { ...clamp, easing: easeOut });

  // step 3: portrait develops under a light sweep (mask reveal top-left -> bottom-right)
  const rev = interpolate(frame, [t3, t3 + 34], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const mask = `linear-gradient(160deg, #000 ${rev * 130 - 15}%, transparent ${rev * 130}%)`;

  // step 4: the card settles into the centre of a wall of all his portraits, then holds
  const g = interpolate(frame, [t4, t4 + 26], [0, 1], { ...clamp, easing: easeCam });
  const drift = 1 + 0.015 * interpolate(frame, [t4 + 26, dur], [0, 1], clamp);
  const gl = (a: number, b: number) => a + (b - a) * g;

  return (
    <AbsoluteFill style={{ isolation: "isolate", background: `radial-gradient(ellipse 90% 60% at 50% 45%, #fff 0%, ${C.paper} 55%, ${C.paperDeep} 100%)` }}>
      {/* headline (clears before the next scene crossfades in) */}
      <div style={{ position: "absolute", left: 0, top: 262, width: 1080, opacity: interpolate(frame, [dur - 16, dur - 8], [1, 0], clamp) }}>
        <Headline lines={["One photo."]} size={80} color={C.ink} align="center" delay={enter - 2} />
        <Headline lines={[{ text: "Every future, imagined.", em: true }]} size={76} color={C.ink} emColor={C.brand} align="center" delay={t3 + 6} />
      </div>

      {/* step 1: Children's Day template row, "Pilot" gets picked */}
      {frame < t2 + 10 && (
        <div style={{ position: "absolute", left: 0, top: 640, width: 1080, display: "flex", justifyContent: "center", gap: 22, opacity: rowIn * (1 - rowOut), translate: `0px ${(1 - rowIn) * 60 - rowOut * 80}px` }}>
          {TEMPLATES.map((k, i) => {
            const picked = k === "pilot";
            return (
              <div key={k} style={{ position: "relative", width: 220, height: 390, borderRadius: 26, overflow: "hidden", boxShadow: picked ? `0 0 0 ${7 * pickRing}px ${C.brand}, 0 24px 50px rgba(0,0,0,0.25)` : "0 14px 34px rgba(0,0,0,0.18)", scale: picked ? 1 + 0.06 * pickRing : 1 - 0.03 * pickRing, opacity: picked ? 1 : 1 - 0.35 * pickRing, translate: `0px ${(1 - interpolate(frame, [t1 + i * 2, t1 + 12 + i * 2], [0, 1], { ...clamp, easing: easeOut })) * 40}px` }}>
                <Img src={img(k)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `${SHOTS[k].focus[0] * 100}% ${SHOTS[k].focus[1] * 100}%` }} />
                <div style={{ position: "absolute", left: 0, bottom: 0, width: "100%", padding: "28px 14px 12px", background: "linear-gradient(0deg, rgba(0,0,0,0.6), rgba(0,0,0,0))", fontFamily: FONT.ui, fontWeight: 600, fontSize: 22, color: "#fff" }}>{k === "soldier" ? "Army" : k[0].toUpperCase() + k.slice(1)}</div>
              </div>
            );
          })}
        </div>
      )}
      {frame < t2 + 10 && (
        <div style={{ position: "absolute", left: 0, top: 1080, width: 1080, textAlign: "center", opacity: rowIn * (1 - rowOut), fontFamily: FONT.ui, fontWeight: 600, fontSize: 28, letterSpacing: "0.18em", textTransform: "uppercase", color: "rgba(30,26,22,0.55)" }}>
          Children's Day templates
        </div>
      )}

      {/* step 4: every portrait he could have fills a 3x3 wall around the pilot card */}
      {g > 0 &&
        WALL.map((k, i) => {
          if (k === null) return null;
          const cell = cellAt(i);
          const s = spring({ frame: frame - t4 - 4 - ORDER[i] * 3, fps, config: { damping: 20, stiffness: 70 } });
          return (
            <div key={k} style={{ position: "absolute", left: CENTER.x + (cell.x - CENTER.x) * s, top: CENTER.y + (cell.y - CENTER.y) * s, width: GRID.w, height: GRID.h, borderRadius: 20, overflow: "hidden", boxShadow: "0 16px 36px rgba(40,20,0,0.22)", opacity: Math.min(1, s * 1.8), scale: (0.7 + 0.3 * s) * drift }}>
              <Img src={img(k)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `${SHOTS[k].focus[0] * 100}% ${Math.max(0, SHOTS[k].focus[1] * 100 - 4)}%` }} />
            </div>
          );
        })}

      {/* step 2/3: the card - his plain everyday photo, then the pilot portrait develops over it */}
      {frame >= t2 - 2 && (
        <div style={{ position: "absolute", left: gl(CARD.x, CENTER.x), top: gl(CARD.y, CENTER.y), width: gl(CARD.w, GRID.w), height: gl(CARD.h, GRID.h), borderRadius: gl(36, 20), overflow: "hidden", background: "#fff", boxShadow: g > 0 ? `0 0 0 ${5 * g}px ${C.brand}, 0 30px 70px rgba(40,20,0,0.32)` : "0 40px 90px rgba(40,20,0,0.32)", opacity: Math.min(1, card * 1.6), translate: `0px ${(1 - card) * 260}px`, scale: (0.94 + 0.06 * card + 0.03 * rev * (1 - g)) * drift, zIndex: 2 }}>
          <Img src={img("original")} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 30%" }} />
          <AbsoluteFill style={{ WebkitMaskImage: mask, maskImage: mask }}>
            <Img src={img("pilot")} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "47% 12%" }} />
          </AbsoluteFill>
          <LightSweep at={t3 + 4} dur={34} strength={0.6} />
          {/* label chip */}
          <div style={{ position: "absolute", left: 22, top: 22, display: "flex", alignItems: "center", gap: 10, padding: "10px 18px", borderRadius: 999, background: "rgba(255,255,255,0.94)", fontFamily: FONT.ui, fontWeight: 700, fontSize: 24, color: C.ink, opacity: added * (1 - g) }}>
            <span style={{ display: "inline-flex", width: 30, height: 30, borderRadius: 15, background: rev > 0.6 ? C.brand : "#22A06B", color: "#fff", alignItems: "center", justifyContent: "center", fontSize: 18 }}>{rev > 0.6 ? "✦" : "✓"}</span>
            {rev > 0.6 ? "Your Pickle portrait" : "Your photo"}
          </div>
        </div>
      )}

      {/* match cut layer */}
      {matchOut > 0 && (
        <div style={{ position: "absolute", left: lerp(0, CARD.x), top: lerp(0, CARD.y), width: lerp(1080, CARD.w), height: lerp(1920, CARD.h), borderRadius: lerp(0, 36), overflow: "hidden", opacity: matchOut, boxShadow: "0 40px 90px rgba(40,20,0,0.3)" }}>
          <Img src={img("teacher")} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "48% 19%" }} />
        </div>
      )}

      <div style={{ opacity: 1 - g }}>
        <StepRail steps={["Pick a template", "Add one photo", "Get your portrait"]} active={step} top={1404} />
      </div>
    </AbsoluteFill>
  );
};

/* ---------- 4. Emotional payoff ---------- */

/** Proud parents and their little champion; his framed Children's Day portrait catches the light. */
export const PayoffScene: React.FC<SceneProps> = ({ dur, enter }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fadeIn = interpolate(frame, [0, enter], [0, 1], { ...clamp, easing: easeCam });
  const printAt = enter + Math.round((dur - enter) * 0.28);
  const s = spring({ frame: frame - printAt, fps, config: { damping: 24, stiffness: 70 } });
  return (
    <AbsoluteFill style={{ opacity: fadeIn }}>
      <Photo shot="family" dur={dur + 20} zoom={[1.12, 1.03]} drift={-18} />
      <GoldenLight dur={dur} strength={0.42} from={[90, 0]} to={[70, 12]} />
      <Shade top={0.75} bottom={0.35} bottomSpan={30} />
      <div style={{ position: "absolute", left: 72, top: 262, width: 936 }}>
        <Headline lines={["Make their dreams", { text: "unforgettable.", em: true }]} size={86} delay={enter - 2} stagger={6} />
      </div>
      <FramedPrint shot="champion" w={330} style={{ left: 650, top: 1040, rotate: `${3 - 2 * s}deg`, opacity: Math.min(1, s * 1.5), translate: `${(1 - s) * 220}px ${(1 - s) * 60}px` }}>
        <LightSweep at={printAt + 18} dur={34} strength={0.5} />
      </FramedPrint>
    </AbsoluteFill>
  );
};

/* ---------- 5. Tribute ---------- */

/**
 * The same boy as little Chacha Nehru: rose on his jacket, a salute. Plain studio backdrop, so the
 * video sits slightly smaller and lower under a soft vignette to leave clean space for the greeting.
 */
export const SaluteScene: React.FC<SceneProps> = ({ dur, enter }) => {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [0, enter], [0, 1], { ...clamp, easing: easeCam });
  const p = interpolate(frame, [0, dur], [0, 1], { ...clamp, easing: easeCam });
  return (
    <AbsoluteFill style={{ opacity: fadeIn, background: "#6b5833" }}>
      {/* the clip's empty top-left wall, enlarged and blurred: background is the studio wall's own colour */}
      <AbsoluteFill style={{ scale: 5, transformOrigin: "0% 0%", filter: "blur(6px)" }}>
        <OffthreadVideo src={brandAsset("salute.mp4")} trimBefore={Math.round(2.0 * 30)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ scale: 0.88 + 0.02 * p, transformOrigin: "50% 100%", translate: "0px 190px", WebkitMaskImage: "radial-gradient(ellipse 62% 64% at 50% 55%, #000 72%, transparent 100%)", maskImage: "radial-gradient(ellipse 62% 64% at 50% 55%, #000 72%, transparent 100%)" }}>
        <OffthreadVideo src={brandAsset("salute.mp4")} trimBefore={Math.round(2.0 * 30)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </AbsoluteFill>
      <GoldenLight dur={dur} strength={0.3} from={[30, 10]} to={[45, 18]} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(30,20,8,0.55) 0%, rgba(30,20,8,0) 32%)" }} />
      <div style={{ position: "absolute", left: 0, top: 270, width: 1080 }}>
        <Headline lines={["Happy", { text: "Children's Day", em: true }]} size={88} align="center" delay={enter} stagger={6} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 486, width: 1080, display: "flex", justifyContent: "center" }}>
        <Eyebrow delay={enter + 16} color="rgba(255,240,215,0.9)">🌹 14 November</Eyebrow>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- 6. Brand + CTA ---------- */

/** Warm paper rises over the family; logo reveals under a light sweep; one line; one button. */
export const EndScene: React.FC<SceneProps> = ({ dur, enter }) => {
  const frame = useCurrentFrame();
  const rise = interpolate(frame, [0, enter + 4], [0, 1], { ...clamp, easing: easeCam });
  const edge = (1 - rise) * 110;
  const mask = `linear-gradient(0deg, #000 ${100 - edge}%, transparent ${100 - edge + 10}%)`;
  const logo = interpolate(frame, [enter - 8, enter + 18], [0, 1], { ...clamp, easing: easeOut });
  const badges = interpolate(frame, [enter + 30, enter + 44], [0, 1], { ...clamp, easing: easeOut });
  return (
    <AbsoluteFill style={rise < 1 ? { WebkitMaskImage: mask, maskImage: mask } : undefined}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 85% 55% at 50% 42%, #fff 0%, ${C.paper} 55%, ${C.paperDeep} 100%)` }} />
      <GoldenLight dur={dur} strength={0.25} from={[50, 20]} to={[55, 30]} />
      <div style={{ position: "absolute", left: 0, top: 560, width: 1080, display: "flex", justifyContent: "center" }}>
        <div style={{ position: "relative", clipPath: `inset(0 ${(1 - logo) * 100}% 0 0)` }}>
          <Img src={brandAsset("app-logo-alpha.png")} style={{ width: 640, height: 171, objectFit: "contain", display: "block" }} />
        </div>
      </div>
      <LightSweep at={enter + 20} dur={32} strength={0.7} color="255,255,255" />
      <div style={{ position: "absolute", left: 0, top: 820, width: 1080 }}>
        <Headline lines={["Celebrate Children's Day", { text: "with Pickle.", em: true }]} size={74} color={C.ink} emColor={C.brand} align="center" delay={enter + 10} stagger={5} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 1090, width: 1080, display: "flex", justifyContent: "center" }}>
        <Cta label="Create Yours Now" delay={enter + 22} />
      </div>
      {/* store block: live type above and below the official buttons, all on one centre axis */}
      <div style={{ position: "absolute", left: 0, top: 1262, width: 1080, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, opacity: badges, translate: `0px ${(1 - badges) * 20}px` }}>
        <div style={{ fontFamily: FONT.ui, fontWeight: 600, fontSize: 24, letterSpacing: "0.22em", textTransform: "uppercase", color: "rgba(30,26,22,0.55)" }}>Available on</div>
        <Img src={brandAsset("store-buttons.png")} style={{ width: 470, height: 90, borderRadius: 14, display: "block", boxShadow: "0 12px 28px rgba(0,0,0,0.18)" }} />
        <div style={{ fontFamily: FONT.ui, fontWeight: 600, fontSize: 26, letterSpacing: "0.04em", color: "rgba(30,26,22,0.6)" }}>www.pickleit.ai</div>
      </div>
    </AbsoluteFill>
  );
};
