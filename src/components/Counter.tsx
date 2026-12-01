import React from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { CounterOverlay } from "../lib/types";
import { anton, C, inter } from "../theme";

/** A number that runs while the camera moves (YEARS FROM NOW, EDGES HIT, DEPTH). */
export const Counter: React.FC<{ o: CounterOverlay }> = ({ o }) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const k = width / 720;
  const v = interpolate(frame, [0, durationInFrames], [o.fromValue, o.toValue], {
    easing: Easing.out(Easing.quad),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const color = o.color ?? C.gold;
  return (
    <div style={{ position: "absolute", left: o.x * width, top: o.y * height, transform: "translate(-50%, -50%)", textAlign: "center" }}>
      <div style={{ fontFamily: anton, fontSize: 64 * k, color, WebkitTextStroke: `${4 * k}px rgba(10,8,19,0.9)`, paintOrder: "stroke fill" }}>
        {Math.round(v).toLocaleString("en-US")}
        {o.suffix ?? ""}
      </div>
      <div style={{ fontFamily: inter, fontWeight: 700, fontSize: 18 * k, letterSpacing: `${0.12 * 18 * k}px`, color: "rgba(255,255,255,0.7)", textTransform: "uppercase" }}>
        {o.label}
      </div>
    </div>
  );
};
