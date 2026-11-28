import { describe, it, expect } from 'vitest';
import { readFileSync, mkdtempSync, mkdirSync, cpSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { addToIndex, installDraft, checkBundle, registryProblems, FORMAT } from '../scripts/algorithm-installer.mjs';
import { loadDraft } from '../src/authoring/sandbox.js';
import { runChecks } from '../src/authoring/checks.js';
import { codeTemplates, syncMeta, slugify } from '../src/authoring/templates.js';
import * as nn from '../src/algorithms/tsp/nearest-neighbour.js';
import * as dijkstra from '../src/algorithms/shortest-path/dijkstra.js';
import { tspPresets, graphPresets } from '../src/playground/presets.js';

const read = (p) => readFileSync(p, 'utf8');

describe('sandbox', () => {
  it('loads real algorithm source and gives the same answers', () => {
    const mod = loadDraft(read('src/algorithms/tsp/nearest-neighbour.js'), 'tsp');
    for (const p of tspPresets) expect(mod.solve(p.points()).length).toBe(nn.solve(p.points()).length);
    const d = loadDraft(read('src/algorithms/shortest-path/dijkstra.js'), 'shortest-path');
    for (const p of graphPresets) {
      const g = p.graph();
      expect(d.solve(g, g.s, g.t).distance).toBe(dijkstra.solve(g, g.s, g.t).distance);
    }
  });

  it('resolves imports of sibling algorithms', () => {
    expect(() => loadDraft(read('src/algorithms/tsp/two-opt.js'), 'tsp')).not.toThrow();
  });

  it('explains what is wrong', () => {
    expect(() => loadDraft('export const meta = {id: "x"};', 'tsp')).toThrow(/pseudocode/);
    expect(() => loadDraft("import { nope } from './missing.js';", 'tsp')).toThrow(/Can't import/);
    expect(() => loadDraft('export default 1', 'tsp')).toThrow(/export default/);
    expect(() => loadDraft('this is not code', 'tsp')).toThrow(/SyntaxError/);
  });
});

describe('templates', () => {
  it('both templates load and pass every check that is not about quality', () => {
    for (const problem of ['tsp', 'shortest-path']) {
      const mod = loadDraft(codeTemplates[problem], problem);
      const rows = runChecks(problem, mod);
      expect(rows.filter((r) => r.status === 'fail')).toEqual([]);
    }
  });

  it('syncMeta rewrites id and name, slugify makes ids', () => {
    const code = syncMeta(codeTemplates.tsp, { id: 'greedy-edge', name: "Greedy 'edge' matching" });
    const mod = loadDraft(code, 'tsp');
    expect(mod.meta.id).toBe('greedy-edge');
    expect(mod.meta.name).toBe("Greedy 'edge' matching");
    expect(slugify('Greedy Edge Matching (v2)')).toBe('greedy-edge-matching-v2');
  });
});

describe('installer', () => {
  it('adds an import and a list entry to the problem index', () => {
    expect(registryProblems(read('src/algorithms/registry.js'))).toEqual(['tsp', 'shortest-path']);
    const out = addToIndex(read('src/algorithms/shortest-path/index.js'), 'shortest-path', 'two-way');
    expect(out).toMatch(/import \* as twoWay from '\.\/two-way\.js';/);
    expect(out).toMatch(/export const algorithms = \[bfs, dijkstra, aStar, bellmanFord, dag, twoWay\]/);
    expect(() => addToIndex(out, 'shortest-path', 'two-way')).toThrow(/already/);
  });

  it('installs a new algorithm into a copy of the project, and refuses bad drafts', () => {
    const root = mkdtempSync(join(tmpdir(), 'af-'));
    try {
      for (const d of ['src/algorithms', 'src/content']) {
        mkdirSync(join(root, d), { recursive: true });
        cpSync(d, join(root, d), { recursive: true });
      }
      const content = JSON.parse(read('src/content/algorithms/tsp/nearest-neighbour.json'));
      const bundle = {
        format: FORMAT,
        problem: 'tsp',
        id: 'greedy-edge',
        mode: 'new',
        author: 'human',
        code: syncMeta(codeTemplates.tsp, { id: 'greedy-edge', name: 'Greedy edge' }),
        content: { ...content, id: 'greedy-edge', name: 'Greedy edge', primarySource: 'new-free', history: 'See [@new-free].' },
        newSources: { 'new-free': { title: 'A free page', authors: 'Someone', url: 'https://example.org', free: true } },
      };
      expect(checkBundle(root, bundle)).toEqual([]);
      const res = installDraft(root, bundle);
      expect(res.changed).toEqual(expect.arrayContaining(['src/algorithms/tsp/greedy-edge.js', 'src/content/algorithms/tsp/greedy-edge.json', 'src/content/sources.json', 'src/algorithms/tsp/index.js', 'src/content/manifest.json']));
      expect(read(join(root, 'src/algorithms/tsp/index.js'))).toContain("from './greedy-edge.js'");
      const manifest = JSON.parse(read(join(root, 'src/content/manifest.json')));
      expect(manifest.units.find((u) => u.id === 'algorithm/tsp/greedy-edge').author).toBe('human');
      expect(JSON.parse(read(join(root, 'src/content/sources.json')))['new-free'].free).toBe(true);

      // Same id again is refused; replace mode works and leaves the registry alone.
      expect(checkBundle(root, bundle).join()).toMatch(/already exists/);
      const before = read(join(root, 'src/algorithms/tsp/index.js'));
      installDraft(root, { ...bundle, mode: 'replace', newSources: {} });
      expect(read(join(root, 'src/algorithms/tsp/index.js'))).toBe(before);

      // Bad drafts.
      expect(checkBundle(root, { ...bundle, id: 'Bad Id' }).join()).toMatch(/lowercase/);
      expect(checkBundle(root, { ...bundle, id: 'other', mode: 'new', content: { ...bundle.content, id: 'other' } }).join()).toMatch(/meta.id/);
      expect(checkBundle(root, { ...bundle, id: 'x2', code: syncMeta(bundle.code, { id: 'x2' }), content: { ...bundle.content, id: 'x2', primarySource: 'clrs' }, newSources: {} }).join()).toMatch(/free/);
      expect(checkBundle(root, { ...bundle, format: 'nope' }).join()).toMatch(/Not an algorithm draft/);
      expect(existsSync(join(root, 'src/algorithms/tsp/x2.js'))).toBe(false);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
