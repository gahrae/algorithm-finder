// Input kind "graph": vertices and edges drawn in a 600 x 400 area.
// The input is { nodes: [{ x, y, label }], edges: [{ u, v, w }], directed, scale, s?, t? }.
// Problem options (index.js `options`):
//   weighted   show and edit edge weights (default true; otherwise every w is 1)
//   source     the problem has a start vertex s (default false)
//   target     the problem has a target vertex t (default false)
//   directed   offer the "Directed" toggle (default true)
//   hint       replaces the default editing hint
// Algorithms are called as solve(graph, graph.s, graph.t) unless the problem
// exports run(algo, input). See src/viz/graph-view.js for what a step can draw.
import { h } from '../../lib/dom.js';
import { createGraphView } from '../../viz/graph-view.js';
import { encodeGraph, decodeGraph } from '../../lib/url-state.js';
import { genericResults } from '../results.js';

/** Edge ids along a vertex path, for drawing it. */
function pathEdgeIds(graph, path) {
  const ids = [];
  for (let i = 0; i + 1 < path.length; i++) {
    let best = null;
    graph.edges.forEach((e, id) => {
      const fwd = e.u === path[i] && e.v === path[i + 1];
      const back = !graph.directed && e.v === path[i] && e.u === path[i + 1];
      if ((fwd || back) && (best === null || e.w < graph.edges[best].w)) best = id;
    });
    if (best !== null) ids.push(best);
  }
  return ids;
}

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

export function makeAdapter(pm) {
  const o = { weighted: true, source: false, target: false, directed: true, ...pm.options };
  const modes = MODES.filter(([m]) => (m !== 'start' || o.source) && (m !== 'target' || o.target));
  const defaultHint = [
    'Pick a mode, then click the graph.',
    o.weighted ? 'In Move mode, drag vertices, or click an edge\'s weight to type a new one. After adding an edge, type its weight.' : 'In Move mode, drag vertices.',
  ].join(' ');
  return {
  presets: pm.presets,
  defaultAlgorithms: pm.defaults ?? pm.algorithms.slice(0, 2).map((a) => a.meta.id),
  hint: o.hint ?? defaultHint,

  fromPreset: (preset) => preset.input(),
  decode(params) {
    const g = decodeGraph(params.get('g'));
    if (!g || !g.nodes.length) return null;
    if (o.source) g.s = Math.min(Number(params.get('s')) || 0, g.nodes.length - 1);
    if (o.target) g.t = Math.min(Number(params.get('t') ?? g.nodes.length - 1), g.nodes.length - 1);
    return g;
  },
  encode(g, params) {
    params.set('g', encodeGraph(g));
    if (o.source) params.set('s', g.s);
    if (o.target) params.set('t', g.t);
  },

  createTools({ onChange, getInput, setMode }) {
    let selectedEdge = null;
    const modeSelect = h(
      'select',
      { 'aria-label': 'Edit mode', onchange: () => setMode(modeSelect.value) },
      modes.map(([v, l]) => h('option', { value: v }, l)),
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
      el: h('span.tools', h('label.inline', 'Mode ', modeSelect), o.directed ? h('label.inline', directed, ' Directed') : null, o.weighted ? weightLabel : null),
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
    const view = (pm.view ?? createGraphView)({
      options: o,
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
        graph.edges.push({ u, v, w: o.weighted ? Math.max(1, Math.ceil(len)) : 1 });
        tools.selectEdge(graph.edges.length - 1);
        changed();
        return o.weighted ? graph.edges.length - 1 : null;
      },
      onDeleteNode(i) {
        const graph = g();
        if (graph.nodes.length <= 2) return;
        graph.nodes.splice(i, 1);
        graph.edges = graph.edges.filter((e) => e.u !== i && e.v !== i).map((e) => ({ ...e, u: e.u > i ? e.u - 1 : e.u, v: e.v > i ? e.v - 1 : e.v }));
        const fix = (x) => (x === i ? 0 : x > i ? x - 1 : x);
        if (o.source) graph.s = fix(graph.s);
        if (o.target) graph.t = Math.min(fix(graph.t), graph.nodes.length - 1);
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

  run: (algo, g) => (pm.run ? pm.run(algo, g) : algo.solve(g, g.s, g.t)),

  decorateStep(step, g) {
    const out = step.path && !step.pathEdges ? { ...step, pathEdges: pathEdgeIds(g, step.path) } : step;
    return pm.decorateStep ? pm.decorateStep(out, g) : out;
  },

  resultsTable: pm.resultsTable ?? genericResults(pm),
  };
}
