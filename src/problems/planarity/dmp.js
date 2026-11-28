// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { simple, blocks, facesOf, edgeIds, faceEdgeIds, faceText, label } from './common.js';
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'dmp', name: 'Path addition (Demoucron–Malgrange–Pertuiset)' };

export const pseudocode = [
  'split the graph into biconnected blocks; test each block on its own:',
  '    embed any cycle of the block: it has two faces, inside and outside',
  '    repeat while some edge of the block is not embedded:',
  '        find the fragments: leftover edges between embedded vertices, and',
  '            leftover pieces of the graph with the edges that attach them',
  '        for each fragment: its admissible faces contain all its attachment vertices',
  '        if some fragment has no admissible face: the graph is not planar',
  '        pick a fragment with only one admissible face (any fragment if none has)',
  '        draw a path through it between two attachment vertices, splitting that face',
  'glue the blocks\' embeddings together at their shared vertices',
];

/** One cycle through the block, found by depth-first search: [v0, ..., vk]. */
function findCycle(adj, start) {
  const parent = new Map([[start, -1]]);
  const depth = new Map([[start, 0]]);
  const stack = [[start, [...adj.get(start)]]];
  while (stack.length) {
    const [v, rest] = stack[stack.length - 1];
    if (!rest.length) {
      stack.pop();
      continue;
    }
    const w = rest.shift();
    if (w === parent.get(v)) continue;
    if (depth.has(w)) {
      if (depth.get(w) < depth.get(v)) {
        const cyc = [];
        for (let x = v; x !== w; x = parent.get(x)) cyc.push(x);
        cyc.push(w);
        return cyc.reverse();
      }
      continue;
    }
    parent.set(w, v);
    depth.set(w, depth.get(v) + 1);
    stack.push([w, [...adj.get(w)]]);
  }
  return null;
}

/**
 * Embed one biconnected block with at least 3 vertices. Returns
 * { planar, faces, paths } or { planar: false, culprit } (edges of a
 * fragment with no admissible face).
 */
function embedBlock(blockEdges, graph, G, trace, counter, allEmbedded) {
  const adj = new Map();
  const add = (a, b) => {
    if (!adj.has(a)) adj.set(a, new Set());
    adj.get(a).add(b);
  };
  for (const [u, v] of blockEdges) {
    add(u, v);
    add(v, u);
  }
  const key = (a, b) => (a < b ? `${a},${b}` : `${b},${a}`);
  const cycle = findCycle(adj, blockEdges[0][0]);
  const inH = new Set(cycle);
  const edgesH = new Set(cycle.map((v, i) => key(v, cycle[(i + 1) % cycle.length])));
  let faces = [cycle.slice(), cycle.slice().reverse()];
  let paths = 0;
  const pairsOf = (list) => list.map((v, i) => [v, list[(i + 1) % list.length]]);
  for (const k of edgesH) allEmbedded.add(k);
  const shown = () => Object.fromEntries(edgeIds(G, [...allEmbedded].map((k) => k.split(',').map(Number))).map((i) => [i, 'good']));
  trace.push({ line: 2, edgeClass: shown(), note: `Start with the cycle ${faceText(graph, cycle)}: an inside face and an outside face.` });

  for (;;) {
    // Fragments.
    const frags = [];
    for (const [u, v] of blockEdges) if (!edgesH.has(key(u, v)) && inH.has(u) && inH.has(v)) frags.push({ contacts: new Set([u, v]), edges: [[u, v]], path: [u, v] });
    const seen = new Set();
    for (const s of adj.keys()) {
      if (inH.has(s) || seen.has(s)) continue;
      const verts = [s];
      seen.add(s);
      const contacts = new Set();
      const edges = [];
      for (let i = 0; i < verts.length; i++) {
        const x = verts[i];
        for (const y of adj.get(x)) {
          if (inH.has(y)) {
            contacts.add(y);
            edges.push([x, y]);
          } else {
            if (x < y) edges.push([x, y]);
            if (!seen.has(y)) {
              seen.add(y);
              verts.push(y);
            }
          }
        }
      }
      frags.push({ contacts, edges, verts: new Set(verts) });
    }
    if (!frags.length) break;
    for (const f of frags) f.admissible = faces.map((face, i) => [face, i]).filter(([face]) => [...f.contacts].every((c) => face.includes(c))).map(([, i]) => i);
    const stuck = frags.find((f) => !f.admissible.length);
    if (stuck) {
      const culprit = edgeIds(G, stuck.edges);
      const edgeClass = { ...shown(), ...Object.fromEntries(culprit.map((i) => [i, 'bad'])) };
      trace.push({ line: 7, edgeClass, note: `The red fragment touches ${[...stuck.contacts].map((c) => label(graph, c)).join(', ')}, and no face of the drawing so far contains all of them. Not planar.` });
      return { planar: false, culprit, edgeClass, paths };
    }
    const forced = frags.find((f) => f.admissible.length === 1);
    const frag = forced ?? frags[0];
    const fi = frag.admissible[0];
    trace.push({
      line: 8,
      edgeClass: { ...shown(), ...Object.fromEntries(faceEdgeIds(G, faces[fi]).map((i) => [i, 'accent'])), ...Object.fromEntries(edgeIds(G, frag.edges).map((i) => [i, 'hot'])) },
      vars: { fragments: frags.length, 'admissible faces': frag.admissible.length },
      note: `${frags.length} fragment${frags.length === 1 ? '' : 's'}. ${forced ? 'This one (orange) fits only' : 'None is forced; take this one (orange), which fits'} face ${faceText(graph, faces[fi])} (blue)${forced ? '' : ` or ${frag.admissible.length - 1} other${frag.admissible.length === 2 ? '' : 's'}`}.`,
    });
    // An α-path between two different contact vertices, through the fragment.
    let path = frag.path;
    if (!path) {
      search: for (const a of frag.contacts)
        for (const x of adj.get(a)) {
          if (!frag.verts.has(x)) continue;
          const prev = new Map([[x, a]]);
          const queue = [x];
          for (let i = 0; i < queue.length; i++) {
            const y = queue[i];
            for (const z of adj.get(y)) {
              if (inH.has(z) && z !== a) {
                const p = [z];
                for (let w = y; w !== a; w = prev.get(w)) p.push(w);
                p.push(a);
                path = p.reverse();
                break search;
              }
              if (frag.verts.has(z) && !prev.has(z)) {
                prev.set(z, y);
                queue.push(z);
              }
            }
          }
        }
    }
    // Split the face along the path.
    const face = faces[fi];
    const a = path[0];
    const b = path[path.length - 1];
    const ia = face.indexOf(a);
    const ib = face.indexOf(b);
    const arc = (i, j) => {
      const out = [];
      for (let k = i; ; k = (k + 1) % face.length) {
        out.push(face[k]);
        if (k === j) break;
      }
      return out;
    };
    const inner = path.slice(1, -1);
    const f1 = [...arc(ia, ib), ...inner.slice().reverse()];
    const f2 = [...arc(ib, ia), ...inner];
    faces = [...faces.slice(0, fi), f1, f2, ...faces.slice(fi + 1)];
    for (const v of path) inH.add(v);
    for (const [u, v] of pairsOf(path).slice(0, -1)) {
      edgesH.add(key(u, v));
      allEmbedded.add(key(u, v));
    }
    paths++;
    counter.paths++;
    trace.push({ line: 9, edgeClass: { ...shown(), ...Object.fromEntries(edgeIds(G, pairsOf(path).slice(0, -1)).map((i) => [i, 'hot'])) }, note: `Draw the path ${faceText(graph, path)} inside that face, splitting it into ${faceText(graph, f1)} and ${faceText(graph, f2)}.` });
  }
  return { planar: true, faces, paths };
}

