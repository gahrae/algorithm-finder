// Discovers problems, algorithms and review units from the folder layout, so
// adding a problem never means editing a shared list. Used by the review CLI,
// the installer, the Vite build and the tests.
//
// src/problems/<problem>/
//   problem.json        page content (required)
//   index.js            algorithms list, input kind, presets, extras (required)
//   presets.js          example inputs
//   sources.json        sources only this problem cites (optional)
//   <algo>.json + <algo>.js   one pair per algorithm (or per Everyday JavaScript
//                             entry: a built-in, marked "everyday": true)
//   other *.js          shared helpers for this problem

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const SPECIAL_JSON = new Set(['problem.json', 'sources.json']);

export function problemIds(root) {
  const dir = join(root, 'src/problems');
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(dir, d.name, 'problem.json')))
    .map((d) => d.name)
    .sort();
}

export function problemFiles(root, id) {
  const rel = `src/problems/${id}`;
  const names = readdirSync(join(root, rel)).sort();
  const algorithms = names.filter((n) => n.endsWith('.json') && !SPECIAL_JSON.has(n)).map((n) => n.slice(0, -5));
  const algoJs = new Set(algorithms.map((a) => `${a}.js`));
  return {
    dir: rel,
    problem: `${rel}/problem.json`,
    sources: names.includes('sources.json') ? `${rel}/sources.json` : null,
    presets: names.includes('presets.js') ? `${rel}/presets.js` : null,
    index: `${rel}/index.js`,
    algorithms,
    shared: names.filter((n) => n.endsWith('.js') && n !== 'index.js' && n !== 'presets.js' && !algoJs.has(n)).map((n) => `${rel}/${n}`),
  };
}

const readJson = (root, p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

/** Like readJson, but a file that is missing or mid-edit is skipped with a warning instead of breaking everything. */
function tryJson(root, p) {
  try {
    return readJson(root, p);
  } catch (e) {
    console.warn(`[algorithm-finder] skipping ${p}: ${e.message}`);
    return null;
  }
}
const authorOf = (json) => (json?.draftedBy === 'person' ? 'human' : 'ai');

/** Every review unit, in a stable order. */
export function discoverUnits(root) {
  const units = [
    { id: 'sources', title: 'Shared bibliography', author: 'ai', files: ['src/content/sources.json'] },
    { id: 'catalogue', title: 'Skiena catalogue index', author: 'ai', files: ['src/content/catalogue.json'] },
    { id: 'code/lib', title: 'Shared algorithm helpers', author: 'ai', files: ['src/lib/trace.js', 'src/lib/heap.js', 'src/lib/rng.js'] },
  ];
  for (const id of problemIds(root)) {
    const f = problemFiles(root, id);
    const pj = tryJson(root, f.problem) ?? { name: id };
    units.push({ id: `problem/${id}`, title: `Problem page: ${pj.name}`, author: authorOf(pj), problem: id, files: [f.problem, f.sources, f.presets].filter(Boolean) });
    units.push({ id: `code/${id}/shared`, title: `Shared code: ${pj.name}`, author: 'ai', problem: id, files: [f.index, ...f.shared] });
    for (const a of f.algorithms) {
      const aj = tryJson(root, `${f.dir}/${a}.json`) ?? {};
      units.push({ id: `algorithm/${id}/${a}`, title: `${aj.everyday ? 'Everyday JavaScript' : 'Algorithm'}: ${aj.name ?? a}`, author: authorOf(aj), problem: id, algorithm: a, files: [`${f.dir}/${a}.json`, `${f.dir}/${a}.js`] });
    }
  }
  return units;
}

/** The small index every page needs (home, catalogue, links): no search text. */
export function problemIndex(root) {
  return problemIds(root)
    .map((id) => {
      const p = tryJson(root, `src/problems/${id}/problem.json`);
      if (!p?.name) return null;
      return { id, name: p.name, family: p.family, catalogueId: p.catalogueId, summary: p.summary ?? '', algorithmCount: problemFiles(root, id).algorithms.filter((a) => !tryJson(root, `src/problems/${id}/${a}.json`)?.everyday).length };
    })
    .filter(Boolean);
}

/** Everything search needs, loaded only by pages that search or resolve links. */
export function searchIndex(root) {
  const problems = problemIds(root)
    .map((id) => {
      const p = tryJson(root, `src/problems/${id}/problem.json`);
      if (!p?.name) return null;
      return { id, name: p.name, short: p.short, summary: p.summary ?? '', aka: p.aka ?? [], phrasings: p.phrasings ?? [], cues: p.cues ?? [], statement: p.statement ?? { input: '', output: '' } };
    })
    .filter(Boolean);
  return { problems, algorithms: algorithmIndex(root) };
}

export function algorithmIndex(root) {
  const out = [];
  for (const id of problemIds(root)) {
    const f = problemFiles(root, id);
    for (const a of f.algorithms) {
      const j = tryJson(root, `${f.dir}/${a}.json`);
      if (!j?.name) continue;
      out.push({ problem: id, id: j.id ?? a, name: j.name, summary: j.summary ?? '', chooseWhen: j.chooseWhen ?? '', ...(j.everyday ? { everyday: true } : {}) });
    }
  }
  return out;
}
