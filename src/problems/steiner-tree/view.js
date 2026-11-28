// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The usual graph drawing, plus terminals: drawn with a green ring, and
// toggled by double-clicking a vertex in Move mode.
import { createGraphView } from '../../viz/graph-view.js';

export function view(handlers) {
  const base = createGraphView(handlers);
  const svg = base.el.querySelector('svg');
  let graph = null;
  // A double click (two presses on the same vertex within 400 ms) in Move mode.
  // Pointer events are used because the drawing captures the pointer on
  // press, so a plain dblclick event does not reach the vertex.
  let last = { node: -1, time: 0 };
  svg.addEventListener('pointerdown', (evt) => {
    const el = evt.target.closest('[data-node]');
    if (!el || !graph || (svg.dataset.mode ?? 'move') !== 'move') return;
    const i = Number(el.dataset.node);
    const now = evt.timeStamp;
    if (last.node === i && now - last.time < 400) {
      last = { node: -1, time: 0 };
      const node = graph.nodes[i];
      if (!node) return;
      if (node.terminal) delete node.terminal;
      else node.terminal = true;
      handlers.onMoveEnd(); // the playground's "input changed" path: re-run and redraw
    } else last = { node: i, time: now };
  });
  return {
    ...base,
    render(g, step, opts) {
      graph = g;
      base.render(g, step, opts);
      for (const el of svg.querySelectorAll('[data-node]')) {
        const node = g.nodes[Number(el.dataset.node)];
        el.classList.toggle('node-s', !!node?.terminal);
        if (node?.terminal) el.setAttribute('aria-label', `${node.label ?? ''} (terminal)`);
      }
    },
  };
}
