// Default results table for any problem: one row per algorithm, one column
// per key in the algorithm's `summary`, plus the problem's own check and the
// time taken. Problems with special needs export their own resultsTable.
import { h } from '../lib/dom.js';

const fmt = (v) => {
  if (typeof v === 'number') {
    if (v === Infinity) return '∞';
    if (v === -Infinity) return '−∞';
    return Number.isInteger(v) ? v.toLocaleString() : (Math.round(v * 1000) / 1000).toLocaleString();
  }
  if (Array.isArray(v)) return v.join(', ');
  if (typeof v === 'boolean') return v ? 'yes' : 'no';
  return v ?? '–';
};

/**
 * @param {object} pm  the problem module; uses pm.check(input, res, all) if present,
 *                     which returns { ok: boolean, text: string } or null
 */
export function genericResults(pm) {
  return function resultsTable(input, rows) {
    const cols = [];
    for (const { res } of rows) for (const k of Object.keys(res?.summary ?? {})) if (!cols.includes(k)) cols.push(k);
    const all = rows.map((r) => r.res);
    const checks = rows.map(({ res }) => (res && !res.error && pm.check ? pm.check(input, res, all) : null));
    const hasCheck = checks.some(Boolean);
    const table = h(
      'table.data',
      h('thead', h('tr', h('th', 'Algorithm'), cols.map((c) => h('th.num', c)), hasCheck ? h('th', 'Check') : null, h('th.num', { title: 'Includes recording the trace' }, 'Time (ms)'))),
      h(
        'tbody',
        rows.map(({ algo, res, ms }, i) =>
          res?.error
            ? h('tr', h('td', algo.meta.name), h('td.warn', { colspan: cols.length + (hasCheck ? 2 : 1) }, res.error))
            : h(
                'tr',
                h('td', algo.meta.name),
                cols.map((c) => h('td.num', fmt(res?.summary?.[c]))),
                hasCheck ? h('td', { class: checks[i] ? (checks[i].ok ? 'ok' : 'warn') : '' }, checks[i]?.text ?? '') : null,
                h('td.num', ms.toFixed(1)),
              ),
        ),
      ),
    );
    const note = pm.resultsNote?.(input, all);
    return h('div.table-wrap', table, note ? h('p.muted.small', note) : null);
  };
}
