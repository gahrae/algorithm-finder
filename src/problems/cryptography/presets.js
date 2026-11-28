// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the cryptography page. Each claim links to one.

const rsa = { p: 61, q: 53, e: 17 };

const paragraph =
  'It was a bright cold day in April, and the clocks were striking thirteen. Winston Smith, his chin nuzzled into his breast in an effort to escape the vile wind, slipped quickly through the glass doors of Victory Mansions, though not quickly enough to prevent a swirl of gritty dust from entering along with him.';

export const presets = [
  { id: 'paragraph', name: 'A paragraph of English', input: () => ({ text: paragraph, shift: 3, key: 'LEMON', ...rsa }) },
  { id: 'attack-at-dawn', name: 'ATTACK AT DAWN, key LEMON', input: () => ({ text: 'ATTACK AT DAWN', shift: 3, key: 'LEMON', ...rsa }) },
  { id: 'long-key', name: 'A paragraph with a long keyword', input: () => ({ text: paragraph, shift: 3, key: 'CRYPTOGRAPHYISHARD', ...rsa }) },
  { id: 'repeated-letters', name: 'Repeated letters (RSA without padding)', input: () => ({ text: 'see the green tree', shift: 3, key: 'LEMON', ...rsa }) },
  { id: 'rsa-example', name: "Wikipedia's RSA example (A = 65)", input: () => ({ text: 'A', shift: 3, key: 'LEMON', ...rsa }) },
];
