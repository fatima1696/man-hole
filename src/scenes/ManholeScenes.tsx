import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { CamKey3D } from "../lib/camera";
import { discSinkDepth, reuleauxPoints, verticalExtent } from "../lib/geometry";
import { mark, pulse, ramp } from "../lib/timing";
import { GlowSprite } from "../three/Glow";
import { Bar, Frame, Lid, OutlineLoop, circlePoints } from "../three/Manhole";
import { ThreeStage } from "../three/ThreeStage";
import type { SceneProps } from "./types";

// "Why are manhole covers round?" Six scenes. Camera key times come from params.marks (scene-local start of each
// sentence), so re-timing to the real voice moves the camera and the animation phases with it.

const BLUE = "#4aa3f0";
const ORANGE = "#e98b3a";
const LAVENDER = "#b9a9ff";
const D = 2.4; // round lid diameter
const D_OPEN = 1.8; // round opening
const L = 2.0; // square lid side
const L_OPEN = 1.55; // square opening (>= L / sqrt(2) = 1.414, so an edge-on drop fits)
const THICK = 0.12;

const useT = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

/* ---------------------------------------------------------------- shared: the hook arrangement */
const HookPieces: React.FC<{ t: number }> = ({ t }) => {
  const bob = (k: number) => Math.sin(t * 1.4 + k) * 0.08;
  return (
    <>
      <Frame round opening={D_OPEN} outer={4} position={[-2.8, 0, 0]} />
      <Lid shape="round" size={D} color={BLUE} marker position={[-2.8, 0.9 + bob(0), 0]} rotation={[0, t * 0.5, 0]} />
      <Frame opening={L_OPEN} outer={4} position={[2.8, 0, 0]} />
      <Lid shape="square" size={L} color={ORANGE} position={[2.8, 0.9 + bob(2), 0]} rotation={[0, 0.3 + t * 0.4, 0]} />
    </>
  );
};

