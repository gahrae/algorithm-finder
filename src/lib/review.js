// Review status, worked out at build time by vite.config.js from the
// manifest, the ledger and the files themselves. scripts/review.mjs uses the
// same rules (src/lib/review-core.js).
import statuses from 'virtual:review-status';

const byId = new Map(statuses.map((s) => [s.unit.id, s]));

export function statusOf(unitId) {
  return byId.get(unitId) ?? null;
}

export function allStatuses() {
  return [...statuses];
}

// Source text of algorithm files, for the "JavaScript source" panels. Loaded
// on demand, so code text is only downloaded for the problem being viewed.
const raw = import.meta.glob(['/src/algorithms/**/*.js', '/src/lib/heap.js'], { query: '?raw', import: 'default' });

/** @returns {Promise<string|undefined>} */
export async function loadSource(path) {
  const load = raw['/' + path];
  return load ? load() : undefined;
}

/** Load several files at once: { path: text }. */
export async function loadSources(paths) {
  const texts = await Promise.all(paths.map(loadSource));
  return Object.fromEntries(paths.map((p, i) => [p, texts[i]]));
}
