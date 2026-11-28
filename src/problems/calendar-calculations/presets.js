// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example dates for the calendar page. Each claim links to one.

const date = (year, month, day) => ({ year, month, day });

export const presets = [
  { id: 'y2k', name: '1 January 2000', input: () => date(2000, 1, 1) },
  { id: 'march-2000', name: '1 March 2000 (after a leap day)', input: () => date(2000, 3, 1) },
  { id: 'not-leap-1900', name: '1 March 1900 (1900 was not a leap year)', input: () => date(1900, 3, 1) },
  { id: 'rata-die', name: '13 August 2009', input: () => date(2009, 8, 13) },
  { id: 'doomsday-1966', name: '4 April 1966', input: () => date(1966, 4, 4) },
  { id: 'far-future', name: '31 December 9999', input: () => date(9999, 12, 31) },
];
