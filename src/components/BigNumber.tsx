import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { BigNumberOverlay } from "../lib/types";
import { anton, C } from "../theme";

/** Gold condensed number that pops in (18 km, 10,000, 75%). */
export const BigNumber: React.FC<{ o: BigNumberOverlay }> = ({ o }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const k = width / 720;
  const s = spring({ frame, fps, config: { damping: 11, stiffness: 240 } });
  const out = interpolate(frame, [durationInFrames - 8, durationInFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const color = o.color ?? C.gold;
  return (
    <div
      style={{
        position: "absolute",
        left: o.x * width,
        top: o.y * height,
        transform: `translate(-50%, -50%) scale(${interpolate(s, [0, 1], [0.7, 1])})`,
        opacity: Math.min(1, s * 1.3) * out,
        fontFamily: anton,
        fontSize: (o.size ?? 96) * k,
        color,
        WebkitTextStroke: `${5 * k}px rgba(10,8,19,0.9)`,
        paintOrder: "stroke fill",
        textShadow: `0 0 ${30 * k}px ${color}66`,
        whiteSpace: "nowrap",
      }}
    >
      {o.text}
    </div>
  );
};
