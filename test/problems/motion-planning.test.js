// Every number quoted in the Motion Planning page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/motion-planning/index.js';
import { segmentFree, strictlyInside } from '../../src/problems/motion-planning/world.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const len = (algo, preset) => run(algo, preset).summary['Path length'];
const above = (algo, preset) => Math.round(((run(algo, preset).length / run('visibility-graph', preset).length - 1) * 1000)) / 10;

describe('Motion Planning claims', () => {
  it('two boxes: visibility 578.1, grid 659.4, roadmap 632.6; 45 pair tests for 10 nodes', () => {
    expect(len('visibility-graph', 'two-boxes')).toBe(578.1);
    expect(len('grid-astar', 'two-boxes')).toBe(659.4);
    expect(len('prm', 'two-boxes')).toBe(632.6);
    expect(run('visibility-graph', 'two-boxes').summary).toMatchObject({ 'Roadmap nodes': 10, 'Collision checks': 45 });
  });
  it('two boxes: the grid expands 139 of 464 free cells', () => {
    expect(run('grid-astar', 'two-boxes').summary).toMatchObject({ 'Roadmap nodes': 464, 'Nodes expanded': 139 });
  });
  it('narrow gap: visibility goes straight (440), grid finds nothing, roadmap 46.7% longer round the end', () => {
    expect(len('visibility-graph', 'narrow-gap')).toBe(440);
    expect(run('visibility-graph', 'narrow-gap').path.length).toBe(2);
    expect(run('grid-astar', 'narrow-gap').found).toBe(false);
    expect(above('prm', 'narrow-gap')).toBe(46.7);
    // It does not use the middle gap: it never crosses x = 300 between y = 194 and 206.
    const path = run('prm', 'narrow-gap').path;
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]];
      if ((a.x - 300) * (b.x - 300) < 0) {
        const y = a.y + ((300 - a.x) / (b.x - a.x)) * (b.y - a.y);
        expect(y < 194 || y > 206).toBe(true);
      }
    }
  });
  it('enclosed goal: nobody finds a path; the grid expands 528 cells first', () => {
    for (const a of pm.algorithms) expect(run(a.meta.id, 'enclosed-goal').found).toBe(false);
    expect(run('grid-astar', 'enclosed-goal').summary['Nodes expanded']).toBe(528);
  });
  it('scattered: 34 nodes and 561 pair tests; the roadmap still finds a path', () => {
    expect(run('visibility-graph', 'scattered').summary).toMatchObject({ 'Roadmap nodes': 34, 'Collision checks': 561 });
    expect(run('prm', 'scattered').found).toBe(true);
  });
  it('open field: grid 11.1% longer than straight, roadmap 0.8%', () => {
    expect(run('visibility-graph', 'open-field').path.length).toBe(2);
    expect(above('grid-astar', 'open-field')).toBe(11.1);
    expect(above('prm', 'open-field')).toBe(0.8);
  });
  it('u-trap: shortest 526.3 round three corners; grid 22.9% and roadmap 24.8% longer; grid leaves by the open side', () => {
    const v = run('visibility-graph', 'u-trap');
    expect(len('visibility-graph', 'u-trap')).toBe(526.3);
    expect(v.path.length).toBe(5);
    expect(above('grid-astar', 'u-trap')).toBe(22.9);
    expect(above('prm', 'u-trap')).toBe(24.8);
    expect(Math.min(...run('grid-astar', 'u-trap').path.map((p) => p.x))).toBeLessThan(140);
  });
  it('the visibility graph is never beaten, and agrees on whether a path exists', () => {
    for (const p of pm.presets) {
      const best = run('visibility-graph', p.id);
      for (const a of ['grid-astar', 'prm']) {
        const r = run(a, p.id);
        if (r.found) expect(best.found && r.length >= best.length - 1e-9).toBe(true);
      }
    }
  });
});

describe('collision test', () => {
  const sq = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];
  it('allows grazing corners and edges, refuses crossing and seams', () => {
    expect(segmentFree({ x: -5, y: -5 }, { x: 0, y: 0 }, [sq])).toBe(true);
    expect(segmentFree({ x: -5, y: 0 }, { x: 15, y: 0 }, [sq])).toBe(true);
    expect(segmentFree({ x: -5, y: 5 }, { x: 15, y: 5 }, [sq])).toBe(false);
    expect(segmentFree({ x: 0, y: 0 }, { x: 10, y: 10 }, [sq])).toBe(false);
    const right = sq.map((p) => ({ x: p.x + 10, y: p.y }));
    expect(segmentFree({ x: 10, y: -5 }, { x: 10, y: 15 }, [sq, right])).toBe(false);
    expect(strictlyInside({ x: 10, y: 5 }, sq)).toBe(false);
  });
});
