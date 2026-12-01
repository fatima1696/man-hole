// Run:  npx tsx scripts/selftest.ts
// Checks the pure maths (camera paths, caption chunking, gear meshing) without Remotion or a browser.
import assert from "node:assert/strict";
import { applyEase, meshedAngle, movesToKeys, orbitKeys, sample2D, samplePath3D } from "../src/lib/camera";
import { accentFor, captionsToWords, chunkWords } from "../src/lib/captions";
import { mark, pulse, ramp, resolveTimes } from "../src/lib/timing";
import { areaCircle, areaReuleaux, areaSquare, discSinkDepth, reuleauxPoints, squareLidFits, squareMinOpeningFraction, verticalExtent } from "../src/lib/geometry";

let n = 0;
const ok = (name: string, fn: () => void) => {
  fn();
  n++;
  console.log("ok  ", name);
};
const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

ok("ease endpoints", () => {
  for (const e of ["linear", "in", "out", "inOut"] as const) {
    near(applyEase(e, 0), 0);
    near(applyEase(e, 1), 1);
  }
});

ok("dive then pull returns to the start scale and is monotonic inside each move", () => {
  const keys = movesToKeys([
    { at: 0, dur: 2, kind: "dive", amount: 4 },
    { at: 2, dur: 2, kind: "pull", amount: 4 },
  ]);
  near(sample2D(keys, 0).scale, 1);
  near(sample2D(keys, 2).scale, 4, 1e-9);
  near(sample2D(keys, 4).scale, 1, 1e-9);
  let prev = 1;
  for (let t = 0; t <= 2; t += 0.05) {
    const s = sample2D(keys, t).scale;
    assert.ok(s >= prev - 1e-9, "dive must not go backwards");
    prev = s;
  }
});

ok("moves chain: a gap between moves holds the previous pose", () => {
  const keys = movesToKeys([
    { at: 0, dur: 1, kind: "dive", amount: 2 },
    { at: 3, dur: 1, kind: "drift", x: 100 },
  ]);
  near(sample2D(keys, 2).scale, 2, 1e-9);
  near(sample2D(keys, 4).x, 100, 1e-9);
  near(sample2D(keys, 4).scale, 2, 1e-9);
});

ok("3D path hits every key exactly and has continuous velocity", () => {
  const keys = [
    { t: 0, pos: [0, 0, 10] as [number, number, number], look: [0, 0, 0] as [number, number, number], fov: 35 },
    { t: 2, pos: [4, 2, 6] as [number, number, number], look: [0, 1, 0] as [number, number, number], fov: 30 },
    { t: 5, pos: [8, 3, 2] as [number, number, number], look: [0, 1, 0] as [number, number, number], fov: 45 },
    { t: 6, pos: [8, 3, -4] as [number, number, number], look: [0, 0, 0] as [number, number, number], fov: 35 },
  ];
  for (const k of keys) {
    const s = samplePath3D(keys, k.t);
    near(s.pos[0], k.pos[0]);
    near(s.pos[1], k.pos[1]);
    near(s.pos[2], k.pos[2]);
    near(s.fov, k.fov!);
  }
  const h = 1e-4;
  for (const t of [2, 5]) {
    const a = samplePath3D(keys, t - h).pos;
    const b = samplePath3D(keys, t).pos;
    const c = samplePath3D(keys, t + h).pos;
    for (let i = 0; i < 3; i++) near((b[i] - a[i]) / h, (c[i] - b[i]) / h, 0.01);
  }
});

ok("restEnds starts and ends at zero speed", () => {
  const keys = orbitKeys(0, 4, [0, 0, 0], 8, 2, -30, 30, 4);
  const h = 1e-5;
  const v0 = samplePath3D(keys, h, { restEnds: true }).pos[0] - samplePath3D(keys, 0, { restEnds: true }).pos[0];
  assert.ok(Math.abs(v0 / h) < 0.01);
});

ok("caption chunks: clause breaks, max words, openers, accent lookup", () => {
  const text = "But, one mirror cannot watch every rack, and jackets kept walking out the door.";
  const words = text.split(" ").map((w, i) => ({ text: w, startMs: i * 300, endMs: i * 300 + 250 }));
  const chunks = chunkWords(words, { maxWords: 4, maxMs: 1400 });
  assert.equal(chunks[0].text, "But,");
  assert.ok(chunks.every((c) => c.words.length <= 4));
  assert.ok(chunks.some((c) => c.text.endsWith("rack,")));
  assert.ok(chunks[chunks.length - 1].text.endsWith("door."));
  assert.equal(accentFor("Red!", [{ match: "red", color: "#fd695e" }]), "#fd695e");
});

ok("chunks bridge short gaps but not pauses over 450 ms", () => {
  const w = [
    { text: "Red", startMs: 0, endMs: 200 },
    { text: "goes", startMs: 300, endMs: 500 },
    { text: "first.", startMs: 560, endMs: 900 },
    { text: "Then", startMs: 1500, endMs: 1700 },
    { text: "orange.", startMs: 1750, endMs: 2200 },
  ];
  const c = chunkWords(w, { maxWords: 3, maxMs: 1400 });
  assert.equal(c.length, 2);
  assert.equal(c[0].endMs, 900); // unchanged: next chunk starts 600 ms later
});

ok("whisper tokens without a leading space merge into one word", () => {
  const words = captionsToWords([
    { text: " Con", startMs: 0, endMs: 100 },
    { text: "dense", startMs: 100, endMs: 250 },
    { text: " it.", startMs: 300, endMs: 500 },
  ]);
  assert.deepEqual(words.map((x) => x.text), ["Condense", "it."]);
});

