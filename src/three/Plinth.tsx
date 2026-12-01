import React, { useMemo } from "react";
import { C } from "../theme";
import { plaqueTexture, woodTexture } from "./textures";

/** Polished dark-wood display base with a thin brass top trim, the stage of every diorama.
 *  The top surface sits at y = 0, so place models at y >= 0. */
export const Plinth: React.FC<{ width?: number; depth?: number; height?: number; plaque?: string; trim?: boolean }> = ({
  width = 12,
  depth = 8,
  height = 1.1,
  plaque,
  trim = true,
}) => {
  const wood = useMemo(() => woodTexture("plinth"), []);
  const plaqueTex = useMemo(() => (plaque ? plaqueTexture(plaque) : null), [plaque]);
  return (
    <group>
      <mesh position={[0, -height / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial map={wood} roughness={0.38} metalness={0.05} />
      </mesh>
      {trim ? (
        <mesh position={[0, -0.04, 0]} receiveShadow>
          <boxGeometry args={[width + 0.12, 0.08, depth + 0.12]} />
          <meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.28} />
        </mesh>
      ) : null}
      {/* top surface slab (the floor of the scene) */}
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <boxGeometry args={[width - 0.3, 0.02, depth - 0.3]} />
        <meshStandardMaterial color="#d8cfc0" roughness={0.85} />
      </mesh>
      {plaqueTex ? (
        <mesh position={[0, -height * 0.55, depth / 2 + 0.012]}>
          <planeGeometry args={[2.6, 0.5]} />
          <meshStandardMaterial map={plaqueTex} metalness={0.7} roughness={0.35} />
        </mesh>
      ) : null}
    </group>
  );
};
