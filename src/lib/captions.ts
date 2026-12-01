// Pure caption logic (no Remotion imports). Turns word timings into the 2-4 word chunks the references use.

export interface RawCaption {
  text: string; // whisper tokens carry a leading space on the first token of a word
  startMs: number;
  endMs: number;
}
export interface Word {
  text: string;
  startMs: number;
  endMs: number;
}
export interface Chunk {
  text: string;
  startMs: number;
  endMs: number;
  words: Word[];
}

/** Merge sub-word tokens (no leading space) into whole words. */
export const captionsToWords = (caps: RawCaption[]): Word[] => {
  const words: Word[] = [];
  for (const c of caps) {
    const startsNew = /^\s/.test(c.text) || words.length === 0;
    const clean = c.text.trim();
    if (!clean) continue;
    if (startsNew) words.push({ text: clean, startMs: c.startMs, endMs: c.endMs });
    else {
      const w = words[words.length - 1];
      w.text += clean;
      w.endMs = c.endMs;
    }
  }
  return words;
};

export interface ChunkOptions {
  /** 2D caps captions use 3, sentence-case diorama captions use 4 */
  maxWords: number;
  /** a chunk never stays on screen longer than this */
  maxMs: number;
}

const ENDS_CLAUSE = /[.,:;?!…]$/;
const OPENERS = new Set(["but,", "so,", "finally,", "today,"]);

export const chunkWords = (words: Word[], opt: ChunkOptions): Chunk[] => {
  const chunks: Chunk[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (!cur.length) return;
    chunks.push({
      text: cur.map((w) => w.text).join(" "),
      startMs: cur[0].startMs,
      endMs: cur[cur.length - 1].endMs,
      words: cur,
    });
    cur = [];
  };
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    // a sentence opener ("But," / "So,") starts a fresh chunk so it can land on its own
    if (cur.length && OPENERS.has(w.text.toLowerCase()) && ENDS_CLAUSE.test(cur[cur.length - 1].text)) flush();
    cur.push(w);
    const dur = w.endMs - cur[0].startMs;
    const atClause = ENDS_CLAUSE.test(w.text);
    if (atClause || cur.length >= opt.maxWords || dur >= opt.maxMs) flush();
  }
  flush();
  // keep each chunk on screen until the next one starts (no empty frames inside a sentence),
  // but never bridge a pause longer than 450 ms
  for (let i = 0; i < chunks.length - 1; i++) {
    const gap = chunks[i + 1].startMs - chunks[i].endMs;
    if (gap > 0 && gap <= 450) chunks[i].endMs = chunks[i + 1].startMs;
  }
  return chunks;
};

export const activeChunk = (chunks: Chunk[], tMs: number): Chunk | null => {
  for (const c of chunks) if (tMs >= c.startMs && tMs < c.endMs) return c;
  return null;
};

export const normWord = (w: string) => w.toLowerCase().replace(/[^a-z]/g, "");

export const accentFor = (word: string, accents: { match: string; color: string }[]): string | undefined => {
  const n = normWord(word);
  return accents.find((a) => a.match === n)?.color;
};
