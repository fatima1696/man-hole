import React, { useMemo } from "react";
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from "remotion";

/** Seeded drifting star/bokeh field. `push` (0..1+) is how far the camera has travelled so parallax layers
 *  slide at different speeds. Always moving, so the explainer background is never static. */
export const Bokeh: React.FC<{ seed?: string; count?: number; push?: number; warm?: string; cool?: string }> = ({
  seed = "bokeh",
  count = 70,
  push = 0,
  warm = "#ffb25e",
  cool = "#8fb8ff",
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const dots = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: random(`${seed}-x-${i}`),
        y: random(`${seed}-y-${i}`),
        z: 0.2 + random(`${seed}-z-${i}`) * 0.8, // depth: 1 = near
        r: 1.5 + random(`${seed}-r-${i}`) * 5,
        warm: random(`${seed}-c-${i}`) > 0.8,
        a: 0.18 + random(`${seed}-a-${i}`) * 0.5,
      })),
    [seed, count],
  );
  const k = width / 720;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {dots.map((d, i) => {
        const x = (((d.x + t * 0.012 * d.z + push * 0.05 * d.z) % 1) + 1) % 1;
        const y = (((d.y - t * 0.006 * d.z) % 1) + 1) % 1;
        const r = d.r * (0.6 + d.z) * k * (d.z > 0.8 ? 2.2 : 1);
        const col = d.warm ? warm : cool;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x * width,
              top: y * height,
              width: r * 2,
              height: r * 2,
              marginLeft: -r,
              marginTop: -r,
              borderRadius: "50%",
              background: col,
              opacity: d.a * (d.z > 0.8 ? 0.35 : 1),
              filter: d.z > 0.8 ? `blur(${3 * k}px)` : undefined,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
