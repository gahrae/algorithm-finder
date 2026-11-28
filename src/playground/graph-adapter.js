// Playground adapter for weighted graphs (shortest path).
import { h } from '../lib/dom.js';
import { createGraphView } from '../viz/graph-view.js';
import { graphPresets } from './presets.js';
import { encodeGraph, decodeGraph } from '../lib/url-state.js';
import { pathEdgeIds, hasNegativeEdge } from '../algorithms/shortest-path/graph.js';
import * as bellmanFord from '../algorithms/shortest-path/bellman-ford.js';

const MODES = [
  ['move', 'Move / select'],
  ['add-node', 'Add vertex'],
  ['add-edge', 'Add edge'],
  ['delete', 'Delete'],
  ['start', 'Set start'],
  ['target', 'Set target'],
];

const MAX_NODES = 60;

function nextLabel(nodes) {
  const used = new Set(nodes.map((n) => n.label));
  for (let i = 0; i < 26 * 27; i++) {
    const l = i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(65 + Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26));
    if (!used.has(l)) return l;
  }
  return String(nodes.length);
}

export const graphAdapter = {
  presets: graphPresets,
  defaultAlgorithms: ['dijkstra', 'a-star'],
  hint: 'Pick a mode, then click the graph. In Move mode, drag vertices, or click an edge\'s weight to type a new one. After adding an edge, type its weight. Numbers under vertices are current distances.',

  fromPreset: (preset) => preset.graph(),
  decode(params) {
    const g = decodeGraph(params.get('g'));
    if (!g || !g.nodes.length) return null;
    g.s = Math.min(Number(params.get('s')) || 0, g.nodes.length - 1);
    g.t = Math.min(Number(params.get('t') ?? g.nodes.length - 1), g.nodes.length - 1);
    return g;
  },
  encode(g, params) {
    params.set('g', encodeGraph(g));
    params.set('s', g.s);
    params.set('t', g.t);
  },

  createTools({ onChange, getInput, setMode }) {
    let selectedEdge = null;
    const modeSelect = h(
      'select',
      { 'aria-label': 'Edit mode', onchange: () => setMode(modeSelect.value) },
      MODES.map(([v, l]) => h('option', { value: v }, l)),
    );
    const directed = h('input', {
      type: 'checkbox',
      onchange: () => {
        getInput().directed = directed.checked;
        onChange();
      },
    });
    const weight = h('input.weight', {
      type: 'number',
      step: 1,
      'aria-label': 'Selected edge weight',
      disabled: true,
      onchange: () => {
        const g = getInput();
        if (selectedEdge === null || !g.edges[selectedEdge]) return;
        const w = Number(weight.value);
        if (Number.isFinite(w)) {
          g.edges[selectedEdge].w = w;
          onChange();
        }
      },
    });
    const weightLabel = h('label.inline.muted', 'Weight ', weight);
    const tools = {
      el: h('span.tools', h('label.inline', 'Mode ', modeSelect), h('label.inline', directed, ' Directed'), weightLabel),
      sync() {
        const g = getInput();
        directed.checked = !!g.directed;
        if (selectedEdge !== null && !g.edges[selectedEdge]) selectedEdge = null;
        weight.disabled = selectedEdge === null;
        weight.value = selectedEdge === null ? '' : g.edges[selectedEdge].w;
        setMode(modeSelect.value);
      },
      selectEdge(i) {
        selectedEdge = i;
        tools.sync();
        // Draw the eye to the toolbar field too; the edit itself happens on the graph.
        weightLabel.classList.remove('flash-field');
        void weightLabel.offsetWidth;
        weightLabel.classList.add('flash-field');
      },
      get selectedEdge() {
        return selectedEdge;
      },
    };
    return tools;
  },

  createView({ onChange, onLiveEdit, getInput, tools }) {
    const g = () => getInput();
    const changed = () => {
      tools.sync();
      onChange();
    };
    const view = createGraphView({
      onMoveNode(i, p) {
        Object.assign(g().nodes[i], p);
        onLiveEdit();
      },
      onMoveEnd: changed,
      onSelectEdge(i) {
        tools.selectEdge(i);
        onChange(); // redraw with the edge highlighted
      },
      onSetWeight(i, w) {
        g().edges[i].w = w;
        changed();
      },
      onAddNode(p) {
        if (g().nodes.length >= MAX_NODES) return;
        g().nodes.push({ ...p, label: nextLabel(g().nodes) });
        changed();
      },
      onAddEdge(u, v) {
        const graph = g();
        const a = graph.nodes[u];
        const b = graph.nodes[v];
        const len = Math.hypot(a.x - b.x, a.y - b.y) * (graph.scale || 0.1);
        graph.edges.push({ u, v, w: Math.max(1, Math.ceil(len)) });
        tools.selectEdge(graph.edges.length - 1);
        changed();
        return graph.edges.length - 1;
      },
      onDeleteNode(i) {
        const graph = g();
        if (graph.nodes.length <= 2) return;
        graph.nodes.splice(i, 1);
        graph.edges = graph.edges.filter((e) => e.u !== i && e.v !== i).map((e) => ({ ...e, u: e.u > i ? e.u - 1 : e.u, v: e.v > i ? e.v - 1 : e.v }));
        const fix = (x) => (x === i ? 0 : x > i ? x - 1 : x);
        graph.s = fix(graph.s);
        graph.t = Math.min(fix(graph.t), graph.nodes.length - 1);
        changed();
      },
      onDeleteEdge(i) {
        g().edges.splice(i, 1);
        changed();
      },
      onSetStart(i) {
        g().s = i;
        changed();
      },
      onSetTarget(i) {
        g().t = i;
        changed();
      },
    });
    const render = view.render;
    view.render = (graph, step, opts = {}) => render(graph, step, { ...opts, selectedEdge: tools.selectedEdge });
    return view;
  },

  run: (algo, g) => algo.solve(g, g.s, g.t),

  decorateStep(step, g) {
    return step.path ? { ...step, pathEdges: pathEdgeIds(g, step.path) } : step;
  },

  resultsTable(g, rows) {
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
  },
};