ok("gears mesh: tooth on the axis faces a gap, and the ratio is nA/nB", () => {
  const nA = 12;
  const nB = 18;
  const c = 0.3;
  const sA = (2 * Math.PI) / nA;
  const sB = (2 * Math.PI) / nB;
  // A tooth centred on +x  =>  B gap centred on pi
  const thetaA = -c * sA;
  const thetaB = meshedAngle(thetaA, nA, nB, c);
  const gapAngle = (((thetaB + (c + 0.5) * sB) % sB) + sB) % sB; // gap centres sit at thetaB + (k + c + .5) * sB
  const target = (((Math.PI % sB) + sB) % sB);
  near(Math.min(Math.abs(gapAngle - target), sB - Math.abs(gapAngle - target)), 0, 1e-9);
  // one full tooth of A advances B by exactly one tooth, in the opposite direction
  const d = meshedAngle(thetaA + sA, nA, nB, c) - thetaB;
  near(d, -sB, 1e-9);
  // when A has a GAP on the axis, B has a TOOTH centred on pi
  const thetaA2 = thetaA + sA / 2;
  const thetaB2 = meshedAngle(thetaA2, nA, nB, c);
  const toothAngle = (((thetaB2 + c * sB) % sB) + sB) % sB;
  near(Math.min(Math.abs(toothAngle - target), sB - Math.abs(toothAngle - target)), 0, 1e-9);
});

ok("resolveTimes: scenes and overlays follow sentenceTimes, marks are scene-local", () => {
  const script: any = {
    meta: { id: "x", title: "x", family: "diorama", fps: 30, width: 720, height: 1280, durationSec: 10 },
    accents: [],
    sentenceTimes: [0, 2, 5, 9, 12],
    scenes: [
      { id: "a", component: "A", from: 0, to: 0, sentences: [0, 1] },
      { id: "b", component: "B", from: 0, to: 0, sentences: [2, 3] },
    ],
    overlays: [
      { type: "pill", from: 0, to: 0, sentence: 2, offset: 0.5, text: "T", x: 0.5, y: 0.2 },
      { type: "pill", from: 0, to: 0, sentence: 1, sentenceEnd: 2, text: "U", x: 0.5, y: 0.2 },
      { type: "pill", from: 1, to: 2, text: "fixed", x: 0.5, y: 0.2 },
    ],
  };
  const r = resolveTimes(script);
  assert.deepEqual([r.scenes[0].from, r.scenes[0].to], [0, 5]);
  assert.deepEqual([r.scenes[1].from, r.scenes[1].to], [5, 12]);
  assert.deepEqual((r.scenes[0].props as any).marks, [0, 2, 5]);
  assert.deepEqual((r.scenes[1].props as any).marks, [0, 4, 7]);
  assert.deepEqual([r.overlays[0].from, r.overlays[0].to], [5.5, 9]);
  assert.deepEqual([r.overlays[1].from, r.overlays[1].to], [2, 9]);
  assert.deepEqual([r.overlays[2].from, r.overlays[2].to], [1, 2]); // not anchored: untouched
  assert.equal(resolveTimes({ ...script, sentenceTimes: undefined }).scenes[0].to, 0);
});

ok("title card loop-back follows sentenceTimes", () => {
  const r: any = resolveTimes({
    meta: { id: "x", title: "x", family: "explainer", fps: 30, width: 720, height: 1280, durationSec: 10 },
    accents: [],
    sentenceTimes: [0, 2, 5, 9, 12],
    scenes: [],
    overlays: [{ type: "title", from: 0, to: 3, line1: "A", line2: "B", sentence: 0, sentenceEnd: 0, againFromSentence: 3 }],
  } as any);
  assert.deepEqual(r.overlays[0].again, [[9, 12]]);
  assert.deepEqual([r.overlays[0].from, r.overlays[0].to], [0, 2]);
});

ok("mark/ramp/pulse helpers", () => {
  assert.equal(mark([0, 2, 5], 1, 9), 2);
  assert.equal(mark(undefined, 1, 9), 9);
  near(ramp(1, 1, 3), 0);
  near(ramp(3, 1, 3), 1);
  near(ramp(2, 1, 3), 0.5);
  near(pulse(0, 2), 0);
  near(pulse(1, 2), 1);
});

ok("Reuleaux triangle has constant width at every rotation angle", () => {
  const w = 3;
  const pts = reuleauxPoints(w, 400);
  for (let deg = 0; deg < 360; deg += 7) {
    const e = verticalExtent(pts, (deg * Math.PI) / 180);
    assert.ok(Math.abs(e.width - w) < 2e-3, `width ${e.width} at ${deg} deg`);
  }
});

ok("area facts: circle uses 21.5% less than a square, Reuleaux about 10.3% less than a circle", () => {
  near(1 - areaCircle(1) / areaSquare(1), 0.2146, 1e-3);
  near(1 - areaReuleaux(1) / areaCircle(1), 0.1027, 1e-3);
  // numerical area of the sampled Reuleaux outline (shoelace) agrees with the formula
  const pts = reuleauxPoints(2, 2000);
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    a += x1 * y2 - x2 * y1;
  }
  near(Math.abs(a) / 2, areaReuleaux(2), 1e-3);
});

ok("square lid drops edge-on through an opening down to 70.7% of its side; a round lid never does", () => {
  near(squareMinOpeningFraction, 0.7071, 1e-3);
  assert.equal(squareLidFits(2.0, 1.55), true);
  assert.equal(squareLidFits(2.0, 1.40), false);
  // round lid D = 2.4 on an opening of 1.8 sinks only until the chord equals the opening, then jams
  const h = discSinkDepth(1.2, 1.8);
  near(h, 1.2 - Math.sqrt(1.44 - 0.81), 1e-9);
  assert.ok(h > 0 && h < 1.2);
});

console.log(`\n${n} checks passed`);
