// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { makeCounter, rows, summary } from './common.js';

export const meta = { id: 'rabin-karp', name: 'Rabin–Karp' };

export const pseudocode = [
  'h ← hash of P; w ← hash of T[0..m−1]   (a number computed from the characters, modulo a prime q)',
  'for s ← 0 to n − m:',
  '    if w = h: compare P with T[s..s+m−1] character by character; report a match if equal',
  '    update w for the next window: drop T[s], add T[s + m]   (constant time)',
  'return the matches',
];

const BASE = 256;
const Q = 101; // a small prime, so the playground shows the occasional false alarm

/** Compare fingerprints first; only check characters when the fingerprints agree. O(n + m) expected. */
export function solve({ text, pattern }) {
  const n = text.length;
  const m = pattern.length;
  const trace = createTrace(1500);
  const c = makeCounter();
  const found = [];
  let falseAlarms = 0;
  if (m === 0 || m > n) return { found, summary: summary(found, c, { 'False alarms': 0 }), trace: trace.finish({ line: 5, rows: rows(text, pattern, 0), note: m === 0 ? 'An empty pattern is not searched for.' : 'The pattern is longer than the text.' }) };
  let high = 1; // BASE^(m-1) mod Q
  for (let k = 0; k < m - 1; k++) high = (high * BASE) % Q;
  let h = 0;
  let w = 0;
  for (let k = 0; k < m; k++) {
    h = (h * BASE + pattern.charCodeAt(k)) % Q;
    w = (w * BASE + text.charCodeAt(k)) % Q;
  }
  trace.push({ line: 1, rows: rows(text, pattern, 0), vars: { 'pattern hash': h, 'window hash': w }, note: `Fingerprints are computed modulo ${Q}, so different strings can share one.` });
  for (let s = 0; s + m <= n; s++) {
    if (w === h) {
      const compared = {};
      let j = 0;
      while (j < m) {
        c.comparisons++;
        const ok = text[s + j] === pattern[j];
        compared[s + j] = ok ? 'good' : 'bad';
        if (!ok) break;
        j++;
      }
      if (j === m) found.push(s);
      else falseAlarms++;
      trace.push({ line: 3, rows: rows(text, pattern, s, { compared, found }), vars: { s, 'pattern hash': h, 'window hash': w, comparisons: c.comparisons }, note: j === m ? `Hashes agree and the characters match: match at ${s}.` : `Hashes agree but the characters differ: a false alarm.` });
    } else {
      trace.push({ line: 2, rows: rows(text, pattern, s, { found }), vars: { s, 'pattern hash': h, 'window hash': w, comparisons: c.comparisons }, note: `Window hash ${w} ≠ ${h}: skip without comparing characters.` });
    }
    if (s + m < n) w = (((w - text.charCodeAt(s) * high) % Q) + Q) % Q, (w = (w * BASE + text.charCodeAt(s + m)) % Q);
  }
  return { found, summary: summary(found, c, { 'False alarms': falseAlarms, 'Windows hashed': n - m + 1 }), trace: trace.finish({ line: 5, rows: rows(text, pattern, n - m, { found }), vars: { comparisons: c.comparisons, 'false alarms': falseAlarms }, note: `${found.length} match${found.length === 1 ? '' : 'es'}; characters were compared only where hashes agreed.` }) };
}
