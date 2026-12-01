import React, { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { samplePath3D, type CamKey3D } from "../lib/camera";

/** Drives the Three camera from the Remotion frame (never useFrame: it flickers in renders).
 *  Key times are in seconds relative to the start of the scene's <Sequence>. */
export const CameraRig: React.FC<{ keys: CamKey3D[]; restEnds?: boolean }> = ({ keys, restEnds }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const t = frame / fps;

  useLayoutEffect(() => {
    const s = samplePath3D(keys, t, { restEnds });
    camera.position.set(s.pos[0], s.pos[1], s.pos[2]);
    camera.lookAt(s.look[0], s.look[1], s.look[2]);
    if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
      const p = camera as THREE.PerspectiveCamera;
      p.fov = s.fov;
      p.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    invalidate();
  });

  return null;
};
