// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the job scheduling page. Each claim links to one.

const jobs = (list) => ({ rows: list.map(([name, start, end, weight = 1]) => ({ name, start, end, weight })) });

export const presets = [
  {
    id: 'room-bookings',
    name: 'Meeting room requests (9)',
    input: () =>
      jobs([
        ['Standup', 9, 10, 1],
        ['Planning', 9, 12, 4],
        ['Review', 10, 11, 2],
        ['Lunch talk', 11, 13, 3],
        ['1:1', 12, 13, 1],
        ['Workshop', 13, 17, 5],
        ['Demo', 14, 15, 2],
        ['Retro', 15, 16, 2],
        ['Social', 16, 18, 1],
      ]),
  },
  {
    id: 'long-first',
    name: 'One long job starts first',
    input: () => jobs([['Long', 0, 10], ['A', 1, 3], ['B', 3, 5], ['C', 5, 7], ['D', 7, 9]]),
  },
  {
    id: 'short-bridge',
    name: 'A short job bridges two others',
    input: () => jobs([['Morning', 0, 6], ['Bridge', 5, 8], ['Afternoon', 7, 13]]),
  },
  {
    id: 'one-heavy',
    name: 'One valuable long job',
    input: () => jobs([['A', 0, 2, 1], ['B', 2, 4, 1], ['C', 4, 6, 1], ['Big', 0, 6, 10]]),
  },
  {
    id: 'random-14',
    name: '14 random jobs',
    input: () =>
      jobs([
        ['A', 0, 4, 3], ['B', 1, 3, 5], ['C', 2, 7, 6], ['D', 3, 5, 2], ['E', 4, 9, 7], ['F', 5, 6, 1], ['G', 6, 10, 4],
        ['H', 8, 11, 3], ['I', 9, 12, 8], ['J', 10, 13, 2], ['K', 11, 15, 6], ['L', 12, 14, 1], ['M', 13, 18, 9], ['N', 15, 17, 2],
      ]),
  },
];
