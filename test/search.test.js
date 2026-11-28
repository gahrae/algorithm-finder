// Everyday descriptions should land on the right problem first.
import { describe, it, expect } from 'vitest';
import { search } from '../src/lib/search.js';
import { searchIndex } from '../scripts/project.mjs';

const data = searchIndex(process.cwd());
const top = (q) => search(data, q, 1)[0]?.id;

describe('search by description', () => {
  it.each([
    ['shortest route visiting every customer', 'tsp'],
    ['pack boxes into containers', 'bin-packing'],
    ['schedule meetings without overlap', 'job-scheduling'],
    ['find duplicates in a list', 'sorting'],
    ['is this number prime', 'primality-and-factoring'],
    ['compress a file', 'text-compression'],
    ['colour a map with few colours', 'vertex-coloring'],
    ['solve a system of equations', 'linear-equations'],
    ['spell checker suggestions', 'approximate-string-matching'],
    ['outline around a set of points', 'convex-hull'],
    ['maximum flow', 'network-flow'],
    ['build order dependencies', 'topological-sort'],
    ['shuffle', 'permutations'],
    ['fewest hops', 'shortest-path'],
  ])('"%s" → %s', (q, id) => expect(top(q)).toBe(id));
});
