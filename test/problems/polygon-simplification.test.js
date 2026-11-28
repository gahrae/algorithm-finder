// Every number quoted in the polygon simplification page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/polygon-simplification/index.js';
import { TOLERANCE } from '../../src/problems/polygon-simplification/common.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (id, preset) => algo(id).solve(input(preset)).summary;

describe('polygon simplification claims', () => {
  it('presets stay inside the drawing area', () => {
    for (const p of pm.presets) for (const q of p.input()) {
      expect(q.x).toBeGreaterThanOrEqual(0); expect(q.x).toBeLessThanOrEqual(600);
      expect(q.y).toBeGreaterThanOrEqual(0); expect(q.y).toBeLessThanOrEqual(400);
    }
  });
  it('coastline: RDP 17 points, error 8.7; VW 17 points, error 13.3; radial distance keeps 86 of 120', () => {
    expect(input('coastline').length).toBe(120);
    expect(run('rdp', 'coastline')).toMatchObject({ 'Points kept': 17, 'Max error': 8.7 });
    expect(run('visvalingam', 'coastline')).toMatchObject({ 'Points kept': 17, 'Max error': 13.3 });
    expect(run('radial-distance', 'coastline')['Points kept']).toBe(86);
  });
  it('spike: RDP error 7.7, VW cuts the spike (error 40)', () => {
    expect(run('rdp', 'spike')['Max error']).toBe(7.7);
    expect(run('visvalingam', 'spike')['Max error']).toBe(40);
    const pts = input('spike');
    const tip = pts.findIndex((p) => p.y === 395);
    expect(algo('rdp').solve(pts).kept).toContain(tip);
    expect(algo('visvalingam').solve(pts).kept).not.toContain(tip);
  });
  it('hand-drawn rectangle: RDP keeps the 4 corners plus point 0; areas 0.7% vs 0.2%; every-k-th error 62.1, area 24.5%', () => {
    const pts = input('shaky-rectangle');
    expect(pts.length).toBe(40);
    const kept = algo('rdp').solve(pts).kept;
    expect(kept).toEqual([0, 6, 14, 26, 34]);
    // 6, 14, 26 and 34 are the corners
    for (const i of [6, 14, 26, 34]) expect([100, 500]).toContain(pts[i].x);
    expect(run('rdp', 'shaky-rectangle')['Area change %']).toBe(0.7);
    expect(run('visvalingam', 'shaky-rectangle')).toMatchObject({ 'Points kept': 5, 'Area change %': 0.2 });
    expect(run('nth-point', 'shaky-rectangle')).toMatchObject({ 'Max error': 62.1, 'Area change %': 24.5 });
  });
  it('circle: RDP and VW both 16 points with error 3.9; every-k-th 14 with 4.0; radial distance keeps all 40', () => {
    expect(run('rdp', 'circle')).toMatchObject({ 'Points kept': 16, 'Max error': 3.9 });
    expect(run('visvalingam', 'circle')).toMatchObject({ 'Points kept': 16, 'Max error': 3.9 });
    expect(run('nth-point', 'circle')).toMatchObject({ 'Points kept': 14, 'Max error': 4 });
    expect(run('radial-distance', 'circle')['Points kept']).toBe(40);
  });
  it('dense outline: RDP 17 points, error 9.6, 1,210 checks; every 18th: 17 points, error 22.6; radial 107, error 8.6', () => {
    expect(input('dense').length).toBe(300);
    expect(run('rdp', 'dense')).toMatchObject({ 'Points kept': 17, 'Max error': 9.6, 'Distance checks': 1210 });
    expect(run('nth-point', 'dense')).toMatchObject({ 'Points kept': 17, 'Max error': 22.6, k: 18 });
    expect(run('radial-distance', 'dense')).toMatchObject({ 'Points kept': 107, 'Max error': 8.6 });
  });
  it('RDP always stays within ε on random polygons', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const r = mulberry32(seed);
      const pts = Array.from({ length: 10 + (seed % 40) }, () => ({ x: Math.round(r() * 600), y: Math.round(r() * 400) }));
      const res = algo('rdp').solve(pts);
      expect(pm.validate(pts, res)).toBeNull();
      expect(res.maxError).toBeLessThanOrEqual(TOLERANCE);
    }
  });
});
