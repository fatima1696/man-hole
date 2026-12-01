import React, { useMemo } from "react";
import * as THREE from "three";

/** Gear outline in the XY plane. Each tooth is centred at (k + 0.3) * step, which is what meshedAngle() assumes. */
export const gearShape = (teeth: number, rOuter: number, rRoot: number, hole: number): THREE.Shape => {
  const step = (2 * Math.PI) / teeth;
  const pts: [number, number][] = [];
  for (let k = 0; k < teeth; k++) {
    for (const [f, r] of [
      [0.08, rRoot],
      [0.18, rOuter],
      [0.42, rOuter],
      [0.52, rRoot],
      [0.8, rRoot],
    ] as [number, number][]) {
      const a = (k + f) * step;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  if (hole > 0) {
    const h = new THREE.Path();
    h.absarc(0, 0, hole, 0, Math.PI * 2, true);
    shape.holes.push(h);
  }
  return shape;
};

/** A toy gear standing on the plinth, axis along Z. `angle` is in radians and must come from useCurrentFrame(). */
export const Gear: React.FC<{
  teeth: number;
  radius: number; // outer radius
  angle: number;
  position: [number, number, number];
  thickness?: number;
  color?: string;
}> = ({ teeth, radius, angle, position, thickness = 0.5, color = "#e8b33c" }) => {
  const geo = useMemo(() => {
    const shape = gearShape(teeth, radius, radius * 0.82, radius * 0.18);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
      curveSegments: 16,
    });
    g.translate(0, 0, -thickness / 2);
    return g;
  }, [teeth, radius, thickness]);
  return (
    <mesh geometry={geo} position={position} rotation={[0, 0, angle]} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.45} metalness={0.15} />
    </mesh>
  );
};
