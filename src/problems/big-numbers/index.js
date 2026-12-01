// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The big-number problem's code: algorithms (display order), input kind,
// example inputs and checks. Answers are checked against JavaScript's BigInt.
import * as schoolbook from './schoolbook.js';
import * as karatsuba from './karatsuba.js';
import * as karatsubaHybrid from './karatsuba-hybrid.js';
import { checkInput } from './digits.js';
import { randomDigits } from './presets.js';
import * as builtinBigint from './builtin-bigint.js';

export const algorithms = [schoolbook, karatsuba, karatsubaHybrid, builtinBigint];

export { presets } from './presets.js';

export const kind = 'number';
export const defaults = ['schoolbook', 'karatsuba'];

export const MAX_DIGITS = 400;
let seed = 100;

export const options = {
  params: [
    { key: 'a', label: 'First number', type: 'text' },
    { key: 'b', label: 'Second number', type: 'text' },
  ],
  generators: [
    ['Two 32-digit numbers', () => ({ a: randomDigits(32, seed++), b: randomDigits(32, seed++) })],
    ['Two 128-digit numbers', () => ({ a: randomDigits(128, seed++), b: randomDigits(128, seed++) })],
  ],
  validate: (input) => checkInput(input, MAX_DIGITS),
  hint: `Type two whole numbers (digits only, up to ${MAX_DIGITS} each). Each method counts its single-digit multiplications and additions.`,
};

export const edgeCases = () => [
  { name: 'both empty', input: { a: '', b: '' } },
  { name: 'zero times a number', input: { a: '0', b: '12345' } },
  { name: 'one digit each', input: { a: '7', b: '8' } },
  { name: 'leading zeros', input: { a: '000123', b: '0045' } },
  { name: 'one digit times many', input: { a: '9', b: '99999999' } },
  { name: 'powers of ten', input: { a: '1000000', b: '1000' } },
];

const big = (s) => BigInt(s && s.length ? s : '0');

/** Valid answer: the decimal string of the true product (checked with BigInt). */
export function validate(input, res) {
  const want = (big(input.a) * big(input.b)).toString();
  if (res.product !== want) return `product ${res.product} is not ${want}`;
  return null;
}

export function check(input, res) {
  return validate(input, res) ? { ok: false, text: 'Wrong product' } : { ok: true, text: 'Matches BigInt' };
}

export function resultsNote(input) {
  const n = input.a.replace(/^0+/, '').length;
  const m = input.b.replace(/^0+/, '').length;
  return n && m ? `${n} × ${m} digits. For reference, n · m = ${(n * m).toLocaleString()} and max(n, m)^1.585 ≈ ${Math.round(Math.max(n, m) ** Math.log2(3)).toLocaleString()}.` : null;
}
