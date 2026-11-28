// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Each problem's algorithms live in src/algorithms/<problem>/index.js and are
// loaded only when that problem is opened, so the site stays small as
// problems are added. To add a problem, add a line here.
const loaders = {
  tsp: () => import('./tsp/index.js'),
  'shortest-path': () => import('./shortest-path/index.js'),
};

export const problemIds = Object.keys(loaders);

/** @returns {Promise<object[] | null>} the problem's algorithm modules, in display order */
export async function loadAlgorithms(problemId) {
  const load = loaders[problemId];
  return load ? (await load()).algorithms : null;
}
