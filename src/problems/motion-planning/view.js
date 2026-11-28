// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The points view, with the obstacles always drawn (also while editing),
// the start and goal labelled S and G, and leftover points greyed out.
import { createPointsView } from '../../viz/points-view.js';
import { readWorld, obstacleShapes } from './world.js';

export function createMotionView(args) {
  const inner = createPointsView(args);
  return {
    el: inner.el,
    render(points, step = {}, { inputOnly = false } = {}) {
      const world = readWorld(points);
      const pointClass = {};
      for (const i of world.unused) pointClass[i] = 'muted';
      if (inputOnly) {
        const pointLabel = { 0: 'S', 1: 'G' };
        inner.render(points, { shapes: obstacleShapes(world.obstacles), pointLabel, pointClass }, {});
        return;
      }
      inner.render(points, { ...step, pointClass: { ...pointClass, ...(step?.pointClass ?? {}) } }, {});
    },
  };
}
