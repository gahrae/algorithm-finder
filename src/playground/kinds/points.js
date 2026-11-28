// Input kind "points": a set of points in a 600 x 400 area, edited by clicking.
// Problem options (index.js `options`):
//   maxPoints   most points allowed (default 300)
//   hint        replaces the default editing hint
// Algorithms are called as solve(points). See src/viz/points-view.js for
// what a trace step can draw.
import { h } from '../../lib/dom.js';
import { createPointsView } from '../../viz/points-view.js';
import { encodePoints, decodePoints } from '../../lib/url-state.js';
import { genericResults } from '../results.js';

export function makeAdapter(pm) {
  const o = pm.options ?? {};
  const max = o.maxPoints ?? 300;
  return {
    presets: pm.presets,
    defaultAlgorithms: pm.defaults ?? pm.algorithms.slice(0, 2).map((a) => a.meta.id),
    hint: o.hint ?? 'Click empty space to add a point. Drag a point to move it. Shift-click or right-click a point to delete it.',
    fromPreset: (preset) => preset.input(),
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
      return { el, sync: () => (count.textContent = `${getInput().length} points`) };
    },

    createView({ onChange, onLiveEdit, getInput, tools }) {
      const changed = () => {
        tools.sync();
        onChange();
      };
      const view = (pm.view ?? createPointsView)({
        onAdd: (p) => {
          if (getInput().length >= max) return;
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
        options: o,
      });
      return view;
    },

    run: (algo, points) => (pm.run ? pm.run(algo, points) : algo.solve(points)),
    decorateStep: pm.decorateStep ?? ((step) => step),
    resultsTable: pm.resultsTable ?? genericResults(pm),
  };
}
