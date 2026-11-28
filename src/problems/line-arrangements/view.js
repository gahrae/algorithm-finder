// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Problem-local view: the shared points view, but when it shows only the
// input (while a point is dragged, or when an algorithm refused to run) it
// still draws the lines the point pairs define.
import { createPointsView } from '../../viz/points-view.js';
import { parseLines, lineShape, pointStyle } from './lines.js';

export function createLinesView(args) {
  const inner = createPointsView(args);
  return {
    el: inner.el,
    render(points, step = {}, opts = {}) {
      if (!opts.inputOnly) return inner.render(points, step, opts);
      const { lines } = parseLines(points);
      return inner.render(points, { ...pointStyle(points, lines), shapes: lines.map((l) => lineShape(l, 'muted')).filter(Boolean) }, {});
    },
  };
}
