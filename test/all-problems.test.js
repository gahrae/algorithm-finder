// Runs for every problem in src/problems automatically. A new problem only
// needs its own folder for these checks to cover it.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { problemIds, problemFiles } from '../scripts/project.mjs';
import { withLicence, helperFiles } from '../src/lib/licence.js';
import { traceProblem } from '../src/authoring/checks.js';

const modules = import.meta.glob('/src/problems/*/index.js', { eager: true });
const root = process.cwd();
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const sharedSources = json('src/content/sources.json');
const catalogue = json('src/content/catalogue.json');
const catalogueIds = catalogue.families.flatMap((f) => f.problems.map((p) => p.id));
const KINDS = readdirSync('src/playground/kinds').map((f) => f.replace(/\.js$/, '')).filter((k) => !['index', 'common'].includes(k));

// How the playground calls solve() for each kind.
const call = (pm, algo, input) => (pm.run ? pm.run(algo, input) : pm.kind === 'graph' ? algo.solve(input, input.s, input.t) : algo.solve(input));

// PROBLEMS=a,b npx vitest run test/all-problems.test.js   checks only those problems
const only = process.env.PROBLEMS?.split(',').map((s) => s.trim()).filter(Boolean);

for (const id of problemIds(root).filter((p) => !only || only.includes(p))) {
  const pm = modules[`/src/problems/${id}/index.js`];
  const files = problemFiles(root, id);
  const problem = json(files.problem);
  const sources = { ...sharedSources, ...(files.sources ? json(files.sources) : {}) };

  describe(`problem: ${id}`, () => {
    it('has a valid module: algorithms, kind, presets', () => {
      expect(pm, 'index.js must exist').toBeTruthy();
      expect(Array.isArray(pm.algorithms) && pm.algorithms.length).toBeTruthy();
      expect(KINDS).toContain(pm.kind);
      expect(pm.presets?.length, 'at least one preset').toBeGreaterThan(0);
      const ids = pm.algorithms.map((a) => a.meta.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const d of pm.defaults ?? []) expect(ids).toContain(d);
      for (const a of pm.algorithms) {
        expect(files.algorithms, `${a.meta.id}.json content file`).toContain(a.meta.id);
        expect(Array.isArray(a.pseudocode) && a.pseudocode.length).toBeTruthy();
      }
      for (const a of files.algorithms) expect(ids, `${a}.json has no algorithm in index.js`).toContain(a);
    });

    it('every algorithm runs on every example input with a valid trace and answer', () => {
      const cases = [...(pm.edgeCases?.() ?? []), ...pm.presets.map((p) => ({ name: p.id, input: p.input() }))];
      for (const algo of pm.algorithms) {
        for (const c of cases) {
          const label = `${algo.meta.id} on ${c.name}`;
          const res = call(pm, algo, structuredClone(c.input));
          expect(res, label).toBeTruthy();
          if (res.error) continue;
          expect(traceProblem(res, algo), label).toBeNull();
          expect(pm.validate?.(c.input, res) ?? null, label).toBeNull();
        }
      }
    });

    it('page content is complete and its references resolve', () => {
      for (const k of ['name', 'summary', 'statement', 'primarySource', 'intro', 'cues', 'phrasings', 'aka', 'recommendations', 'guide', 'related', 'libraries', 'learnMore']) expect(problem[k], `problem.json ${k}`).toBeTruthy();
      expect(problem.id).toBe(id);
      if (problem.catalogueId) expect(catalogueIds).toContain(problem.catalogueId);
      expect(catalogue.families.map((f) => f.id)).toContain(problem.family);
      const presetIds = pm.presets.map((p) => p.id);
      const algoIds = pm.algorithms.map((a) => a.meta.id);
      const texts = [JSON.stringify(problem)];
      for (const a of files.algorithms) {
        const c = json(`${files.dir}/${a}.json`);
        texts.push(JSON.stringify(c));
        expect(c.id).toBe(a);
        expect(c.problem).toBe(id);
        expect(sources[c.primarySource]?.free, `${a}: primary source must be free`).toBe(true);
        // Everyday JavaScript entries (a built-in the page recommends) carry a
        // short write-up: what it is, which built-in, and notes. No claims.
        const mod = pm.algorithms.find((m) => m.meta.id === a);
        expect(!!mod?.meta.everyday, `${a}: meta.everyday must match the .json`).toBe(!!c.everyday);
        const required = c.everyday ? ['summary', 'builtin', 'notes'] : ['summary', 'intuition', 'complexity', 'guarantee', 'ease', 'chooseWhen', 'worksWell', 'fallsShort', 'correctness', 'history'];
        for (const k of required) expect(c[k], `${a}.json ${k}`).toBeTruthy();
        for (const cl of [...(c.worksWell ?? []), ...(c.fallsShort ?? [])]) {
          if (cl.preset) expect(presetIds, `${a}: preset ${cl.preset}`).toContain(cl.preset);
          for (const x of cl.compare ?? []) expect(algoIds, `${a}: compare ${x}`).toContain(x);
        }
      }
      expect(sources[problem.primarySource]?.free, 'problem primary source must be free').toBe(true);
      const everydayIds = files.algorithms.filter((a) => json(`${files.dir}/${a}.json`).everyday);
      for (const r of problem.recommendations) if (r.use) expect(algoIds).toContain(r.use);
      for (const r of problem.recommendations) if (r.try) expect(everydayIds, `recommendation "try": ${r.try} must be an Everyday JavaScript entry`).toContain(r.try);
      for (const r of problem.recommendations) if (r.use) expect(everydayIds, `recommendation "use": ${r.use} is an Everyday JavaScript entry; link it with "try"`).not.toContain(r.use);
      for (const r of problem.guide.rules) if (r.use) expect(algoIds).toContain(r.use);
      for (const l of [...problem.learnMore, ...problem.libraries.map((x) => ({ source: x.source }))]) expect(sources[l.source], `source ${l.source}`).toBeTruthy();
      for (const t of texts) {
        for (const [, sid] of t.matchAll(/\[@([a-z0-9-]+)/g)) expect(Object.keys(sources), `citation ${sid}`).toContain(sid);
        for (const [, pid, , algos] of t.matchAll(/\[#([a-z0-9-]+)\|([^\]|]+)(?:\|([a-z0-9,-]+))?\]/g)) {
          expect(presetIds).toContain(pid);
          for (const x of algos?.split(',') ?? []) expect(algoIds).toContain(x);
        }
      }
    });

    it('algorithm files carry the MIT header', () => {
      for (const a of files.algorithms) expect(readFileSync(`${files.dir}/${a}.js`, 'utf8')).toMatch(/SPDX-License-Identifier: MIT/);
    });
  });
}

describe('sources', () => {
  it('a source id defined by two problems means the same source', () => {
    const seen = {};
    for (const id of problemIds(root)) {
      const f = `src/problems/${id}/sources.json`;
      if (!existsSync(f)) continue;
      for (const [k, s] of Object.entries(json(f))) {
        if (seen[k]) expect(s.url ?? s.title, `${k} differs between ${seen[k].by} and ${id}`).toBe(seen[k].url ?? seen[k].title);
        else seen[k] = { ...s, by: id };
      }
    }
  });

  it('problem sources do not redefine shared ones', () => {
    for (const id of problemIds(root)) {
      const f = `src/problems/${id}/sources.json`;
      if (!existsSync(f)) continue;
      for (const k of Object.keys(json(f))) expect(sharedSources[k], `${id} redefines ${k}`).toBeUndefined();
    }
  });
});

describe('copying code', () => {
  it('adds the full MIT text and flattens imports', () => {
    const code = readFileSync('src/problems/shortest-path/dijkstra.js', 'utf8');
    const out = withLicence(code);
    expect(out.startsWith('/*\n * MIT License')).toBe(true);
    expect(out).toContain('Permission is hereby granted');
    expect(out).toContain("from './heap.js'");
    expect(out).toContain("from './trace.js'");
    expect(out).not.toMatch(/from '\.\.\//);
  });

  it('finds helper files', () => {
    const code = readFileSync('src/problems/tsp/two-opt.js', 'utf8');
    expect(helperFiles(code, 'src/problems/tsp/two-opt.js').map((f) => f.path)).toEqual(['src/problems/tsp/geometry.js', 'src/problems/tsp/nearest-neighbour.js', 'src/lib/trace.js']);
  });
});
