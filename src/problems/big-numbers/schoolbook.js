// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { fromString, toString, trim, makeCounter } from './digits.js';

export const meta = { id: 'schoolbook', name: 'Schoolbook (long) multiplication' };

export const pseudocode = [
  'result ← n + m zeros',
  'for j ← 0 to m − 1:   (each digit of y, from the right)',
  '    carry ← 0',
  '    for i ← 0 to n − 1:   (each digit of x)',
  '        t ← result[i + j] + x[i] · y[j] + carry   (one digit multiplication, two additions)',
  '        result[i + j] ← t mod 10;  carry ← ⌊t / 10⌋',
  '    result[j + n] ← carry',
  'return result',
];

/** Multiply every digit of x by every digit of y: n · m digit multiplications. */
export function solve({ a = '', b = '' }) {
  const x = fromString(a);
  const y = fromString(b);
  const n = x.length;
  const m = y.length;
  const c = makeCounter();
  const trace = createTrace(1500);
  const r = new Array(n + m).fill(0);
  const width = n + m;
  const rows = [];
  const showTable = width <= 40 && m <= 30;
  const table = () => ({ title: 'Partial products, one row per digit of the second number', rows: rows.map((rw) => rw.label), cells: rows.map((rw) => rw.cells) });
  trace.push({ line: 1, value: `${toString(x)} × ${toString(y)}`, caption: `${n} digits × ${m} digits: expect ${n * m} digit multiplications.`, note: 'Start with a row of zeros for the result.' });
  for (let j = 0; j < m; j++) {
    let carry = 0;
    for (let i = 0; i < n; i++) {
      const t = r[i + j] + x[i] * y[j] + carry;
      c.mults++;
      c.adds += 2;
      r[i + j] = t % 10;
      carry = Math.floor(t / 10);
    }
    r[j + n] = carry;
    if (showTable) {
      const pp = toString(trim(mulDigit(x, y[j])));
      const cells = new Array(width).fill('');
      const digits = pp === '0' ? ['0'] : [...pp];
      digits.forEach((d, k) => (cells[width - j - digits.length + k] = d));
      rows.push({ label: `× ${y[j]}`, cells });
    }
    trace.push({ line: 7, value: toString(trim([...r])), caption: `Running total after digit ${j + 1} of ${m} (${y[j]}).`, table: showTable ? table() : undefined, vars: { j, 'digit mults': c.mults }, note: `Multiply ${toString(x)} by the digit ${y[j]}, shifted ${j} place${j === 1 ? '' : 's'}, and add it in: ${n} more digit multiplications.` });
  }
  const product = toString(trim(r));
  return {
    product,
    summary: { 'Digit multiplications': c.mults, 'Digit additions': c.adds, 'All digit operations': c.mults + c.adds },
    stats: c,
    trace: trace.finish({ line: 8, value: product, caption: `${c.mults} digit multiplications.`, table: showTable && rows.length ? table() : undefined, vars: { 'digit mults': c.mults, 'digit adds': c.adds }, note: `Product: ${product.length} digits.` }),
  };
}

// Only for drawing the partial-products table (not counted).
function mulDigit(x, d) {
  const out = [];
  let carry = 0;
  for (const xi of x) {
    const t = xi * d + carry;
    out.push(t % 10);
    carry = Math.floor(t / 10);
  }
  if (carry) out.push(carry);
  return out;
}
