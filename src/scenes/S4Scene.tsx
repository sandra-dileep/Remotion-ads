import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, useCurrentFrame } from "remotion";
import { TITLE_BOX } from "../shared/layout";
import { TextBlock } from "./common";

export const S4Scene: React.FC<{
  original: string;
  result: string;
  text: string;
  accent: string;
}> = ({ original, result, text, accent }) => {
  const frame = useCurrentFrame();
  const slide = interpolate(frame, [0, 14], [540, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const half: React.CSSProperties = {
    position: "absolute",
    top: 0,
    width: 540,
    height: 1920,
    objectFit: "cover",
  };
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Img src={original} style={{ ...half, left: 0, translate: `${-slide}px 0px` }} />
      <Img src={result} style={{ ...half, left: 540, translate: `${slide}px 0px` }} />
      <div
        style={{ position: "absolute", left: 536, top: 0, width: 8, height: 1920, background: accent }}
      />
      <TextBlock box={TITLE_BOX} text={text} accent={accent} scene="S4" />
    </AbsoluteFill>
  );
};
