import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../lib/camera";
import { reuleauxPoints } from "../lib/geometry";

export type LidShape = "round" | "square" | "reuleaux";

/** Reuleaux triangle outline as a Three.Shape (three arcs, each centred on the opposite vertex). */
export const reuleauxShape = (w: number): THREE.Shape => {
  const R = w / Math.sqrt(3);
  const v = (deg: number): [number, number] => [R * Math.cos((deg * Math.PI) / 180), R * Math.sin((deg * Math.PI) / 180)];
  const A = v(90);
  const B = v(210);
  const C = v(330);
  const d = (x: number) => (x * Math.PI) / 180;
  const s = new THREE.Shape();
  s.moveTo(A[0], A[1]);
  s.absarc(C[0], C[1], w, d(120), d(180), false); // A -> B
  s.absarc(A[0], A[1], w, d(240), d(300), false); // B -> C
  s.absarc(B[0], B[1], w, d(0), d(60), false); //   C -> A
  return s;
};

const lidGeometry = (shape: LidShape, size: number, thick: number): THREE.BufferGeometry => {
  if (shape === "round") return new THREE.CylinderGeometry(size / 2, size / 2, thick, 72);
  if (shape === "square") return new THREE.BoxGeometry(size, thick, size);
  const g = new THREE.ExtrudeGeometry(reuleauxShape(size), { depth: thick, bevelEnabled: false, curveSegments: 40 });
  g.rotateX(-Math.PI / 2); // lie flat: thickness along +y
  g.translate(0, -thick / 2, 0);
  return g;
};

/** Flat lid lying in the XZ plane (thickness along y), glowing rim. `size` = side (square), diameter (round) or width (Reuleaux). */
export const Lid: React.FC<{
  shape: LidShape;
  size: number;
  thick?: number;
  color?: string;
  glow?: number;
  marker?: boolean;
  position?: Vec3;
  rotation?: Vec3;
}> = ({ shape, size, thick = 0.12, color = "#4aa3f0", glow = 0.3, marker = false, position = [0, 0, 0], rotation = [0, 0, 0] }) => {
  const geo = useMemo(() => lidGeometry(shape, size, thick), [shape, size, thick]);
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geo} castShadow>
        <meshPhysicalMaterial color={color} metalness={0.55} roughness={0.28} clearcoat={0.8} emissive={color} emissiveIntensity={glow} />
      </mesh>
      <lineSegments>
        <edgesGeometry args={[geo]} />
        <lineBasicMaterial color="#d8f0ff" transparent opacity={0.9} />
      </lineSegments>
      {marker ? (
        <mesh position={[size / 2 - 0.12, thick / 2 + 0.02, 0]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshBasicMaterial color="#ffd36a" />
        </mesh>
      ) : null}
    </group>
  );
};

/** Frame with a hole: a ledge a lid can rest on. Top surface at y = 0. opening = hole size (diameter or side). */
export const Frame: React.FC<{ round?: boolean; opening: number; outer?: number; position?: Vec3 }> = ({
  round = false,
  opening,
  outer = 5,
  position = [0, 0, 0],
}) => {
  const depth = 0.3;
  const geo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-outer / 2, -outer / 2);
    shape.lineTo(outer / 2, -outer / 2);
    shape.lineTo(outer / 2, outer / 2);
    shape.lineTo(-outer / 2, outer / 2);
    shape.closePath();
    const hole = new THREE.Path();
    if (round) hole.absarc(0, 0, opening / 2, 0, Math.PI * 2, true);
    else {
      const h = opening / 2;
      hole.moveTo(-h, -h);
      hole.lineTo(-h, h);
      hole.lineTo(h, h);
      hole.lineTo(h, -h);
      hole.closePath();
    }
    shape.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 48 });
    g.rotateX(-Math.PI / 2); // thickness along +y, top at y = depth
    g.translate(0, -depth, 0); // top at y = 0
    return g;
  }, [round, opening, outer]);
  const rim = useMemo(() => new THREE.BoxGeometry(opening, 0.004, opening), [opening]);
  return (
    <group position={position}>
      <mesh geometry={geo} receiveShadow>
        <meshStandardMaterial color="#141b36" metalness={0.5} roughness={0.45} />
      </mesh>
      {round ? (
        <mesh position={[0, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[opening / 2, 0.025, 10, 96]} />
          <meshBasicMaterial color="#bfe6ff" />
        </mesh>
      ) : (
        <lineSegments position={[0, 0.01, 0]}>
          <edgesGeometry args={[rim]} />
          <lineBasicMaterial color="#bfe6ff" />
        </lineSegments>
      )}
      {/* faint shaft below the opening */}
      <mesh position={[0, -3.2, 0]}>
        {round ? <cylinderGeometry args={[opening / 2, opening / 2, 6, 48, 1, true]} /> : <boxGeometry args={[opening, 6, opening]} />}
        <meshBasicMaterial color="#2c4a8a" transparent opacity={0.12} side={THREE.BackSide} depthWrite={false} />
      </mesh>
    </group>
  );
};

/** Thin bar between two points in 3D (used for width gauges and diagonals). Works for any direction. */
export const Bar: React.FC<{ from: Vec3; to: Vec3; color?: string; thickness?: number; opacity?: number }> = ({
  from,
  to,
  color = "#ffd36a",
  thickness = 0.04,
  opacity = 1,
}) => {
  const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  const q = useMemo(() => {
    const dir = new THREE.Vector3(d[0], d[1], d[2]).normalize();
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
  }, [d[0], d[1], d[2]]);
  if (len < 1e-6 || opacity <= 0.001) return null;
  return (
    <mesh position={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2]} quaternion={q}>
      <boxGeometry args={[len, thickness, thickness]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} />
    </mesh>
  );
};

/** Outline of the Reuleaux triangle (and a circle) in the XY plane, for the constant-width scene. */
export const OutlineLoop: React.FC<{ points: [number, number][]; color?: string; opacity?: number; z?: number }> = ({
  points,
  color = "#b9a9ff",
  opacity = 1,
  z = 0,
}) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const arr = new Float32Array(points.length * 3);
    points.forEach((p, i) => {
      arr[i * 3] = p[0];
      arr[i * 3 + 1] = p[1];
      arr[i * 3 + 2] = z;
    });
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, [points, z]);
  return (
    <lineLoop geometry={geo}>
      <lineBasicMaterial color={color} transparent opacity={opacity} />
    </lineLoop>
  );
};

export const circlePoints = (r: number, n = 128): [number, number][] =>
  Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r]);

export { reuleauxPoints };
