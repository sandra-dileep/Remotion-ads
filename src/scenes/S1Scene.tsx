import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { TITLE_BOX } from "../shared/layout";
import { TextBlock } from "./common";

export const S1Scene: React.FC<{ photo: string; text: string; accent: string }> = ({
  photo,
  text,
  accent,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#111" }}>
      <Img
        src={photo}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          scale: interpolate(frame, [0, 2 * fps], [1, 1.12], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />
      <AbsoluteFill
        style={{
          background: accent,
          opacity: interpolate(frame, [0, 3, 14], [0.9, 0.55, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />
      <TextBlock box={TITLE_BOX} text={text} accent={accent} scene="S1" />
    </AbsoluteFill>
  );
};
