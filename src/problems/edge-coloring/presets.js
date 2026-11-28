// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the edge colouring page. Each "works well" / "falls
// short" claim links to one of these. Coordinates live in a 600 x 400 area.
import { mulberry32 } from '../../lib/rng.js';

const L = (i) => (i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(64 + Math.floor(i / 26)) + String.fromCharCode(65 + (i % 26)));
const graph = (nodes, pairs) => ({
  nodes: nodes.map(([x, y], i) => ({ x: Math.round(x), y: Math.round(y), label: L(i) })),
  edges: pairs.map(([u, v]) => ({ u, v, w: 1 })),
  directed: false,
  scale: 0,
});
const ring = (k, r, cx = 300, cy = 200, turn = -Math.PI / 2) => Array.from({ length: k }, (_, i) => [cx + r * Math.cos(turn + (2 * Math.PI * i) / k), cy + r * Math.sin(turn + (2 * Math.PI * i) / k)]);

/** A path A–B–C–D–E whose edges are listed in an unlucky order: AB, DE, BC, CD. */
const badPath = () => graph([[80, 200], [190, 200], [300, 200], [410, 200], [520, 200]], [[0, 1], [3, 4], [1, 2], [2, 3]]);

const oddCycle = () => graph(ring(5, 150), [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]]);

function petersen() {
  const pairs = [];
  for (let i = 0; i < 5; i++) pairs.push([i, (i + 1) % 5], [i, i + 5], [i + 5, ((i + 2) % 5) + 5]);
  return graph([...ring(5, 170), ...ring(5, 80)], pairs);
}

/** Every pair of n teams plays once: the complete graph Kn. */
function roundRobin(n) {
  const pairs = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([i, j]);
  return graph(ring(n, 165), pairs);
}

/**
 * Interviews: five candidates (left) and five interviewers (right); an edge
 * is a one-hour interview. Bipartite, so Δ hours are always enough.
 */
function interviews() {
  const r = mulberry32(32);
  const nodes = [...Array.from({ length: 5 }, (_, i) => [130, 50 + i * 75]), ...Array.from({ length: 5 }, (_, i) => [470, 50 + i * 75])];
  const pairs = [];
  for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) if (r() < 0.6) pairs.push([a, 5 + b]);
  // Shuffle the listing order, as a real list of requests would be.
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  return graph(nodes, pairs);
}

/** A sports league: 14 teams in a circle, each playing a handful of others. */
function league(n, seed, p) {
  const r = mulberry32(seed);
  const pairs = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (r() < p) pairs.push([i, j]);
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  return graph(ring(n, 175), pairs);
}

export const presets = [
  { id: 'bad-path', name: 'Path, unlucky order (5)', input: badPath },
  { id: 'odd-cycle', name: 'Odd cycle (5)', input: oddCycle },
  { id: 'interviews', name: 'Interview schedule (bipartite)', input: interviews },
  { id: 'round-robin', name: 'Round robin, 6 teams', input: () => roundRobin(6) },
  { id: 'round-robin-9', name: 'Round robin, 9 teams', input: () => roundRobin(9) },
  { id: 'petersen', name: 'Petersen graph', input: petersen },
  { id: 'league', name: 'League, 14 teams', input: () => league(14, 3, 0.35) },
];
