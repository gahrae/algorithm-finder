// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The motion planning problem's code: algorithms (display order), input kind,
// example inputs and checks. Point 0 is the start, point 1 the goal, and each
// following group of 4 points is one obstacle.
import * as visibilityGraph from './visibility-graph.js';
import * as gridAstar from './grid-astar.js';
import * as prm from './prm.js';
import { readWorld, segmentFree, pathLength, dist } from './world.js';
import { createMotionView } from './view.js';

export const algorithms = [visibilityGraph, gridAstar, prm];

export { presets } from './presets.js';

export const kind = 'points';
export const defaults = ['visibility-graph', 'grid-astar'];
export const view = createMotionView;
export const options = {
  startMark: true,
  maxPoints: 62,
  hint: 'Point 0 (S) is the start and point 1 (G) is the goal. Every next group of 4 points is one obstacle: click its corners in order around the shape. Grey points are an unfinished obstacle and are ignored. Drag points to move them; shift-click or right-click to delete.',
};

export const edgeCases = () => [
  { name: 'empty', input: [] },
  { name: 'start only', input: [{ x: 100, y: 100 }] },
  { name: 'no obstacles', input: [{ x: 100, y: 100 }, { x: 500, y: 300 }] },
  { name: 'start equals goal', input: [{ x: 100, y: 100 }, { x: 100, y: 100 }, { x: 200, y: 200 }, { x: 300, y: 200 }, { x: 300, y: 300 }, { x: 200, y: 300 }] },
  { name: 'start inside an obstacle', input: [{ x: 250, y: 250 }, { x: 500, y: 100 }, { x: 200, y: 200 }, { x: 300, y: 200 }, { x: 300, y: 300 }, { x: 200, y: 300 }] },
  { name: 'flat obstacle (all corners on a line)', input: [{ x: 100, y: 200 }, { x: 500, y: 200 }, { x: 300, y: 100 }, { x: 300, y: 150 }, { x: 300, y: 250 }, { x: 300, y: 300 }] },
  { name: 'unfinished obstacle (3 extra points)', input: [{ x: 100, y: 200 }, { x: 500, y: 200 }, { x: 300, y: 100 }, { x: 350, y: 150 }, { x: 300, y: 250 }] },
  { name: 'goal on an obstacle corner', input: [{ x: 100, y: 200 }, { x: 300, y: 150 }, { x: 300, y: 150 }, { x: 400, y: 150 }, { x: 400, y: 250 }, { x: 300, y: 250 }] },
];

/** A valid answer: a path from start to goal whose every segment stays out of the obstacles, with its length reported correctly. */
export function validate(points, res) {
  const { start, goal, obstacles } = readWorld(points);
  if (!res.found) return res.path?.length ? 'path given but found is false' : null;
  const path = res.path ?? [];
  if (path.length < 1) return 'found is true but the path is empty';
  if (dist(path[0], start) > 1e-9 || dist(path[path.length - 1], goal) > 1e-9) return 'path must run from the start to the goal';
  for (let i = 1; i < path.length; i++) if (!segmentFree(path[i - 1], path[i], obstacles)) return `segment ${i} of the path enters an obstacle`;
  if (Math.abs(pathLength(path) - res.length) > 1e-6) return `reported length ${res.length} but the path measures ${pathLength(path)}`;
  return null;
}

/** Results-table check: valid, and how far above the true shortest path. */
export function check(points, res) {
  const bad = validate(points, res);
  if (bad) return { ok: false, text: 'Invalid path' };
  const best = visibilityGraph.solve(points);
  if (!res.found) return best.found ? { ok: false, text: 'Missed a path' } : { ok: true, text: 'No path exists' };
  if (!best.found || best.length === 0) return { ok: true, text: 'Valid' };
  const gap = ((res.length - best.length) / best.length) * 100;
  return { ok: true, text: gap < 0.05 ? 'Shortest' : `${gap.toFixed(1)}% longer than shortest` };
}

export function resultsNote(points) {
  const { obstacles } = readWorld(points);
  return `${obstacles.length} obstacles with ${obstacles.length * 4} corners. Grid cells are ${gridAstar.meta.cell} px; the roadmap uses ${prm.meta.samples} samples, ${prm.meta.k} nearest neighbours, seed ${prm.meta.seed}.`;
}
