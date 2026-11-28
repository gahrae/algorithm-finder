// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The grid shared by the two raster methods: cells of CELL pixels over the
// 600 x 400 drawing area, and the ridge test that picks skeleton cells.
import { inside } from './polygon.js';

export const CELL = 8;
export const COLS = 600 / CELL;
export const ROWS = 400 / CELL;

export const centre = (c, r) => ({ x: (c + 0.5) * CELL, y: (r + 0.5) * CELL });

/** in[r][c] is true when the cell's centre is inside the polygon. */
export function rasterise(poly) {
  return Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, c) => inside(centre(c, r), poly)));
}

/**
 * A cell is on the ridge when its distance value is a peak along its row or
 * its column: at least both neighbours, and more than one of them. Flat runs
 * (equal on both sides) are not peaks.
 */
export function isRidge(D, r, c) {
  const v = D[r][c];
  if (v <= 0) return false;
  const at = (rr, cc) => (rr < 0 || cc < 0 || rr >= ROWS || cc >= COLS ? 0 : D[rr][cc]);
  const peak = (a, b) => v >= a && v >= b && (v > a || v > b);
  return peak(at(r, c - 1), at(r, c + 1)) || peak(at(r - 1, c), at(r + 1, c));
}
