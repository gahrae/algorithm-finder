// Installs an algorithm draft (made on the site's #/author page) into the
// project: writes the code and content files, adds new sources, registers the
// algorithm in its problem's index.js. Review units are discovered from the
// files, so nothing else needs updating. Used by `npm run add-algorithm` and by
// the dev server's "Save to project" button.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { problemIds } from './project.mjs';

export const FORMAT = 'algorithm-finder-draft/1';
export const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SPDX = '// SPDX-License-Identifier: MIT\n// Copyright (c) 2026 Gareth Stretton. See LICENSE.\n';

export function identifierFor(id, taken) {
  let ident = id.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
  if (/^[0-9]/.test(ident)) ident = 'algo' + ident;
  while (taken.has(ident)) ident += 'Algo';
  return ident;
}

/** Add an import and a list entry to a problem's index.js. Pure, for testing. */
export function addToIndex(text, problem, id) {
  const taken = new Set([...text.matchAll(/import \* as (\w+) from/g)].map((m) => m[1]));
  const ident = identifierFor(id, taken);
  if (text.includes(`'./${id}.js'`)) throw new Error(`${problem}/index.js already imports ${id}.js`);
  const lines = text.split('\n');
  let at = -1;
  lines.forEach((l, i) => l.startsWith('import ') && (at = i));
  lines.splice(at + 1, 0, `import * as ${ident} from './${id}.js';`);
  text = lines.join('\n');
  const list = /(export const algorithms = \[)([^\]]*)\]/;
  const m = text.match(list);
  if (!m) throw new Error(`${problem}/index.js has no "export const algorithms = [...]"`);
  const items = m[2].trim();
  return text.replace(list, `$1${items ? `${items}, ${ident}` : ident}]`);
}

/**
 * Point a "Start here" recommendation at an Everyday JavaScript entry with
 * "try": id (index null: link it from nowhere). Edits the text in place so the
 * file keeps its layout. Pure, for testing.
 */
export function setStartHereLink(text, id, index) {
  const link = `, "try": "${id}"`;
  let out = text.split(link).join('');
  if (index === null || index === undefined) return out;
  const r = JSON.parse(out).recommendations?.[index];
  if (!r) throw new Error(`There is no "Start here" item ${index + 1}.`);
  if (r.try) throw new Error(`"Start here" item ${index + 1} already links to "${r.try}".`);
  const why = `"why": ${JSON.stringify(r.why)}`;
  if (out.split(why).length !== 2) throw new Error(`Could not find "Start here" item ${index + 1} in problem.json; add "try": "${id}" to it by hand.`);
  out = out.replace(why, why + link);
  if (JSON.parse(out).recommendations[index].try !== id) throw new Error('Linking from "Start here" went wrong; problem.json was not changed.');
  return out;
}

/**
 * Check a bundle against the project. Returns a list of error strings;
 * empty means it can be installed.
 */
