#!/usr/bin/env node
// Scaffold a new problem folder with every file it needs, ready to fill in.
//
//   npm run new-problem -- <id> <kind> <CatalogueId> <family>
//   e.g. npm run new-problem -- convex-hull points Convex_Hull geometry
//
// kind: points | graph | array | text | grid | records | number
// family: data-structures | numerical | combinatorial | graph-polynomial | graph-hard | geometry | sets-strings
// Then read AUTHORING.md, "Adding a problem".

import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [id, kind, catalogueId, family] = process.argv.slice(2);
const KINDS = ['points', 'graph', 'array', 'text', 'grid', 'records', 'number'];
const catalogue = JSON.parse(readFileSync(join(root, 'src/content/catalogue.json'), 'utf8'));
const families = catalogue.families.map((f) => f.id);
const catIds = catalogue.families.flatMap((f) => f.problems.map((p) => p.id));

if (!id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || !KINDS.includes(kind) || !catIds.includes(catalogueId) || !families.includes(family)) {
  console.error('Usage: npm run new-problem -- <id> <kind> <CatalogueId> <family>');
  console.error(`  kind: ${KINDS.join(' | ')}`);
  console.error(`  family: ${families.join(' | ')}`);
  console.error('  CatalogueId: as in src/content/catalogue.json, e.g. Convex_Hull');
  process.exit(2);
}
const dir = join(root, 'src/problems', id);
if (existsSync(dir)) {
  console.error(`src/problems/${id} already exists.`);
  process.exit(1);
}
mkdirSync(dir, { recursive: true });
const H = '// SPDX-License-Identifier: MIT\n// Copyright (c) 2026 Gareth Stretton. See LICENSE.\n';
const name = catalogue.families.flatMap((f) => f.problems).find((p) => p.id === catalogueId).name;
const sampleInput = {
  points: '[{ x: 100, y: 100 }, { x: 300, y: 80 }, { x: 500, y: 200 }, { x: 250, y: 320 }]',
  graph: "{ nodes: [{ x: 100, y: 200, label: 'A' }, { x: 300, y: 100, label: 'B' }, { x: 500, y: 200, label: 'C' }], edges: [{ u: 0, v: 1, w: 1 }, { u: 1, v: 2, w: 1 }], directed: false, scale: 0.1 }",
  array: '{ values: [5, 3, 8, 1, 9, 2] }',
  text: "{ text: 'example text' }",
  grid: '{ matrix: [[1, 2], [3, 4]] }',
  records: "{ rows: [{ name: 'a', size: 3 }, { name: 'b', size: 5 }] }",
  number: '{ n: 5 }',
}[kind];
const files = {
  'problem.json': JSON.stringify(
    {
      id,
      name,
      short: name,
      family,
      catalogueId,
      summary: 'TODO: one plain sentence saying what the problem asks.',
      statement: { input: 'TODO', output: 'TODO' },
      primarySource: 'TODO-free-source-id',
      draftedBy: 'ai',
      aka: [],
      phrasings: [],
      cues: [],
      intro: [],
      recommendations: [],
      guide: { questions: [], rules: [] },
      related: [],
      libraries: [],
      workedExample: { title: 'TODO', steps: [] },
      learnMore: [],
    },
    null,
    2,
  ),
  'sources.json': '{}',
  'presets.js': `${H}// Example inputs. Each "works well" / "falls short" claim links to one of these.\n\nexport const presets = [\n  { id: 'example', name: 'Example', input: () => (${sampleInput}) },\n];\n`,
  'index.js': `${H}// The ${name} problem's code: algorithms (display order), input kind,\n// example inputs and checks.\nimport * as first from './first.js';\n\nexport const algorithms = [first];\n\nexport { presets } from './presets.js';\n\nexport const kind = '${kind}';\nexport const defaults = ['first'];\nexport const options = {};\n\n/** Edge cases every algorithm must survive (optional). */\nexport const edgeCases = () => [];\n\n/** null if the answer is valid for this input, else a short reason. */\nexport function validate(input, res) {\n  return null;\n}\n\n/** Column in the results table: { ok, text } (optional). */\nexport function check(input, res) {\n  return validate(input, res) ? { ok: false, text: 'Invalid' } : { ok: true, text: 'Valid' };\n}\n`,
  'first.js': `${H}import { createTrace } from '../../lib/trace.js';\n\nexport const meta = { id: 'first', name: 'TODO algorithm name' };\n\nexport const pseudocode = ['TODO first line', 'return the answer'];\n\nexport function solve(input) {\n  const trace = createTrace(1500);\n  trace.push({ line: 1, note: 'TODO' });\n  return { summary: { Answer: 'TODO' }, trace: trace.finish({ line: 2, note: 'Done.' }) };\n}\n`,
  'first.json': JSON.stringify(
    {
      id: 'first',
      problem: id,
      name: 'TODO algorithm name',
      primarySource: 'TODO-free-source-id',
      draftedBy: 'ai',
      summary: 'TODO',
      intuition: ['TODO'],
      complexity: { time: 'TODO', space: 'TODO', reasoning: 'TODO' },
      guarantee: 'TODO',
      exact: true,
      ease: 'TODO',
      chooseWhen: 'TODO',
      worksWell: [],
      fallsShort: [],
      correctness: 'TODO',
      history: 'TODO',
      learnMore: [],
    },
    null,
    2,
  ),
};
for (const [f, text] of Object.entries(files)) writeFileSync(join(dir, f), text.endsWith('\n') ? text : text + '\n');
writeFileSync(
  join(root, 'test/problems', `${id}.test.js`),
  `// Every number quoted in the ${name} page's claims, checked against the code.\nimport { describe, it, expect } from 'vitest';\nimport * as pm from '../../src/problems/${id}/index.js';\n\nconst run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());\n\ndescribe('${name} claims', () => {\n  it.todo('one test per number or comparison quoted in a claim');\n});\n`,
);
console.log(`Created src/problems/${id}/ and test/problems/${id}.test.js. Next: AUTHORING.md, "Adding a problem".`);
