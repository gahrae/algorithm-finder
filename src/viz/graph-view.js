// SVG view for graphs. Draws one trace step and supports editing in several
// modes chosen by the playground toolbar.
//
// A trace step may contain (all optional; v = vertex index, e = edge index):
//   current: v               vertex being processed (orange)
//   settled: [v...]          finished vertices (filled grey)
//   frontier: [v...]         waiting vertices (dashed ring)
//   dist: [number per v]     shown under each vertex
//   prev: [e per v, or -1]   tree edges (accent)
//   edge: e                  edge being looked at (orange)
//   path: [v...]             final path (green); pathEdges: [e...] overrides
//   cycle: [v...]            vertices on a bad cycle (red)
//   order: [v...]            processing order, shown as #1, #2, ...
//   nodeClass: { v: cls }    cls: hot, good, bad, done, muted, accent, chosen
//   edgeClass: { e: cls }    same classes
//   colors: [colour index per v, or -1]   fills vertices from an 8-colour palette
//   edgeColors: [colour index per e, or -1]
//   nodeLabel: { v: 'text' } replaces the dist label under a vertex
//   edgeLabel: { e: 'text' } replaces the weight label on an edge (e.g. flow "3/5")
import { h, s } from '../lib/dom.js';

export const VIEW_W = 600;
export const VIEW_H = 400;
const R = 14;

let markerSeq = 0;

