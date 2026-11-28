// Full write-ups for one problem, loaded when its page opens. Kept out of
// content/index.js so the list of every problem's files isn't in the main bundle.
import { sources } from './index.js';

const problemFiles = import.meta.glob('/src/problems/*/problem.json', { import: 'default' });
const sourceFiles = import.meta.glob('/src/problems/*/sources.json', { import: 'default' });
const algorithmFiles = import.meta.glob(['/src/problems/*/*.json', '!/src/problems/*/problem.json', '!/src/problems/*/sources.json'], { import: 'default' });

const inProblem = (id) => ([path]) => path.startsWith(`/src/problems/${id}/`);

/** Full page content for one problem, with its extra sources merged into `sources`. */
export async function loadProblemContent(id) {
  const load = problemFiles[`/src/problems/${id}/problem.json`];
  if (!load) return null;
  const extra = sourceFiles[`/src/problems/${id}/sources.json`];
  if (extra) Object.assign(sources, await extra());
  return load();
}

/** @returns {Promise<Record<string, object>>} algorithm id -> full content */
export async function loadAlgorithmContent(id) {
  const entries = Object.entries(algorithmFiles).filter(inProblem(id));
  const all = await Promise.all(entries.map(([, load]) => load()));
  return Object.fromEntries(all.map((a) => [a.id, a]));
}