/**
 * Demoucron, Malgrange and Pertuiset (1964): grow a plane drawing one path
 * at a time, always into a face where it must go if any fragment is forced.
 * About O(V²) with care; this simple version recomputes fragments each time.
 */
export function solve(graph) {
  const G = simple(graph);
  const trace = createTrace(1500);
  const bl = blocks(G);
  const counter = { paths: 0 };
  const allEmbedded = new Set();
  trace.push({ line: 1, note: `${bl.length} biconnected block${bl.length === 1 ? '' : 's'}${bl.length ? ` (${bl.map((b) => b.length).join(', ')} edges)` : ''}. A graph is planar exactly when every block is.` });
  // rot[v]: v's neighbours in cyclic order, built block by block.
  const rot = Array.from({ length: G.n }, () => []);
  let blocksTested = 0;
  for (const block of bl) {
    if (block.length === 1) {
      const [u, v] = block[0];
      rot[u].push(v);
      rot[v].push(u);
      allEmbedded.add(u < v ? `${u},${v}` : `${v},${u}`);
      continue;
    }
    blocksTested++;
    const res = embedBlock(block, graph, G, trace, counter, allEmbedded);
    if (!res.planar) {
      return {
        planar: false,
        summary: { Answer: 'Not planar', Faces: '–', 'Paths added': counter.paths },
        trace: trace.finish({ line: 7, edgeClass: res.edgeClass, note: 'The red fragment has no face it can go in, so the graph is not planar. Green edges were drawn before it got stuck.' }),
      };
    }
    // Rotation at each vertex of the block, read off the faces: arriving from a, the face leaves to c.
    const succ = new Map();
    for (const f of res.faces)
      for (let i = 0; i < f.length; i++) {
        const [a, b, c] = [f[i], f[(i + 1) % f.length], f[(i + 2) % f.length]];
        if (!succ.has(b)) succ.set(b, new Map());
        succ.get(b).set(a, c);
      }
    for (const [v, m] of succ) {
      const start = m.keys().next().value;
      const order = [start];
      for (let x = m.get(start); x !== start; x = m.get(x)) order.push(x);
      rot[v].push(...order);
    }
  }
  const faces = facesOf(rot);
  const colours = {};
  faces.forEach((f, k) => faceEdgeIds(G, f).forEach((i) => (colours[i] ??= k)));
  return {
    planar: true,
    faces,
    summary: { Answer: 'Planar', Faces: faces.length, 'Paths added': counter.paths },
    trace: trace.finish({ line: 10, edgeColors: graph.edges.map((_, i) => colours[i] ?? -1), note: `Planar: ${blocksTested} block${blocksTested === 1 ? '' : 's'} embedded with ${counter.paths} path${counter.paths === 1 ? '' : 's'}. ${faces.length} face${faces.length === 1 ? '' : 's'}: ${faces.map((f) => faceText(graph, f)).join(', ')}.` }),
  };
}
