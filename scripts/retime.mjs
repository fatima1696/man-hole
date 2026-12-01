// node scripts/retime.mjs src/data/script.json public/captions.json
// Re-times a sentence-anchored script.json to the real narration: finds when each sentence is actually spoken in the
// whisper word timings and rewrites sentenceTimes (and meta.durationSec). Scenes, overlays and camera marks follow.
import fs from "node:fs";

const [, , jsonPath = "src/data/script.json", capPath = "public/captions.json"] = process.argv;
const script = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
const caps = JSON.parse(fs.readFileSync(capPath, "utf8"));
if (!script.sentences) {
  console.error("script.json has no `sentences` array; generate it with build-script-json.mjs first.");
  process.exit(1);
}

// merge sub-word tokens into words
const words = [];
for (const c of caps) {
  const t = String(c.text);
  if (!t.trim()) continue;
  if (/^\s/.test(t) || words.length === 0) words.push({ w: t.trim(), s: c.startMs, e: c.endMs });
  else {
    words[words.length - 1].w += t.trim();
    words[words.length - 1].e = c.endMs;
  }
}
const norm = (x) => x.toLowerCase().replace(/[^a-z0-9]/g, "");
const toks = (s) => s.split(/\s+/).filter(Boolean).map(norm).filter(Boolean);

const starts = new Array(script.sentences.length).fill(null);
let p = 0;
script.sentences.forEach((sent, j) => {
  const sw = toks(sent);
  for (let i = p; i < Math.min(words.length, p + 18); i++) {
    const a = norm(words[i].w) === sw[0];
    const b = sw.length < 2 || !words[i + 1] || norm(words[i + 1].w) === sw[1];
    if (a && b) {
      starts[j] = words[i].s / 1000;
      p = i + Math.max(1, sw.length - 1);
      return;
    }
  }
});

// fill gaps by interpolating on word counts between known neighbours
const counts = script.sentences.map((s) => toks(s).length);
const endSec = words.length ? words[words.length - 1].e / 1000 : 0;
const known = starts.map((v, i) => (v === null ? null : i));
let missing = 0;
for (let i = 0; i < starts.length; i++) {
  if (starts[i] !== null) continue;
  missing++;
  let a = i - 1;
  while (a >= 0 && starts[a] === null) a--;
  let b = i + 1;
  while (b < starts.length && starts[b] === null) b++;
  const ta = a >= 0 ? starts[a] : 0;
  const tb = b < starts.length ? starts[b] : endSec;
  const ia = a >= 0 ? a : 0;
  const ib = b < starts.length ? b : starts.length;
  let before = 0;
  for (let k = ia; k < i; k++) before += counts[k];
  let all = 0;
  for (let k = ia; k < ib; k++) all += counts[k];
  starts[i] = ta + ((tb - ta) * before) / Math.max(1, all);
}

const tail = script.meta?.tailSec ?? 0.35;
script.sentenceTimes = [...starts.map((x) => Number(x.toFixed(2))), Number((endSec + tail).toFixed(2))];
script.meta.durationSec = script.sentenceTimes[script.sentenceTimes.length - 1];
fs.writeFileSync(jsonPath, JSON.stringify(script, null, 2));
console.log(`Re-timed ${script.sentences.length} sentences (${missing} interpolated). Length ${script.meta.durationSec}s.`);
if (missing) console.log("Some sentences were not found in the captions (whisper wrote numbers or names differently): check those times by eye.");
