import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, useCurrentFrame } from "remotion";
import { TITLE_BOX } from "../shared/layout";
import { FONT, TextBlock } from "./common";

/** Stylised in-app screen recording: photo lands, template button is tapped, result appears. */
export const S2Scene: React.FC<{
  original: string;
  result: string;
  templateName: string;
  text: string;
  accent: string;
}> = ({ original, result, templateName, text, accent }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const photoIn = interpolate(frame, [4, 18], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const tap = interpolate(frame, [44, 50, 56], [1, 0.9, 1], clamp);
  const resultOpacity = interpolate(frame, [58, 70], [0, 1], clamp);
  const tapRing = interpolate(frame, [44, 62], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, #1b1b2f, ${accent}55)` }}>
      <div
        style={{
          position: "absolute",
          left: 270,
          top: 600,
          width: 540,
          height: 900,
          borderRadius: 56,
          background: "#0d0d14",
          border: "8px solid #2a2a3c",
          overflow: "hidden",
        }}
      >
        <div style={{ position: "absolute", inset: 0, opacity: photoIn }}>
          <Img src={original} style={{ width: "100%", height: 700, objectFit: "cover" }} />
        </div>
        <Img
          src={result}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: 700,
            objectFit: "cover",
            opacity: resultOpacity,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 40,
            right: 40,
            bottom: 50,
            height: 100,
            borderRadius: 50,
            background: accent,
            color: "#fff",
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 38,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            scale: tap,
          }}
        >
          {templateName}
        </div>
        <div
          style={{
            position: "absolute",
            left: 270 - 50,
            bottom: 50,
            width: 100,
            height: 100,
            borderRadius: 50,
            border: "6px solid #fff",
            opacity: 1 - tapRing,
            scale: 0.6 + tapRing,
          }}
        />
      </div>
      <TextBlock box={TITLE_BOX} text={text} accent={accent} scene="S2" />
    </AbsoluteFill>
  );
};
