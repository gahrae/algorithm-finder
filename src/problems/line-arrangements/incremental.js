// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { parseLines, cross, along, lineShape, pointStyle } from './lines.js';

export const meta = { id: 'incremental', name: 'Incremental (one line at a time)' };

export const pseudocode = [
  'V, E, F ← 0, 0, 1 (the empty plane is one face)',
  'for each line l, in order:',
  '    P ← the crossings of l with the earlier lines, sorted along l',
  '    k ← number of distinct points in P',
  '    l is cut into k + 1 pieces; each splits one face in two: F ← F + k + 1',
  '    E ← E + k + 1, plus 1 for each new point (it cuts an old edge)',
  '    V ← V + number of points in P that were not vertices before',
  'return V, E, F',
];

/**
 * Add the lines one at a time and count what each one changes. The new line
 * passes through k + 1 faces of the current arrangement (its zone), where k
 * is the number of distinct points where it meets earlier lines, and splits
 * each of them. Crossings are found by testing every earlier line.
 */
export function solve(points) {
  const { lines } = parseLines(points);
  const n = lines.length;
  const trace = createTrace(1500);
  const style = pointStyle(points, lines);
  const vertexKeys = new Map(); // key -> point
  let V = 0;
  let E = 0;
  let F = 1;
  let tests = 0;
  const drawn = [];
  const dots = () => [...vertexKeys.values()].map((p) => ({ type: 'circle', x: p.x, y: p.y, r: 4, cls: 'good' }));
  trace.push({ line: 1, ...style, vars: { V, E, F }, note: 'With no lines, the whole plane is a single face.' });
  for (const l of lines) {
    const hits = new Map();
    for (const m of drawn) {
      tests++;
      const p = cross(l, m);
      if (p && !hits.has(p.key)) hits.set(p.key, p);
    }
    const P = [...hits.values()].sort((u, v) => along(l, u) - along(l, v));
    const k = P.length;
    const fresh = P.filter((p) => !vertexKeys.has(p.key));
    const shapes = [...drawn.map((m) => lineShape(m, 'muted')), lineShape(l, 'hot'), ...dots(), ...P.map((p) => ({ type: 'circle', x: p.x, y: p.y, r: 7, cls: vertexKeys.has(p.key) ? 'bad' : 'hot' }))].filter(Boolean);
    trace.push({ line: 3, ...style, shapes, vars: { line: l.name, 'pair tests': tests, k }, note: `${l.name} meets the ${drawn.length} earlier line${drawn.length === 1 ? '' : 's'} at ${k} distinct point${k === 1 ? '' : 's'}${k > fresh.length ? `, ${k - fresh.length} of them existing vertices` : ''}.` });
    F += k + 1;
    E += k + 1 + fresh.length;
    V += fresh.length;
    for (const p of fresh) vertexKeys.set(p.key, p);
    drawn.push(l);
    trace.push({ line: 5, ...style, shapes, vars: { V, E, F }, note: `${l.name} is cut into ${k + 1} piece${k ? 's' : ''}, so it splits ${k + 1} face${k ? 's' : ''}: F = ${F}.` });
  }
  return {
    vertices: V,
    edges: E,
    faces: F,
    summary: { Lines: n, Vertices: V, Edges: E, Faces: F, 'Pair tests': tests },
    trace: trace.finish({ line: 8, ...style, shapes: [...lines.map((m) => lineShape(m, 'muted')), ...dots()].filter(Boolean), vars: { V, E, F }, note: `Done: ${V} vertices, ${E} edges and ${F} faces.` }),
  };
}
