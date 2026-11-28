// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { makeCounter, byXY, dist2, samePoint, mergeSort, coords } from './geom.js';

export const meta = { id: 'graham-scan', name: 'Graham scan' };

export const pseudocode = [
  'ℓ ← the leftmost point',
  'sort the other points by angle around ℓ (nearer first on ties)',
  'stack ← [ℓ]',
  'for each point p in sorted order:',
  '    while the top two stack points and p do not turn counterclockwise: pop',
  '    push p',
  'return stack',
];

/** Sort the points by angle around the leftmost one, then walk them, undoing any clockwise turn. O(n log n). */
export function solve(points) {
  const n = points.length;
  const c = makeCounter();
  const trace = createTrace(1500);
  let sorts = 0;
  let stack = [];
  const done = (note) => ({
    hull: stack,
    summary: { 'Hull corners': stack.length, 'Orientation tests': c.tests, 'Sort comparisons': sorts },
    trace: trace.finish({ line: 7, shapes: stack.length >= 3 ? [{ type: 'polygon', cls: 'hull', pts: coords(points, stack) }] : [], path: stack.length === 2 ? stack : undefined, pointClass: Object.fromEntries(stack.map((i) => [i, 'good'])), vars: { h: stack.length, tests: c.tests }, note }),
  });
  if (n === 0) return done('No points, so the hull is empty.');

  const l = byXY(points)[0];
  const L = points[l];
  trace.push({ line: 1, highlight: [l], note: `Point ${l} is the leftmost, so it must be a corner.` });
  const others = points.map((_, i) => i).filter((i) => !samePoint(points[i], L));
  // All other points lie to the right of ℓ (or straight above or below it), so
  // the orientation test orders them by angle.
  const order = mergeSort(others, (i, j) => {
    sorts++;
    const o = c.orient(L, points[i], points[j]);
    return o !== 0 ? -o : dist2(L, points[i]) - dist2(L, points[j]);
  });
  trace.push({ line: 2, path: [l, ...order], highlight: [l], pointLabel: Object.fromEntries(order.map((i, k) => [i, `${i}·${k + 1}`])), vars: { 'sort comparisons': sorts }, note: `Sorted by angle around ${l} with ${sorts} comparisons. Labels show index·rank.` });

  stack = [l];
  trace.push({ line: 3, path: [...stack], highlight: [l], note: 'Start the stack with the leftmost point.' });
  for (const p of order) {
    while (stack.length >= 2 && c.orient(points[stack[stack.length - 2]], points[stack[stack.length - 1]], points[p]) <= 0) {
      const gone = stack.pop();
      trace.push({ line: 5, path: [...stack], removed: [[gone, p]], candidate: [stack[stack.length - 1], p], highlight: [p], pointClass: { [gone]: 'bad' }, vars: { tests: c.tests }, note: `${stack[stack.length - 1]}, ${gone}, ${p} does not turn counterclockwise: pop ${gone}.` });
    }
    stack.push(p);
    trace.push({ line: 6, path: [...stack], highlight: [p], vars: { tests: c.tests, stack: stack.length }, note: `Push ${p}.` });
  }
  stack = [...stack];
  return done(`Done. ${stack.length} corners, ${c.tests} orientation tests (${sorts} of them while sorting).`);
}
