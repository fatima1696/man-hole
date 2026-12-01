// Pure geometry used by the manhole-cover scenes (no Three or Remotion imports, unit-tested).

export type P2 = [number, number];

/** Boundary points of a Reuleaux triangle of constant width w, centred on its centroid, perArc points on each arc. */
export const reuleauxPoints = (w: number, perArc = 160): P2[] => {
  const R = w / Math.sqrt(3); // circumradius of the equilateral triangle with side w
  const V = (deg: number): P2 => [R * Math.cos((deg * Math.PI) / 180), R * Math.sin((deg * Math.PI) / 180)];
  const A = V(90);
  const B = V(210);
  const C = V(330);
  // arc between two vertices is centred on the third vertex, radius w, spanning 60 degrees
  const arcs: { c: P2; from: number; to: number }[] = [
    { c: C, from: 120, to: 180 }, // A -> B
    { c: A, from: 240, to: 300 }, // B -> C
    { c: B, from: 0, to: 60 }, //   C -> A
  ];
  const pts: P2[] = [];
  for (const { c, from, to } of arcs) {
    for (let i = 0; i < perArc; i++) {
      const a = ((from + ((to - from) * i) / perArc) * Math.PI) / 180;
      pts.push([c[0] + w * Math.cos(a), c[1] + w * Math.sin(a)]);
    }
  }
  return pts;
};

/** Vertical extent of the points after rotating them by theta about the origin. */
export const verticalExtent = (pts: P2[], theta: number) => {
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  let top = -Infinity;
  let bottom = Infinity;
  for (const [x, y] of pts) {
    const yr = x * s + y * c;
    if (yr > top) top = yr;
    if (yr < bottom) bottom = yr;
  }
  return { top, bottom, width: top - bottom, centre: (top + bottom) / 2 };
};

/** How far a vertical disc of radius r sinks into an opening of width gap before it jams (chord = gap). */
export const discSinkDepth = (r: number, gap: number): number => r - Math.sqrt(Math.max(0, r * r - (gap * gap) / 4));

/** A thin square lid of side lid, stood on edge along the opening's diagonal, passes a square opening of side opening. */
export const squareLidFits = (lid: number, opening: number): boolean => lid <= opening * Math.SQRT2 + 1e-9;

/** Smallest opening (as a fraction of the lid side) a square lid can drop through on its edge: 1 / sqrt(2). */
export const squareMinOpeningFraction = 1 / Math.SQRT2;

export const areaCircle = (w: number) => (Math.PI / 4) * w * w;
export const areaSquare = (w: number) => w * w;
export const areaReuleaux = (w: number) => ((Math.PI - Math.sqrt(3)) / 2) * w * w;
