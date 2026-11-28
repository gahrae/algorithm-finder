import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync, mkdtempSync, mkdirSync, cpSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { addToIndex, installDraft, checkBundle, FORMAT } from '../scripts/algorithm-installer.mjs';
import { problemIds } from '../scripts/project.mjs';
import { loadDraft, prepareSandbox } from '../src/authoring/sandbox.js';
import { runChecks } from '../src/authoring/checks.js';
import { genericTemplate, syncMeta, slugify } from '../src/authoring/templates.js';
import * as tsp from '../src/problems/tsp/index.js';
import * as sp from '../src/problems/shortest-path/index.js';
import * as nn from '../src/problems/tsp/nearest-neighbour.js';
import * as dijkstra from '../src/problems/shortest-path/dijkstra.js';

const read = (p) => readFileSync(p, 'utf8');
const run = (pm) => (algo, input) => (pm.kind === 'graph' ? algo.solve(input, input.s, input.t) : algo.solve(input));

beforeAll(async () => {
  for (const id of problemIds(process.cwd())) await prepareSandbox(id);
});

describe('sandbox', () => {
  it('loads real algorithm source and gives the same answers', () => {
    const mod = loadDraft(read('src/problems/tsp/nearest-neighbour.js'), 'tsp');
    for (const p of tsp.presets) expect(mod.solve(p.input()).length).toBe(nn.solve(p.input()).length);
    const d = loadDraft(read('src/problems/shortest-path/dijkstra.js'), 'shortest-path');
    for (const p of sp.presets) {
      const g = p.input();
      expect(d.solve(g, g.s, g.t).distance).toBe(dijkstra.solve(g, g.s, g.t).distance);
    }
  });

  it('resolves imports of sibling algorithms', () => {
    expect(() => loadDraft(read('src/problems/tsp/two-opt.js'), 'tsp')).not.toThrow();
  });

  it('explains what is wrong', () => {
    expect(() => loadDraft('export const meta = {id: "x"};', 'tsp')).toThrow(/pseudocode/);
    expect(() => loadDraft("import { nope } from './missing.js';", 'tsp')).toThrow(/Can't import/);
    expect(() => loadDraft('export default 1', 'tsp')).toThrow(/export default/);
    expect(() => loadDraft('this is not code', 'tsp')).toThrow(/SyntaxError/);
  });
});

describe('templates', () => {
  it('problem templates and the generic one load; problem templates pass every check', async () => {
    const modules = import.meta.glob('/src/problems/*/index.js', { eager: true });
    for (const [path, pm] of Object.entries(modules)) {
      const id = path.split('/')[3];
      expect(() => loadDraft(genericTemplate(pm), id)).not.toThrow();
      if (!pm.codeTemplate) continue;
      const rows = runChecks(pm, loadDraft(pm.codeTemplate, id), run(pm));
      expect(rows.filter((r) => r.status === 'fail'), id).toEqual([]);
    }
  });

  it('syncMeta rewrites id and name, slugify makes ids', () => {
    const code = syncMeta(tsp.codeTemplate, { id: 'greedy-edge', name: "Greedy 'edge' matching" });
    const mod = loadDraft(code, 'tsp');
    expect(mod.meta.id).toBe('greedy-edge');
    expect(mod.meta.name).toBe("Greedy 'edge' matching");
    expect(slugify('Greedy Edge Matching (v2)')).toBe('greedy-edge-matching-v2');
  });
});

describe('installer', () => {
  it('adds an import and a list entry to the problem index', () => {
    expect(problemIds(process.cwd())).toEqual(expect.arrayContaining(['tsp', 'shortest-path']));
    const out = addToIndex(read('src/problems/shortest-path/index.js'), 'shortest-path', 'two-way');
    expect(out).toMatch(/import \* as twoWay from '\.\/two-way\.js';/);
    expect(out).toMatch(/export const algorithms = \[bfs, dijkstra, aStar, bellmanFord, dag, twoWay\]/);
    expect(() => addToIndex(out, 'shortest-path', 'two-way')).toThrow(/already/);
  });

  it('installs a new algorithm into a copy of the project, and refuses bad drafts', () => {
    const root = mkdtempSync(join(tmpdir(), 'af-'));
    try {
      for (const d of ['src/problems', 'src/content']) {
        mkdirSync(join(root, d), { recursive: true });
        cpSync(d, join(root, d), { recursive: true });
      }
      const content = JSON.parse(read('src/problems/tsp/nearest-neighbour.json'));
      const bundle = {
        format: FORMAT,
        problem: 'tsp',
        id: 'greedy-edge',
        mode: 'new',
        author: 'human',
        code: syncMeta(tsp.codeTemplate, { id: 'greedy-edge', name: 'Greedy edge' }),
        content: { ...content, id: 'greedy-edge', name: 'Greedy edge', primarySource: 'new-free', history: 'See [@new-free].' },
        newSources: { 'new-free': { title: 'A free page', authors: 'Someone', url: 'https://example.org', free: true } },
      };
      expect(checkBundle(root, bundle)).toEqual([]);
      const res = installDraft(root, bundle);
      expect(res.changed).toEqual(expect.arrayContaining(['src/problems/tsp/greedy-edge.js', 'src/problems/tsp/greedy-edge.json', 'src/problems/tsp/sources.json', 'src/problems/tsp/index.js']));
      expect(read(join(root, 'src/problems/tsp/index.js'))).toContain("from './greedy-edge.js'");
      expect(JSON.parse(read(join(root, 'src/problems/tsp/greedy-edge.json'))).draftedBy).toBe('person');
      expect(JSON.parse(read(join(root, 'src/problems/tsp/sources.json')))['new-free'].free).toBe(true);

      // Same id again is refused; replace mode works and leaves the registry alone.
      expect(checkBundle(root, bundle).join()).toMatch(/already exists/);
      const before = read(join(root, 'src/problems/tsp/index.js'));
      installDraft(root, { ...bundle, mode: 'replace', newSources: {} });
      expect(read(join(root, 'src/problems/tsp/index.js'))).toBe(before);

      // Bad drafts.
      expect(checkBundle(root, { ...bundle, id: 'Bad Id' }).join()).toMatch(/lowercase/);
      expect(checkBundle(root, { ...bundle, id: 'other', mode: 'new', content: { ...bundle.content, id: 'other' } }).join()).toMatch(/meta.id/);
      expect(checkBundle(root, { ...bundle, id: 'x2', code: syncMeta(bundle.code, { id: 'x2' }), content: { ...bundle.content, id: 'x2', primarySource: 'clrs' }, newSources: {} }).join()).toMatch(/free/);
      expect(checkBundle(root, { ...bundle, format: 'nope' }).join()).toMatch(/Not an algorithm draft/);
      expect(existsSync(join(root, 'src/problems/tsp/x2.js'))).toBe(false);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
