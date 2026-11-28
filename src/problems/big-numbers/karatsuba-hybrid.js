// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { result } from './karatsuba.js';

export const meta = { id: 'karatsuba-hybrid', name: 'Karatsuba with a schoolbook base case' };

export const CUTOFF = 12;

export const pseudocode = [
  'karatsuba(x, y):',
  `    if x or y has one digit, or both have fewer than ${CUTOFF}: multiply by the schoolbook method`,
  '    h ← half the length of the longer number, rounded up',
  '    split x = x₁·10^h + x₀ and y = y₁·10^h + y₀',
  '    z₂ ← karatsuba(x₁, y₁);  z₀ ← karatsuba(x₀, y₀)',
  '    z₁ ← z₂ + z₀ − karatsuba(x₁ − x₀, y₁ − y₀)   (signs tracked; one multiplication for the middle term)',
  '    return z₂·10^(2h) + z₁·10^h + z₀',
];

/** Karatsuba's split for long numbers, schoolbook once the pieces are short. */
export function solve(input) {
  return result(input, CUTOFF);
}
