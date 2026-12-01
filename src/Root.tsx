import React from "react";
import { Composition } from "remotion";
import { Short, calculateShortMetadata, type ShortProps } from "./Short";
import type { ScriptFile } from "./lib/types";
import demoDiorama from "./data/demo-diorama.json";
import demoGlow from "./data/demo-glow.json";
import script from "./data/script.json";
import manhole from "./data/manhole.json";

const as = (j: unknown) => j as ScriptFile;

const reg = (id: string, s: ScriptFile) => (
  <Composition<ShortProps>
    key={id}
    id={id}
    component={Short}
    durationInFrames={Math.ceil(s.meta.durationSec * s.meta.fps)}
    fps={s.meta.fps}
    width={s.meta.width}
    height={s.meta.height}
    defaultProps={{ script: s }}
    calculateMetadata={calculateShortMetadata}
  />
);

export const RemotionRoot: React.FC = () => (
  <>
    {reg("Short", as(script))}
    {reg("DioramaDemo", as(demoDiorama))}
    {reg("GlowDemo", as(demoGlow))}
    {reg("Manhole", as(manhole))}
  </>
);
