// Shared types for the data-driven short. Everything a video needs lives in one JSON file
// (public/script.json, or the inline demos in src/data) so a new video = new JSON + new scenes.

export type Family = "diorama" | "explainer";

export interface Meta {
  id: string;
  title: string;
  /** diorama = 3D miniature, But/So story, sentence-case captions; explainer = glow 2D/3D, caps captions */
  family: Family;
  fps: number;
  width: number;
  height: number;
  /** used when there is no voice file (demos); with a voice file the length is measured from the audio */
  durationSec: number;
  /** files inside public/ */
  voiceFile?: string;
  captionsFile?: string;
  bedFile?: string;
  /** linear volume of the music bed; 0.14 is about -17 dB under a full-scale voice */
  bedVolume?: number;
  /** text engraved on the brass plaque of the diorama plinth (your channel name; leave empty for none) */
  plaque?: string;
  /** seconds of tail after the last spoken word */
  tailSec?: number;
}

export interface Accent {
  /** lower-case word to colour (letters only) */
  match: string;
  color: string;
}

export interface SceneSpec {
  id: string;
  /** key in the scene registry (src/scenes/registry.ts) */
  component: string;
  from: number; // seconds
  to: number; // seconds
  /** seconds of overlap/fade into this scene from the previous one; 0 = hard cut */
  xf?: number;
  /** inclusive sentence indices this scene covers; when script.sentenceTimes exists, from/to are derived from it
   *  and props.marks (scene-local start time of every covered sentence, plus the end) is injected */
  sentences?: [number, number];
  props?: Record<string, unknown>;
}

interface OverlayBase {
  from: number;
  to: number;
  /** anchor to narration sentences instead of seconds: starts at sentence `sentence` (+ offset seconds) and ends
   *  with sentence `sentenceEnd` (default: the same sentence). Overrides from/to when sentenceTimes exists. */
  sentence?: number;
  sentenceEnd?: number;
  offset?: number;
}
export interface PillOverlay extends OverlayBase {
  type: "pill";
  text: string;
  x: number; // 0..1 of width (centre)
  y: number; // 0..1 of height (centre)
  tone?: "neutral" | "gold" | "coral" | "blue" | "orange";
}
export interface BigNumberOverlay extends OverlayBase {
  type: "bigNumber";
  text: string;
  x: number;
  y: number;
  color?: string;
  size?: number; // px at 720 wide
}
export interface CounterOverlay extends OverlayBase {
  type: "counter";
  label: string;
  fromValue: number;
  toValue: number;
  suffix?: string;
  x: number;
  y: number;
  color?: string;
}
export interface TitleOverlay extends OverlayBase {
  type: "title";
  line1: string;
  line2: string;
  accent?: { word: string; color: string };
  /** extra windows (seconds) where the title card returns, e.g. the last second for a seamless loop */
  again?: [number, number][];
  /** or: bring the title back from the start of this sentence until the end of the video (follows re-timing) */
  againFromSentence?: number;
}
export type Overlay = PillOverlay | BigNumberOverlay | CounterOverlay | TitleOverlay;

export interface ManualChunk {
  text: string;
  start: number; // seconds
  end: number;
}

export interface ScriptFile {
  meta: Meta;
  /** the narration split into sentences, in order (used by scripts/retime.mjs to align with the voice file) */
  sentences?: string[];
  /** start second of every sentence plus the end of the last one (length = sentences.length + 1) */
  sentenceTimes?: number[];
  accents: Accent[];
  scenes: SceneSpec[];
  overlays: Overlay[];
  /** hand-timed caption chunks, used when there is no captions file */
  chunks?: ManualChunk[];
}
