// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The TSP results table: each tour against the MST lower bound and, for small
// inputs, the true optimum.
import { h } from '../../lib/dom.js';
import { distanceMatrix, primMST } from './geometry.js';
import * as heldKarp from './held-karp.js';

const OPTIMUM_LIMIT = 13; // compute the true optimum for the results table up to this size

export function resultsTable(points, rows) {
  const n = points.length;
  const d = distanceMatrix(points);
  const bound = primMST(d).weight;
  const optimum = n >= 3 && n <= OPTIMUM_LIMIT ? heldKarp.solve(points).length : null;
  const pct = (x, base) => (base > 0 ? `${(((x - base) / base) * 100).toFixed(1)}%` : '–');

  const table = h(
    'table.data',
    h(
      'thead',
      h(
        'tr',
        h('th', 'Algorithm'),
        h('th.num', 'Tour length'),
        h('th.num', { title: 'Minimum spanning tree weight: no tour can be shorter' }, 'Above MST bound'),
        h('th.num', 'Above optimum'),
        h('th.num', { title: 'Includes recording the trace' }, 'Time (ms)'),
      ),
    ),
    h(
      'tbody',
      rows.map(({ algo, res, ms }) =>
        res.error
          ? h('tr', h('td', algo.meta.name), h('td.warn', { colspan: 4 }, res.error))
          : h(
              'tr',
              h('td', algo.meta.name),
              h('td.num', res.length.toFixed(1)),
              h('td.num', pct(res.length, bound)),
              h('td.num', optimum === null ? '–' : pct(res.length, optimum)),
              h('td.num', ms.toFixed(1)),
            ),
      ),
    ),
  );
  return h(
    'div',
    table,
    h(
      'p.muted.small',
      `${n} points. MST lower bound ${bound.toFixed(1)}.`,
      optimum !== null ? ` Optimum ${optimum.toFixed(1)} (Held–Karp).` : ` The true optimum is only computed up to ${OPTIMUM_LIMIT} points.`,
    ),
  );
}
