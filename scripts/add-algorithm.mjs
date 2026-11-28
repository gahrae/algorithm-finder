#!/usr/bin/env node
// Install an algorithm draft downloaded from the site's "Draft an algorithm" page.
//
//   npm run add-algorithm -- ~/Downloads/algorithm-draft-tsp-greedy-edge.json
//   npm run add-algorithm -- <file> --check      only report problems

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { installDraft, checkBundle } from './algorithm-installer.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
if (!file) {
  console.error('Usage: npm run add-algorithm -- <draft.json> [--check]');
  process.exit(2);
}

let bundle;
try {
  bundle = JSON.parse(readFileSync(resolve(file), 'utf8'));
} catch (e) {
  console.error(`Could not read ${file}: ${e.message}`);
  process.exit(2);
}

if (args.includes('--check')) {
  const errors = checkBundle(root, bundle);
  if (errors.length) {
    console.error(errors.map((e) => `- ${e}`).join('\n'));
    process.exit(1);
  }
  console.log('Draft looks fine. Run again without --check to install it.');
  process.exit(0);
}

try {
  const result = installDraft(root, bundle);
  console.log(`Installed ${bundle.problem}/${bundle.id}. Files changed:`);
  for (const f of result.changed) console.log(`  ${f}`);
  console.log(`\nNext:\n  npm test\n  npm run dev   then open http://localhost:5173${result.page}\n  npm run review -- mark ${result.reviewUnit} --by "Reviewer name"`);
} catch (e) {
  console.error('Not installed:\n' + (e.errors ?? [e.message]).map((x) => `- ${x}`).join('\n'));
  process.exit(1);
}
