// Automatic checks run on a draft algorithm from the draft page. Every
// problem's example inputs are used, and each answer goes through the
// problem's own validate() and compare() from its index.js.
// Each row: { name, status: 'pass'|'warn'|'fail'|'info', detail, ms }
import { pickExample } from '../lib/example.js';

function timed(fn) {
  const t0 = performance.now();
  try {
    return { value: fn(), ms: performance.now() - t0 };
  } catch (e) {
    return { thrown: e, ms: performance.now() - t0 };
  }
}

export function traceProblem(res, mod) {
  const steps = res?.trace?.steps;
  if (!Array.isArray(steps) || !steps.length) return 'no trace steps (use createTrace() and trace.finish())';
  const bad = steps.find((s) => !Number.isInteger(s.line) || s.line < 1 || s.line > mod.pseudocode.length);
  if (bad) return `a trace step has line ${bad.line}; lines must be 1 to ${mod.pseudocode.length}`;
  return null;
}

/**
 * @param {object} pm   the problem module (index.js)
 * @param {object} mod  the draft algorithm module
 * @param {(algo, input) => object} run   how the playground calls solve()
 * @param {string} [example]  the preset id chosen for usage.js, if any
 */
export function runChecks(pm, mod, run, example) {
  const cases = [...(pm.edgeCases?.() ?? []), ...pm.presets.map((p) => ({ name: p.name, input: p.input() }))];
  return [...cases.map(checkCase), usageCheck(pm, mod, example)];

  function checkCase(c) {
    const { value: res, thrown, ms } = timed(() => run(mod, structuredClone(c.input)));
    const row = { name: c.name, ms };
    if (thrown) return { ...row, status: 'fail', detail: `threw ${thrown.name}: ${thrown.message}` };
    if (res?.error) return { ...row, status: 'info', detail: `refused: ${res.error}` };
    const t = traceProblem(res, mod);
    if (t) return { ...row, status: 'fail', detail: t };
    const invalid = pm.validate?.(c.input, res);
    if (invalid) return { ...row, status: 'fail', detail: invalid };
    const cmp = pm.compare?.(c.input, res, mod);
    const steps = `${res.trace.steps.length} steps`;
    if (cmp) return { ...row, status: cmp.status, detail: `${cmp.detail}, ${steps}` };
    const summary = Object.entries(res.summary ?? {})
      .map(([k, v]) => `${k} ${v}`)
      .join(', ');
    return { ...row, status: 'pass', detail: [summary, steps].filter(Boolean).join(', ') };
  }
}

/** The download's usage.js needs an example input the algorithm accepts. */
function usageCheck(pm, mod, example) {
  const { value: picked, thrown, ms } = timed(() => pickExample(pm, mod, example));
  const row = { name: 'usage.js example (for Download all)', ms };
  if (thrown || !picked) return { ...row, status: 'fail', detail: 'it refuses or fails on every example input, so usage.js has nothing to run' };
  if (example && picked.preset.id !== example) return { ...row, status: 'fail', detail: `it refuses the chosen example "${example}"; usage.js would use "${picked.preset.name}" instead` };
  return { ...row, status: 'pass', detail: `runs on "${picked.preset.name}"` };
}
