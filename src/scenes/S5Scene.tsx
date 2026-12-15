import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, useCurrentFrame } from "remotion";
import { CTA_BOX, DISCLOSURE_BOX } from "../shared/layout";
import { CtaBlock, Disclosure, FONT } from "./common";

export const S5Scene: React.FC<{
  logoSrc: string;
  appName: string;
  text: string;
  disclosure: string;
  accent: string;
}> = ({ logoSrc, appName, text, disclosure, accent }) => {
  const frame = useCurrentFrame();
  const pop = interpolate(frame, [0, 18], [0.6, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.34, 1.56, 0.64, 1),
  });
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, #0e0e18, ${accent})` }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          width: "100%",
          top: 420,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 28,
          scale: pop,
        }}
      >
        <Img src={logoSrc} style={{ width: 360, height: 360 }} />
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 96, color: "#fff" }}>
          {appName}
        </div>
      </div>
      <CtaBlock box={CTA_BOX} button="Try now" sub={text} accent="#fff" />
      {disclosure && <Disclosure box={DISCLOSURE_BOX} text={disclosure} />}
    </AbsoluteFill>
  );
};
