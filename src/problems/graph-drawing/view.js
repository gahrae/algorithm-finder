// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The usual graph view, except that a trace step may carry `positions`
// ([{x, y}] per vertex): the algorithm's own layout is drawn instead of the
// positions in the input. Editing still works on the input positions.
import { createGraphView } from '../../viz/graph-view.js';

export function createLayoutView(handlers) {
  const inner = createGraphView(handlers);
  return {
    ...inner,
    render(graph, step = {}, opts = {}) {
      const pos = !opts.inputOnly && step.positions;
      const shown = pos && pos.length === graph.nodes.length ? { ...graph, nodes: graph.nodes.map((n, i) => ({ ...n, x: pos[i].x, y: pos[i].y })) } : graph;
      return inner.render(shown, step, opts);
    },
  };
}
