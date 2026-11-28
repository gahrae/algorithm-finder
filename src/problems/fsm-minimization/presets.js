// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example machines for the FSM minimization page, over the symbols 0 and 1.
// Row 1 is the start state.

const row = (state, accept, on0, on1) => ({ state, accept: accept ? 'yes' : 'no', on0, on1 });

/** "Contains 11", built wastefully: each state remembers the last two symbols and whether 11 was seen. */
function contains11() {
  const name = (seen, last) => `${seen ? 'Y' : 'N'}${last || 'ε'}`;
  const out = [];
  const seenStates = new Set();
  const queue = [[false, '']];
  while (queue.length) {
    const [seen, last] = queue.shift();
    const n = name(seen, last);
    if (seenStates.has(n)) continue;
    seenStates.add(n);
    const step = (ch) => {
      const l = (last + ch).slice(-2);
      return [seen || l === '11', l];
    };
    const [a, b] = [step('0'), step('1')];
    out.push(row(n, seen, name(...a), name(...b)));
    queue.push(a, b);
  }
  return out;
}

/** Counts the 1s modulo 6 and accepts when the count is even: 6 states where 2 will do. */
const parity6 = () => Array.from({ length: 6 }, (_, i) => row(`c${i}`, i % 2 === 0, `c${i}`, `c${(i + 1) % 6}`));

/** Binary numbers divisible by 3, read from the most significant bit. Already minimal. */
const div3 = () => [0, 1, 2].map((r) => row(`r${r}`, r === 0, `r${(2 * r) % 3}`, `r${(2 * r + 1) % 3}`));

/** A chain: 0 moves one step right, 1 stays. Accepts once nine 0s have been read. All 10 states differ. */
const chain = (n) => Array.from({ length: n }, (_, i) => row(`s${i}`, i === n - 1, `s${Math.min(i + 1, n - 1)}`, `s${i}`));

/** Accepts when the k-th symbol is 1. Small, but its reversal needs about 2^k states. */
function kthFromStart(k) {
  const out = Array.from({ length: k - 1 }, (_, i) => row(`p${i}`, false, `p${i + 1}`, `p${i + 1}`));
  out.push(row(`p${k - 1}`, false, 'no', 'yes'));
  out.push(row('yes', true, 'yes', 'yes'), row('no', false, 'no', 'no'));
  return out;
}

export const presets = [
  { id: 'contains-11', name: 'Contains 11 (built wastefully)', input: () => ({ rows: contains11() }) },
  { id: 'parity', name: 'Even number of 1s (6 states)', input: () => ({ rows: parity6() }) },
  {
    id: 'unreachable',
    name: 'With unreachable states',
    input: () => ({ rows: [row('A', false, 'B', 'A'), row('B', true, 'B', 'A'), row('C', true, 'D', 'C'), row('D', false, 'C', 'A'), row('E', true, 'E', 'E')] }),
  },
  { id: 'div3', name: 'Binary multiples of 3 (already minimal)', input: () => ({ rows: div3() }) },
  { id: 'chain', name: 'A chain of 10 states (Moore worst case)', input: () => ({ rows: chain(10) }) },
  { id: 'kth-symbol', name: '6th symbol is 1 (Brzozowski worst case)', input: () => ({ rows: kthFromStart(6) }) },
];
