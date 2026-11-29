// The project's MIT licence, taken from LICENSE so there is
// only one copy of the text.
import file from '../../LICENSE?raw';

const permission = file.slice(file.indexOf('Permission is hereby granted')).trim();

/** The standard MIT licence text, as it should travel with copied code. */
export const MIT_TEXT = `MIT License\n\nCopyright (c) 2026 Gareth Stretton\n\n${permission}`;

/**
 * Code ready to paste: the full licence as a comment block on top, and
 * relative imports pointed at the same folder ("../trace.js" becomes
 * "./trace.js"), so a file and its helpers can simply sit side by side.
 */
export function withLicence(code) {
  const block = ['/*', ...MIT_TEXT.split('\n').map((l) => (l ? ` * ${l}` : ' *')), ' */', ''].join('\n');
  return block + flattenImports(code);
}

/** Point relative imports at the same folder: "../../lib/trace.js" becomes "./trace.js". */
export function flattenImports(code) {
  return code.replace(/(^\s*import\s[^'"]*['"])\.{1,2}\/(?:[^'"]*\/)?([^/'"]+)(['"])/gm, '$1./$2$3');
}

/** Relative imports in a file, resolved to repository paths. */
export function helperFiles(code, filePath) {
  const base = `http://x/${filePath}`;
  return [...code.matchAll(/^\s*import\s[^'"]*['"](\.{1,2}\/[^'"]+)['"]/gm)].map(([, spec]) => ({
    spec,
    path: new URL(spec, base).pathname.slice(1),
    name: spec.split('/').pop(),
  }));
}
