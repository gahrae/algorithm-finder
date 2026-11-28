// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { polygonProblem, quality, polygonShapes, outline, widest, inside } from './polygon.js';

export const meta = { id: 'voronoi-samples', name: 'Voronoi of boundary samples', exact: false };

export const pseudocode = [
  'place sample points along every edge, about s apart',
  'build the Delaunay triangulation of the samples, one point at a time',
  'each triangle\'s circumcentre is a Voronoi vertex',
  'for each edge shared by two triangles: join their circumcentres',
  'keep the joins whose two ends are both inside the shape',
  'return the kept Voronoi edges',
];

export const SPACING = 10;

/** Samples about SPACING apart along every edge, with a tiny fixed jitter so no four are exactly on one circle. */
export function sampleBoundary(poly, spacing = SPACING) {
  const out = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const k = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / spacing));
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const m = out.length + 1;
      const jx = (((m * 0.618034) % 1) - 0.5) * 0.02;
      const jy = (((m * 0.414214) % 1) - 0.5) * 0.02;
      out.push({ x: a.x + t * (b.x - a.x) + jx, y: a.y + t * (b.y - a.y) + jy });
    }
  }
  return out;
}

function circum(P, a, b, c) {
  const A = P[a];
  const B = P[b];
  const C = P[c];
  const d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
  if (Math.abs(d) < 1e-12) return { a, b, c, x: Infinity, y: Infinity, r2: Infinity };
  const a2 = A.x * A.x + A.y * A.y;
  const b2 = B.x * B.x + B.y * B.y;
  const c2 = C.x * C.x + C.y * C.y;
  const x = (a2 * (B.y - C.y) + b2 * (C.y - A.y) + c2 * (A.y - B.y)) / d;
  const y = (a2 * (C.x - B.x) + b2 * (A.x - C.x) + c2 * (B.x - A.x)) / d;
  return { a, b, c, x, y, r2: (A.x - x) ** 2 + (A.y - y) ** 2 };
}

/**
 * Bowyer–Watson: insert each point, delete the triangles whose circumcircle
 * contains it, and fan new triangles from it to the hole's edges. O(n²) here.
 */
export function delaunay(samples, onInsert = null) {
  const P = [...samples, { x: -10000, y: -10000 }, { x: 10600, y: -10000 }, { x: 300, y: 10400 }];
  const n = samples.length;
  let tris = [circum(P, n, n + 1, n + 2)];
  let tests = 0;
  for (let i = 0; i < n; i++) {
    const p = P[i];
    const bad = [];
    const keep = [];
    for (const t of tris) {
      tests++;
      ((p.x - t.x) ** 2 + (p.y - t.y) ** 2 < t.r2 ? bad : keep).push(t);
    }
    const count = new Map();
    const key = (u, v) => (u < v ? `${u},${v}` : `${v},${u}`);
    for (const t of bad) for (const [u, v] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) count.set(key(u, v), (count.get(key(u, v)) ?? 0) + 1);
    for (const t of bad) {
      for (const [u, v] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) if (count.get(key(u, v)) === 1) keep.push(circum(P, u, v, i));
    }
    tris = keep;
    onInsert?.(i, tris);
  }
  return { triangles: tris.filter((t) => t.a < n && t.b < n && t.c < n), tests };
}

