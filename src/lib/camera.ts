// Pure camera maths, no Remotion or Three imports, so it can be unit-tested with plain Node.

export type Ease = "linear" | "in" | "out" | "inOut";

export const applyEase = (e: Ease, u: number): number => {
  const x = Math.min(1, Math.max(0, u));
  switch (e) {
    case "in":
      return x * x * x;
    case "out":
      return 1 - Math.pow(1 - x, 3);
    case "inOut":
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    default:
      return x;
  }
};

/* ------------------------------------------------------------------ 2D camera (DOM scenes) */

export interface CamKey2D {
  t: number; // seconds
  scale: number;
  x: number; // px
  y: number; // px
  rotate: number; // degrees
  /** easing of the segment that ENDS at this key */
  ease?: Ease;
}

export type MoveKind = "dive" | "pull" | "push" | "drift" | "whip" | "tilt" | "hold";
export interface Move2D {
  at: number; // seconds
  dur: number;
  kind: MoveKind;
  /** dive/pull: zoom factor (default 3.2). push: extra scale (default 0.1). drift/whip: px. tilt: degrees */
  amount?: number;
  x?: number;
  y?: number;
}

/**
 * Turns a list of named moves into camera keys. Each move starts where the previous one ended,
 * so a beat sheet can say "dive 1.6 s, then pull 1.8 s" without doing the arithmetic.
 *  dive   scale x amount, ease inOut   (enter a detail)
 *  pull   scale / amount, ease out     (reveal scale)
 *  push   slow scale up, linear        (default move so nothing is ever static)
 *  drift  translate by x/y, inOut
 *  whip   very fast translate (0.25 s), used to hide a cut
 *  tilt   rotate by amount degrees
 *  hold   nothing (use sparingly, the references have almost none)
 */
export const movesToKeys = (moves: Move2D[], start?: Partial<CamKey2D>): CamKey2D[] => {
  let cur: CamKey2D = { t: moves.length ? moves[0].at : 0, scale: 1, x: 0, y: 0, rotate: 0, ...start };
  const keys: CamKey2D[] = [{ ...cur }];
  for (const m of moves) {
    if (m.at > cur.t + 1e-6) {
      cur = { ...cur, t: m.at, ease: "linear" };
      keys.push({ ...cur });
    }
    const next: CamKey2D = { ...cur, t: m.at + m.dur };
    switch (m.kind) {
      case "dive":
        next.scale = cur.scale * (m.amount ?? 3.2);
        next.ease = "inOut";
        break;
      case "pull":
        next.scale = cur.scale / (m.amount ?? 3.2);
        next.ease = "out";
        break;
      case "push":
        next.scale = cur.scale * (1 + (m.amount ?? 0.1));
        next.ease = "linear";
        break;
      case "drift":
        next.x = cur.x + (m.x ?? 0);
        next.y = cur.y + (m.y ?? 0);
        next.ease = "inOut";
        break;
      case "whip":
        next.x = cur.x + (m.x ?? m.amount ?? 420);
        next.y = cur.y + (m.y ?? 0);
        next.ease = "in";
        break;
      case "tilt":
        next.rotate = cur.rotate + (m.amount ?? 4);
        next.ease = "inOut";
        break;
      default:
        next.ease = "linear";
    }
    keys.push(next);
    cur = next;
  }
  return keys;
};

export const sample2D = (keys: CamKey2D[], t: number) => {
  if (keys.length === 0) return { scale: 1, x: 0, y: 0, rotate: 0 };
  if (t <= keys[0].t) return { scale: keys[0].scale, x: keys[0].x, y: keys[0].y, rotate: keys[0].rotate };
  const last = keys[keys.length - 1];
  if (t >= last.t) return { scale: last.scale, x: last.x, y: last.y, rotate: last.rotate };
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const span = b.t - a.t;
  const u = span <= 0 ? 1 : applyEase(b.ease ?? "inOut", (t - a.t) / span);
  // scale is interpolated in log space so a 1 -> 4 dive feels like a constant-speed zoom
  const scale = Math.exp(Math.log(a.scale) + (Math.log(b.scale) - Math.log(a.scale)) * u);
  return {
    scale,
    x: a.x + (b.x - a.x) * u,
    y: a.y + (b.y - a.y) * u,
    rotate: a.rotate + (b.rotate - a.rotate) * u,
  };
};

