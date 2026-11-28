// Content loading. Problem summaries, sources and the catalogue are small and
// needed everywhere, so they are bundled. Each problem's full algorithm
// write-ups load only when that problem is opened.
import sources from './sources.json';
import catalogue from './catalogue.json';
import algorithmIndex from 'virtual:algorithm-index';

const problemFiles = import.meta.glob('./problems/*.json', { eager: true, import: 'default' });
const algorithmFiles = import.meta.glob('./algorithms/*/*.json', { import: 'default' });

export const problems = Object.fromEntries(Object.values(problemFiles).map((p) => [p.id, p]));

/** Names and summaries of every algorithm, for search and counts: [{ problem, id, name, summary }] */
export { algorithmIndex };

export { sources, catalogue };

/** @returns {Promise<Record<string, object>>} algorithm id -> full content */
export async function loadAlgorithmContent(problemId) {
  const prefix = `./algorithms/${problemId}/`;
  const entries = Object.entries(algorithmFiles).filter(([path]) => path.startsWith(prefix));
  const all = await Promise.all(entries.map(([, load]) => load()));
  return Object.fromEntries(all.map((a) => [a.id, a]));
}

export function familyOf(problem) {
  return catalogue.families.find((f) => f.id === problem.family);
}

/** Look up a link target: a built problem id, a Skiena catalogue id, or an algorithm id. */
export function resolveTarget(id) {
  if (problems[id]) return { kind: 'problem', id, name: problems[id].name, href: `/problem/${id}/` };
  for (const f of catalogue.families) {
    const p = f.problems.find((q) => q.id === id);
    if (p) {
      if (p.built) return { kind: 'problem', id: p.built, name: problems[p.built].name, href: `/problem/${p.built}/` };
      return { kind: 'catalogue', id, name: p.name, href: p.url, external: true };
    }
  }
  const algo = algorithmIndex.find((a) => a.id === id);
  if (algo) return { kind: 'algorithm', id, name: algo.name, href: `/problem/${algo.problem}/${id}/` };
  return { kind: 'unknown', id, name: id.replace(/[-_]/g, ' ') };
}