/** Sample the boundary densely; the Voronoi vertices of the samples inside the shape lie close to the medial axis. */
export function solve(points) {
  const poly = points;
  const trace = createTrace(1500);
  const bad = polygonProblem(poly);
  if (bad) return { error: `The points must form a simple polygon: ${bad}.` };
  const base = { ...outline(poly), hideIndexLabels: poly.length > 30 };
  if (poly.length < 3) {
    return { axis: [], segments: [], summary: { ...quality([], poly), 'Voronoi edges': 0, 'Branch ends': 0, 'In-circle tests': 0 }, trace: trace.finish({ line: 6, ...base, note: 'Fewer than 3 corners: there is no shape.' }) };
  }
  const S = sampleBoundary(poly);
  if (S.length > 600) return { error: `The boundary is too long for this demo (${S.length} samples; the limit is 600).` };
  const shapes = polygonShapes(poly);
  const dots = S.map((p) => ({ type: 'circle', x: p.x, y: p.y, r: 1.5, cls: 'hot' }));
  trace.push({ line: 1, ...base, shapes: [...shapes, ...dots], vars: { samples: S.length, spacing: SPACING }, note: `${S.length} samples about ${SPACING} px apart.` });
  const every = Math.max(1, Math.ceil(S.length / 120));
  const triLines = (tris) => {
    const out = [];
    for (const t of tris) {
      for (const [u, v] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) if (u < v && u < S.length && v < S.length) out.push({ type: 'line', x1: S[u].x, y1: S[u].y, x2: S[v].x, y2: S[v].y, cls: 'muted' });
    }
    return out;
  };
  const { triangles, tests } = delaunay(S, (i, tris) => {
    if (i % every === 0 || i === S.length - 1) trace.push({ line: 2, ...base, shapes: [...shapes, ...triLines(tris), ...dots.slice(0, i + 1)], vars: { inserted: i + 1, triangles: tris.length }, note: `Insert sample ${i + 1} and repair the triangles whose circle now contains a sample.` });
  });
  const isIn = triangles.map((t) => Number.isFinite(t.x) && inside(t, poly));
  const axis = [];
  triangles.forEach((t, k) => isIn[k] && axis.push({ x: t.x, y: t.y }));
  trace.push({
    line: 3,
    ...base,
    shapes: [...shapes, ...triLines(triangles), ...axis.map((p) => ({ type: 'circle', x: p.x, y: p.y, r: 2, cls: 'good' }))],
    vars: { triangles: triangles.length, 'centres inside': axis.length },
    note: `${axis.length} of the ${triangles.length} circumcentres lie inside the shape.`,
  });
  // Voronoi edges: one per triangle edge shared by two triangles.
  const byEdge = new Map();
  triangles.forEach((t, k) => {
    for (const [u, v] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) {
      const key = u < v ? `${u},${v}` : `${v},${u}`;
      if (!byEdge.has(key)) byEdge.set(key, []);
      byEdge.get(key).push(k);
    }
  });
  const segments = [];
  const rejected = [];
  for (const ks of byEdge.values()) {
    if (ks.length !== 2) continue;
    const [k1, k2] = ks;
    const a = triangles[k1];
    const b = triangles[k2];
    if (!Number.isFinite(a.x) || !Number.isFinite(b.x)) continue;
    const seg = [{ x: a.x, y: a.y }, { x: b.x, y: b.y }];
    if (isIn[k1] && isIn[k2]) segments.push(seg);
    else rejected.push(seg);
  }
  const segShapes = (list, cls) => list.map(([p, q]) => ({ type: 'line', x1: p.x, y1: p.y, x2: q.x, y2: q.y, cls }));
  const onCanvas = ([p, q]) => [p, q].every((r) => r.x > -50 && r.x < 650 && r.y > -50 && r.y < 450);
  trace.push({
    line: 5,
    ...base,
    shapes: [...shapes, ...segShapes(rejected.filter(onCanvas), 'muted'), ...segShapes(segments, 'good')],
    vars: { kept: segments.length, dropped: rejected.length },
    note: `Keep ${segments.length} Voronoi edges with both ends inside; drop ${rejected.length}.`,
  });
  const q = quality(axis, poly);
  const w = widest(axis, poly);
  // Branch ends: Voronoi vertices that only one kept edge touches.
  const degree = new Map();
  for (const s of segments) for (const r of s) degree.set(`${r.x.toFixed(4)},${r.y.toFixed(4)}`, (degree.get(`${r.x.toFixed(4)},${r.y.toFixed(4)}`) ?? 0) + 1);
  const ends = [...degree.values()].filter((d) => d === 1).length;
  return {
    axis,
    segments,
    summary: { ...q, 'Voronoi edges': segments.length, 'Branch ends': ends, 'In-circle tests': tests },
    trace: trace.finish({
      line: 6,
      ...base,
      shapes: [...shapes, ...segShapes(segments, 'good'), ...(w ? [{ type: 'circle', x: w.x, y: w.y, r: w.r, cls: 'query' }] : [])],
      vars: { 'Voronoi edges': segments.length, 'branch ends': ends, 'mean gap (px)': q['Mean gap (px)'] },
      note: `${segments.length} Voronoi edges approximate the medial axis. The circle is the largest one centred on a Voronoi vertex that fits inside.`,
    }),
  };
}
