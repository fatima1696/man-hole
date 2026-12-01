// Pure helpers that turn sentence-anchored scenes and overlays into seconds (no Remotion imports).
import type { ScriptFile } from "./types";

/**
 * When script.sentenceTimes exists, every scene with `sentences` and every overlay with `sentence` gets its
 * from/to from it, and every scene receives `props.marks`: scene-local start times of each covered sentence
 * plus the scene end, so a scene can aim its camera at "the start of sentence 2 of this scene".
 * Re-timing to a real voice file therefore only needs scripts/retime.mjs to rewrite sentenceTimes.
 */
export const resolveTimes = (script: ScriptFile): ScriptFile => {
  const st = script.sentenceTimes;
  if (!st || st.length < 2) return script;
  const at = (i: number) => st[Math.max(0, Math.min(i, st.length - 1))];
  const scenes = script.scenes.map((s) => {
    if (!s.sentences) return s;
    const [a, b] = s.sentences;
    const from = at(a);
    const to = at(b + 1);
    const marks: number[] = [];
    for (let i = a; i <= b + 1; i++) marks.push(at(i) - from);
    return { ...s, from, to, props: { ...(s.props ?? {}), marks } };
  });
  const overlays = script.overlays.map((o) => {
    if (o.type === "title" && o.againFromSentence !== undefined) {
      const o2 = o.sentence !== undefined ? { ...o, from: at(o.sentence) + (o.offset ?? 0), to: at((o.sentenceEnd ?? o.sentence) + 1) } : o;
      return { ...o2, again: [[at(o.againFromSentence), st[st.length - 1]] as [number, number]] };
    }
    if (o.sentence === undefined) return o;
    const from = at(o.sentence) + (o.offset ?? 0);
    const to = at((o.sentenceEnd ?? o.sentence) + 1);
    return { ...o, from, to: Math.max(to, from + 0.3) };
  });
  return { ...script, scenes, overlays };
};

/** Scene-local mark i (seconds) with a fallback when the scene has no marks. */
export const mark = (marks: unknown, i: number, fallback: number): number => {
  const m = marks as number[] | undefined;
  return m && m[i] !== undefined ? m[i] : fallback;
};

/** 0..1 ramp between a and b (seconds), smooth-stepped. */
export const ramp = (t: number, a: number, b: number): number => {
  if (b <= a) return t >= b ? 1 : 0;
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

/** Soft pulse 0..1..0 with the given period (seconds). */
export const pulse = (t: number, period: number): number => 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / period);
