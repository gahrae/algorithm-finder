// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { rows, patternsOf, summary } from './common.js';

export const meta = { id: 'suffix-trie', name: 'Suffix trie' };

export const pseudocode = [
  'start with a root node for the empty string',
  'for each start i: walk down from the root along T[i], T[i+1], …, adding a child wherever one is missing',
  '    record i at every node passed (it is the start of a substring spelled by that node)',
  'for each query q: follow the children labelled q[0], q[1], …; if one is missing, q does not occur',
  '    otherwise report the starts recorded at the node reached',
  'return the matches',
];

const DRAW = 60; // draw the trie only while it is small enough to read

/** A trie of every suffix. Queries take |q| steps, but the trie can have about n²/2 nodes. */
export function solve(input) {
  const text = input.text ?? '';
  const n = text.length;
  const trace = createTrace(1500);
  const nodes = [{ ch: '', kids: new Map(), starts: [] }];
  let build = 0;
  const picture = (hot = new Set(), cls = 'hot') => {
    if (nodes.length > DRAW) return undefined;
    const out = {};
    nodes.forEach((nd, id) => (out[id] = { label: id === 0 ? '·' : nd.ch, children: [...nd.kids.values()], cls: hot.has(id) ? cls : null }));
    return { nodes: out, roots: [0], title: `${nodes.length} nodes` };
  };
  trace.push({ line: 1, rows: rows(text), tree: picture(), note: 'The root stands for the empty string.' });
  for (let i = 0; i < n; i++) {
    let v = 0;
    const path = new Set([0]);
    let added = 0;
    for (let j = i; j < n; j++) {
      build++;
      let c = nodes[v].kids.get(text[j]);
      if (c === undefined) {
        c = nodes.length;
        nodes.push({ ch: text[j], kids: new Map(), starts: [] });
        nodes[v].kids.set(text[j], c);
        added++;
      }
      v = c;
      nodes[v].starts.push(i);
      path.add(v);
    }
    const marks = {};
    for (let j = i; j < n; j++) marks[j] = 'accent';
    trace.push({ line: 2, rows: rows(text, { marks }), tree: picture(path), vars: { suffix: i, nodes: nodes.length, steps: build }, note: `Suffix ${i} added: ${added} new node${added === 1 ? '' : 's'}${nodes.length > DRAW ? ` (${nodes.length} nodes in all, too many to draw)` : ''}.` });
  }
  let search = 0;
  const found = {};
  for (const p of patternsOf(input)) {
    let v = 0;
    const path = new Set([0]);
    let k = 0;
    for (; k < p.length; k++) {
      search++;
      const c = nodes[v].kids.get(p[k]);
      if (c === undefined) break;
      v = c;
      path.add(v);
    }
    const ok = k === p.length;
    found[p] = ok ? [...nodes[v].starts].sort((a, b) => a - b) : [];
    const marks = {};
    for (const f of found[p]) for (let j = 0; j < p.length; j++) marks[f + j] = 'good';
    const pm = {};
    for (let j = 0; j < Math.min(k + 1, p.length); j++) pm[j] = j < k ? 'good' : 'bad';
    trace.push({ line: ok ? 5 : 4, rows: rows(text, { marks, pattern: p, offset: found[p][0] ?? 0, patternMarks: pm }), tree: picture(path, ok ? 'good' : 'bad'), vars: { query: p, 'search steps': search }, note: ok ? `Followed ${p.length} edge${p.length === 1 ? '' : 's'}: "${p}" starts at ${found[p].join(', ')}.` : `No child for "${p[k]}" after ${k} step${k === 1 ? '' : 's'}: "${p}" does not occur.` });
  }
  return { found, summary: summary(found, build, nodes.length, search), trace: trace.finish({ line: 6, rows: rows(text), tree: picture(), vars: { nodes: nodes.length, 'build steps': build, 'search steps': search }, note: `${nodes.length} nodes built in ${build} steps; the queries took ${search} steps.` }) };
}
