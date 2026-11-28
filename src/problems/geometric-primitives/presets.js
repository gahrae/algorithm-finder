// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the robust geometric primitives page. Point 0 is p, the
// point being classified; points 1 and 2 are q and r, which give the line.
// The first two are Kettner et al.'s classroom examples scaled by 16, a power
// of two, so every floating-point rounding happens exactly as in the paper.

export const presets = [
  { id: 'kettner-a', name: 'Nearly collinear, simple coordinates', input: () => [{ x: 8, y: 8 }, { x: 192, y: 192 }, { x: 384, y: 384 }] },
  { id: 'kettner-c', name: 'Nearly collinear, decimal coordinates', input: () => [{ x: 8, y: 8 }, { x: 8.8000000000000007 * 16, y: 8.8000000000000007 * 16 }, { x: 12.1 * 16, y: 12.1 * 16 }] },
  { id: 'sign-flip', name: 'Plain floating point picks the wrong side', input: () => [{ x: 8 + 2 ** -46, y: 8 }, { x: 8.8000000000000007 * 16, y: 8.8000000000000007 * 16 }, { x: 12.1 * 16, y: 12.1 * 16 }] },
  { id: 'hair-off', name: 'p a trillionth off the line', input: () => [{ x: 300, y: 200.000000000001 }, { x: 100, y: 100 }, { x: 500, y: 300 }] },
  { id: 'clear', name: 'Clearly to one side', input: () => [{ x: 250, y: 120 }, { x: 100, y: 300 }, { x: 500, y: 200 }] },
  { id: 'collinear-integers', name: 'Exactly on the line, whole numbers', input: () => [{ x: 300, y: 200 }, { x: 100, y: 100 }, { x: 500, y: 300 }] },
];
