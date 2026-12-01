import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { PillOverlay } from "../lib/types";
import { inter, toneColor } from "../theme";

/** Small glass capsule label. Use only for technical terms or measured values (see visual-spec). */
export const Pill: React.FC<{ o: PillOverlay }> = ({ o }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const k = width / 720;
  const s = spring({ frame, fps, config: { damping: 14, stiffness: 220 } });
  const out = interpolate(frame, [durationInFrames - 6, durationInFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const border = toneColor(o.tone);
  return (
    <div
      style={{
        position: "absolute",
        left: o.x * width,
        top: o.y * height,
        transform: `translate(-50%, -50%) scale(${interpolate(s, [0, 1], [0.85, 1])})`,
        opacity: Math.min(1, s * 1.2) * out,
        padding: `${7 * k}px ${16 * k}px`,
        borderRadius: 999,
        background: "rgba(18,22,46,0.55)",
        border: `${1.6 * k}px solid ${border}`,
        boxShadow: `0 0 ${14 * k}px ${border === "rgba(255,255,255,0.85)" ? "rgba(255,255,255,0.15)" : border + "55"}`,
        color: "#fff",
        fontFamily: inter,
        fontWeight: 700,
        fontSize: 20 * k,
        letterSpacing: `${0.06 * 20 * k}px`,
        textTransform: "uppercase",
        whiteSpace: "nowrap",
      }}
    >
      {o.text}
    </div>
  );
};
