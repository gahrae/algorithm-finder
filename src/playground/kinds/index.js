// Loads the input kind a problem uses (its index.js `kind`), on demand.
const kinds = import.meta.glob(['./*.js', '!./index.js', '!./common.js']);

export const kindNames = Object.keys(kinds).map((p) => p.slice(2, -3));

/** The playground adapter for a problem module. */
export async function adapterFor(pm) {
  const load = kinds[`./${pm.kind}.js`];
  if (!load) throw new Error(`Unknown input kind "${pm.kind}". Known kinds: ${kindNames.join(', ')}.`);
  return (await load()).makeAdapter(pm);
}