/* ------------------------------------------------------------------ 3D camera path (Three scenes) */

export type Vec3 = [number, number, number];
export interface CamKey3D {
  t: number; // seconds
  pos: Vec3;
  look: Vec3;
  fov?: number;
}

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

/** Hermite spline through the keys with finite-difference tangents: continuous velocity, so the camera
 *  keeps flowing through every key instead of stopping at it (the references never stop moving). */
const hermite = (ts: number[], vs: number[], t: number, restEnds: boolean): number => {
  const n = ts.length;
  if (n === 1) return vs[0];
  if (t <= ts[0]) return vs[0];
  if (t >= ts[n - 1]) return vs[n - 1];
  let i = 0;
  while (i < n - 2 && t > ts[i + 1]) i++;
  const t0 = ts[i];
  const t1 = ts[i + 1];
  const dt = t1 - t0;
  const u = (t - t0) / dt;
  const tangent = (k: number): number => {
    if (k === 0) return restEnds ? 0 : (vs[1] - vs[0]) / (ts[1] - ts[0]);
    if (k === n - 1) return restEnds ? 0 : (vs[n - 1] - vs[n - 2]) / (ts[n - 1] - ts[n - 2]);
    return (vs[k + 1] - vs[k - 1]) / (ts[k + 1] - ts[k - 1]);
  };
  const m0 = tangent(i) * dt;
  const m1 = tangent(i + 1) * dt;
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * vs[i] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * vs[i + 1] + (u3 - u2) * m1;
};

export const samplePath3D = (keys: CamKey3D[], t: number, opts?: { restEnds?: boolean }) => {
  const restEnds = opts?.restEnds ?? false;
  const ts = keys.map((k) => k.t);
  const comp = (sel: (k: CamKey3D) => number) => hermite(ts, keys.map(sel), t, restEnds);
  return {
    pos: [comp((k) => k.pos[0]), comp((k) => k.pos[1]), comp((k) => k.pos[2])] as Vec3,
    look: [comp((k) => k.look[0]), comp((k) => k.look[1]), comp((k) => k.look[2])] as Vec3,
    fov: comp((k) => k.fov ?? 35),
  };
};

/** Orbit helper: n keys around a centre, handy for "slow sweep round the object" beats. */
export const orbitKeys = (
  t0: number,
  dur: number,
  centre: Vec3,
  radius: number,
  height: number,
  fromDeg: number,
  toDeg: number,
  steps = 5,
  fov = 35,
): CamKey3D[] => {
  const out: CamKey3D[] = [];
  for (let i = 0; i < steps; i++) {
    const u = steps === 1 ? 0 : i / (steps - 1);
    const a = (lerp(fromDeg, toDeg, u) * Math.PI) / 180;
    out.push({
      t: t0 + dur * u,
      pos: [centre[0] + Math.sin(a) * radius, centre[1] + height, centre[2] + Math.cos(a) * radius],
      look: centre,
      fov,
    });
  }
  return out;
};

/* ------------------------------------------------------------------ gears */

/** Rotation of a driven gear B (nB teeth, sitting at +x of gear A) so the teeth mesh while A turns.
 *  Teeth are centred at (k + toothCentre) * step in each gear's local frame (see three/Gear.tsx). */
export const meshedAngle = (thetaA: number, nA: number, nB: number, toothCentre = 0.3): number => {
  const sA = (2 * Math.PI) / nA;
  const sB = (2 * Math.PI) / nB;
  const thetaA0 = -toothCentre * sA; // A has a tooth centred on the axis towards B
  const thetaB0 = Math.PI - (toothCentre + 0.5) * sB; // ... and B has a gap centred on that axis
  return -(nA / nB) * (thetaA - thetaA0) + thetaB0;
};
