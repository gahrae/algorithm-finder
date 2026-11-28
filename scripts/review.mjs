#!/usr/bin/env node
// Review ledger CLI.
//
//   npm run review                         list every unit and its status
//   npm run review -- todo                 list only units that need review
//   npm run review -- show <id>            show a unit's files and status
//   npm run review -- mark <id>... [--by "Name"] [--note "text"]
//   npm run review -- unmark <id>...
//   npm run review -- check                exit 1 if anything needs review
//
// Marking stores a hash of the unit's files. Editing any of those files later
// flips the unit to "changed since review" until it is marked again.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { unitStatus, statusLabel } from '../src/lib/review-core.js';
import { discoverUnits } from './project.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ledgerPath = join(root, 'src/content/reviews.json');

// Units are discovered from the folders: see scripts/project.mjs.
const manifest = { units: discoverUnits(root) };
const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8'));
const readFile = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : undefined);

const [cmd = 'list', ...rest] = process.argv.slice(2);
const flags = {};
const ids = [];
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith('--')) flags[rest[i].slice(2)] = rest[++i];
  else ids.push(rest[i]);
}

const findUnit = (id) => {
  const unit = manifest.units.find((u) => u.id === id);
  if (!unit) {
    console.error(`No unit "${id}". Run "npm run review" to see the ids.`);
    process.exit(2);
  }
  return unit;
};

const saveLedger = () => {
  const sorted = Object.fromEntries(Object.entries(ledger).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(ledgerPath, JSON.stringify(sorted, null, 2) + '\n');
};

const mark = { reviewed: 'ok ', changed: 'CHG', unreviewed: ' - ', missing: '!!!' };

function list(onlyTodo) {
  let todo = 0;
  for (const unit of manifest.units) {
    const s = unitStatus(unit, readFile, ledger);
    if (s.status !== 'reviewed') todo++;
    if (onlyTodo && s.status === 'reviewed') continue;
    const who = s.entry ? `  ${s.entry.reviewedBy}, ${s.entry.reviewedAt}` : '';
    console.log(`[${mark[s.status]}] ${unit.id.padEnd(38)} ${statusLabel[s.status]}${who}`);
  }
  console.log(`\n${manifest.units.length - todo} of ${manifest.units.length} units reviewed.`);
  return todo;
}

switch (cmd) {
  case 'list':
    list(false);
    break;
  case 'todo':
    list(true);
    break;
  case 'show': {
    for (const id of ids) {
      const unit = findUnit(id);
      const s = unitStatus(unit, readFile, ledger);
      console.log(`${unit.id}: ${unit.title}`);
      console.log(`  author: ${unit.author}`);
      console.log(`  status: ${statusLabel[s.status]}`);
      if (s.entry) console.log(`  reviewed by ${s.entry.reviewedBy} on ${s.entry.reviewedAt}${s.entry.note ? ` (${s.entry.note})` : ''}`);
      for (const f of unit.files) console.log(`  file: ${f}`);
    }
    break;
  }
  case 'mark': {
    if (!ids.length) {
      console.error('Usage: npm run review -- mark <id>... [--by "Name"] [--note "text"]');
      process.exit(2);
    }
    let by = flags.by;
    if (!by) {
      try {
        by = execSync('git config user.name', { encoding: 'utf8' }).trim();
      } catch {
        /* no git identity */
      }
    }
    if (!by) {
      console.error('Who reviewed it? Pass --by "Name" (or set git config user.name).');
      process.exit(2);
    }
    const today = new Date().toISOString().slice(0, 10);
    for (const id of ids) {
      const unit = findUnit(id);
      const s = unitStatus(unit, readFile, ledger);
      if (s.status === 'missing') {
        console.error(`${id}: cannot mark, missing ${s.missing.join(', ')}`);
        continue;
      }
      ledger[id] = {
        hash: s.hash,
        reviewedBy: by,
        reviewedAt: today,
        ...(flags.note ? { note: flags.note } : {}),
      };
      console.log(`Marked ${id} as reviewed by ${by}.`);
    }
    saveLedger();
    break;
  }
  case 'unmark': {
    for (const id of ids) {
      findUnit(id);
      delete ledger[id];
      console.log(`Cleared review for ${id}.`);
    }
    saveLedger();
    break;
  }
  case 'check': {
    const todo = list(true);
    process.exit(todo ? 1 : 0);
  }
  default:
    console.error(`Unknown command "${cmd}". Try: list, todo, show, mark, unmark, check.`);
    process.exit(2);
}
