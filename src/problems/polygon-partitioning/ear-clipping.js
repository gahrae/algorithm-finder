// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { cross, inTriangle, preparePolygon } from './polygon.js';
import { pieceShapes, reflexVertices, reflexClass } from './pieces.js';

export const meta = { id: 'ear-clipping', name: 'Ear clipping (triangulation)' };

export const pseudocode = [
  'order the corners counter-clockwise; mark the reflex ones (turn the wrong way)',
  'while more than 3 corners remain:',
  '    for each corner v with neighbours u and w:',
  '        if v is convex and no reflex corner lies in triangle u v w:',
  '            cut off triangle u v w (an ear) and remove v',
  '            re-check u and w; go back to step 2',
  'the last 3 corners form the final triangle',
];

/**
 * Triangulates a simple polygon by cutting off ears one at a time. Only
 * reflex corners can lie inside a candidate ear, so only they are tested.
 * Returns pieces as triangles of original point indices.
 */
export function triangulate(pts, ring, trace) {
  const cur = ring.slice();
  const pieces = [];
  const diagonals = [];
  let tests = 0;
  let reflex = new Set(reflexVertices(pts, cur));
  const isReflex = (k) => cross(pts[cur[(k - 1 + cur.length) % cur.length]], pts[cur[k]], pts[cur[(k + 1) % cur.length]]) <= 0;
  trace?.push({ line: 1, shapes: pieceShapes(pts, ring), pointClass: reflexClass([...reflex]), vars: { corners: ring.length, reflex: reflex.size }, note: `${ring.length} corners, ${reflex.size} of them reflex (red). Only a reflex corner can spoil an ear.` });
  while (cur.length > 3) {
    let clipped = false;
    for (let k = 0; k < cur.length; k++) {
      const m = cur.length;
      const u = cur[(k - 1 + m) % m];
      const v = cur[k];
      const w = cur[(k + 1) % m];
      if (isReflex(k)) continue;
      let blocked = null;
      for (const r of reflex) {
        if (r === u || r === v || r === w) continue;
        tests++;
        if (inTriangle(pts[r], pts[u], pts[v], pts[w])) {
          blocked = r;
          break;
        }
      }
      if (blocked !== null) {
        trace?.push({ line: 4, shapes: pieceShapes(pts, ring, pieces, { current: [u, v, w], currentCls: 'bad' }), pointClass: { ...reflexClass([...reflex]), [blocked]: 'hot' }, highlight: [v], vars: { pieces: pieces.length, 'point tests': tests }, note: `Corner ${v} is convex, but reflex corner ${blocked} lies inside triangle ${u}-${v}-${w}: not an ear.` });
        continue;
      }
      pieces.push([u, v, w]);
      diagonals.push([u, w]);
      cur.splice(k, 1);
      // u and w may stop being reflex now that v is gone.
      reflex = new Set([...reflex].filter((r) => r !== v));
      for (const q of [u, w]) {
        const kq = cur.indexOf(q);
        if (!isReflex(kq)) reflex.delete(q);
      }
      trace?.push({ line: 5, shapes: pieceShapes(pts, ring, pieces.slice(0, -1), { current: [u, v, w], currentCls: 'good' }), pointClass: reflexClass([...reflex]), highlight: [v], vars: { pieces: pieces.length, 'point tests': tests }, note: `Triangle ${u}-${v}-${w} is an ear: cut it off and drop corner ${v}.` });
      clipped = true;
      break;
    }
    if (!clipped) break; // cannot happen for a simple polygon (two ears theorem)
  }
  if (cur.length === 3) pieces.push(cur.slice());
  return { pieces, diagonals, tests };
}

export function solve(pts) {
  const trace = createTrace(1500);
  const { ring, error } = preparePolygon(pts);
  if (error) return { error };
  if (ring.length < 3) {
    return { pieces: [], diagonals: [], summary: { Pieces: 0, 'Point tests': 0 }, trace: trace.finish({ line: 7, note: 'Fewer than 3 distinct corners: there is no polygon to cut up.' }) };
  }
  const { pieces, diagonals, tests } = triangulate(pts, ring, trace);
  return {
    pieces,
    diagonals,
    summary: { Pieces: pieces.length, Diagonals: diagonals.length, 'Point tests': tests },
    trace: trace.finish({ line: 7, shapes: pieceShapes(pts, ring, pieces, { diagonals }), vars: { pieces: pieces.length, 'point tests': tests }, note: `Done: ${pieces.length} triangles, always n − 2 for n corners.` }),
  };
}
