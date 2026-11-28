// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the point location page. Point 0 is the query; the rest
// are the polygon's corners in order. Coordinates live in a 600 x 400 area.

const round = (p) => ({ x: Math.round(p.x), y: Math.round(p.y) });
const ring = (n, r, cx = 300, cy = 200, turn = 0) => Array.from({ length: n }, (_, i) => round({ x: cx + r * Math.cos(turn + (i * 2 * Math.PI) / n), y: cy + r * Math.sin(turn + (i * 2 * Math.PI) / n) }));

/** A comb with horizontal teeth: the upward ray from the bottom tooth crosses every tooth above it twice. */
function comb(q) {
  const pts = [{ x: 60, y: 41 }, { x: 60, y: 370 }];
  for (let i = 0; i < 8; i++) {
    const bottom = 370 - i * 43;
    const top = bottom - 28;
    pts.push({ x: 540, y: bottom }, { x: 540, y: top });
    if (i < 7) pts.push({ x: 100, y: top }, { x: 100, y: top - 15 });
  }
  return [q, ...pts];
}

export const presets = [
  {
    id: 'concave',
    name: 'Concave polygon, query inside',
    input: () => [{ x: 250, y: 150 }, { x: 100, y: 80 }, { x: 500, y: 60 }, { x: 420, y: 200 }, { x: 520, y: 340 }, { x: 300, y: 260 }, { x: 120, y: 350 }, { x: 200, y: 200 }],
  },
  {
    id: 'pocket',
    name: 'Query in a pocket (outside)',
    input: () => [{ x: 470, y: 200 }, { x: 100, y: 80 }, { x: 500, y: 60 }, { x: 420, y: 200 }, { x: 520, y: 340 }, { x: 300, y: 260 }, { x: 120, y: 350 }, { x: 200, y: 200 }],
  },
  {
    id: 'pentagram',
    name: 'Star drawn in one stroke, query in the centre',
    input: () => [{ x: 300, y: 205 }, ...[0, 2, 4, 1, 3].map((k) => ring(5, 170, 300, 210, -Math.PI / 2)[k])],
  },
  {
    id: 'through-corner',
    name: 'Ray passes exactly through a corner',
    input: () => [{ x: 300, y: 250 }, { x: 300, y: 60 }, { x: 480, y: 220 }, { x: 300, y: 360 }, { x: 120, y: 220 }],
  },
  {
    id: 'on-edge',
    name: 'Query exactly on an edge',
    input: () => [{ x: 300, y: 300 }, { x: 150, y: 100 }, { x: 450, y: 100 }, { x: 450, y: 300 }, { x: 150, y: 300 }],
  },
  {
    id: 'convex-64',
    name: 'Convex polygon with 64 corners',
    input: () => [{ x: 380, y: 140 }, ...ring(64, 180)],
  },
  { id: 'comb', name: 'Comb with 8 teeth, query in the bottom one', input: () => comb({ x: 400, y: 356 }) },
];
