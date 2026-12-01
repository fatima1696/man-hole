import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { CamKey3D } from "../lib/camera";
import { GlowSprite, SpinSphere } from "../three/Glow";
import { ThreeStage } from "../three/ThreeStage";
import type { SceneProps } from "./types";

// Push-in, slow orbit, then a big pull-back that reveals the whole scene (scene-local seconds).
const DEFAULT_KEYS: CamKey3D[] = [
  { t: 0, pos: [0, 0.6, 7], look: [0, 0, 0], fov: 38 },
  { t: 4, pos: [-1.5, 0.4, 4.6], look: [-0.6, 0, 0], fov: 34 },
  { t: 8, pos: [2.6, 0.8, 5.4], look: [0.6, 0, 0], fov: 36 },
  { t: 12, pos: [0, 0.2, 9.5], look: [0, 0, 0], fov: 40 },
  { t: 16, pos: [0, 0, 16], look: [0, 0, 0], fov: 42 },
];

/** Demo explainer scene: two glossy spheres (blue = up, orange = down) over drifting bokeh.
 *  The arrow on the second sphere appears when "checked" at 5 s. Replace with your own subject. */
export const GlowDemoScene: React.FC<SceneProps> = ({ params }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const keys = (params.keys as CamKey3D[] | undefined) ?? DEFAULT_KEYS;
  const spin = t * 1.6;
  const decided = interpolate(t, [5, 5.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      {/* the navy backdrop and drifting bokeh come from Short.tsx for the explainer family */}
      <ThreeStage keys={keys} lights="glow">
        <SpinSphere position={[-2.1, 0, 0]} color="#4aa3f0" glow="#53affa" spin={spin} dir={1} arrowOpacity={1} />
        <SpinSphere position={[2.1, 0, 0]} color="#e98b3a" glow="#fc9131" spin={-spin} dir={-1} arrowOpacity={decided} />
        <GlowSprite color="#b9a9ff" size={14} opacity={0.12} position={[0, 0, -3]} />
      </ThreeStage>
    </AbsoluteFill>
  );
};
