// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Runs a generator and measures its output the same way for every
// algorithm: die-roll counts with Pearson's chi-squared statistic, how
// often consecutive raw outputs switch between odd and even, and whether
// the internal state repeats.
import { createTrace } from '../../lib/trace.js';

export const FACES = 6;
/** Chi-squared value above which a fair die is rejected at p < 0.05 (5 degrees of freedom). */
export const CHI2_5PCT = 11.07;
export const MAX_COUNT = 5000;

export function chiSquared(counts, total) {
  if (!total) return 0;
  const e = total / counts.length;
  return counts.reduce((s, o) => s + ((o - e) * (o - e)) / e, 0);
}

const round = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;

/**
 * gen: { init(seed) → state, next(state) → { state, raw, u, how } } where raw
 * is the integer output, u = raw scaled to [0, 1), and how a short note.
 */
export function runGenerator(gen, { seed = 1, count = 0 }, lines) {
  const n = Math.max(0, Math.min(MAX_COUNT, Math.floor(count)));
  const trace = createTrace(1500);
  const counts = new Array(FACES).fill(0);
  const values = [];
  const raws = [];
  const seen = new Map();
  let state = gen.init(seed);
  let repeat = null;
  let alternations = 0;
  seen.set(key(state), 0);
  trace.push({ line: lines.init, values, counts: [...counts], upto: 0, value: String(gen.show(state)), caption: `Starting state from seed ${seed}.`, note: gen.initNote ?? 'Set the starting state from the seed.' });
  for (let i = 0; i < n; i++) {
    const out = gen.next(state);
    state = out.state;
    values.push(out.u);
    raws.push(out.raw);
    const face = Math.min(FACES - 1, Math.floor(out.u * FACES));
    counts[face]++;
    if (i > 0 && (raws[i] & 1) !== (raws[i - 1] & 1)) alternations++;
    const k = key(state);
    if (repeat === null && seen.has(k)) repeat = { at: i + 1, cycle: i + 1 - seen.get(k) };
    else if (!seen.has(k)) seen.set(k, i + 1);
    if (i < 40 || (i + 1) % 50 === 0 || (repeat && repeat.at === i + 1)) {
      trace.push({
        line: lines.step,
        values,
        counts: [...counts],
        upto: i + 1,
        value: String(out.raw),
        caption: `Output ${i + 1}: ${out.how}`,
        items: raws.slice(Math.max(0, i - 11), i + 1).map((r, j, arr) => ({ text: String(r), cls: j === arr.length - 1 ? 'hot' : r % 2 ? 'accent' : null })),
        vars: { 'die face': face + 1, odd: out.raw % 2 ? 'yes' : 'no' },
        note: repeat && repeat.at === i + 1 ? `The state has been seen before: from here the outputs repeat with a cycle of length ${repeat.cycle}.` : `Rolls a ${face + 1}.`,
      });
    }
  }
  const chi = round(chiSquared(counts, n));
  const alt = n > 1 ? round((100 * alternations) / (n - 1), 1) : 0;
  const summary = {
    'Chi-squared (die)': chi,
    'Odd/even switches (%)': alt,
    'Repeats after': repeat ? repeat.at : 'no repeat',
    'Distinct outputs': new Set(raws).size,
  };
  return {
    values,
    stats: { counts, chi, alternation: alt, repeat, distinct: summary['Distinct outputs'] },
    summary,
    trace: trace.finish({
      line: lines.done,
      values,
      counts: [...counts],
      upto: n,
      value: n ? `${n} outputs` : 'no outputs',
      caption: `Die faces ${counts.join(', ')}: chi-squared ${chi} (a fair die is rejected above ${CHI2_5PCT} at p < 0.05).`,
      vars: { 'chi-squared': chi, 'odd/even switches %': alt },
      note: repeat ? `The state repeated after ${repeat.at} outputs (cycle length ${repeat.cycle}).` : `${n} outputs with no repeated state.`,
    }),
  };
}

const key = (s) => (Array.isArray(s) ? s.join(',') : String(s));
