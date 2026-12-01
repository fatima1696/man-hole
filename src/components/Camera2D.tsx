import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { sample2D, type CamKey2D } from "../lib/camera";

/** Transform wrapper for DOM/SVG scenes: scale, translate and rotate the whole scene with named moves
 *  (see movesToKeys). The Three scenes use CameraRig instead. */
export const Camera2D: React.FC<{ keys: CamKey2D[]; children: React.ReactNode }> = ({ keys, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = sample2D(keys, frame / fps);
  return (
    <AbsoluteFill style={{ transform: `translate(${c.x}px, ${c.y}px) scale(${c.scale}) rotate(${c.rotate}deg)`, transformOrigin: "50% 50%" }}>
      {children}
    </AbsoluteFill>
  );
};
