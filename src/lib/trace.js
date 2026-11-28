// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Every algorithm records a trace: a list of snapshots the playground can
// step through. Snapshots are plain objects; the renderer for each input
// type decides what to draw. `line` is the 1-based pseudocode line.

export function createTrace(limit = 2000) {
  const steps = [];
  let dropped = 0;
  return {
    steps,
    push(step) {
      if (steps.length < limit) steps.push(step);
      else dropped++;
    },
    /** Always keep the final state, even when the cap was hit. */
    finish(step) {
      if (steps.length >= limit) steps[steps.length - 1] = step;
      else steps.push(step);
      return { steps, dropped };
    },
  };
}
