// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shortest-path algorithms, in display order. The draft page's installer
// adds new algorithms here.
import * as bfs from './bfs.js';
import * as dijkstra from './dijkstra.js';
import * as aStar from './a-star.js';
import * as bellmanFord from './bellman-ford.js';
import * as dag from './dag.js';

export const algorithms = [bfs, dijkstra, aStar, bellmanFord, dag];
