// node scripts/build-script-json.mjs script.txt src/data/comet.plan.json src/data/comet.json [totalSeconds]
// Splits the narration into sentences, estimates when each starts (words / 3.05 per second, scaled to the total),
// writes hand-timed caption chunks, and merges in the plan (meta, accents, scenes, overlays anchored to sentences).
// Run scripts/retime.mjs once the real voice and captions.json exist; only sentenceTimes changes.
import fs from "node:fs";

const [, , textPath, planPath, outPath, totalArg] = process.argv;
if (!textPath || !planPath || !outPath) {
  console.error("usage: node scripts/build-script-json.mjs script.txt plan.json out.json [totalSeconds]");
  process.exit(1);
}
const text = fs.readFileSync(textPath, "utf8").replace(/\s+/g, " ").trim();
const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));
const sentences = text.split(/(?<=[.?!])\s+/).filter(Boolean);
const wordsOf = (s) => s.split(" ").filter(Boolean);
const counts = sentences.map((s) => wordsOf(s).length);
const total = Number(totalArg) || Math.round(counts.reduce((a, b) => a + b, 0) / 3.05);
const sum = counts.reduce((a, b) => a + b, 0);

const sentenceTimes = [];
let acc = 0;
for (let i = 0; i < sentences.length; i++) {
  sentenceTimes.push(Number(((acc / sum) * total).toFixed(2)));
  acc += counts[i];
}
sentenceTimes.push(total);

// hand-timed chunks: break after , . ? ! : ; and at 4 words (sentence-case family) or 3 (explainer)
const maxWords = plan.meta?.family === "explainer" ? 3 : 4;
const chunks = [];
sentences.forEach((s, i) => {
  const ws = wordsOf(s);
  const dur = (sentenceTimes[i + 1] - sentenceTimes[i]) * 0.94;
  const perWord = dur / ws.length;
  let cur = [];
  let startIdx = 0;
  const flush = (endIdx) => {
    if (!cur.length) return;
    chunks.push({
      text: cur.join(" "),
      start: Number((sentenceTimes[i] + startIdx * perWord).toFixed(2)),
      end: Number((sentenceTimes[i] + endIdx * perWord).toFixed(2)),
    });
    cur = [];
  };
  ws.forEach((w, k) => {
    if (!cur.length) startIdx = k;
    cur.push(w);
    if (/[.,:;?!]$/.test(w) || cur.length >= maxWords) flush(k + 1);
  });
  flush(ws.length);
});

const out = {
  meta: { ...plan.meta, durationSec: total },
  accents: plan.accents ?? [],
  sentences,
  sentenceTimes,
  scenes: plan.scenes,
  overlays: plan.overlays,
  chunks,
};
fs.writeFileSync(outPath, JSON.stringify(out, null, 2));
console.log(`${sentences.length} sentences, ${sum} words, ${total}s, ${chunks.length} caption chunks -> ${outPath}`);
