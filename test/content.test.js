// Content integrity: references from content files point at real things.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { algorithms as tspAlgorithms } from '../src/algorithms/tsp/index.js';
import { algorithms as spAlgorithms } from '../src/algorithms/shortest-path/index.js';

const algorithms = { tsp: tspAlgorithms, 'shortest-path': spAlgorithms };
import { presetsFor } from '../src/playground/presets.js';

const sources = JSON.parse(readFileSync('src/content/sources.json', 'utf8'));
const load = (p) => JSON.parse(readFileSync(p, 'utf8'));

describe('content files', () => {
  for (const problem of Object.keys(algorithms)) {
    const algoIds = algorithms[problem].map((m) => m.meta.id);
    const presetIds = presetsFor[problem].map((p) => p.id);
    const files = readdirSync(`src/content/algorithms/${problem}`).map((f) => `src/content/algorithms/${problem}/${f}`);
    const texts = [readFileSync(`src/content/problems/${problem}.json`, 'utf8'), ...files.map((f) => readFileSync(f, 'utf8'))];

    it(`${problem}: claims name real presets and real algorithms to compare with`, () => {
      for (const f of files) {
        const a = load(f);
        for (const c of [...a.worksWell, ...a.fallsShort]) {
          if (c.preset) expect(presetIds, `${f}: ${c.preset}`).toContain(c.preset);
          for (const id of c.compare ?? []) expect(algoIds, `${f}: ${id}`).toContain(id);
        }
      }
    });

    it(`${problem}: inline preset links and citations resolve`, () => {
      for (const t of texts) {
        for (const [, id, , algos] of t.matchAll(/\[#([a-z0-9-]+)\|([^\]|]+)(?:\|([a-z0-9,-]+))?\]/g)) {
          expect(presetIds).toContain(id);
          for (const a of algos?.split(',') ?? []) expect(algoIds).toContain(a);
        }
        for (const [, id] of t.matchAll(/\[@([a-z0-9-]+)/g)) expect(Object.keys(sources)).toContain(id);
      }
    });

    it(`${problem}: every primary source is free`, () => {
      for (const t of texts) expect(sources[JSON.parse(t).primarySource]?.free).toBe(true);
    });
  }
});

import { withLicence, helperFiles } from '../src/lib/licence.js';
import { readFileSync as read2 } from 'node:fs';

describe('copying code', () => {
  it('adds the full MIT text and flattens imports', () => {
    const code = read2('src/algorithms/shortest-path/dijkstra.js', 'utf8');
    const out = withLicence(code);
    expect(out.startsWith('/*\n * MIT License')).toBe(true);
    expect(out).toContain('Permission is hereby granted');
    expect(out).toContain("from './heap.js'");
    expect(out).toContain("from './trace.js'");
    expect(out).not.toMatch(/from '\.\.\//);
  });

  it('finds helper files', () => {
    const code = read2('src/algorithms/tsp/two-opt.js', 'utf8');
    expect(helperFiles(code, 'src/algorithms/tsp/two-opt.js').map((f) => f.path)).toEqual(['src/algorithms/tsp/geometry.js', 'src/algorithms/tsp/nearest-neighbour.js', 'src/algorithms/trace.js']);
  });
});
