// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'builtin-bigint', name: 'Built-in BigInt', everyday: true };

export const pseudocode = [
  "const x = BigInt(a)   (or write a literal such as 123n)",
  'const y = BigInt(b)',
  'const product = x * y',
  'return product.toString()',
];

/** JavaScript's own big integers. Not an algorithm: the engine does the arithmetic. */
export function solve({ a, b }) {
  if (!/^\d*$/.test(a ?? '') || !/^\d*$/.test(b ?? '')) return { error: 'Digits only, please.' };
  const trace = createTrace(10);
  const x = BigInt(a || '0');
  trace.push({ line: 1, value: `${x}n`, note: 'BigInt() turns the digit string into a big integer.' });
  const y = BigInt(b || '0');
  trace.push({ line: 2, value: `${y}n`, note: 'Both operands must be BigInts: mixing a BigInt and a Number in * throws a TypeError.' });
  const product = x * y;
  trace.push({ line: 3, value: `${product}n`, note: 'One * does the whole multiplication.' });
  const out = product.toString();
  return {
    product: out,
    summary: { Digits: out.length },
    trace: trace.finish({ line: 4, value: out, note: `The product has ${out.length} digit${out.length === 1 ? '' : 's'}.` }),
  };
}
