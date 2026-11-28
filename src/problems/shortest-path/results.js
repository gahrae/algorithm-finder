// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The shortest-path results table: every answer checked against Bellman–Ford.
import { h } from '../../lib/dom.js';
import * as bellmanFord from './bellman-ford.js';
import { hasNegativeEdge } from './graph.js';

export function resultsTable(g, rows) {
  const ref = bellmanFord.solve(g, g.s, g.t);
  const label = (v) => g.nodes[v]?.label ?? String(v);
  const fmt = (x) => (x === Infinity ? '∞' : x === -Infinity ? '−∞' : String(Math.round(x * 100) / 100));
  const verdict = (algo, res) => {
    if (res.error) return '';
    if (ref.negativeCycle) return algo.meta.id === 'bellman-ford' ? 'Found the negative cycle' : 'Undefined (negative cycle)';
    if (algo.meta.id === 'bfs') return res.distance === ref.distance ? 'Also lowest weight' : 'Fewest edges, not lowest weight';
    return res.distance === ref.distance ? 'Correct' : `Wrong (true: ${fmt(ref.distance)})`;
  };
  const table = h(
    'table.data',
    h(
      'thead',
      h(
        'tr',
        h('th', 'Algorithm'),
        h('th.num', 'Distance'),
        h('th', 'Path'),
        h('th.num', { title: 'Vertices taken from the queue or visited in order' }, 'Settled'),
        h('th.num', 'Edges relaxed'),
        h('th', 'Check'),
      ),
    ),
    h(
      'tbody',
      rows.map(({ algo, res }) =>
        res.error
          ? h('tr', h('td', algo.meta.name), h('td.warn', { colspan: 5 }, res.error))
          : h(
              'tr',
              h('td', algo.meta.name),
              h('td.num', fmt(res.distance), res.hops !== undefined && res.hops !== Infinity ? h('span.muted', ` (${res.hops} edges)`) : ''),
              h('td', res.path?.length ? res.path.map(label).join(' → ') : res.negativeCycle ? `cycle ${res.negativeCycle.map(label).join(' → ')}` : '–'),
              h('td.num', res.stats?.settled ?? '–'),
              h('td.num', res.stats?.relaxations ?? '–'),
              h('td', { class: /Wrong|Fewest|Undefined/.test(verdict(algo, res)) ? 'warn' : 'ok' }, verdict(algo, res), res.warning ? h('div.small.muted', res.warning) : ''),
            ),
      ),
    ),
  );
  const notes = [];
  notes.push(`${g.nodes.length} vertices, ${g.edges.length} ${g.directed ? 'directed' : 'undirected'} edges. From ${label(g.s)} to ${label(g.t)}.`);
  if (hasNegativeEdge(g)) notes.push(' Has negative edges.');
  notes.push(' "Check" compares with Bellman–Ford.');
  return h('div', table, h('p.muted.small', notes.join('')));
}
