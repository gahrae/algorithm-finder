// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { parseLines, cross, lineShape, countsFrom, pointStyle } from './lines.js';

export const meta = { id: 'brute-force', name: 'All pairs of lines' };

export const pseudocode = [
  'vertices ← empty map from point to the lines through it',
  'for each pair of lines (l, m):',
  '    if l and m are not parallel:',
  '        p ← their crossing point; add l and m to vertices[p]',
  'V ← number of distinct points in vertices',
  'E ← n + total number of (line, vertex) incidences',
  'F ← E − V + 1',
];

/** Intersect every pair of lines and merge equal crossing points; then count edges and faces. */
export function solve(points) {
  const { lines } = parseLines(points);
  const n = lines.length;
  const trace = createTrace(1500);
  const style = pointStyle(points, lines);
  const base = lines.map((l) => lineShape(l, 'muted')).filter(Boolean);
  const verts = new Map();
  const dots = () => [...verts.values()].map((v) => ({ type: 'circle', x: v.pt.x, y: v.pt.y, r: v.lines.size > 2 ? 6 : 4, cls: v.lines.size > 2 ? 'bad' : 'good' }));
  let tests = 0;
  trace.push({ line: 1, ...style, shapes: base, vars: { lines: n }, note: `${n} line${n === 1 ? '' : 's'}.` });
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      tests++;
      const p = cross(lines[i], lines[j]);
      const pair = [lineShape(lines[i], 'hot'), lineShape(lines[j], 'hot')].filter(Boolean);
      if (!p) {
        trace.push({ line: 3, ...style, shapes: [...base, ...pair, ...dots()], vars: { 'pair tests': tests, V: verts.size }, note: `${lines[i].name} and ${lines[j].name} are parallel: no crossing.` });
        continue;
      }
      const old = verts.get(p.key);
      if (old) old.lines.add(i).add(j);
      else verts.set(p.key, { pt: p, lines: new Set([i, j]) });
      trace.push({
        line: 4,
        ...style,
        shapes: [...base, ...pair, ...dots(), { type: 'circle', x: p.x, y: p.y, r: 9, cls: 'hot' }],
        vars: { 'pair tests': tests, V: verts.size },
        note: old ? `${lines[i].name} and ${lines[j].name} cross at a point already found: ${old.lines.size} lines meet there.` : `${lines[i].name} and ${lines[j].name} cross at a new vertex (${p.x.toFixed(1)}, ${p.y.toFixed(1)}).`,
      });
    }
  }
  const sets = new Map([...verts].map(([k, v]) => [k, v.lines]));
  const c = countsFrom(n, sets);
  trace.push({ line: 5, ...style, shapes: [...base, ...dots()], vars: { V: c.vertices }, note: `${c.vertices} distinct vertices${c.multi ? `, ${c.multi} of them where three or more lines meet` : ''}.` });
  trace.push({ line: 6, ...style, shapes: [...base, ...dots()], vars: { V: c.vertices, E: c.edges }, note: `Each line is cut into one more piece than the vertices on it: E = ${c.edges}.` });
  return {
    ...c,
    summary: { Lines: n, Vertices: c.vertices, Edges: c.edges, Faces: c.faces, 'Pair tests': tests },
    trace: trace.finish({ line: 7, ...style, shapes: [...base, ...dots()], vars: { V: c.vertices, E: c.edges, F: c.faces }, note: `Euler's formula gives F = E − V + 1 = ${c.faces} faces.` }),
  };
}
