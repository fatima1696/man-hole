import React, { useMemo } from "react";
import * as THREE from "three";
import { radialTexture } from "./textures";

/** Additive soft light blob, the cheap stand-in for bloom (no post-processing needed). */
export const GlowSprite: React.FC<{ color?: string; size?: number; opacity?: number; position?: [number, number, number] }> = ({
  color = "#8fb8ff",
  size = 4,
  opacity = 0.8,
  position = [0, 0, -0.2],
}) => {
  const tex = useMemo(() => radialTexture(color), [color]);
  return (
    <sprite position={position} scale={[size, size, 1]}>
      <spriteMaterial map={tex} blending={THREE.AdditiveBlending} transparent depthWrite={false} opacity={opacity} />
    </sprite>
  );
};

/** Glossy sphere with a thin orbiting ring and an optional spin arrow (dir 1 = up, -1 = down, 0 = none). */
export const SpinSphere: React.FC<{
  position: [number, number, number];
  color?: string;
  glow?: string;
  radius?: number;
  spin?: number; // ring angle in radians, from useCurrentFrame()
  dir?: 1 | -1 | 0;
  arrowOpacity?: number;
}> = ({ position, color = "#4aa3f0", glow = "#53affa", radius = 1, spin = 0, dir = 0, arrowOpacity = 1 }) => {
  const arrow = dir !== 0 && arrowOpacity > 0.01;
  return (
    <group position={position}>
      <GlowSprite color={glow} size={radius * 5} opacity={0.55} position={[0, 0, -0.4]} />
      <mesh>
        <sphereGeometry args={[radius, 64, 64]} />
        <meshPhysicalMaterial color={color} roughness={0.22} metalness={0.05} clearcoat={1} clearcoatRoughness={0.15} emissive={color} emissiveIntensity={0.12} />
      </mesh>
      <mesh rotation={[Math.PI / 2.2, 0.25, spin]}>
        <torusGeometry args={[radius * 1.28, radius * 0.018, 12, 96]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
      </mesh>
      {arrow ? (
        <group scale={[1, dir, 1]}>
          <mesh position={[0, radius * 1.55, 0]}>
            <cylinderGeometry args={[radius * 0.07, radius * 0.07, radius * 1.0, 16]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={arrowOpacity} />
          </mesh>
          <mesh position={[0, radius * 2.25, 0]}>
            <coneGeometry args={[radius * 0.2, radius * 0.4, 20]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={arrowOpacity} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
};
