import { describe, it, expect } from 'vitest';
import { encodeGraph, decodeGraph, encodePoints, decodePoints } from '../src/lib/url-state.js';

describe('shared links', () => {
  it('round-trip a graph, keeping labels, weights, direction and terminal marks', () => {
    const g = { nodes: [{ x: 10, y: 20, label: 'A' }, { x: 30, y: 40, label: 'B', terminal: true }], edges: [{ u: 0, v: 1, w: -3 }], directed: true, scale: 0.1 };
    expect(decodeGraph(encodeGraph(g))).toEqual(g);
  });
  it('round-trip points', () => {
    const pts = [{ x: 1, y: 2 }, { x: 300, y: 400 }];
    expect(decodePoints(encodePoints(pts))).toEqual(pts);
  });
});
