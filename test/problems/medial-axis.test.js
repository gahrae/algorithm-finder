// Every number quoted in the medial axis page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/medial-axis/index.js';
import { axisGap } from '../../src/problems/medial-axis/polygon.js';

const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(input(preset));
const sum = (algo, preset) => run(algo, preset).summary;

describe('medial axis claims', () => {
  it('rectangle: grassfire 2,000 updates, largest gap 8 px; distance grid mean gap 5.7; Voronoi 0 with 12,544 in-circle tests and 4 branch ends', () => {
    expect(sum('grassfire', 'rectangle')).toMatchObject({ 'Cell updates': 2000, 'Max gap (px)': 8 });
    expect(sum('distance-grid', 'rectangle')['Mean gap (px)']).toBe(5.7);
    expect(sum('voronoi-samples', 'rectangle')).toMatchObject({ 'Mean gap (px)': 0, 'In-circle tests': 12544, 'Branch ends': 4 });
  });
  it('triangle: grassfire 248 cells, mean gap 43; distance grid 78 cells, 3.7', () => {
    expect(sum('grassfire', 'triangle')).toMatchObject({ 'Axis points': 248, 'Mean gap (px)': 43 });
    expect(sum('distance-grid', 'triangle')).toMatchObject({ 'Axis points': 78, 'Mean gap (px)': 3.7 });
  });
  it('star: grassfire 11.1, distance grid 2.5, Voronoi about 0 with 5 branch ends', () => {
    expect(sum('grassfire', 'star')['Mean gap (px)']).toBe(11.1);
    expect(sum('distance-grid', 'star')['Mean gap (px)']).toBe(2.5);
    expect(sum('voronoi-samples', 'star')).toMatchObject({ 'Mean gap (px)': 0, 'Branch ends': 5 });
  });
  it('L shape: distance grid 4.8 vs grassfire 9.7; Voronoi 0 with largest gap 0.2 and 5 branch ends', () => {
    expect(sum('distance-grid', 'l-shape')['Mean gap (px)']).toBe(4.8);
    expect(sum('grassfire', 'l-shape')['Mean gap (px)']).toBe(9.7);
    expect(sum('voronoi-samples', 'l-shape')).toMatchObject({ 'Mean gap (px)': 0, 'Max gap (px)': 0.2, 'Branch ends': 5 });
  });
  it('Voronoi largest gap is at most 0.2 px on rectangle, L shape and star', () => {
    for (const p of ['rectangle', 'l-shape', 'star']) expect(sum('voronoi-samples', p)['Max gap (px)']).toBeLessThanOrEqual(0.2);
  });
  it('bumpy rectangle: 14 branch ends; distance grid 23,460 evaluations vs grassfire 2,040 updates', () => {
    expect(sum('voronoi-samples', 'noisy-rectangle')['Branch ends']).toBe(14);
    expect(sum('distance-grid', 'noisy-rectangle')['Distance evaluations']).toBe(23460);
    expect(sum('grassfire', 'noisy-rectangle')['Cell updates']).toBe(2040);
  });
  it('thin strip: about 7 px wide; Voronoi 0.2 vs distance grid 3.3', () => {
    const [a, b, , d] = input('thin-strip');
    const ux = b.x - a.x;
    const uy = b.y - a.y;
    const width = Math.abs(ux * (d.y - a.y) - uy * (d.x - a.x)) / Math.hypot(ux, uy);
    expect(width).toBeGreaterThan(6.5);
    expect(width).toBeLessThan(7.5);
    expect(sum('voronoi-samples', 'thin-strip')['Mean gap (px)']).toBe(0.2);
    expect(sum('distance-grid', 'thin-strip')['Mean gap (px)']).toBe(3.3);
  });
  it('the Voronoi skeleton is connected on every preset', () => {
    for (const p of pm.presets) {
      const segs = run('voronoi-samples', p.id).segments;
      const key = (q) => `${q.x.toFixed(4)},${q.y.toFixed(4)}`;
      const adj = new Map();
      for (const [u, v] of segs) {
        for (const [x, y] of [[u, v], [v, u]]) {
          if (!adj.has(key(x))) adj.set(key(x), []);
          adj.get(key(x)).push(key(y));
        }
      }
      const start = adj.keys().next().value;
      const seen = new Set([start]);
      const stack = [start];
      while (stack.length) for (const y of adj.get(stack.pop())) if (!seen.has(y)) { seen.add(y); stack.push(y); }
      expect(seen.size, p.id).toBe(adj.size);
    }
  });
  it('the gap is 0 on a known axis point and positive off it', () => {
    const rect = input('rectangle');
    expect(axisGap({ x: 300, y: 200 }, rect)).toBeCloseTo(0, 9);
    expect(axisGap({ x: 300, y: 190 }, rect)).toBeCloseTo(20, 9);
  });
  it('Voronoi mean gap at most 0.2 px and distance grid under 6 px on every preset', () => {
    for (const p of pm.presets) {
      expect(sum('voronoi-samples', p.id)['Mean gap (px)']).toBeLessThanOrEqual(0.2);
      expect(sum('distance-grid', p.id)['Mean gap (px)']).toBeLessThan(6);
    }
  });
  it('refuses crossing polygons', () => {
    const bow = [{ x: 100, y: 100 }, { x: 300, y: 300 }, { x: 300, y: 100 }, { x: 100, y: 300 }];
    for (const a of pm.algorithms) expect(a.solve(bow).error).toMatch(/simple polygon/);
  });
});
