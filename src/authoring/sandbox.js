// Turns the code typed on the authoring page into a working module, so it
// can be checked and previewed before it is saved. Imports are resolved
// against the real helper modules (geometry.js, graph.js, trace.js, ...).
//
// This runs the author's own code in their own browser tab. A draft with an
// endless loop will freeze the tab; drafts autosave, so reloading is safe.

const loaders = import.meta.glob(['/src/problems/*/*.js', '/src/lib/heap.js', '/src/lib/rng.js', '/src/lib/trace.js']);
const modules = {};

/** Load the modules a draft for this problem may import. Call before loadDraft(). */
export async function prepareSandbox(problem) {
  const wanted = Object.keys(loaders).filter((p) => p.startsWith(`/src/problems/${problem}/`) || p.startsWith('/src/lib/'));
  await Promise.all(wanted.map(async (p) => (modules[p] ??= await loaders[p]())));
}

export function availableImports(problem) {
  const base = `/src/problems/${problem}/`;
  return Object.keys(modules)
    .filter((p) => (p.startsWith(base) || p.startsWith('/src/lib/')) && !/\/(index|presets|results|template)\.js$/.test(p))
    .map((p) => relative(base, p));
}

function relative(base, path) {
  const from = base.split('/').filter(Boolean);
  const to = path.split('/').filter(Boolean);
  let i = 0;
  while (i < from.length && from[i] === to[i]) i++;
  const up = from.length - i;
  return (up ? '../'.repeat(up) : './') + to.slice(i).join('/');
}

/**
 * @returns {{meta: object, pseudocode: string[], solve: Function}}
 * @throws Error with a message meant for the author
 */
export function loadDraft(code, problem) {
  const base = `http://draft/src/problems/${problem}/`;
  const resolve = (spec) => new URL(spec, base).pathname;
  const __import = (spec) => {
    const m = modules[resolve(spec)];
    if (!m) throw new Error(`Can't import "${spec}". Available here: ${availableImports(problem).join(', ')}`);
    return m;
  };

  let src = code;
  src = src.replace(/^[ \t]*import\s+\*\s+as\s+(\w+)\s+from\s+['"]([^'"]+)['"];?/gm, (_, name, spec) => `const ${name} = __import(${JSON.stringify(spec)});`);
  src = src.replace(/^[ \t]*import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?/gm, (_, names, spec) => `const { ${names.replace(/\s+as\s+/g, ': ')} } = __import(${JSON.stringify(spec)});`);
  if (/^[ \t]*import\s/m.test(src)) throw new Error('Only "import { a, b } from \'...\'" and "import * as x from \'...\'" are supported.');
  src = src.replace(/^([ \t]*)export\s+(const|let|function|class|async\s+function)\s/gm, '$1$2 ');
  if (/^[ \t]*export\s/m.test(src)) throw new Error('Use "export const" or "export function"; "export default" and "export { ... }" are not supported.');
  src += '\n;return { meta: typeof meta === "undefined" ? undefined : meta, pseudocode: typeof pseudocode === "undefined" ? undefined : pseudocode, solve: typeof solve === "undefined" ? undefined : solve };';

  let mod;
  try {
    mod = new Function('__import', `"use strict";\n${src}`)(__import);
  } catch (e) {
    throw new Error(`${e.name}: ${e.message}`);
  }
  if (!mod.meta || typeof mod.meta !== 'object') throw new Error('Missing "export const meta = { id, name, ... }".');
  if (!Array.isArray(mod.pseudocode) || !mod.pseudocode.length || !mod.pseudocode.every((l) => typeof l === 'string')) throw new Error('Missing "export const pseudocode = [ \'line one\', ... ]" (a list of strings).');
  if (typeof mod.solve !== 'function') throw new Error('Missing "export function solve(...)".');
  return mod;
}
