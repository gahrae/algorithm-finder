// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { cross, preparePolygon } from './polygon.js';
import { triangulate } from './ear-clipping.js';
import { pieceShapes } from './pieces.js';

export const meta = { id: 'hertel-mehlhorn', name: 'Hertel–Mehlhorn convex partition' };

export const pseudocode = [
  'triangulate the polygon (here by ear clipping)',
  'for each diagonal d of the triangulation:',
  '    join the two pieces on either side of d',
  '    if the joined piece is still convex at both ends of d:',
  '        keep the join (d is not needed)',
  '    else: undo the join and keep d',
  'return the pieces',
];

/** Does piece p (ring order) have the edge a -> b? */
const hasEdge = (p, a, b) => p.some((v, i) => v === a && p[(i + 1) % p.length] === b);

/** Rotate p so it starts at value s. */
const rotateTo = (p, s) => {
  const i = p.indexOf(s);
  return [...p.slice(i), ...p.slice(0, i)];
};

/**
 * Start from a triangulation and remove every diagonal whose removal leaves a
 * convex piece. Each removal only changes the angles at the diagonal's two
 * ends, so only those two corners need checking.
 */
export function solve(pts) {
  const trace = createTrace(1500);
  const { ring, error } = preparePolygon(pts);
  if (error) return { error };
  if (ring.length < 3) {
    return { pieces: [], diagonals: [], summary: { Pieces: 0, 'Diagonals removed': 0 }, trace: trace.finish({ line: 7, note: 'Fewer than 3 distinct corners: nothing to partition.' }) };
  }
  const tri = triangulate(pts, ring, null);
  let pieces = tri.pieces.map((p) => p.slice());
  const kept = [];
  let removed = 0;
  trace.push({ line: 1, shapes: pieceShapes(pts, ring, pieces), vars: { pieces: pieces.length }, note: `Ear clipping gives ${pieces.length} triangles and ${tri.diagonals.length} diagonals.` });
  for (const [a, b] of tri.diagonals) {
    const ip = pieces.findIndex((p) => hasEdge(p, a, b));
    const iq = pieces.findIndex((p) => hasEdge(p, b, a));
    if (ip < 0 || iq < 0) continue;
    const P = rotateTo(pieces[ip], b); // b ... a
    const Q = rotateTo(pieces[iq], a); // a ... b
    const merged = [...P, ...Q.slice(1, -1)];
    const m = merged.length;
    const okAt = (v) => {
      const k = merged.indexOf(v);
      return cross(pts[merged[(k - 1 + m) % m]], pts[v], pts[merged[(k + 1) % m]]) >= 0;
    };
    const others = pieces.filter((_, i) => i !== ip && i !== iq);
    trace.push({ line: 3, shapes: pieceShapes(pts, ring, others, { current: merged, diagonals: [[a, b]], diagonalCls: 'hot' }), highlight: [a, b], vars: { pieces: pieces.length, removed }, note: `Try removing diagonal ${a}-${b}.` });
    if (okAt(a) && okAt(b)) {
      pieces = [...others, merged];
      removed++;
      trace.push({ line: 5, shapes: pieceShapes(pts, ring, others, { current: merged, currentCls: 'good' }), highlight: [a, b], vars: { pieces: pieces.length, removed }, note: `Still convex at ${a} and ${b}: diagonal ${a}-${b} goes.` });
    } else {
      kept.push([a, b]);
      const bad = okAt(a) ? b : a;
      trace.push({ line: 6, shapes: pieceShapes(pts, ring, pieces, { diagonals: [[a, b]], diagonalCls: 'bad' }), highlight: [bad], vars: { pieces: pieces.length, removed }, note: `Joining would make corner ${bad} reflex: keep diagonal ${a}-${b}.` });
    }
  }
  return {
    pieces,
    diagonals: kept,
    summary: { Pieces: pieces.length, 'Diagonals removed': removed },
    trace: trace.finish({ line: 7, shapes: pieceShapes(pts, ring, pieces), vars: { pieces: pieces.length, removed }, note: `Done: ${pieces.length} convex pieces, down from ${tri.pieces.length} triangles.` }),
  };
}
