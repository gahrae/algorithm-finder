// Finds every problem's code module (src/problems/<id>/index.js) by itself
// and loads each one only when that problem is opened.

const modules = import.meta.glob('/src/problems/*/index.js');
const byId = Object.fromEntries(Object.entries(modules).map(([path, load]) => [path.split('/')[3], load]));

export const problemIds = Object.keys(byId).sort();

/** The problem's code module: { algorithms, presets, kind, options, ... } or null. */
export async function loadProblemModule(id) {
  const load = byId[id];
  return load ? load() : null;
}

/** @returns {Promise<object[] | null>} the problem's algorithm modules, in display order */
export async function loadAlgorithms(id) {
  return (await loadProblemModule(id))?.algorithms ?? null;
}
