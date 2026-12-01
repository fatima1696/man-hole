import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useVideoConfig } from "remotion";
import type { CamKey3D } from "../lib/camera";
import { CameraRig } from "./CameraRig";

/**
 * One Three canvas per scene, transparent so the CSS backdrop (gradient / bokeh) shows through.
 * `lights="toy"` = soft key light with shadows (diorama); `lights="glow"` = coloured rim lights (explainer).
 */
export const ThreeStage: React.FC<{
  keys: CamKey3D[];
  lights?: "toy" | "glow" | "none";
  restEnds?: boolean;
  children: React.ReactNode;
}> = ({ keys, lights = "toy", restEnds, children }) => {
  const { width, height } = useVideoConfig();
  const first = keys[0];
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows={lights === "toy"}
      camera={{ fov: first?.fov ?? 35, near: 0.1, far: 300, position: first?.pos ?? [0, 4, 10] }}
      style={{ backgroundColor: "transparent" }}
    >
      <CameraRig keys={keys} restEnds={restEnds} />
      {lights === "toy" ? (
        <>
          <hemisphereLight args={["#fff4e6", "#5a4a3a", 0.75]} />
          <directionalLight
            position={[-7, 12, 8]}
            intensity={2.1}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
            shadow-camera-left={-14}
            shadow-camera-right={14}
            shadow-camera-top={14}
            shadow-camera-bottom={-14}
            shadow-bias={-0.0004}
            shadow-radius={5}
          />
        </>
      ) : null}
      {lights === "glow" ? (
        <>
          <ambientLight intensity={0.55} />
          <pointLight position={[-6, 4, 6]} intensity={90} color="#8fb8ff" />
          <pointLight position={[6, -2, 5]} intensity={70} color="#ffb25e" />
          <directionalLight position={[0, 5, 8]} intensity={1.2} />
        </>
      ) : null}
      {children}
    </ThreeCanvas>
  );
};
