// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the Fourier transform page: complex numbers as
// { re, im }, roots of unity, and tables of results for the trace.
// Convention: X[k] = Σ_j x[j] · e^(−2πi·jk/n), as in most software.

export const C = (re, im = 0) => ({ re, im });
export const add = (a, b) => C(a.re + b.re, a.im + b.im);
export const sub = (a, b) => C(a.re - b.re, a.im - b.im);
export const mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
/** e^(−2πi·k/n) */
export const root = (k, n) => C(Math.cos((-2 * Math.PI * k) / n), Math.sin((-2 * Math.PI * k) / n));
export const abs = (z) => Math.hypot(z.re, z.im);

export const round = (v, d = 3) => {
  const r = Math.round(v * 10 ** d) / 10 ** d;
  return Object.is(r, -0) ? 0 : r;
};
export const show = (z) => {
  const re = round(z.re);
  const im = round(z.im);
  if (im === 0) return String(re);
  if (re === 0) return `${im}i`;
  return `${re} ${im < 0 ? '−' : '+'} ${Math.abs(im)}i`;
};

/** Table of results: one column per frequency k. */
export function spectrumTable(X, marks = {}, title = 'X[k]') {
  return {
    title,
    rows: ['Re', 'Im', '|X|'],
    cols: X.map((_, k) => k),
    cells: [X.map((z) => (z ? round(z.re) : '')), X.map((z) => (z ? round(z.im) : '')), X.map((z) => (z ? round(abs(z)) : ''))],
    marks,
  };
}

/** Final answer for any of the algorithms. */
export function answer(values, X, mults, trace, line, extra = {}) {
  const mags = X.map((z) => round(abs(z), 2));
  const peak = mags.length ? mags.indexOf(Math.max(...mags)) : -1;
  return {
    X,
    summary: { 'Complex multiplications': mults, ...extra },
    trace: trace.finish({
      line,
      array: mags,
      marks: peak >= 0 ? { [peak]: 'peak' } : {},
      table: spectrumTable(X),
      vars: { 'complex multiplications': mults },
      note: X.length ? `Done with ${mults} complex multiplications. The bars now show |X[k]|, the strength of frequency k.` : 'An empty input has an empty transform.',
    }),
  };
}
