// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The text kind's view, plus a drawing of the suffix trie when a step has one
// (step.tree, as in ../dictionaries/tree-view.js).
import { h } from '../../lib/dom.js';
import { createTextView } from '../../playground/kinds/text.js';
import { drawTree } from '../dictionaries/tree-view.js';

export function createSuffixView(o) {
  const text = createTextView(o);
  const top = h('div.ds-structure');
  const el = h('div.ds-view', text.el, top);
  return {
    el,
    render(input, step = {}, opts = {}) {
      text.render(input, step, opts);
      const parts = [];
      if (!opts.inputOnly && step.tree) parts.push(drawTree(step.tree));
      top.replaceChildren(...parts);
    },
  };
}
