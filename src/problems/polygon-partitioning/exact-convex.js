// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { cross, preparePolygon, segmentsCrossProperly } from './polygon.js';
import { pieceShapes, reflexVertices, reflexClass, isDiagonal, splitByDiagonals } from './pieces.js';

export const meta = { id: 'exact-convex', name: 'Fewest convex pieces (exhaustive search)', exact: true, maxN: 12 };

export const pseudocode = [
  'list every diagonal that touches a reflex corner',
  'for k ← ⌈r / 2⌉, ⌈r / 2⌉ + 1, …:   (r = number of reflex corners)',
  '    for each set S of k diagonals, no two crossing:',
  '        if every reflex corner is split into angles under 180° by S:',
  '            return the k + 1 pieces cut out by S',
];

/**
 * At a reflex corner v, do the chosen diagonals split its interior angle into
 * parts that are all less than 180 degrees?
 */
function resolved(pts, v, prev, next, ends) {
  const P = pts[v];
  const angle = (q) => {
    // angle measured counter-clockwise from the direction of `next`
    const a0 = Math.atan2(pts[next].y - P.y, pts[next].x - P.x);
    let a = Math.atan2(pts[q].y - P.y, pts[q].x - P.x) - a0;
    while (a < 0) a += 2 * Math.PI;
    return a;
  };
  const seq = [next, ...ends.slice().sort((x, y) => angle(x) - angle(y)), prev];
  for (let i = 0; i + 1 < seq.length; i++) if (cross(P, pts[seq[i]], pts[seq[i + 1]]) < 0) return false;
  return true;
}

/**
 * Tries every set of non-crossing diagonals, smallest first. A diagonal
 * between two convex corners is never needed: dropping it leaves both
 * neighbouring pieces' angles at those corners below 180°, so only diagonals
 * touching a reflex corner are tried.
 */
export function solve(pts) {
  const trace = createTrace(1200);
  const { ring, error } = preparePolygon(pts);
  if (error) return { error };
  if (ring.length > meta.maxN) return { error: `The exhaustive search is limited to ${meta.maxN} corners (${ring.length} given).` };
  if (ring.length < 3) {
    return { pieces: [], diagonals: [], summary: { Pieces: 0, 'Sets tried': 0 }, trace: trace.finish({ line: 5, note: 'Fewer than 3 distinct corners: nothing to partition.' }) };
  }
  const n = ring.length;
  const reflex = reflexVertices(pts, ring);
  const isR = new Set(reflex);
  const cand = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if ((isR.has(ring[i]) || isR.has(ring[j])) && isDiagonal(pts, ring, i, j)) cand.push([ring[i], ring[j]]);
  trace.push({ line: 1, shapes: pieceShapes(pts, ring, [], { diagonals: cand }), pointClass: reflexClass(reflex), vars: { reflex: reflex.length, candidates: cand.length }, note: `${reflex.length} reflex corners (red) and ${cand.length} diagonals that touch one.` });

  const pos = new Map(ring.map((v, k) => [v, k]));
  const crosses = cand.map((d) => cand.map((e) => d[0] !== e[0] && d[0] !== e[1] && d[1] !== e[0] && d[1] !== e[1] && segmentsCrossProperly(pts[d[0]], pts[d[1]], pts[e[0]], pts[e[1]])));
  let tried = 0;
  const allResolved = (chosen) =>
    reflex.every((v) => {
      const k = pos.get(v);
      const ends = chosen.filter((c) => cand[c][0] === v || cand[c][1] === v).map((c) => (cand[c][0] === v ? cand[c][1] : cand[c][0]));
      return resolved(pts, v, ring[(k - 1 + n) % n], ring[(k + 1) % n], ends);
    });

  let best = null;
  for (let k = Math.ceil(reflex.length / 2); k <= cand.length && !best; k++) {
    trace.push({ line: 2, shapes: pieceShapes(pts, ring), pointClass: reflexClass(reflex), vars: { k, 'sets tried': tried }, note: `Try every set of ${k} non-crossing diagonals (${k + 1} pieces).` });
    const chosen = [];
    const search = (start) => {
      if (best) return;
      if (chosen.length === k) {
        tried++;
        const ok = allResolved(chosen);
        if (tried <= 200 || ok) trace.push({ line: ok ? 4 : 3, shapes: pieceShapes(pts, ring, [], { diagonals: chosen.map((c) => cand[c]), diagonalCls: ok ? 'good' : 'hot' }), pointClass: reflexClass(reflex), vars: { k, 'sets tried': tried }, note: ok ? 'Every reflex corner is split into angles under 180°.' : 'Some reflex corner still has an angle over 180°.' });
        if (ok) best = chosen.map((c) => cand[c]);
        return;
      }
      for (let c = start; c < cand.length && !best; c++) {
        if (chosen.some((x) => crosses[x][c])) continue;
        chosen.push(c);
        search(c + 1);
        chosen.pop();
      }
    };
    search(0);
  }
  const diagonals = best ?? [];
  const pieces = splitByDiagonals(ring, diagonals);
  return {
    pieces,
    diagonals,
    summary: { Pieces: pieces.length, 'Sets tried': tried },
    trace: trace.finish({ line: 5, shapes: pieceShapes(pts, ring, pieces), vars: { pieces: pieces.length, 'sets tried': tried }, note: `Fewest convex pieces: ${pieces.length}, after trying ${tried} sets of diagonals.` }),
  };
}