export function checkBundle(root, b) {
  const errors = [];
  if (!b || b.format !== FORMAT) return [`Not an algorithm draft (expected format "${FORMAT}").`];
  const problems = problemIds(root);
  if (!problems.includes(b.problem)) errors.push(`Unknown problem "${b.problem}". Known: ${problems.join(', ')}.`);
  if (!ID_RE.test(b.id ?? '')) errors.push(`Id "${b.id}" must be lowercase words joined by hyphens, like "greedy-edge".`);
  if (!['new', 'replace'].includes(b.mode)) errors.push('mode must be "new" or "replace".');
  if (errors.length) return errors;

  const { code: codePath, content: contentPath } = paths(b);
  const exists = existsSync(join(root, codePath)) || existsSync(join(root, contentPath));
  if (b.mode === 'new' && exists) errors.push(`An algorithm "${b.id}" already exists for ${b.problem}. Pick another id, or edit the existing one.`);
  if (b.mode === 'replace' && !exists) errors.push(`There is no "${b.id}" to replace for ${b.problem}.`);

  if (typeof b.code !== 'string' || !b.code.includes('export function solve')) errors.push('The code must export a solve() function.');
  else if (!new RegExp(`id:\\s*['"]${b.id}['"]`).test(b.code)) errors.push(`The code's meta.id must be '${b.id}'.`);

  const c = b.content ?? {};
  // An Everyday JavaScript entry is a built-in, not an algorithm; the code's meta says so too.
  const flagged = /export const meta\s*=\s*\{[^}]*\beveryday:\s*true/.test(b.code ?? '');
  if (!!c.everyday !== flagged) errors.push(c.everyday ? "An Everyday JavaScript entry's code needs everyday: true in its meta." : 'The code says everyday: true, but the content is an algorithm.');
  if (b.startHere !== undefined && !c.everyday) errors.push('Only Everyday JavaScript entries are linked from "Start here".');
  if (b.startHere !== undefined && b.startHere !== null) {
    try {
      setStartHereLink(readFileSync(join(root, `src/problems/${b.problem}/problem.json`), 'utf8'), b.id, b.startHere);
    } catch (e) {
      errors.push(e.message);
    }
  }
  if (c.id !== b.id || c.problem !== b.problem) errors.push('content.id and content.problem must match the draft.');
  const sources = allSources(root, b.problem);
  const all = { ...sources, ...(b.newSources ?? {}) };
  for (const [id, s] of Object.entries(b.newSources ?? {})) {
    if (!ID_RE.test(id)) errors.push(`New source id "${id}" must be lowercase words joined by hyphens.`);
    if (sources[id] && JSON.stringify(sources[id]) !== JSON.stringify(s)) errors.push(`Source "${id}" already exists with different details. Use the existing one or pick a new id.`);
    if (!s.title || !s.authors) errors.push(`New source "${id}" needs a title and authors.`);
  }
  if (!all[c.primarySource]) errors.push(`Main source "${c.primarySource}" is not a known source.`);
  else if (!all[c.primarySource].free) errors.push(`Main source "${c.primarySource}" must be free to read.`);
  const text = JSON.stringify(c);
  for (const [, id] of text.matchAll(/\[@([a-z0-9-]+)/g)) if (!all[id]) errors.push(`Citation [@${id}] has no matching source.`);
  return [...new Set(errors)];
}

/** The shared sources plus the problem's own. */
function allSources(root, problem) {
  const shared = JSON.parse(readFileSync(join(root, 'src/content/sources.json'), 'utf8'));
  const own = join(root, `src/problems/${problem}/sources.json`);
  return { ...shared, ...(existsSync(own) ? JSON.parse(readFileSync(own, 'utf8')) : {}) };
}

function paths(b) {
  return {
    code: `src/problems/${b.problem}/${b.id}.js`,
    content: `src/problems/${b.problem}/${b.id}.json`,
  };
}

/** Write everything. Throws with the list of problems if the bundle is not valid. */
export function installDraft(root, b) {
  const errors = checkBundle(root, b);
  if (errors.length) {
    const err = new Error(errors.join('\n'));
    err.errors = errors;
    throw err;
  }
  const changed = [];
  const write = (rel, text) => {
    writeFileSync(join(root, rel), text);
    changed.push(rel);
  };
  const p = paths(b);

  const code = b.code.includes('SPDX-License-Identifier') ? b.code : SPDX + b.code;
  write(p.code, code.endsWith('\n') ? code : code + '\n');
  // Review units are discovered from the files; draftedBy marks who wrote it.
  write(p.content, JSON.stringify({ ...b.content, draftedBy: b.author === 'ai' ? 'ai' : 'person' }, null, 2) + '\n');

  const newSources = Object.entries(b.newSources ?? {});
  if (newSources.length) {
    // New sources go in the problem's own sources.json, never the shared file.
    const file = `src/problems/${b.problem}/sources.json`;
    const sources = existsSync(join(root, file)) ? JSON.parse(readFileSync(join(root, file), 'utf8')) : {};
    const known = allSources(root, b.problem);
    let added = 0;
    for (const [id, s] of newSources) {
      if (!known[id]) {
        sources[id] = s;
        added++;
      }
    }
    if (added) write(file, JSON.stringify(sources, null, 2) + '\n');
  }

  if (b.startHere !== undefined) {
    const file = `src/problems/${b.problem}/problem.json`;
    const before = readFileSync(join(root, file), 'utf8');
    const after = setStartHereLink(before, b.id, b.startHere);
    if (after !== before) write(file, after);
  }

  if (b.mode === 'new') {
    const indexFile = `src/problems/${b.problem}/index.js`;
    write(indexFile, addToIndex(readFileSync(join(root, indexFile), 'utf8'), b.problem, b.id));
  }
  return { changed, reviewUnit: `algorithm/${b.problem}/${b.id}`, page: `/problem/${b.problem}/${b.id}/` };
}
