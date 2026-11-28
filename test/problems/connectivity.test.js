// Every number quoted in the connectivity page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/connectivity/index.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (id, preset) => algo(id).solve(input(preset));
const work = (id, preset) => run(id, preset).summary['Edges examined'];
const labels = (preset, vs) => vs.map((v) => input(preset).nodes[v].label);

describe('connectivity claims', () => {
  it('offices: cut vertices D and G, bridge G–H; 22 looks against 418', () => {
    for (const id of ['dfs-lowlink', 'brute-force']) {
      const r = run(id, 'offices');
      expect(labels('offices', r.cutVertices)).toEqual(['D', 'G']);
      const g = input('offices');
      expect(r.bridges.map((i) => `${g.nodes[g.edges[i].u].label}–${g.nodes[g.edges[i].v].label}`)).toEqual(['G–H']);
    }
    expect(work('dfs-lowlink', 'offices')).toBe(22);
    expect(work('brute-force', 'offices')).toBe(418);
    expect(run('flow-edge', 'offices').edgeConnectivity).toBe(1);
    expect(run('flow-vertex', 'offices').vertexConnectivity).toBe(1);
  });
  it('ladder: 60 against 3,120 (52 times); flow-edge 1,276; flow-vertex 201 runs and 19,316 looks', () => {
    expect(work('dfs-lowlink', 'ladder')).toBe(60);
    expect(work('brute-force', 'ladder')).toBe(3120);
    expect(work('brute-force', 'ladder') / work('dfs-lowlink', 'ladder')).toBe(52);
    expect(run('flow-edge', 'ladder')).toMatchObject({ edgeConnectivity: 1 });
    expect(work('flow-edge', 'ladder')).toBe(1276);
    expect(run('flow-vertex', 'ladder').summary).toMatchObject({ 'Vertex connectivity': 1, 'Flow runs': 201, 'Edges examined': 19316 });
    expect(run('dfs-lowlink', 'ladder').cutVertices.length).toBeGreaterThan(0);
  });
  it('ring: no weak point; 16 against 256 looks', () => {
    expect(run('dfs-lowlink', 'ring').cutVertices).toEqual([]);
    expect(work('dfs-lowlink', 'ring')).toBe(16);
    expect(work('brute-force', 'ring')).toBe(256);
  });
  it('bowtie: edge connectivity 2, vertex connectivity 1 (C)', () => {
    expect(run('flow-edge', 'bowtie').edgeConnectivity).toBe(2);
    const r = run('flow-vertex', 'bowtie');
    expect(r.vertexConnectivity).toBe(1);
    expect(labels('bowtie', r.minVertexCut)).toEqual(['C']);
    expect(labels('bowtie', run('dfs-lowlink', 'bowtie').cutVertices)).toEqual(['C']);
  });
  it('cube: both connectivities 3, edge from 7 flow runs', () => {
    expect(run('flow-edge', 'cube').summary).toMatchObject({ 'Edge connectivity': 3, 'Flow runs': 7 });
    expect(run('flow-vertex', 'cube').vertexConnectivity).toBe(3);
  });
  it('parallel edges are not bridges; one edge is', () => {
    const P = (x) => ({ x, y: 0 });
    const doubled = { nodes: [P(0), P(1), P(2)], edges: [{ u: 0, v: 1 }, { u: 1, v: 0 }, { u: 1, v: 2 }], directed: false };
    expect(algo('dfs-lowlink').solve(doubled).bridges).toEqual([2]);
  });
  it('every method matches the definitions on random graphs', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const r = mulberry32(seed);
      const n = 3 + Math.floor(r() * 7);
      const m = Math.floor(r() * 2 * n);
      const edges = Array.from({ length: m }, () => ({ u: Math.floor(r() * n), v: Math.floor(r() * n), w: 1 }));
      const g = { nodes: Array.from({ length: n }, (_, i) => ({ x: i, y: 0, label: String(i) })), edges, directed: false };
      for (const a of pm.algorithms) expect(pm.validate(g, a.solve(structuredClone(g))), `${a.meta.id} seed ${seed}`).toBeNull();
    }
  });
});
