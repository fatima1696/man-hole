import React from "react";
import { AbsoluteFill } from "remotion";

/** Fakes the miniature / tilt-shift look of the diorama references: the top and bottom bands are blurred,
 *  the middle stays sharp, plus a soft vignette. Pure CSS, so it is deterministic in renders. */
export const TiltShift: React.FC<{ blur?: number; band?: number }> = ({ blur = 7, band = 0.2 }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 0,
        height: `${band * 100}%`,
        backdropFilter: `blur(${blur}px)`,
        WebkitBackdropFilter: `blur(${blur}px)`,
        maskImage: "linear-gradient(to bottom, black 0%, transparent 100%)",
        WebkitMaskImage: "linear-gradient(to bottom, black 0%, transparent 100%)",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: `${band * 100}%`,
        backdropFilter: `blur(${blur}px)`,
        WebkitBackdropFilter: `blur(${blur}px)`,
        maskImage: "linear-gradient(to top, black 0%, transparent 100%)",
        WebkitMaskImage: "linear-gradient(to top, black 0%, transparent 100%)",
      }}
    />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.28) 100%)" }} />
  </AbsoluteFill>
);