export function createGraphView(handlers) {
  const weighted = handlers.options?.weighted ?? true;
  const id = `m${++markerSeq}`;
  const svg = s('svg', { viewBox: `0 0 ${VIEW_W} ${VIEW_H}`, class: 'viz', role: 'img' });
  const defs = s('defs');
  for (const kind of ['base', 'tree', 'hot', 'path', 'bad']) {
    defs.append(
      s('marker', { id: `${id}-${kind}`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse', class: `arrow arrow-${kind}` }, s('path', { d: 'M0,0 L10,5 L0,10 z' })),
    );
  }
  const layers = { edges: s('g'), labels: s('g'), nodes: s('g') };
  svg.append(defs, s('rect', { x: 0, y: 0, width: VIEW_W, height: VIEW_H, class: 'viz-bg' }), layers.edges, layers.labels, layers.nodes);

  // Weight editor: a number box placed over an edge's weight label.
  const editor = h('input.weight-editor', { type: 'number', step: 'any', 'aria-label': 'Edge weight', hidden: true });
  const wrap = h('div.graph-view', svg, editor);
  const labelPos = [];
  let editing = null;

  function openEditor(i) {
    const e = graph?.edges[i];
    const pos = labelPos[i];
    if (!e || !pos) return;
    const r = svg.getBoundingClientRect();
    const w = wrap.getBoundingClientRect();
    editor.style.left = `${r.left - w.left + (pos.mx / VIEW_W) * r.width}px`;
    editor.style.top = `${r.top - w.top + (pos.my / VIEW_H) * r.height}px`;
    editor.value = e.w;
    editor.hidden = false;
    editing = i;
    requestAnimationFrame(() => {
      editor.focus();
      editor.select();
    });
  }
  function closeEditor(save) {
    if (editing === null) return;
    const i = editing;
    editing = null;
    editor.hidden = true;
    const w = Number(editor.value);
    if (save && editor.value.trim() !== '' && Number.isFinite(w) && graph.edges[i] && w !== graph.edges[i].w) handlers.onSetWeight(i, w);
  }
  editor.addEventListener('keydown', (evt) => {
    if (evt.key === 'Enter') {
      evt.preventDefault();
      closeEditor(true);
    } else if (evt.key === 'Escape') {
      evt.stopPropagation(); // don't let the page-wide Esc handler save it on blur
      closeEditor(false);
    }
  });
  editor.addEventListener('blur', () => closeEditor(true));

  let graph = null;
  let mode = 'move';
  let drag = null;
  let pendingEdge = null;
  let selectedEdge = null;

  const toSvg = (evt) => {
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX;
    pt.y = evt.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    return { x: Math.max(R, Math.min(VIEW_W - R, Math.round(p.x))), y: Math.max(R, Math.min(VIEW_H - R, Math.round(p.y))) };
  };

  svg.addEventListener('pointerdown', (evt) => {
    const nodeEl = evt.target.closest('[data-node]');
    const edgeEl = evt.target.closest('[data-edge]');
    const n = nodeEl ? Number(nodeEl.dataset.node) : null;
    const e = edgeEl ? Number(edgeEl.dataset.edge) : null;
    if (mode === 'move') {
      if (n !== null) {
        drag = { n, moved: false };
        svg.setPointerCapture(evt.pointerId);
      } else if (e !== null) {
        evt.preventDefault(); // keep focus for the weight box
        handlers.onSelectEdge(e);
        openEditor(e);
      }
    } else if (mode === 'add-node') {
      if (n === null) handlers.onAddNode(toSvg(evt));
    } else if (mode === 'add-edge') {
      if (n === null) return;
      if (pendingEdge === null) {
        pendingEdge = n;
        render(graph, lastStep);
      } else {
        const added = pendingEdge !== n ? handlers.onAddEdge(pendingEdge, n) : null;
        pendingEdge = null;
        render(graph, lastStep);
        if (Number.isInteger(added)) openEditor(added); // type the new edge's weight straight away
      }
    } else if (mode === 'delete') {
      if (n !== null) handlers.onDeleteNode(n);
      else if (e !== null) handlers.onDeleteEdge(e);
    } else if (mode === 'start' && n !== null) handlers.onSetStart(n);
    else if (mode === 'target' && n !== null) handlers.onSetTarget(n);
  });
  // Clicking the drawing shouldn't steal focus from an open weight box.
  svg.addEventListener('mousedown', (evt) => evt.preventDefault());
  svg.addEventListener('pointermove', (evt) => {
    if (!drag) return;
    drag.moved = true;
    handlers.onMoveNode(drag.n, toSvg(evt));
  });
  svg.addEventListener('pointerup', () => {
    if (drag?.moved) handlers.onMoveEnd();
    drag = null;
  });

  let lastStep = {};

  function edgeGeometry(e, curved) {
    const a = graph.nodes[e.u];
    const b = graph.nodes[e.v];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const L = Math.hypot(dx, dy) || 1;
    const ux = dx / L;
    const uy = dy / L;
    // Perpendicular offset for the second of a pair of opposite arcs.
    const off = curved ? 18 : 0;
    const nx = -uy * off;
    const ny = ux * off;
    const x1 = a.x + ux * R;
    const y1 = a.y + uy * R;
    const x2 = b.x - ux * (R + (graph.directed ? 2 : 0));
    const y2 = b.y - uy * (R + (graph.directed ? 2 : 0));
    const mx = (a.x + b.x) / 2 + nx;
    const my = (a.y + b.y) / 2 + ny;
    const d = curved ? `M${x1},${y1} Q${mx + nx},${my + ny} ${x2},${y2}` : `M${x1},${y1} L${x2},${y2}`;
    return { d, mx, my };
  }

  function render(g, step = {}, opts = {}) {
    graph = g;
    lastStep = step;
    if (opts.selectedEdge !== undefined) selectedEdge = opts.selectedEdge;
    for (const layer of Object.values(layers)) layer.replaceChildren();
    const inputOnly = opts.inputOnly;
    const tree = new Set(inputOnly ? [] : (step.prev ?? []).filter((x) => x >= 0));
    const pathEdges = new Set(inputOnly ? [] : step.pathEdges ?? []);
    const cycle = new Set(inputOnly ? [] : step.cycle ?? []);
    const settled = new Set(inputOnly ? [] : step.settled ?? []);
    const frontier = new Set(inputOnly ? [] : step.frontier ?? []);
    const pairKey = (u, v) => `${u}>${v}`;
    const arcsSeen = new Set(g.edges.map((e) => pairKey(e.u, e.v)));

    g.edges.forEach((e, i) => {
      const curved = g.directed && arcsSeen.has(pairKey(e.v, e.u)) && e.u > e.v;
      const { d, mx, my } = edgeGeometry(e, curved);
      labelPos[i] = { mx, my };
      let kind = 'base';
      if (tree.has(i)) kind = 'tree';
      if (pathEdges.has(i)) kind = 'path';
      if (cycle.has(e.u) && cycle.has(e.v) && step.cycle && isCycleEdge(step.cycle, e)) kind = 'bad';
      const ec = inputOnly ? null : step.edgeClass?.[i];
      if (ec) kind = ec === 'chosen' || ec === 'good' ? 'path' : ec === 'bad' ? 'bad' : ec === 'hot' ? 'hot' : ec === 'muted' ? 'base' : 'tree';
      if (!inputOnly && step.edge === i) kind = 'hot';
      const colour = inputOnly ? -1 : step.edgeColors?.[i] ?? -1;
      const cls = `edge edge-${kind}${ec === 'muted' ? ' edge-muted' : ''}${colour >= 0 ? ` edge-c${colour % 8}` : ''}${selectedEdge === i ? ' edge-selected' : ''}${e.w < 0 ? ' edge-neg' : ''}`;
      const grp = s('g', { 'data-edge': i, class: 'edge-hit' }, weighted ? s('title', `Weight ${e.w}. In Move mode, click to change it.`) : null);
      grp.append(s('path', { d, class: 'edge-pad' }));
      grp.append(s('path', { d, class: cls, 'marker-end': g.directed ? `url(#${id}-${kind})` : null }));
      layers.edges.append(grp);
      const custom = inputOnly ? undefined : step.edgeLabel?.[i];
      if (!weighted && custom === undefined) return;
      const label = custom !== undefined ? String(custom) : String(e.w);
      const lw = 7 * label.length + 8;
      const lg = s('g', { class: 'wlabel' + (e.w < 0 ? ' wlabel-neg' : ''), 'data-edge': i });
      lg.append(s('rect', { x: mx - lw / 2, y: my - 9, width: lw, height: 18, rx: 4 }));
      lg.append(s('text', { x: mx, y: my + 4 }, label));
      layers.labels.append(lg);
    });

    const order = inputOnly ? null : step.order;
    g.nodes.forEach((n, i) => {
      let cls = 'node';
      if (settled.has(i)) cls += ' node-settled';
      if (frontier.has(i)) cls += ' node-frontier';
      if (!inputOnly && step.current === i) cls += ' node-current';
      if (cycle.has(i)) cls += ' node-bad';
      if (i === g.s) cls += ' node-s';
      if (i === g.t) cls += ' node-t';
      if (pendingEdge === i) cls += ' node-pending';
      const nc = inputOnly ? null : step.nodeClass?.[i];
      if (nc) cls += ` node-${nc}`;
      const colour = inputOnly ? -1 : step.colors?.[i] ?? -1;
      if (colour >= 0) cls += ` node-c${colour % 8}`;
      const grp = s('g', { 'data-node': i, class: cls });
      grp.append(s('circle', { cx: n.x, cy: n.y, r: R }));
      grp.append(s('text', { x: n.x, y: n.y + 4, class: 'node-label' }, n.label ?? String(i)));
      if (i === g.s || i === g.t) grp.append(s('text', { x: n.x - R - 2, y: n.y - R + 2, class: 'node-tag' }, i === g.s ? 'start' : 'target'));
      const customLabel = inputOnly ? undefined : step.nodeLabel?.[i];
      if (customLabel !== undefined) grp.append(s('text', { x: n.x, y: n.y + R + 13, class: 'node-dist' }, String(customLabel)));
      else if (!inputOnly && step.dist) {
        const v = step.dist[i];
        const txt = v === Infinity ? '∞' : String(Math.round(v * 100) / 100);
        grp.append(s('text', { x: n.x, y: n.y + R + 13, class: 'node-dist' }, txt));
      }
      if (order) {
        const pos = order.indexOf(i);
        if (pos >= 0) grp.append(s('text', { x: n.x + R + 2, y: n.y - R + 4, class: 'node-order' }, `#${pos + 1}`));
      }
      layers.nodes.append(grp);
    });
  }

  return {
    el: wrap,
    render,
    openEditor,
    setMode(m) {
      mode = m;
      pendingEdge = null;
      svg.dataset.mode = m;
    },
  };
}

function isCycleEdge(cycle, e) {
  for (let i = 0; i < cycle.length; i++) {
    const a = cycle[i];
    const b = cycle[(i + 1) % cycle.length];
    if (e.u === a && e.v === b) return true;
  }
  return false;
}
