// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The shared shape of every orientation test on this page: classify point 0
// against the directed line from point 1 to point 2, then draw a sign map of
// point 0's tiny neighbourhood.
import { createTrace } from '../../lib/trace.js';
import { signMap, SIGN_TEXT } from './predicates.js';

const fmt = (v) => (Number.isFinite(v) ? Number(v.toPrecision(17)).toString() : String(v));

/** The drawing for a step: the line through points 1 and 2, extended across the view. */
function lineShapes(points) {
  if (points.length < 3) return [];
  const [, q, r] = points;
  const dx = r.x - q.x;
  const dy = r.y - q.y;
  const len = Math.hypot(dx, dy) || 1;
  const k = 1000 / len;
  return [{ type: 'line', cls: 'split', x1: q.x - dx * k, y1: q.y - dy * k, x2: r.x + dx * k, y2: r.y + dy * k }, { type: 'line', cls: 'accent', x1: q.x, y1: q.y, x2: r.x, y2: r.y }];
}

/**
 * Run one orientation test.
 * classify(p, q, r, counter) returns { sign, steps: [{ line, note, vars }] }
 * and may add to counter.exact when it falls back to exact arithmetic.
 */
export function runTest(points, classify, { lines }) {
  const trace = createTrace(200);
  const labels = { 0: 'p', 1: 'q', 2: 'r' };
  if (points.length < 3) {
    return {
      sign: null,
      summary: { Answer: '–', 'Wrong in sign map': 0, 'Exact evaluations': 0 },
      trace: trace.finish({ line: lines, pointLabel: labels, note: 'Needs three points: p (point 0) and the line from q (point 1) to r (point 2).' }),
    };
  }
  const [p, q, r] = points;
  trace.push({ line: 1, shapes: lineShapes(points), pointLabel: labels, highlight: [0], vars: { 'p.x': fmt(p.x), 'p.y': fmt(p.y) }, note: 'Which side of the line from q to r is p on?' });
  const counter = { exact: 0 };
  const { sign, steps } = classify(p, q, r, counter);
  for (const s of steps) trace.push({ shapes: lineShapes(points), pointLabel: labels, highlight: [0], ...s });
  const atP = counter.exact;
  const map = signMap(p, q, r, (a, b, c) => classify(a, b, c, counter).sign);
  return {
    sign,
    summary: { Answer: SIGN_TEXT[sign], 'Wrong in sign map': map.wrong, 'Exact evaluations': counter.exact },
    trace: trace.finish({
      line: lines,
      shapes: lineShapes(points),
      pointLabel: labels,
      pointClass: { 0: sign > 0 ? 'good' : sign < 0 ? 'bad' : 'hot' },
      table: map.table,
      vars: { answer: SIGN_TEXT[sign], 'wrong cells': map.wrong, 'exact evaluations': `${counter.exact} (${atP} for p itself)` },
      note: `p is ${SIGN_TEXT[sign]}. In the 16 × 16 map of p's neighbourhood, ${map.wrong} of 256 answers are wrong.`,
    }),
  };
}

export { fmt };
