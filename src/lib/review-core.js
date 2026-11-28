// Review status logic shared by the site and the CLI. No browser or Node APIs.
import { hashUnit } from './hash.js';

/**
 * @param {object} unit       manifest entry
 * @param {(path: string) => string | undefined} readFile
 * @param {object} ledger     contents of reviews.json
 * @returns {{status: 'reviewed'|'changed'|'unreviewed'|'missing', hash: string|null, entry: object|undefined, missing: string[]}}
 */
export function unitStatus(unit, readFile, ledger) {
  const files = [];
  const missing = [];
  for (const path of unit.files) {
    const text = readFile(path);
    if (text === undefined) missing.push(path);
    else files.push({ path, text });
  }
  const entry = ledger[unit.id];
  if (missing.length) return { status: 'missing', hash: null, entry, missing };
  const hash = hashUnit(files);
  if (!entry) return { status: 'unreviewed', hash, entry, missing };
  return { status: entry.hash === hash ? 'reviewed' : 'changed', hash, entry, missing };
}

export const statusLabel = {
  reviewed: 'Reviewed',
  changed: 'Changed since review',
  unreviewed: 'Not yet reviewed',
  missing: 'Files missing',
};
