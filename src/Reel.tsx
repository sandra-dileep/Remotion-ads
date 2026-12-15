import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { Captions } from "./Captions";
import { AppFlowScene, BeforeAfter, LookCuts, LookHook, SplashEnd } from "./scenes/lookbook";
import { S1Scene } from "./scenes/S1Scene";
import { S2Scene } from "./scenes/S2Scene";
import { S3Scene } from "./scenes/S3Scene";
import { S4Scene } from "./scenes/S4Scene";
import { S5Scene } from "./scenes/S5Scene";
import { SCENE_TIMING, placeVoiceovers } from "./shared/layout";
import type { ReelProps, SceneId } from "./shared/types";

const BOUNDARIES = [SCENE_TIMING.S2.start, SCENE_TIMING.S3.start, SCENE_TIMING.S4.start, SCENE_TIMING.S5.start];

/** Quick accent-coloured wipe over each scene cut (covers the hard cut, reads as a branded transition). */
const Wipes: React.FC<{ accent: string }> = ({ accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <>
      {BOUNDARIES.map((b, i) => {
        const c = b * fps;
        const x = interpolate(frame, [c - 4, c, c + 5], [-100, 0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        if (frame < c - 4 || frame > c + 5) return null;
        return <AbsoluteFill key={i} style={{ background: accent, translate: `${x}% 0%`, transform: "skewX(-8deg)", width: "130%", left: "-15%" }} />;
      })}
    </>
  );
};

export const Reel: React.FC<ReelProps> = (props) => {
  const { fps } = useVideoConfig();
  const text = (id: SceneId) => props.script.find((s) => s.id === id)?.on_screen_text ?? "";
  const placed = placeVoiceovers(props.voiceovers);
  const hero = props.showcase[0];
  const lookbook = !hero.original;
  const poses = props.showcase.map((x) => x.result);
  const scene = (id: SceneId) => ({
    name: id,
    from: Math.round(SCENE_TIMING[id].start * fps),
    durationInFrames: Math.round((SCENE_TIMING[id].end - SCENE_TIMING[id].start) * fps),
  });

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence {...scene("S1")}>
        {lookbook ? (
          <LookHook poses={poses} before={props.beforePhoto} text={text("S1")} accent={props.accentColor} />
        ) : (
          <S1Scene photo={hero.original!} text={text("S1")} accent={props.accentColor} />
        )}
      </Sequence>
      <Sequence {...scene("S2")}>
        {props.recording ? (
          <AppFlowScene src={props.recording.src} segments={props.recording.segments} template={props.templateName} text={text("S2")} accent={props.accentColor} />
        ) : (
          <S2Scene
            original={hero.original ?? hero.result}
            result={hero.result}
            templateName={props.templateName}
            text={text("S2")}
            accent={props.accentColor}
          />
        )}
      </Sequence>
      <Sequence {...scene("S3")}>
        {lookbook ? (
          <LookCuts poses={poses} bpm={props.music.bpm} text={text("S3")} accent={props.accentColor} />
        ) : (
          <S3Scene items={props.showcase} bpm={props.music.bpm} text={text("S3")} accent={props.accentColor} />
        )}
      </Sequence>
      <Sequence {...scene("S4")}>
        {lookbook ? (
          <BeforeAfter before={props.beforePhoto} poses={poses} text={text("S4")} accent={props.accentColor} />
        ) : (
          <S4Scene original={hero.original ?? hero.result} result={hero.result} text={text("S4")} accent={props.accentColor} />
        )}
      </Sequence>
      <Sequence {...scene("S5")}>
        {props.splash ? (
          <SplashEnd splash={props.splash.src} badges={props.storeBadges} text={text("S5")} disclosure={props.disclosure} accent={props.accentColor} />
        ) : (
          <S5Scene
            logoSrc={props.logoSrc}
            appName={props.appName}
            text={text("S5")}
            disclosure={props.disclosure}
            accent={props.accentColor}
          />
        )}
      </Sequence>

      <Wipes accent={props.accentColor} />
      <Captions placed={placed} accent={props.accentColor} />

      <Audio
        src={props.music.src}
        loop
        volume={(f) => {
          const t = f / fps;
          // narration always sits on top: music drops ~7 dB while a voiceover line is playing
          const talking = Math.max(
            0,
            ...placed.map((v) => Math.min(interpolate(t, [v.startSec - 0.12, v.startSec + 0.05], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), interpolate(t, [v.endSec, v.endSec + 0.35], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }))),
          );
          const base = interpolate(f, [0, 8, (SCENE_TIMING.S5.start - 0.8) * fps, SCENE_TIMING.S5.start * fps], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          return 0.26 * base * (1 - 0.55 * talking);
        }}
      />
      {(props.sfx ?? []).map((e, i) => (
        <Sequence key={i} name={`SFX ${i + 1}`} from={Math.max(0, Math.round(e.atSec * fps))} durationInFrames={Math.round(1.2 * fps)}>
          <Audio src={e.src} volume={e.volume} />
        </Sequence>
      ))}
      {placed.map((v) => (
        <Sequence
          key={v.id}
          name={`VO ${v.id}`}
          from={Math.round(v.startSec * fps)}
          durationInFrames={Math.ceil(v.durationSec * fps) + 1}
        >
          <Audio src={v.src} volume={1} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
