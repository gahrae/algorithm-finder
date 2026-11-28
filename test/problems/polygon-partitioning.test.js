// Every number quoted in the polygon partitioning page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/polygon-partitioning/index.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (id, preset) => algo(id).solve(input(preset));
const pieces = (id, preset) => run(id, preset).summary.Pieces;

/** A random polygon that is star-shaped around (300, 200), so simple: random radii at jittered, evenly spread angles. */
function randomPolygon(n, seed) {
  const r = mulberry32(seed);
  const angles = Array.from({ length: n }, (_, i) => ((i + 0.8 * r()) / n) * 2 * Math.PI);
  return angles.map((a) => {
    const rad = 60 + r() * 120;
    return { x: Math.round(300 + rad * Math.cos(a)), y: Math.round(200 + rad * Math.sin(a)) };
  });
}

describe('polygon partitioning claims', () => {
  it('presets stay inside the drawing area', () => {
    for (const p of pm.presets) for (const q of p.input()) {
      expect(q.x).toBeGreaterThanOrEqual(0); expect(q.x).toBeLessThanOrEqual(600);
      expect(q.y).toBeGreaterThanOrEqual(0); expect(q.y).toBeLessThanOrEqual(400);
    }
  });
  it('ear clipping: n − 2 triangles; octagon with 0 point tests; spiky blob 22 triangles and 110 tests', () => {
    expect(run('ear-clipping', 'convex').summary).toMatchObject({ Pieces: 6, 'Point tests': 0 });
    expect(run('ear-clipping', 'spiky').summary).toMatchObject({ Pieces: 22, 'Point tests': 110 });
    for (const p of pm.presets) expect(pieces('ear-clipping', p.id)).toBe(p.input().length - 2);
  });
  it('comb: 10 triangles, Hertel–Mehlhorn 4 pieces after removing 6 diagonals, exhaustive 4 after 172 sets', () => {
    expect(pieces('ear-clipping', 'comb')).toBe(10);
    expect(run('hertel-mehlhorn', 'comb').summary).toEqual({ Pieces: 4, 'Diagonals removed': 6 });
    expect(run('exact-convex', 'comb').summary).toEqual({ Pieces: 4, 'Sets tried': 172 });
  });
  it('room: ear clipping 4, Hertel–Mehlhorn 2, exhaustive 2 after 2 sets', () => {
    expect(pieces('ear-clipping', 'room')).toBe(4);
    expect(pieces('hertel-mehlhorn', 'room')).toBe(2);
    expect(run('exact-convex', 'room').summary).toEqual({ Pieces: 2, 'Sets tried': 2 });
  });
  it('convex octagon: Hertel–Mehlhorn removes all 5 diagonals', () => {
    expect(run('hertel-mehlhorn', 'convex').summary).toEqual({ Pieces: 1, 'Diagonals removed': 5 });
  });
  it('star: 8 triangles, Hertel–Mehlhorn 5 (3 of 7 diagonals removed), exhaustive 4 after 87 sets', () => {
    expect(pieces('ear-clipping', 'star')).toBe(8);
    expect(run('ear-clipping', 'star').summary.Diagonals).toBe(7);
    expect(run('hertel-mehlhorn', 'star').summary).toEqual({ Pieces: 5, 'Diagonals removed': 3 });
    expect(run('exact-convex', 'star').summary).toEqual({ Pieces: 4, 'Sets tried': 87 });
  });
  it('6-tooth comb: 24 corners, 22 triangles, Hertel–Mehlhorn 7, exhaustive refuses', () => {
    expect(input('comb-big').length).toBe(24);
    expect(pieces('ear-clipping', 'comb-big')).toBe(22);
    expect(pieces('hertel-mehlhorn', 'comb-big')).toBe(7);
    expect(run('exact-convex', 'comb-big').error).toMatch(/limited to 12/);
  });
  it('on random small polygons: exhaustive ≤ Hertel–Mehlhorn ≤ 4 × exhaustive, all answers valid', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const pts = randomPolygon(5 + (seed % 6), seed);
      const res = pm.algorithms.map((a) => a.solve(pts));
      for (const r of res) expect(pm.validate(pts, r)).toBeNull();
      const [ec, hm, ex] = res.map((r) => r.summary.Pieces);
      expect(ex).toBeLessThanOrEqual(hm);
      expect(hm).toBeLessThanOrEqual(4 * ex);
      expect(hm).toBeLessThanOrEqual(ec);
    }
  });
  it('refuses a polygon whose edges cross', () => {
    const bowtie = pm.edgeCases().find((c) => c.name.startsWith('edges cross')).input;
    for (const a of pm.algorithms) expect(a.solve(bowtie).error).toMatch(/not a simple polygon/);
  });
});
