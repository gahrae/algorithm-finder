// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example polygons. Points are taken in order and the last joins the first.
// Each "works well" / "falls short" claim links to one of these.
import { mulberry32 } from '../../lib/rng.js';

const R = (x) => Math.round(x * 10) / 10;

/** A wiggly closed outline like a coastline: a few slow waves plus noise. */
function coastline(n, seed) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * Math.PI;
    const rad = 140 + 30 * Math.sin(3 * a) + 18 * Math.cos(5 * a + 1) + (r() - 0.5) * 10;
    return { x: R(300 + rad * 1.3 * Math.cos(a)), y: R(200 + rad * Math.sin(a)) };
  });
}

/** A rectangle traced with many slightly shaky points; the start is in the middle of the top edge. */
function shakyRectangle(seed) {
  const r = mulberry32(seed);
  const corners = [[100, 80], [500, 80], [500, 320], [100, 320]];
  const out = [];
  for (let c = 0; c < 4; c++) {
    const [x0, y0] = corners[c];
    const [x1, y1] = corners[(c + 1) % 4];
    const steps = c % 2 ? 8 : 12;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const j = s === 0 ? 0 : (r() - 0.5) * 6;
      out.push({ x: R(x0 + (x1 - x0) * t + (c % 2 ? j : 0)), y: R(y0 + (y1 - y0) * t + (c % 2 ? 0 : j)) });
    }
  }
  // start half-way along the top edge
  return [...out.slice(6), ...out.slice(0, 6)];
}

/** A smooth circle with one thin, tall spike sticking out. */
function spike() {
  const out = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * 2 * Math.PI;
    out.push({ x: R(300 + 150 * Math.cos(a)), y: R(205 + 150 * Math.sin(a)) });
    if (i === 12) {
      // at the bottom of the circle (a = 90°): a 3-unit-wide spike, 40 units tall
      out.push({ x: 301.5, y: 395 }, { x: 303, y: 355 });
    }
  }
  return out;
}

export const presets = [
  { id: 'coastline', name: 'Wiggly coastline (120 points)', input: () => coastline(120, 5) },
  { id: 'shaky-rectangle', name: 'Hand-drawn rectangle (40 points)', input: () => shakyRectangle(3) },
  { id: 'spike', name: 'Circle with a thin spike', input: spike },
  { id: 'circle', name: 'Evenly spaced circle (40 points)', input: () => Array.from({ length: 40 }, (_, i) => ({ x: R(300 + 160 * Math.cos((i / 40) * 2 * Math.PI)), y: R(200 + 160 * Math.sin((i / 40) * 2 * Math.PI)) })) },
  { id: 'dense', name: 'Densely sampled outline (300 points)', input: () => coastline(300, 9) },
];
