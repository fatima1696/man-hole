import React, { useMemo } from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Accent, Family, ManualChunk } from "../lib/types";
import { accentFor, activeChunk, captionsToWords, chunkWords, type Chunk, type RawCaption } from "../lib/captions";
import { anton, jost } from "../theme";

interface Props {
  family: Family;
  accents: Accent[];
  /** word-level captions from whisper (public/captions.json) */
  captions?: RawCaption[] | null;
  /** hand-timed fallback */
  manual?: ManualChunk[];
}

const fromManual = (m: ManualChunk[]): Chunk[] =>
  m.map((c) => ({
    text: c.text,
    startMs: c.start * 1000,
    endMs: c.end * 1000,
    words: c.text.split(" ").map((w) => ({ text: w, startMs: c.start * 1000, endMs: c.end * 1000 })),
  }));

/**
 * explainer: condensed caps, white fill + black stroke, accent word coloured by concept, ~77% down, 3 words max,
 *            pops in with a quick spring (scale .82 -> 1), swaps instantly.
 * diorama:   Jost sentence case, white, soft shadow, no stroke, ~69% down, 4 words max, no pop.
 */
export const Captions: React.FC<Props> = ({ family, accents, captions, manual }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const explainer = family === "explainer";

  const chunks = useMemo(() => {
    if (captions && captions.length) {
      return chunkWords(captionsToWords(captions), explainer ? { maxWords: 3, maxMs: 1250 } : { maxWords: 4, maxMs: 1600 });
    }
    return fromManual(manual ?? []);
  }, [captions, manual, explainer]);

  const tMs = (frame / fps) * 1000;
  const c = activeChunk(chunks, tMs);
  if (!c) return null;

  const k = width / 720;
  const startFrame = Math.round((c.startMs / 1000) * fps);
  const pop = explainer ? spring({ frame: frame - startFrame, fps, config: { damping: 12, stiffness: 260 } }) : 1;
  const scale = explainer ? interpolate(pop, [0, 1], [0.82, 1]) : 1;
  const words = c.text.split(" ");

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: height * (explainer ? 0.77 : 0.69),
        transform: `translateY(-50%) scale(${scale})`,
        textAlign: "center",
        padding: `0 ${48 * k}px`,
        fontFamily: explainer ? anton : jost,
        fontWeight: explainer ? 400 : 600,
        textTransform: explainer ? "uppercase" : "none",
        fontSize: (explainer ? 56 : 48) * k,
        lineHeight: explainer ? 1.08 : 1.12,
        letterSpacing: explainer ? 1 * k : 0,
        color: "#fff",
        WebkitTextStroke: explainer ? `${6 * k}px #000` : undefined,
        paintOrder: "stroke fill",
        textShadow: explainer ? `0 ${4 * k}px ${14 * k}px rgba(0,0,0,0.6)` : `0 ${2 * k}px ${10 * k}px rgba(0,0,0,0.75), 0 0 ${3 * k}px rgba(0,0,0,0.5)`,
        whiteSpace: "pre-wrap",
      }}
    >
      {words.map((w, i) => {
        const col = explainer ? accentFor(w, accents) : undefined;
        return (
          <span key={i} style={{ color: col ?? "#fff" }}>
            {w}
            {i < words.length - 1 ? " " : ""}
          </span>
        );
      })}
    </div>
  );
};
