import { describe, it, expect } from 'vitest';
import { mulberry32 } from '../../src/lib/rng.js';
import { distanceMatrix, tourLength, isValidTour, primMST } from '../../src/problems/tsp/geometry.js';
import { algorithms as tspAlgorithms } from '../../src/problems/tsp/index.js';
import { algorithms as spAlgorithms } from '../../src/problems/shortest-path/index.js';

const algorithms = { tsp: tspAlgorithms, 'shortest-path': spAlgorithms };
import * as bruteForce from '../../src/problems/tsp/brute-force.js';
import * as heldKarp from '../../src/problems/tsp/held-karp.js';
import * as nn from '../../src/problems/tsp/nearest-neighbour.js';
import * as twoOpt from '../../src/problems/tsp/two-opt.js';
import * as mst from '../../src/problems/tsp/mst-double-tree.js';
import * as ni from '../../src/problems/tsp/nearest-insertion.js';

function randomPoints(n, seed) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => ({ x: Math.round(r() * 500), y: Math.round(r() * 500) }));
}

const close = (a, b) => Math.abs(a - b) < 1e-6;

describe('every TSP algorithm', () => {
  for (const algo of algorithms.tsp) {
    it(`${algo.meta.id} returns a valid tour whose reported length is correct`, () => {
      for (let seed = 1; seed <= 15; seed++) {
        const n = 3 + (seed % 7);
        const pts = randomPoints(n, seed);
        const res = algo.solve(pts);
        expect(res.error).toBeUndefined();
        expect(isValidTour(res.tour, n)).toBe(true);
        expect(close(res.length, tourLength(res.tour, distanceMatrix(pts)))).toBe(true);
        expect(res.trace.steps.length).toBeGreaterThan(0);
        for (const step of res.trace.steps) {
          expect(step.line).toBeGreaterThanOrEqual(1);
          expect(step.line).toBeLessThanOrEqual(algo.pseudocode.length);
        }
      }
    });

    it(`${algo.meta.id} handles 0, 1 and 2 points`, () => {
      for (const n of [0, 1, 2]) {
        const res = algo.solve(randomPoints(n, 99));
        expect(res.tour.length).toBe(n);
      }
    });
  }
});

describe('exact algorithms', () => {
  it('Held–Karp matches brute force', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const pts = randomPoints(3 + (seed % 6), seed * 7);
      expect(close(heldKarp.solve(pts).length, bruteForce.solve(pts).length)).toBe(true);
    }
  });

  it('refuse inputs above their limit', () => {
    expect(bruteForce.solve(randomPoints(11, 1)).error).toMatch(/limited/);
    expect(heldKarp.solve(randomPoints(17, 1)).error).toMatch(/limited/);
  });
});

describe('heuristics against the optimum', () => {
  it('MST double tree and nearest insertion stay within 2x optimal', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const pts = randomPoints(4 + (seed % 9), seed * 13);
      const opt = heldKarp.solve(pts).length;
      expect(mst.solve(pts).length).toBeLessThanOrEqual(2 * opt + 1e-6);
      expect(ni.solve(pts).length).toBeLessThanOrEqual(2 * opt + 1e-6);
    }
  });

  it('2-opt never makes the nearest-neighbour tour longer', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const pts = randomPoints(30, seed);
      expect(twoOpt.solve(pts).length).toBeLessThanOrEqual(nn.solve(pts).length + 1e-6);
    }
  });

  it('the MST weight is a lower bound on every tour', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const pts = randomPoints(8, seed);
      const w = primMST(distanceMatrix(pts)).weight;
      expect(w).toBeLessThanOrEqual(heldKarp.solve(pts).length + 1e-6);
    }
  });

  it('a 2-opt tour has no crossing edges', () => {
    const pts = randomPoints(40, 5);
    const { tour } = twoOpt.solve(pts);
    const seg = (i) => [pts[tour[i]], pts[tour[(i + 1) % tour.length]]];
    for (let i = 0; i < tour.length; i++) {
      for (let j = i + 2; j < tour.length; j++) {
        if (i === 0 && j === tour.length - 1) continue;
        expect(crosses(...seg(i), ...seg(j))).toBe(false);
      }
    }
  });
});

function crosses(a, b, c, d) {
  const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}
