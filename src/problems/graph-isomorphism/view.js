// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The usual graph drawing, plus a dashed middle line and the names G and H,
// so it is clear which vertices belong to which graph.
import { s } from '../../lib/dom.js';
import { createGraphView, VIEW_H } from '../../viz/graph-view.js';
import { MIDDLE } from './iso.js';

export function view(handlers) {
  const base = createGraphView(handlers);
  const svg = base.el.querySelector('svg');
  const muted = 'fill: var(--muted); font-size: 14px; font-weight: 700; pointer-events: none';
  const guide = s(
    'g',
    { 'aria-hidden': 'true' },
    s('line', { x1: MIDDLE, y1: 8, x2: MIDDLE, y2: VIEW_H - 8, style: 'stroke: var(--muted); stroke-width: 1.5; stroke-dasharray: 6 5; pointer-events: none' }),
    s('text', { x: 14, y: 22, style: muted }, 'G'),
    s('text', { x: MIDDLE + 14, y: 22, style: muted }, 'H'),
  );
  // After the background rectangle, before the edge layer, so it sits underneath.
  svg.insertBefore(guide, svg.querySelector('rect.viz-bg')?.nextSibling ?? null);
  return base;
}
