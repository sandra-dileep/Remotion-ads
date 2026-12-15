/**
 * "Every Dream Starts Small": Pickle Children's Day ad.
 * Hero cut (~29.5s, narrated) and short cut (~17.4s) from the same scenes and timeline table.
 */
import React from "react";
import { AbsoluteFill, Sequence, interpolate, staticFile, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { DemoScene, DreamsScene, EndScene, HookScene, PayoffScene, SaluteScene, type SceneProps } from "./scenes";
import { OVERLAP, TIMELINES, type CutId, type Timeline } from "./theme";
import { clamp } from "./parts";
import voData from "../../../public/childrens-day/vo/premium/lines.json";

const SCENES: { key: "hook" | "dreams" | "demo" | "payoff" | "salute" | "end"; name: string; C: React.FC<SceneProps> }[] = [
  { key: "hook", name: "1 Hook", C: HookScene },
  { key: "dreams", name: "2 Dreams", C: DreamsScene },
  { key: "demo", name: "3 Product demo", C: DemoScene },
  { key: "payoff", name: "4 Payoff", C: PayoffScene },
  { key: "salute", name: "5 Chacha Nehru salute", C: SaluteScene },
  { key: "end", name: "6 Brand + CTA", C: EndScene },
];

const sfx = (name: string) => staticFile(`childrens-day/${name}`);
const music = (name: string) => staticFile(`childrens-day/music/${name}.wav`);

/** Narration clip lengths (seconds), from the generated voiceover. */
const VO = voData as Record<string, { durationSec: number }>;

/**
 * Score: original music box + ukulele piece composed to the cut's sections (music box alone for the
 * hook, ukulele and shaker join for the dreams, fullest for family and salute, soft final chord). Music dips under the narration. No whooshes on transitions; only a soft
 * pop on each demo action and a chime on the transformation and the logo.
 */
const Score: React.FC<{ tl: Timeline }> = ({ tl }) => {
  const { fps } = useVideoConfig();
  const end = tl.total;
  const at = (s: number) => Math.round(s * fps);
  const lines = tl.vo.filter((v) => VO[v.id]).map((v) => ({ ...v, end: v.at + VO[v.id].durationSec }));
  const duck = (t: number) => 1 - 0.5 * Math.max(0, ...lines.map((l) => Math.min(interpolate(t, [l.at - 0.2, l.at + 0.05], [0, 1], clamp), interpolate(t, [l.end, l.end + 0.4], [1, 0], clamp))));
  const demoBody = tl.demo[1] - tl.demo[0];
  const hits = [
    { file: "pop.wav", t: tl.demo[0] + 1.4, v: 0.12 },
    { file: "pop.wav", t: tl.demo[0] + demoBody * tl.demoBeats[0] + 0.4, v: 0.12 },
    { file: "chime.wav", t: tl.demo[0] + demoBody * tl.demoBeats[1] + 0.2, v: 0.2 },
    { file: "chime.wav", t: tl.end[0] + 0.7, v: 0.22 },
  ];
  return (
    <>
      {/* original score (pipeline/childrens-day-music.ts), composed to this cut's sections */}
      <Audio
        src={music(tl.total > 25 ? "kids-hero" : "kids-short")}
        volume={(f) => {
          const t = f / fps;
          return 0.5 * duck(t) * interpolate(t, [0, 0.3, end - 0.8, end - 0.02], [0, 1, 1, 0], clamp);
        }}
      />
      {hits.map((h, i) => (
        <Sequence key={i} name={`sfx ${h.file}`} from={Math.max(0, at(h.t))} durationInFrames={at(1.6)}>
          <Audio src={sfx(h.file)} volume={h.v} />
        </Sequence>
      ))}
      {lines.map((l) => (
        <Sequence key={l.id} name={`VO ${l.id}`} from={at(l.at)} durationInFrames={at(VO[l.id].durationSec) + 4}>
          <Audio src={staticFile(`childrens-day/vo/premium/${l.id}.mp3`)} volume={1} />
        </Sequence>
      ))}
    </>
  );
};

export const DreamsStartSmall: React.FC<{ cut: CutId }> = ({ cut }) => {
  const { fps } = useVideoConfig();
  const tl = TIMELINES[cut];
  return (
    <AbsoluteFill style={{ background: "#FBF6EE" }}>
      {SCENES.map(({ key, name, C }, i) => {
        const [a, b] = tl[key];
        const enter = i === 0 ? 0 : OVERLAP;
        const from = Math.round(a * fps) - enter;
        const dur = Math.round(b * fps) - from + (i < SCENES.length - 1 ? 2 : 0);
        return (
          <Sequence key={key} name={name} from={from} durationInFrames={dur}>
            <C dur={dur} enter={enter} beats={tl.demoBeats} />
          </Sequence>
        );
      })}
      <Score tl={tl} />
    </AbsoluteFill>
  );
};

export const totalFrames = (cut: CutId) => Math.round(TIMELINES[cut].total * 30);
