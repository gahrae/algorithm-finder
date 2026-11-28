// Automatic checks run on a draft algorithm from the authoring page.
// Each row: { name, status: 'pass'|'warn'|'fail'|'info', detail, ms }
import { tspPresets, graphPresets } from '../playground/presets.js';
import { distanceMatrix, tourLength, isValidTour } from '../algorithms/tsp/geometry.js';
import * as heldKarp from '../algorithms/tsp/held-karp.js';
import * as bellmanFord from '../algorithms/shortest-path/bellman-ford.js';
import { adjacency, pathWeight } from '../algorithms/shortest-path/graph.js';
import { mulberry32 } from '../lib/rng.js';

function timed(fn) {
  const t0 = performance.now();
  try {
    return { value: fn(), ms: performance.now() - t0 };
  } catch (e) {
    return { thrown: e, ms: performance.now() - t0 };
  }
}

function traceProblem(res, mod) {
  const steps = res?.trace?.steps;
  if (!Array.isArray(steps) || !steps.length) return 'no trace steps (use createTrace() and trace.finish())';
  const bad = steps.find((s) => !Number.isInteger(s.line) || s.line < 1 || s.line > mod.pseudocode.length);
  if (bad) return `a trace step has line ${bad.line}; lines must be 1 to ${mod.pseudocode.length}`;
  return null;
}

export function runChecks(problem, mod) {
  return problem === 'tsp' ? tspChecks(mod) : spChecks(mod);
}

function tspChecks(mod) {
  const rows = [];
  const r = mulberry32(9);
  const cases = [
    ...[0, 1, 2, 3].map((n) => ({ name: `${n} point${n === 1 ? '' : 's'}`, points: Array.from({ length: n }, () => ({ x: Math.round(r() * 500), y: Math.round(r() * 300) })) })),
    ...tspPresets.map((p) => ({ name: p.name, points: p.points() })),
  ];
  for (const c of cases) {
    const n = c.points.length;
    const { value: res, thrown, ms } = timed(() => mod.solve(c.points.map((p) => ({ ...p }))));
    const row = { name: c.name, ms };
    if (thrown) Object.assign(row, { status: 'fail', detail: `threw ${thrown.name}: ${thrown.message}` });
    else if (res?.error) Object.assign(row, { status: n > (mod.meta.maxN ?? Infinity) ? 'info' : 'warn', detail: `refused: ${res.error}` });
    else if (!isValidTour(res?.tour ?? [], n)) Object.assign(row, { status: 'fail', detail: 'tour must list every point index exactly once' });
    else {
      const actual = tourLength(res.tour, distanceMatrix(c.points));
      const t = traceProblem(res, mod);
      if (Math.abs(actual - res.length) > 1e-6) Object.assign(row, { status: 'fail', detail: `reported length ${res.length} but the tour measures ${actual.toFixed(3)}` });
      else if (t) Object.assign(row, { status: 'fail', detail: t });
      else {
        let detail = `length ${actual.toFixed(1)}, ${res.trace.steps.length} steps`;
        let status = 'pass';
        if (n >= 3 && n <= 12) {
          const opt = heldKarp.solve(c.points).length;
          const gap = ((actual - opt) / opt) * 100;
          detail += `, ${gap.toFixed(1)}% above optimum`;
          if (mod.meta.exact && gap > 1e-6) {
            status = 'fail';
            detail += ' (meta.exact is true, so it should be 0%)';
          }
        }
        Object.assign(row, { status, detail });
      }
    }
    rows.push(row);
  }
  return rows;
}

function spChecks(mod) {
  const rows = [];
  for (const p of graphPresets) {
    const g = p.graph();
    const { value: res, thrown, ms } = timed(() => mod.solve(structuredClone(g), g.s, g.t));
    const row = { name: p.name, ms };
    const ref = bellmanFord.solve(g, g.s, g.t);
    if (thrown) Object.assign(row, { status: 'fail', detail: `threw ${thrown.name}: ${thrown.message}` });
    else if (res?.error) Object.assign(row, { status: 'info', detail: `refused: ${res.error}` });
    else {
      const t = traceProblem(res, mod);
      const path = res?.path ?? [];
      const adj = adjacency(g);
      const brokenStep = path.findIndex((v, i) => i > 0 && !adj[path[i - 1]].some((a) => a.v === v));
      if (t) Object.assign(row, { status: 'fail', detail: t });
      else if (path.length && (path[0] !== g.s || path[path.length - 1] !== g.t)) Object.assign(row, { status: 'fail', detail: 'path must start at s and end at t' });
      else if (brokenStep > 0) Object.assign(row, { status: 'fail', detail: `path uses a missing edge ${path[brokenStep - 1]} → ${path[brokenStep]}` });
      else if (path.length && pathWeight(g, path) !== res.distance) Object.assign(row, { status: 'warn', detail: `distance ${res.distance} but the path weighs ${pathWeight(g, path)}` });
      else if (ref.negativeCycle) Object.assign(row, { status: 'info', detail: `negative cycle in this graph; returned ${res.distance}` });
      else if (res.distance === ref.distance) Object.assign(row, { status: 'pass', detail: `distance ${res.distance} (matches Bellman–Ford), ${res.trace.steps.length} steps` });
      else Object.assign(row, { status: 'warn', detail: `distance ${res.distance}; Bellman–Ford says ${ref.distance}. Fine only if this algorithm is meant to fail here.` });
    }
    rows.push(row);
  }
  return rows;
}
