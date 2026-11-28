// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers for the planarity page. Graphs are read as simple and undirected:
// loops and repeated edges never change whether a graph is planar, so they
// are dropped.
//
// An embedding is given by its faces. A face is a list of vertices
// [v0, v1, ..., vk-1], walked v0 → v1 → ... → vk-1 → v0, so every edge is
// walked once in each direction over all faces. An isolated vertex has no face.

/** { n, adj: [Set], edges: [[u, v]], ids: Map 'u,v' → first input edge id } */
export function simple(graph) {
  const n = graph.nodes.length;
  const adj = Array.from({ length: n }, () => new Set());
  const edges = [];
  const ids = new Map();
  graph.edges.forEach((e, id) => {
    if (e.u === e.v || adj[e.u].has(e.v)) return;
    adj[e.u].add(e.v);
    adj[e.v].add(e.u);
    edges.push([e.u, e.v]);
    ids.set(`${e.u},${e.v}`, id);
    ids.set(`${e.v},${e.u}`, id);
  });
  return { n, adj, edges, ids };
}

/** Connected components as vertex lists. */
export function components(G) {
  const comp = new Array(G.n).fill(-1);
  const out = [];
  for (let s = 0; s < G.n; s++) {
    if (comp[s] >= 0) continue;
    const list = [s];
    comp[s] = out.length;
    for (let i = 0; i < list.length; i++) for (const w of G.adj[list[i]]) if (comp[w] < 0) {
      comp[w] = out.length;
      list.push(w);
    }
    out.push(list);
  }
  return out;
}

/** Trace the faces of a rotation system: rot[v] is v's neighbours in cyclic order. */
export function facesOf(rot) {
  const next = rot.map((list) => {
    const m = new Map();
    list.forEach((w, i) => m.set(w, list[(i + 1) % list.length]));
    return m;
  });
  const used = new Set();
  const faces = [];
  for (let u = 0; u < rot.length; u++)
    for (const v of rot[u]) {
      if (used.has(`${u},${v}`)) continue;
      const face = [];
      let a = u;
      let b = v;
      while (!used.has(`${a},${b}`)) {
        used.add(`${a},${b}`);
        face.push(a);
        const c = next[b].get(a); // arrive at b from a, leave by the neighbour after a
        a = b;
        b = c;
      }
      faces.push(face);
    }
  return faces;
}

/** Faces a planar embedding of G must have: E − V + 2 per component with an edge. */
export function facesNeeded(G) {
  let need = 0;
  for (const c of components(G)) {
    if (c.length < 2) continue;
    let e = 0;
    for (const v of c) e += G.adj[v].size;
    need += e / 2 - c.length + 2;
  }
  return need;
}

/**
 * Check that `faces` describe a planar embedding of the graph: every edge is
 * walked once each way, the faces fit together round every vertex, and
 * Euler's formula gives genus 0. Returns null or a reason.
 */
export function checkFaces(graph, faces) {
  const G = simple(graph);
  const darts = new Set();
  const succ = Array.from({ length: G.n }, () => new Map());
  for (const f of faces) {
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      const b = f[(i + 1) % f.length];
      const c = f[(i + 2) % f.length];
      if (!G.adj[a]?.has(b)) return `face uses ${a}–${b}, which is not an edge`;
      if (darts.has(`${a},${b}`)) return `edge ${a}–${b} is walked twice in the same direction`;
      darts.add(`${a},${b}`);
      succ[b].set(a, c);
    }
  }
  if (darts.size !== 2 * G.edges.length) return 'some edge is missing from the faces';
  for (let v = 0; v < G.n; v++) {
    const d = G.adj[v].size;
    if (!d) continue;
    const w0 = G.adj[v].values().next().value;
    let x = w0;
    let steps = 0;
    do {
      x = succ[v].get(x);
      steps++;
    } while (x !== undefined && x !== w0 && steps <= d);
    if (x !== w0 || steps !== d) return `the faces do not fit together round vertex ${v}`;
  }
  if (faces.length !== facesNeeded(G)) return `${faces.length} faces, but a planar embedding has ${facesNeeded(G)}`;
  return null;
}

/** Biconnected blocks as lists of edges [u, v] (Hopcroft–Tarjan, with an edge stack). */
export function blocks(G) {
  const tin = new Array(G.n).fill(-1);
  const low = new Array(G.n).fill(0);
  const out = [];
  let timer = 0;
  for (let r = 0; r < G.n; r++) {
    if (tin[r] >= 0) continue;
    tin[r] = low[r] = timer++;
    const stack = [{ v: r, p: -1, it: G.adj[r].values() }];
    const edgeStack = [];
    while (stack.length) {
      const top = stack[stack.length - 1];
      const nx = top.it.next();
      if (!nx.done) {
        const w = nx.value;
        if (w === top.p) continue;
        if (tin[w] < 0) {
          edgeStack.push([top.v, w]);
          tin[w] = low[w] = timer++;
          stack.push({ v: w, p: top.v, it: G.adj[w].values() });
        } else if (tin[w] < tin[top.v]) {
          edgeStack.push([top.v, w]);
          low[top.v] = Math.min(low[top.v], tin[w]);
        }
        continue;
      }
      stack.pop();
      if (!stack.length) break;
      const p = stack[stack.length - 1].v;
      low[p] = Math.min(low[p], low[top.v]);
      if (low[top.v] >= tin[p]) {
        const block = [];
        for (;;) {
          const e = edgeStack.pop();
          block.push(e);
          if (e[0] === p && e[1] === top.v) break;
        }
        out.push(block);
      }
    }
  }
  return out;
}

/** Edge ids for drawing a list of vertex pairs. */
export function edgeIds(G, pairs) {
  return pairs.map(([u, v]) => G.ids.get(`${u},${v}`)).filter((x) => x !== undefined);
}

/** Edge ids around a face. */
export function faceEdgeIds(G, face) {
  return edgeIds(G, face.map((v, i) => [v, face[(i + 1) % face.length]]));
}

export function label(graph, v) {
  return graph.nodes[v]?.label ?? String(v);
}

export const faceText = (graph, f) => f.map((v) => label(graph, v)).join('');
