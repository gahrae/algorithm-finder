// Checks a draft's content before it can be saved. Returns issues, each
// { level: 'error'|'warn', field, message }. `field` matches data-field on
// the form, so the page can jump to it.
import { sources } from '../content/index.js';

export const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const REQUIRED = [
  ['name', 'Name'],
  ['summary', 'Summary'],
  ['chooseWhen', 'Choose it when'],
  ['ease', 'Ease'],
  ['complexity.time', 'Time'],
  ['complexity.space', 'Memory'],
  ['complexity.reasoning', 'Why that running time'],
  ['guarantee', 'Guarantee'],
  ['correctness', 'Why it works'],
  ['history', 'History'],
];

const EVERYDAY_REQUIRED = [
  ['name', 'Name'],
  ['builtin', 'Built-in'],
  ['summary', 'Summary'],
];

const get = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);

export function validateDraft(draft, { module, loadError, algoIds, presetIds, recommendations = [] }) {
  const issues = [];
  const add = (level, field, message) => issues.push({ level, field, message });
  const c = draft.content;
  const allSources = { ...sources, ...Object.fromEntries(draft.newSources.filter((s) => s.id).map((s) => [s.id, s])) };
  const existing = algoIds.includes(c.id);

  if (!ID_RE.test(c.id)) add('error', 'id', 'Id must be lowercase words joined by hyphens, like "greedy-edge".');
  else if (draft.mode === 'new' && existing) add('error', 'id', `"${c.id}" already exists. Pick another id, or use Edit on that algorithm instead.`);

  const everyday = !!c.everyday;
  for (const [path, label] of everyday ? EVERYDAY_REQUIRED : REQUIRED) if (!String(get(c, path) ?? '').trim()) add('error', path, `${label} is empty.`);
  if (everyday) {
    if (!(c.notes ?? []).some((p) => p.trim())) add('warn', 'notes', 'Add a note or two: what to watch out for when using it.');
    const linked = draft.startHere === '' || draft.startHere === undefined ? null : recommendations[draft.startHere];
    if (draft.startHere !== undefined && draft.startHere !== '' && !linked) add('error', 'startHere', 'The chosen "Start here" item no longer exists.');
    else if (linked?.try && linked.try !== c.id) add('error', 'startHere', `That "Start here" item already links to "${linked.try}".`);
    else if (!linked) add('warn', 'startHere', 'Link it from a "Start here" item, so readers can find it from the advice.');
  } else {
    if (!c.intuition.some((p) => p.trim())) add('error', 'intuition', 'Write at least one paragraph of explanation.');
    if ('weights' in c && !String(c.weights ?? '').trim()) add('warn', 'weights', 'Say which edge weights it handles.');
  }

  if (!c.primarySource) add('error', 'primarySource', 'Choose a main source.');
  else if (!allSources[c.primarySource]) add('error', 'primarySource', `Main source "${c.primarySource}" doesn't exist.`);
  else if (!allSources[c.primarySource].free) add('error', 'primarySource', 'The main source must be free to read. Cite paid books under Further reading.');

  const text = JSON.stringify(everyday ? Object.fromEntries(Object.entries(c).filter(([k]) => ['summary', 'notes'].includes(k))) : c);
  for (const [, id] of text.matchAll(/\[@([a-z0-9-]+)/g)) if (!allSources[id]) add('error', 'sources', `Citation [@${id}] has no matching source.`);
  for (const [, id] of text.matchAll(/\[#([a-z0-9-]+)\|/g)) if (!presetIds.includes(id)) add('error', 'claims', `Preset link [#${id}|...] doesn't match a preset.`);
  if (!/\[@[a-z0-9-]+/.test(text)) add('warn', 'sources', 'No citations yet. Every factual claim should cite a source with [@source-id].');

  const claims = everyday ? [] : [...c.worksWell, ...c.fallsShort];
  if (!everyday && (!c.worksWell.length || !c.fallsShort.length)) add('warn', 'claims', 'Add at least one "works well" and one "falls short" claim.');
  claims.forEach((cl) => {
    if (!cl.text.trim()) add('error', 'claims', 'A claim is empty.');
    if (!cl.preset) add('warn', 'claims', `Claim "${cl.text.slice(0, 40)}..." has no example input to show it.`);
    for (const id of cl.compare ?? []) if (!algoIds.includes(id)) add('error', 'claims', `A claim compares with "${id}", which doesn't exist.`);
  });

  draft.newSources.forEach((s, i) => {
    if (!ID_RE.test(s.id ?? '')) add('error', 'newSources', `New source ${i + 1}: id must be lowercase words joined by hyphens.`);
    else if (sources[s.id]) add('error', 'newSources', `New source id "${s.id}" is already used.`);
    if (!s.title?.trim() || !s.authors?.trim()) add('error', 'newSources', `New source ${s.id || i + 1}: title and authors are required.`);
    if (s.free && !s.url?.trim()) add('warn', 'newSources', `New source ${s.id}: a free source should have a link.`);
  });

  if (c.example && !presetIds.includes(c.example)) add('error', 'example', `The example input "${c.example}" for usage.js doesn't match a preset.`);

  if (loadError) add('error', 'code', `Code: ${loadError}`);
  else if (module) {
    if (module.meta.id !== c.id) add('error', 'code', `The code's meta.id is "${module.meta.id}" but the id is "${c.id}".`);
    if (module.meta.name !== c.name) add('warn', 'code', `The code's meta.name ("${module.meta.name}") differs from the name.`);
    if (!!module.meta.everyday !== everyday) add('error', 'code', everyday ? "The code's meta needs everyday: true, so the playground marks it as a built-in." : "The code's meta says everyday: true, but this is an algorithm. Remove it, or change the kind.");
  }
  if (!/SPDX-License-Identifier:\s*MIT/.test(draft.code)) add('warn', 'code', 'The MIT licence header is missing; it will be added when saved.');
  return issues;
}
