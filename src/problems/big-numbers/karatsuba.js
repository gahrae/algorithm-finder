// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { fromString, toString, trim, makeCounter, add, sub, shift, cmp } from './digits.js';

export const meta = { id: 'karatsuba', name: 'Karatsuba multiplication' };

export const pseudocode = [
  'karatsuba(x, y):',
  '    if x or y is short (one digit here): multiply by the schoolbook method',
  '    h ← half the length of the longer number, rounded up',
  '    split x = x₁·10^h + x₀ and y = y₁·10^h + y₀',
  '    z₂ ← karatsuba(x₁, y₁);  z₀ ← karatsuba(x₀, y₀)',
  '    z₁ ← z₂ + z₀ − karatsuba(x₁ − x₀, y₁ − y₀)   (signs tracked; one multiplication for the middle term)',
  '    return z₂·10^(2h) + z₁·10^h + z₀',
];

/**
 * Karatsuba's three-product split, in the subtractive form that keeps the
 * middle factors to h digits. Numbers shorter than `cutoff` digits (or with
 * one digit) are multiplied by the schoolbook method.
 */
export function multiply(a, b, { cutoff = 1, trace, detail = true } = {}) {
  const c = makeCounter();
  const calls = { n: 0, maxDepth: 0 };

  function schoolbook(x, y) {
    const r = new Array(x.length + y.length).fill(0);
    for (let j = 0; j < y.length; j++) {
      let carry = 0;
      for (let i = 0; i < x.length; i++) {
        const t = r[i + j] + x[i] * y[j] + carry;
        c.mults++;
        c.adds += 2;
        r[i + j] = t % 10;
        carry = Math.floor(t / 10);
      }
      r[j + x.length] = carry;
    }
    return trim(r);
  }

  function karatsuba(x, y, depth, role) {
    calls.n++;
    calls.maxDepth = Math.max(calls.maxDepth, depth);
    if (!x.length || !y.length) return [];
    const label = `${toString(x)} × ${toString(y)}`;
    if (Math.min(x.length, y.length) === 1 || Math.max(x.length, y.length) < cutoff) {
      const out = schoolbook(x, y);
      if (detail || depth <= 1) trace?.push({ line: 2, value: `${label} = ${toString(out)}`, caption: `${role}, depth ${depth}: small enough to multiply directly (${x.length * y.length} digit multiplication${x.length * y.length === 1 ? '' : 's'}).`, vars: { depth, 'digit mults': c.mults }, note: 'Base case: schoolbook multiplication.' });
      return out;
    }
    const h = Math.ceil(Math.max(x.length, y.length) / 2);
    const x0 = trim(x.slice(0, h));
    const x1 = trim(x.slice(h));
    const y0 = trim(y.slice(0, h));
    const y1 = trim(y.slice(h));
    if (detail || depth <= 2) trace?.push({ line: 4, value: label, caption: `${role}, depth ${depth}: split ${h} digits from the right: x₁ = ${toString(x1)}, x₀ = ${toString(x0)}, y₁ = ${toString(y1)}, y₀ = ${toString(y0)}.`, vars: { depth, h, 'digit mults': c.mults }, note: 'Three smaller products follow instead of four.' });
    const z2 = karatsuba(x1, y1, depth + 1, 'z₂ = x₁·y₁');
    const z0 = karatsuba(x0, y0, depth + 1, 'z₀ = x₀·y₀');
    const sx = cmp(x1, x0);
    const sy = cmp(y1, y0);
    const dx = sx >= 0 ? sub(x1, x0, c) : sub(x0, x1, c);
    const dy = sy >= 0 ? sub(y1, y0, c) : sub(y0, y1, c);
    const p = karatsuba(dx, dy, depth + 1, '(x₁ − x₀)(y₁ − y₀)');
    const both = add(z2, z0, c);
    const z1 = sx * sy > 0 ? sub(both, p, c) : sx * sy < 0 ? trim(add(both, p, c)) : both;
    const out = trim(add(add(shift(z2, 2 * h), shift(z1, h), c), z0, c));
    if (detail || depth <= 1) trace?.push({ line: 7, value: `${label} = ${toString(out)}`, caption: `${role}, depth ${depth}: z₂ = ${toString(z2)}, z₁ = ${toString(z1)}, z₀ = ${toString(z0)}.`, vars: { depth, 'digit mults': c.mults, 'digit adds': c.adds }, note: 'Combine: shift z₂ by 2h digits and z₁ by h digits, then add.' });
    return out;
  }

  const product = toString(karatsuba(fromString(a), fromString(b), 0, 'top'));
  return { product, c, calls };
}

export function result({ a = '', b = '' }, cutoff) {
  const trace = createTrace(1500);
  const x = String(a).replace(/^0+/, '');
  const y = String(b).replace(/^0+/, '');
  trace.push({ line: 1, value: `${x || 0} × ${y || 0}`, caption: `${x.length} digits × ${y.length} digits.`, note: 'Split, recurse three times, combine.' });
  const { product, c, calls } = multiply(a, b, { cutoff, trace, detail: Math.max(x.length, y.length) <= 16 });
  return {
    product,
    summary: { 'Digit multiplications': c.mults, 'Digit additions': c.adds, 'All digit operations': c.mults + c.adds, 'Recursive calls': calls.n },
    stats: c,
    trace: trace.finish({ line: 7, value: product, caption: `${c.mults} digit multiplications and ${c.adds} digit additions in ${calls.n} calls, recursion depth ${calls.maxDepth}.`, vars: { 'digit mults': c.mults, 'digit adds': c.adds }, note: `Product: ${product.length} digits.` }),
  };
}

export function solve(input) {
  return result(input, 1);
}
