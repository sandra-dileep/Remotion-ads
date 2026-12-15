import React from "react";
import { AbsoluteFill, Img, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { SCENE_TIMING, TITLE_BOX, beatCuts } from "../shared/layout";
import type { ShowcaseItem } from "../shared/types";
import { TextBlock } from "./common";

const Cut: React.FC<{ src: string; accent: string }> = ({ src, accent }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Img
        src={src}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          scale: interpolate(frame, [0, 12, 40], [1.15, 1.04, 1.1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />
      <AbsoluteFill
        style={{
          background: accent,
          opacity: interpolate(frame, [0, 6], [0.6, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />
    </AbsoluteFill>
  );
};

/** 3-4 fast cuts on the music beat grid (music starts at reel t=0). */
export const S3Scene: React.FC<{
  items: ShowcaseItem[];
  bpm: number;
  text: string;
  accent: string;
}> = ({ items, bpm, text, accent }) => {
  const { fps } = useVideoConfig();
  const { start, end } = SCENE_TIMING.S3;
  const count = Math.min(4, Math.max(3, items.length));
  const cuts = beatCuts(bpm, count, start, end);
  return (
    <AbsoluteFill>
      {cuts.slice(0, -1).map((t, i) => (
        <Sequence
          key={i}
          name={`Cut ${i + 1}`}
          from={Math.round((t - start) * fps)}
          durationInFrames={Math.max(1, Math.round((cuts[i + 1] - t) * fps))}
        >
          <Cut src={items[i % items.length].result} accent={accent} />
        </Sequence>
      ))}
      <TextBlock box={TITLE_BOX} text={text} accent={accent} scene="S3" />
    </AbsoluteFill>
  );
};
