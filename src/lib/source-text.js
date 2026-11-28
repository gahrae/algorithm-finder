// Source text of algorithm files, for the "JavaScript source" panels. Loaded
// on demand, so code text is only downloaded for the problem being viewed.
const raw = import.meta.glob(['/src/problems/*/*.js', '/src/lib/*.js'], { query: '?raw', import: 'default' });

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
