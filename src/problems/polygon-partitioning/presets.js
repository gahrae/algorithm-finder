// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example polygons. Points are taken in order and the last joins the first.
// Each "works well" / "falls short" claim links to one of these.

const P = (list) => list.map(([x, y]) => ({ x, y }));

/** Regular star with `k` tips; alternate outer and inner radius. */
function star(k, R, r, cx = 300, cy = 205) {
  return Array.from({ length: 2 * k }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / k;
    const rad = i % 2 ? r : R;
    return { x: Math.round(cx + rad * Math.cos(a)), y: Math.round(cy + rad * Math.sin(a)) };
  });
}

/** A comb: a bar along the bottom with `teeth` upward teeth. */
function comb(teeth) {
  const pts = [[60, 340], [540, 340]];
  const w = 480 / (2 * teeth - 1);
  const top = [];
  for (let t = teeth - 1; t >= 0; t--) {
    const x0 = 60 + 2 * t * w;
    top.push([Math.round(x0 + w), 60], [Math.round(x0), 60]);
    if (t > 0) top.push([Math.round(x0), 250], [Math.round(x0 - w), 250]);
  }
  return P([...pts, [540, 60], ...top.slice(1)]);
}

export const presets = [
  { id: 'room', name: 'L-shaped room (6 corners)', input: () => P([[80, 60], [520, 60], [520, 340], [300, 340], [300, 200], [80, 200]]) },
  { id: 'convex', name: 'Convex octagon', input: () => Array.from({ length: 8 }, (_, i) => ({ x: Math.round(300 + 170 * Math.cos((i * Math.PI) / 4)), y: Math.round(200 + 150 * Math.sin((i * Math.PI) / 4)) })) },
  { id: 'star', name: 'Five-pointed star', input: () => star(5, 170, 70) },
  { id: 'comb', name: 'Comb with 3 teeth', input: () => comb(3) },
  { id: 'comb-big', name: 'Comb with 6 teeth', input: () => comb(6) },
  { id: 'spiky', name: 'Spiky blob (24 corners)', input: () => star(12, 175, 110) },
];
