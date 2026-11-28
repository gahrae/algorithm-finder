// Playground adapter for point inputs (TSP).
import { h } from '../lib/dom.js';
import { createPointsView } from '../viz/points-view.js';
import { tspPresets } from './presets.js';
import { encodePoints, decodePoints } from '../lib/url-state.js';
import { distanceMatrix, primMST } from '../algorithms/tsp/geometry.js';
import * as heldKarp from '../algorithms/tsp/held-karp.js';

const MAX_POINTS = 300;
const OPTIMUM_LIMIT = 13; // compute the true optimum for the results table up to this size

export const tspAdapter = {
  presets: tspPresets,
  defaultAlgorithms: ['nearest-neighbour', 'two-opt'],
  hint: 'Click empty space to add a point. Drag a point to move it. Shift-click or right-click a point to delete it. City 0 is the start.',

  fromPreset: (preset) => preset.points(),
  decode: (params) => decodePoints(params.get('pts')),
  encode: (points, params) => params.set('pts', encodePoints(points)),

  createTools({ onChange, getInput }) {
    const count = h('span.muted');
    const el = h(
      'span.tools',
      h(
        'button.btn',
        {
          type: 'button',
          onclick: () => {
            getInput().length = 0;
            onChange();
          },
        },
        'Clear',
      ),
      count,
    );
    return {
      el,
      sync: () => (count.textContent = `${getInput().length} points`),
    };
  },

  createView({ onChange, onLiveEdit, getInput, tools }) {
    const changed = () => {
      tools.sync();
      onChange();
    };
    return createPointsView({
      onAdd: (p) => {
        if (getInput().length >= MAX_POINTS) return;
        getInput().push(p);
        changed();
      },
      onMove: (i, p) => {
        getInput()[i] = p;
        onLiveEdit();
      },
      onMoveEnd: changed,
      onDelete: (i) => {
        getInput().splice(i, 1);
        changed();
      },
    });
  },

  run: (algo, points) => algo.solve(points),

  decorateStep: (step) => step,

  resultsTable(points, rows) {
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
  },
};
