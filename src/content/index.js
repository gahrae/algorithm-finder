// Content loading. A small index of every problem (for search, the home page
// and the catalogue) is built at compile time. A problem's full write-ups and
// any sources only it cites load when that problem is opened.
import sources from './sources.json';
import catalogue from './catalogue.json';
import problemIndex from 'virtual:problem-index';

/** problems[id]: name, summary, family, catalogueId, algorithmCount (search text loads separately) */
export const problems = Object.fromEntries(problemIndex.map((p) => [p.id, p]));

let searchData = null;
/** Search text for every problem and algorithm: { problems: [...], algorithms: [...] }. Loaded on demand. */
export async function loadSearchIndex() {
  searchData ??= (await import('virtual:search-index')).default;
  return searchData;
}

// Mark which catalogue entries are built, from each problem's catalogueId.
for (const f of catalogue.families) {
  for (const q of f.problems) {
    const built = problemIndex.find((p) => p.catalogueId === q.id);
    if (built) q.built = built.id;
  }
}

/** Every source cited anywhere loaded so far. Problem-specific sources are added on load. */
export { sources, catalogue };

export function familyOf(problem) {
  return catalogue.families.find((f) => f.id === problem.family);
}

/**
 * Look up a link target: a built problem id, a Skiena catalogue id, or an
 * algorithm id. Pass the current problem's id and algorithm write-ups so its
 * own algorithms resolve without loading the search index.
 */
export function resolveTarget(id, here = null) {
  if (problems[id]) return { kind: 'problem', id, name: problems[id].name, href: `/problem/${id}/` };
  for (const f of catalogue.families) {
    const p = f.problems.find((q) => q.id === id);
    if (p) {
      if (p.built) return { kind: 'problem', id: p.built, name: problems[p.built].name, href: `/problem/${p.built}/` };
      return { kind: 'catalogue', id, name: p.name, href: p.url, external: true };
    }
  }
  if (here?.content?.[id]) return { kind: 'algorithm', id, name: here.content[id].name, href: `/problem/${here.problem}/${id}/` };
  const algo = searchData?.algorithms.find((a) => a.id === id);
  if (algo) return { kind: 'algorithm', id, name: algo.name, href: `/problem/${algo.problem}/${id}/` };
  return { kind: 'unknown', id, name: id.replace(/[-_]/g, ' ') };
}
