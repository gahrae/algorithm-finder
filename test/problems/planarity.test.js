// Every number quoted in the planarity page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/planarity/index.js';
import { checkFaces } from '../../src/problems/planarity/common.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (id, preset) => algo(id).solve(input(preset));
const counts = (preset) => {
  const g = input(preset);
  return { v: g.nodes.length, e: g.edges.length };
};

describe('planarity claims', () => {
  it('K5: 10 edges over the limit of 9; brute force tries all 7,776 systems', () => {
    expect(counts('k5')).toEqual({ v: 5, e: 10 });
    expect(run('euler-bound', 'k5').planar).toBe(false);
    expect(run('rotation-search', 'k5').summary).toMatchObject({ Answer: 'Not planar', 'Rotation systems tried': 7776 });
    expect(run('dmp', 'k5').planar).toBe(false);
  });
  it('K3,3: 9 edges, under 12 but over the triangle-free limit 8; 64 rotation systems; needs 5 faces', () => {
    expect(counts('k33')).toEqual({ v: 6, e: 9 });
    expect(run('euler-bound', 'k33').planar).toBe(false);
    expect(run('rotation-search', 'k33').summary['Rotation systems tried']).toBe(64);
    expect(run('rotation-search', 'k33').trace.steps.some((s) => s.vars?.['faces needed'] === 5)).toBe(true);
    expect(run('dmp', 'k33').planar).toBe(false);
  });
  it('Petersen: 15 edges, 10 vertices, passes both counts, not planar after one path', () => {
    expect(counts('petersen')).toEqual({ v: 10, e: 15 });
    expect(run('euler-bound', 'petersen').planar).toBeNull();
    expect(run('dmp', 'petersen').summary).toMatchObject({ Answer: 'Not planar', 'Paths added': 1 });
    expect(run('rotation-search', 'petersen').planar).toBe(false);
  });
  it('subdivided K3,3: 12 edges on 9 vertices passes the counts; still 64 rotation systems; not planar', () => {
    expect(counts('subdivided')).toEqual({ v: 9, e: 12 });
    expect(run('euler-bound', 'subdivided').planar).toBeNull();
    expect(run('rotation-search', 'subdivided').summary).toMatchObject({ Answer: 'Not planar', 'Rotation systems tried': 64 });
    expect(run('dmp', 'subdivided').planar).toBe(false);
  });
  it('octahedron: planar, 8 faces; 23,202 systems against 6 paths', () => {
    expect(counts('octahedron')).toEqual({ v: 6, e: 12 });
    expect(run('rotation-search', 'octahedron').summary).toMatchObject({ Answer: 'Planar', Faces: 8, 'Rotation systems tried': 23202 });
    expect(run('dmp', 'octahedron').summary).toMatchObject({ Answer: 'Planar', Faces: 8, 'Paths added': 6 });
  });
  it('grid: brute force refuses 21,233,664 systems; path addition uses 10 paths, 12 faces', () => {
    expect(run('rotation-search', 'grid').error).toMatch(/21,233,664/);
    expect(run('dmp', 'grid').summary).toMatchObject({ Answer: 'Planar', Faces: 12, 'Paths added': 10 });
  });
  it('two K4s: 4 paths and 7 faces', () => {
    expect(run('dmp', 'blocks').summary).toMatchObject({ Faces: 7, 'Paths added': 4 });
  });
  it('path addition agrees with the exhaustive search, and its faces check out, on random graphs', () => {
    let nonPlanar = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const r = mulberry32(seed);
      const n = 5 + Math.floor(r() * 4);
      const m = (seed % 2 ? n : 2 * n) + Math.floor(r() * n);
      const edges = Array.from({ length: m }, () => ({ u: Math.floor(r() * n), v: Math.floor(r() * n), w: 1 }));
      const g = { nodes: Array.from({ length: n }, (_, i) => ({ x: i, y: 0, label: String(i) })), edges, directed: false };
      const ref = algo('rotation-search').solve(g);
      if (ref.error) continue;
      const res = algo('dmp').solve(g);
      expect(res.planar, `seed ${seed}`).toBe(ref.planar);
      if (res.planar) expect(checkFaces(g, res.faces)).toBeNull();
      else nonPlanar++;
      const e = algo('euler-bound').solve(g);
      if (e.planar === false) expect(ref.planar).toBe(false);
    }
    expect(nonPlanar).toBeGreaterThan(2);
  });
  it('any graph containing a split-up K5 or K3,3 is reported not planar (Kuratowski)', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const r = mulberry32(seed);
      const base = seed % 2 ? [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]] : [[0, 3], [0, 4], [0, 5], [1, 3], [1, 4], [1, 5], [2, 3], [2, 4], [2, 5]];
      let n = seed % 2 ? 5 : 6;
      const edges = [];
      for (const [u, v] of base) {
        let a = u;
        for (let k = Math.floor(r() * 3); k > 0; k--) edges.push({ u: a, v: n, w: 1 }), (a = n++);
        edges.push({ u: a, v, w: 1 });
      }
      for (let k = Math.floor(r() * 6); k > 0; k--) edges.push({ u: Math.floor(r() * n), v: Math.floor(r() * (n + 1)), w: 1 });
      const top = Math.max(n, ...edges.map((e) => Math.max(e.u, e.v) + 1));
      const order = Array.from({ length: top }, (_, i) => i).sort(() => r() - 0.5); // relabel so the core is not always first
      const g = { nodes: Array.from({ length: top }, (_, i) => ({ x: i, y: 0 })), edges: edges.map((e) => ({ ...e, u: order[e.u], v: order[e.v] })), directed: false };
      expect(algo('dmp').solve(g).planar, `seed ${seed}`).toBe(false);
    }
  });
  it('random triangulated grids (always planar) get a valid embedding', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = mulberry32(seed);
      const rows = 3 + Math.floor(r() * 3);
      const cols = 3 + Math.floor(r() * 4);
      const id = (i, j) => i * cols + j;
      const pairs = [];
      for (let i = 0; i < rows; i++)
        for (let j = 0; j < cols; j++) {
          if (j + 1 < cols) pairs.push([id(i, j), id(i, j + 1)]);
          if (i + 1 < rows) pairs.push([id(i, j), id(i + 1, j)]);
          if (i + 1 < rows && j + 1 < cols && r() < 0.7) pairs.push(r() < 0.5 ? [id(i, j), id(i + 1, j + 1)] : [id(i, j + 1), id(i + 1, j)]);
        }
      const n = rows * cols;
      const order = Array.from({ length: n }, (_, i) => i).sort(() => r() - 0.5);
      const g = { nodes: Array.from({ length: n }, (_, i) => ({ x: i, y: 0 })), edges: pairs.map(([u, v]) => ({ u: order[u], v: order[v], w: 1 })), directed: false };
      const res = algo('dmp').solve(g);
      expect(res.planar, `seed ${seed}`).toBe(true);
      expect(checkFaces(g, res.faces), `seed ${seed}`).toBeNull();
    }
  });
});
