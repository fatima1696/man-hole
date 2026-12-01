import React, { useMemo } from "react";
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from "remotion";
import { meshedAngle, type CamKey3D } from "../lib/camera";
import { Gear } from "../three/Gear";
import { Plinth } from "../three/Plinth";
import { ThreeStage } from "../three/ThreeStage";
import type { SceneProps } from "./types";

const N_A = 12;
const N_B = 18;
const R_A = 1.2;
const R_B = 1.8;
const DIST = 0.91 * (R_A + R_B); // pitch radius is about 0.91 x outer radius for this tooth profile

// Wide start, push in, dive to the mesh point, swing round, big pull-back. Times are scene-local seconds.
const DEFAULT_KEYS: CamKey3D[] = [
  { t: 0, pos: [-9, 8, 16], look: [0, 1.5, 0], fov: 34 },
  { t: 2.5, pos: [-2.5, 3.2, 7], look: [0, 1.9, 0], fov: 32 },
  { t: 5, pos: [0.5, 2.6, 3.8], look: [0.2, 1.9, 0], fov: 30 },
  { t: 8, pos: [5.5, 3.5, 7.5], look: [0, 1.8, 0], fov: 34 },
  { t: 11, pos: [10, 6, 14], look: [0, 1.5, 0], fov: 36 },
  { t: 14, pos: [4, 11, 22], look: [0, 1, 0], fov: 40 },
];

/** Demo diorama: two meshed toy gears on a plinth, with a back wall and a few toy buildings.
 *  Replace the contents with your own mechanism; keep Plinth, lighting and the camera keys pattern. */
export const DioramaDemoScene: React.FC<SceneProps> = ({ meta, params }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const keys = (params.keys as CamKey3D[] | undefined) ?? DEFAULT_KEYS;
  const thetaA = t * 0.9; // radians, driven only by the frame
  const thetaB = meshedAngle(thetaA, N_A, N_B);

  const towers = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        x: -5 + i * 1.7 + random(`tx-${i}`) * 0.4,
        h: 1.6 + random(`th-${i}`) * 2.6,
        w: 0.9 + random(`tw-${i}`) * 0.5,
      })),
    [],
  );

  return (
    <AbsoluteFill>
      <ThreeStage keys={keys} lights="toy">
        <Plinth plaque={meta.plaque} />
        {/* back wall with a bearing block for each axle */}
        <mesh position={[0, 2.2, -0.55]} receiveShadow castShadow>
          <boxGeometry args={[7.2, 4.4, 0.25]} />
          <meshStandardMaterial color="#cfc7b8" roughness={0.8} />
        </mesh>
        <Gear teeth={N_A} radius={R_A} angle={thetaA} position={[-DIST / 2, 1.95, 0]} color="#e8b33c" />
        <Gear teeth={N_B} radius={R_B} angle={thetaB} position={[DIST / 2, 1.95, 0]} color="#d9523a" />
        {/* toy skyline far behind the wall */}
        {towers.map((b, i) => (
          <mesh key={i} position={[b.x, b.h / 2, -2.6 - (i % 2) * 0.8]} castShadow receiveShadow>
            <boxGeometry args={[b.w, b.h, b.w]} />
            <meshStandardMaterial color={i % 2 ? "#9fb7d6" : "#8aa4c8"} roughness={0.55} />
          </mesh>
        ))}
      </ThreeStage>
    </AbsoluteFill>
  );
};
