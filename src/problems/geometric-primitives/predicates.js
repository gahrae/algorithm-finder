// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Orientation tests for the robust geometric primitives page. Point 0 (p) is
// the point being classified; points 1 (q) and 2 (r) give the directed line.
// Every test returns the sign of det = (q.x − p.x)(r.y − p.y) − (q.y − p.y)(r.x − p.x),
// flipped so that +1 means p, q, r turn counterclockwise as drawn (y points down).

/** Plain floating-point determinant (before the screen flip). */
export function floatDet(p, q, r) {
  return (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
}

/** x = mantissa · 2^exponent exactly, with an integer (BigInt) mantissa. */
function decompose(x) {
  if (x === 0) return { m: 0n, e: 0 };
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, x);
  const bits = view.getBigUint64(0);
  const sign = bits >> 63n ? -1n : 1n;
  const expBits = Number((bits >> 52n) & 0x7ffn);
  const frac = bits & ((1n << 52n) - 1n);
  const m = expBits === 0 ? frac : frac | (1n << 52n); // subnormal or normal
  const e = (expBits === 0 ? 1 : expBits) - 1075;
  return { m: sign * m, e };
}

/**
 * Exact sign of det for any finite doubles: every double is an integer times
 * a power of two, so scaling all six coordinates by the same power of two
 * turns the determinant into an exact BigInt calculation.
 */
export function exactSign(p, q, r) {
  const parts = [p.x, p.y, q.x, q.y, r.x, r.y].map(decompose);
  const E = Math.min(...parts.filter((d) => d.m !== 0n).map((d) => d.e), 0);
  const [px, py, qx, qy, rx, ry] = parts.map((d) => d.m << BigInt(d.e - E));
  const det = (qx - px) * (ry - py) - (qy - py) * (rx - px);
  return -(det > 0n ? 1 : det < 0n ? -1 : 0) || 0;
}

/** Turn a determinant into the on-screen sign: +1 counterclockwise as drawn. */
export const screenSign = (det) => -Math.sign(det) || 0;

export const SIGN_TEXT = { 1: 'left (counterclockwise)', '-1': 'right (clockwise)', 0: 'on the line' };

/** The unit in the last place of x: the gap to the next larger double. */
export function ulp(x) {
  const a = Math.abs(x);
  if (a === 0) return Number.MIN_VALUE;
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, a);
  view.setBigUint64(0, view.getBigUint64(0) + 1n);
  return view.getFloat64(0) - a;
}

export const MAP = 16;

/**
 * A MAP × MAP sign map: p moved right by i and down by j units in the last
 * place, for i, j = 0 .. MAP − 1. Returns the step table and how many cells
 * disagree with the exact sign.
 */
export function signMap(p, q, r, test) {
  const u = Math.max(ulp(p.x), ulp(p.y));
  const cells = [];
  const marks = {};
  let wrong = 0;
  for (let j = 0; j < MAP; j++) {
    const row = [];
    for (let i = 0; i < MAP; i++) {
      const pp = { x: p.x + i * u, y: p.y + j * u };
      const s = test(pp, q, r);
      const truth = exactSign(pp, q, r);
      row.push(s > 0 ? '+' : s < 0 ? '−' : '0');
      if (s !== truth) {
        wrong++;
        marks[`${j},${i}`] = 'bad';
      } else marks[`${j},${i}`] = s > 0 ? 'accent' : s < 0 ? 'muted' : 'done';
    }
    cells.push(row);
  }
  return { table: { title: `Signs for point 0 nudged right (columns) and down (rows) by up to ${MAP - 1} units in the last place. Red cells disagree with the exact answer.`, cells, marks }, wrong };
}
