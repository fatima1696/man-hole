import React, { useEffect, useMemo, useState } from "react";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useDelayRender,
  useVideoConfig,
} from "remotion";
import { Audio } from "@remotion/media";
import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import { BigNumber } from "./components/BigNumber";
import { Bokeh } from "./components/Bokeh";
import { Captions } from "./components/Captions";
import { Counter } from "./components/Counter";
import { Pill } from "./components/Pill";
import { TiltShift } from "./components/TiltShift";
import { TitleCard } from "./components/TitleCard";
import type { RawCaption } from "./lib/captions";
import { resolveTimes } from "./lib/timing";
import type { Overlay, SceneSpec, ScriptFile } from "./lib/types";
import { REGISTRY } from "./scenes/registry";

export interface ShortProps {
  script: ScriptFile;
}

const getAudioDuration = async (src: string) => {
  const input = new Input({ formats: ALL_FORMATS, source: new UrlSource(src) });
  return input.computeDuration();
};

/** Length = voice file length + tail when a voice file exists, otherwise meta.durationSec. */
export const calculateShortMetadata: CalculateMetadataFunction<ShortProps> = async ({ props }) => {
  const m = props.script.meta;
  let sec = m.durationSec;
  if (m.voiceFile) {
    try {
      sec = (await getAudioDuration(staticFile(m.voiceFile))) + (m.tailSec ?? 0.35);
    } catch {
      // voice file not there yet: fall back to durationSec so the Studio still opens
    }
  }
  return { durationInFrames: Math.max(1, Math.ceil(sec * m.fps)), fps: m.fps, width: m.width, height: m.height };
};

const Backdrop: React.FC<{ family: ScriptFile["meta"]["family"] }> = ({ family }) =>
  family === "diorama" ? (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #46627a 0%, #7b8085 48%, #6d7a85 100%)" }} />
  ) : (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, #10142a 0%, #04040a 70%)" }} />
  );

const SceneLayer: React.FC<{ spec: SceneSpec; script: ScriptFile }> = ({ spec, script }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const xf = Math.round((spec.xf ?? 0) * fps);
  const Scene = REGISTRY[spec.component];
  if (!Scene) throw new Error(`Unknown scene component "${spec.component}". Add it to src/scenes/registry.ts`);
  // crossfade in with a small zoom-through, which hides the cut inside motion
  const u = xf > 0 ? interpolate(frame, [0, xf], [0, 1], { extrapolateRight: "clamp" }) : 1;
  return (
    <AbsoluteFill style={{ opacity: u, transform: `scale(${1 + (1 - u) * 0.12})` }}>
      <Scene meta={script.meta} params={spec.props ?? {}} />
    </AbsoluteFill>
  );
};

const OverlayView: React.FC<{ o: Overlay }> = ({ o }) => {
  switch (o.type) {
    case "pill":
      return <Pill o={o} />;
    case "bigNumber":
      return <BigNumber o={o} />;
    case "counter":
      return <Counter o={o} />;
    case "title":
      return <TitleCard o={o} />;
  }
};

export const Short: React.FC<ShortProps> = ({ script: rawScript }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const script = useMemo(() => resolveTimes(rawScript), [rawScript]);
  const m = script.meta;
  const [captions, setCaptions] = useState<RawCaption[] | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => (m.captionsFile ? delayRender("captions") : null));

  useEffect(() => {
    if (!m.captionsFile || handle === null) return;
    fetch(staticFile(m.captionsFile))
      .then((r) => r.json())
      .then((d) => {
        setCaptions(d);
        continueRender(handle);
      })
      .catch((e) => {
        // no captions file yet: carry on with the hand-timed chunks from script.json
        console.warn("captions file not loaded:", e);
        continueRender(handle);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const f = (s: number) => Math.round(s * fps);
  const lastIndex = script.scenes.length - 1;

  return (
    <AbsoluteFill>
      <Backdrop family={m.family} />
      {m.family === "explainer" ? <Bokeh seed={m.id} /> : null}

      {script.scenes.map((s, i) => {
        const xf = f(s.xf ?? 0);
        const from = Math.max(0, f(s.from) - xf);
        const end = i === lastIndex ? durationInFrames : f(s.to);
        return (
          <Sequence key={s.id} from={from} durationInFrames={Math.max(1, end - from)} name={s.id}>
            <SceneLayer spec={s} script={script} />
          </Sequence>
        );
      })}

      {m.family === "diorama" ? <TiltShift /> : null}

      {script.overlays.map((o, i) => {
        const wins: [number, number][] = [[o.from, o.to], ...(o.type === "title" ? o.again ?? [] : [])];
        return wins.map(([a, b], j) => (
          <Sequence key={`${i}-${j}`} from={f(a)} durationInFrames={Math.max(1, f(b) - f(a))} name={`${o.type}-${i}`}>
            <OverlayView o={o} />
          </Sequence>
        ));
      })}

      <Captions family={m.family} accents={script.accents} captions={captions} manual={script.chunks} />

      {m.voiceFile ? <Audio src={staticFile(m.voiceFile)} /> : null}
      {m.bedFile ? <Audio src={staticFile(m.bedFile)} volume={m.bedVolume ?? 0.14} loop /> : null}
    </AbsoluteFill>
  );
};