/* ---------------------------------------------------------------- 1. hook (sentences 0-1) */
export const ManholeHook: React.FC<SceneProps> = ({ params }) => {
  const t = useT();
  const m1 = mark(params.marks, 1, 3);
  const m2 = mark(params.marks, 2, 6);
  const keys: CamKey3D[] = [
    { t: 0, pos: [0, 3.4, 9], look: [0, 0.6, 0], fov: 36 },
    { t: m1, pos: [-3.6, 2.5, 6.8], look: [-2.6, 0.7, 0], fov: 30 },
    { t: m2, pos: [3.6, 2.7, 7.2], look: [2.7, 0.7, 0], fov: 30 },
    { t: m2 + 1, pos: [4.2, 2.8, 7.6], look: [2.9, 0.7, 0], fov: 29 },
  ];
  return (
    <AbsoluteFill>
      <ThreeStage keys={keys} lights="glow">
        <HookPieces t={t} />
      </ThreeStage>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 2. round lid never gets through (sentences 2-7) */
export const ManholeRound: React.FC<SceneProps> = ({ params }) => {
  const t = useT();
  const m = (i: number, f: number) => mark(params.marks, i, f);
  const m1 = m(1, 2.4); // "A round lid is always wider than the hole."
  const m2 = m(2, 5); //   "Turn it."
  const m3 = m(3, 6); //   "Tilt it."
  const m4 = m(4, 7); //   "Stand it up."
  const m5 = m(5, 8); //   "It still can't get through."
  const m6 = m(6, 11);
  const rest = THICK / 2;
  const hover = 2.4;
  const yStop = D / 2 - discSinkDepth(D / 2, D_OPEN); // where a standing disc jams in the opening
  const lift = ramp(t, m1, m1 + 1.2);
  const yaw = ramp(t, m2, m3) * (Math.PI / 2);
  const tilt = ramp(t, m3, m4) * (Math.PI / 3) + ramp(t, m4, m5) * (Math.PI / 6);
  const fallEnd = m5 + (m6 - m5) * 0.5;
  const fall = ramp(t, m5, fallEnd);
  let y = lerp(rest, hover, lift);
  y = lerp(y, yStop, fall * fall);
  if (t > fallEnd) y += 0.07 * Math.exp(-7 * (t - fallEnd)) * Math.cos(26 * (t - fallEnd)); // small bounce as it jams
  const barsOn = ramp(t, m1 + 0.3, m1 + 0.8) * (1 - ramp(t, m2 - 0.3, m2));
  const keys: CamKey3D[] = [
    { t: 0, pos: [0, 3.6, 9], look: [0, 1.4, 0], fov: 34 },
    { t: m2, pos: [4, 3.4, 7.5], look: [0, 1.5, 0], fov: 33 },
    { t: m3, pos: [-3, 2.6, 6.5], look: [0, 1.4, 0], fov: 31 },
    { t: m4, pos: [0, 1.8, 6], look: [0, 1.3, 0], fov: 28 },
    { t: m5, pos: [2.2, 1.6, 5.2], look: [0, 1.0, 0], fov: 24 },
    { t: m6, pos: [0, 2.4, 8], look: [0, 0.8, 0], fov: 32 },
  ];
  return (
    <AbsoluteFill>
      <ThreeStage keys={keys} lights="glow">
        <Frame round opening={D_OPEN} outer={5} />
        <group position={[0, y, 0]} rotation={[0, yaw, 0]}>
          <group rotation={[tilt, 0, 0]}>
            <Lid shape="round" size={D} color={BLUE} marker />
          </group>
        </group>
        {/* width gauges: lid diameter vs opening */}
        <Bar from={[-D / 2, 3.7, 0]} to={[D / 2, 3.7, 0]} color="#53affa" thickness={0.07} opacity={barsOn} />
        <Bar from={[-D_OPEN / 2, 3.3, 0]} to={[D_OPEN / 2, 3.3, 0]} color="#fc9131" thickness={0.07} opacity={barsOn} />
      </ThreeStage>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 3. square lid cheats (sentences 8-9) */
export const ManholeSquare: React.FC<SceneProps> = ({ params }) => {
  const t = useT();
  const m1 = mark(params.marks, 1, 2.5); // "Its diagonal is longer than its side, so on its edge ..."
  const m2 = mark(params.marks, 2, 10);
  const dur = Math.max(1, m2 - m1);
  const hover = 1.7;
  const lift = ramp(t, m1, m1 + 0.2 * dur);
  const tilt = ramp(t, m1 + 0.2 * dur, m1 + 0.45 * dur) * (Math.PI / 2);
  const yaw = ramp(t, m1 + 0.45 * dur, m1 + 0.6 * dur) * (Math.PI / 4);
  const fall = ramp(t, m1 + 0.6 * dur, m2);
  const y = lerp(THICK / 2, hover, lift) - 8 * fall * fall;
  const barsOn = ramp(t, 0.6, 1.2) * (1 - ramp(t, m1, m1 + 0.4));
  const yb = THICK + 0.03;
  const keys: CamKey3D[] = [
    { t: 0, pos: [-4, 4, 7.5], look: [0, 0.6, 0], fov: 32 },
    { t: m1, pos: [0, 3.2, 6.5], look: [0, 1.3, 0], fov: 30 },
    { t: m1 + 0.5 * dur, pos: [3.5, 2.4, 5.5], look: [0, 0.9, 0], fov: 30 },
    { t: m2, pos: [0, 0.5, 7], look: [0, -1.2, 0], fov: 36 },
  ];
  return (
    <AbsoluteFill>
      <ThreeStage keys={keys} lights="glow">
        <Frame opening={L_OPEN} outer={5} />
        <group position={[0, y, 0]} rotation={[0, yaw, 0]}>
          <group rotation={[tilt, 0, 0]}>
            <Lid shape="square" size={L} color={ORANGE} />
          </group>
        </group>
        {/* side vs diagonal */}
        <Bar from={[-L / 2, yb, L / 2]} to={[L / 2, yb, L / 2]} color="#53affa" thickness={0.06} opacity={barsOn} />
        <Bar from={[-L / 2, yb, -L / 2]} to={[L / 2, yb, L / 2]} color="#fdbe42" thickness={0.06} opacity={barsOn} />
      </ThreeStage>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 4. real world: rolling, metal, square openings (sentences 10-11) */
const SQUARE_PTS: [number, number][] = [
  [-1.2, -1.2],
  [1.2, -1.2],
  [1.2, 1.2],
  [-1.2, 1.2],
];
export const ManholeReal: React.FC<SceneProps> = ({ params }) => {
  const t = useT();
  const m1 = mark(params.marks, 1, 5); // "Yet in Britain, ..."
  const m2 = mark(params.marks, 2, 10);
  const r = 1.0;
  const x = lerp(-6.5, 6.5, ramp(t, 0.2, m1 - 0.3));
  const out = 1 - ramp(t, m1 - 0.35, m1); // roll scene fades out
  const rowIn = ramp(t, m1, m1 + 0.9);
  const corners = ramp(t, 1.0, 2.2);
  const circle = useMemo(() => circlePoints(1.2, 96), []);
  const keys: CamKey3D[] = [
    { t: 0, pos: [-2, 3.2, 10], look: [-1, 1.2, 0], fov: 34 },
    { t: m1 - 0.2, pos: [1, 3.6, 10], look: [0, 1.2, 0], fov: 34 },
    { t: m1 + 1, pos: [0, 4.4, 9], look: [0, 0.3, 0], fov: 32 },
    { t: m2, pos: [2, 5.2, 11.5], look: [0, 0.2, 0], fov: 36 },
  ];
  return (
    <AbsoluteFill>
      <ThreeStage keys={keys} lights="glow">
        {out > 0.01 ? (
          <group scale={[out, out, out]}>
            <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[18, 8]} />
              <meshStandardMaterial color="#0d1330" roughness={0.6} />
            </mesh>
            <group position={[x, r, 0]}>
              <group rotation={[0, 0, -x / r]}>
                <group rotation={[Math.PI / 2, 0, 0]}>
                  <Lid shape="round" size={2 * r} thick={0.2} color={BLUE} marker />
                </group>
              </group>
            </group>
            {/* same width: circle inside square, the corners are the metal you save */}
            <group position={[-3.4, 2.6, -2.5]}>
              <OutlineLoop points={SQUARE_PTS} color="#fc9131" />
              <OutlineLoop points={circle} color="#53affa" />
              {SQUARE_PTS.map((p, i) => (
                <GlowSprite key={i} color="#fd7352" size={1.1} opacity={0.8 * corners} position={[p[0] * 0.88, p[1] * 0.88, 0.02]} />
              ))}
            </group>
          </group>
        ) : null}
        {rowIn > 0.01 ? (
          <group scale={[rowIn, rowIn, rowIn]}>
            {[-4.2, 0, 4.2].map((px, i) => (
              <group key={i} position={[px, 0, 0]}>
                <Frame opening={L_OPEN} outer={3.6} />
                <Lid shape="square" size={L} color={ORANGE} position={[0, THICK / 2 + 0.02 * pulse(t + i, 2), 0]} glow={0.35} />
              </group>
            ))}
          </group>
        ) : null}
      </ThreeStage>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 5. the twist: constant width (sentences 12-16) */
export const ManholeTwist: React.FC<SceneProps> = ({ params }) => {
  const t = useT();
  const m = (i: number, f: number) => mark(params.marks, i, f);
  const m1 = m(1, 1.4); // "A circle isn't the only shape ..."
  const m2 = m(2, 4.4); // "Any shape whose width never changes ..."
  const m3 = m(3, 8); //   "Like this rounded triangle."
  const m4 = m(4, 10); //  "Same width, but ten percent less metal ..."
  const m5 = m(5, 14);
  const w = 3;
  const pts = useMemo(() => reuleauxPoints(w, 160), []);
  const circle = useMemo(() => circlePoints(w / 2, 128), []);
  const theta = Math.max(0, t - m2) * 1.1;
  const ext = verticalExtent(pts, theta);
  const off = -ext.centre; // keep the triangle touching both gauge bars
  const ringIn = ramp(t, m1, m1 + 0.9);
  const gaugeIn = ramp(t, m2, m2 + 0.7);
  const shapeIn = ramp(t, m2 + 0.2, m2 + 1.1);
  const discIn = ramp(t, m4, m4 + 0.8);
  const flash = (1 - ramp(t, 0, m1 * 0.9)) * (0.5 + 0.5 * pulse(t, 0.5));
  const keys: CamKey3D[] = [
    { t: 0, pos: [0, 0.2, 13], look: [0, 0, 0], fov: 34 },
    { t: m1, pos: [0, 0.2, 10.5], look: [0, 0, 0], fov: 34 },
    { t: m3, pos: [1.6, 0.5, 8.8], look: [0, 0, 0], fov: 32 },
    { t: m5, pos: [0, 0, 12.5], look: [0, 0, 0], fov: 36 },
  ];
  return (
    <AbsoluteFill>
      <ThreeStage keys={keys} lights="glow">
        <GlowSprite color="#b9a9ff" size={9} opacity={0.35 * flash} position={[0, 0, -1]} />
        <group scale={[ringIn, ringIn, ringIn]}>
          <OutlineLoop points={circle} color="#53affa" opacity={0.9} />
        </group>
        {gaugeIn > 0.01 ? (
          <>
            <Bar from={[-3.4, w / 2, 0]} to={[3.4, w / 2, 0]} color="#fdbe42" thickness={0.06} opacity={gaugeIn} />
            <Bar from={[-3.4, -w / 2, 0]} to={[3.4, -w / 2, 0]} color="#fdbe42" thickness={0.06} opacity={gaugeIn} />
          </>
        ) : null}
        {discIn > 0.01 ? (
          <mesh position={[0, 0, -0.2]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[w / 2, w / 2, 0.05, 96]} />
            <meshBasicMaterial color="#fc9131" transparent opacity={0.28 * discIn} depthWrite={false} />
          </mesh>
        ) : null}
        {shapeIn > 0.01 ? (
          <group position={[0, off, 0]} scale={[shapeIn, shapeIn, shapeIn]}>
            <group rotation={[0, 0, theta]}>
              <group rotation={[Math.PI / 2, 0, 0]}>
                <Lid shape="reuleaux" size={w} thick={0.14} color={LAVENDER} glow={0.4} />
              </group>
            </group>
          </group>
        ) : null}
      </ThreeStage>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 6. closing loop (sentence 17): same picture as the first frame */
export const ManholeClose: React.FC<SceneProps> = ({ params }) => {
  const t = useT();
  const end = mark(params.marks, 1, 4);
  const keys: CamKey3D[] = [
    { t: 0, pos: [3.2, 2.7, 7.4], look: [2.7, 0.7, 0], fov: 30 },
    { t: end * 0.5, pos: [-1.5, 3.2, 9], look: [0, 0.6, 0], fov: 34 },
    { t: end, pos: [0, 3.4, 9], look: [0, 0.6, 0], fov: 36 }, // = first key of the hook scene
  ];
  return (
    <AbsoluteFill>
      <ThreeStage keys={keys} lights="glow">
        <HookPieces t={t} />
      </ThreeStage>
    </AbsoluteFill>
  );
};
