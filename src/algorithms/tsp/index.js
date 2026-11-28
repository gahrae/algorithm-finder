// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// TSP algorithms, in display order. The draft page's installer adds new
// algorithms here.
import * as nearestNeighbour from './nearest-neighbour.js';
import * as nearestInsertion from './nearest-insertion.js';
import * as mstDoubleTree from './mst-double-tree.js';
import * as twoOpt from './two-opt.js';
import * as heldKarp from './held-karp.js';
import * as bruteForce from './brute-force.js';

export const algorithms = [nearestNeighbour, nearestInsertion, mstDoubleTree, twoOpt, heldKarp, bruteForce];
