import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { TitleOverlay } from "../lib/types";
import { anton, C } from "../theme";

/** Two-line hook card in the top 14-30% of the frame: line 1 bright (one accent word), line 2 dimmed to ~35%.
 *  Pass `again` windows to bring it back at the end so the last frame equals the first (seamless loop). */
export const TitleCard: React.FC<{ o: TitleOverlay }> = ({ o }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const k = width / 720;
  const fade = interpolate(frame, [0, 4], [0, 1], { extrapolateRight: "clamp" });
  const parts = o.line1.split(" ");
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: height * 0.1,
        textAlign: "center",
        opacity: fade,
        fontFamily: anton,
        textTransform: "uppercase",
        padding: `0 ${40 * k}px`,
        WebkitTextStroke: `${5 * k}px #000`,
        paintOrder: "stroke fill",
        textShadow: `0 ${4 * k}px ${14 * k}px rgba(0,0,0,0.6)`,
      }}
    >
      <div style={{ fontSize: 60 * k, color: "#fff", lineHeight: 1.05 }}>
        {parts.map((w, i) => (
          <span key={i} style={{ color: o.accent && w.toLowerCase().replace(/[^a-z]/g, "") === o.accent.word ? o.accent.color : "#fff" }}>
            {w}
            {i < parts.length - 1 ? " " : ""}
          </span>
        ))}
      </div>
      <div style={{ fontSize: 46 * k, color: "rgba(255,255,255,0.35)", lineHeight: 1.05, marginTop: 6 * k }}>{o.line2}</div>
    </div>
  );
};
