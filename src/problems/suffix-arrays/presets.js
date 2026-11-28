// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the suffix array page: a text and the queries to look
// up in it. Each "works well" / "falls short" claim links to one of these.

export const presets = [
  { id: 'banana', name: 'banana (small enough to see the trie)', input: () => ({ text: 'banana', patterns: 'ana na ban x' }) },
  { id: 'english', name: 'English text, five queries', input: () => ({ text: 'she sells sea shells by the sea shore', patterns: 'sea she shells sh ore' }) },
  { id: 'one-query', name: 'English text, one query', input: () => ({ text: 'she sells sea shells by the sea shore', patterns: 'shore' }) },
  { id: 'repetitive', name: 'A run of one letter (40 times a)', input: () => ({ text: 'a'.repeat(40), patterns: 'aaaa' }) },
  { id: 'distinct', name: 'No repeated letters', input: () => ({ text: 'abcdefghijklmnopqrstuvwxyz', patterns: 'def xyz qrst' }) },
  { id: 'dna', name: 'DNA, many queries', input: () => ({ text: 'GATTACAGATTACCAGGATCAGATTGACCATTAG', patterns: 'GATT ACA TTAG CAG GGG ATTA GAC TAC' }) },
];
