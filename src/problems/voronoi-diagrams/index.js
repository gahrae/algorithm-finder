// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The Voronoi diagram page's code: algorithms (display order), input kind,
// example inputs and checks. Every point is a site; cells are clipped to the
// 600 x 400 drawing area.
import * as pixelGrid from './pixel-grid.js';
import * as halfPlane from './half-plane.js';
import * as delaunayDual from './delaunay-dual.js';
import { voronoiProblem } from './cells.js';

export const algorithms = [pixelGrid, halfPlane, delaunayDual];

export { presets } from './presets.js';

export const kind = 'points';
export const defaults = ['half-plane', 'delaunay-dual'];
export const options = {
  startMark: false,
  hint: 'Every point is a site. Each cell is the part of the drawing area nearer to its site than to any other. Click to add a site, drag to move one, shift-click or right-click to delete.',
};

export const edgeCases = () => [
  { name: 'no sites', input: [] },
  { name: 'one site', input: [{ x: 100, y: 100 }] },
  { name: 'two sites', input: [{ x: 100, y: 100 }, { x: 300, y: 200 }] },
  { name: 'three in a line', input: [{ x: 100, y: 200 }, { x: 300, y: 200 }, { x: 500, y: 200 }] },
  { name: 'same place twice', input: [{ x: 100, y: 100 }, { x: 100, y: 100 }, { x: 400, y: 300 }] },
  { name: 'four on a circle', input: [{ x: 300, y: 100 }, { x: 400, y: 200 }, { x: 300, y: 300 }, { x: 200, y: 200 }] },
  { name: 'on the border', input: [{ x: 0, y: 0 }, { x: 600, y: 400 }, { x: 600, y: 0 }] },
];

export function validate(points, res) {
  return voronoiProblem(points, res);
}

export function check(points, res) {
  const bad = validate(points, res);
  if (bad) return { ok: false, text: bad };
  return { ok: true, text: res.grid ? 'Right at every square centre' : 'Exact cells' };
}

export function resultsNote(points) {
  return points.length ? `${points.length} sites. Cells are clipped to the 600 × 400 drawing area.` : null;
}
