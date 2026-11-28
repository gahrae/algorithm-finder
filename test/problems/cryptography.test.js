// Every number quoted in the cryptography page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/cryptography/index.js';
import { vigenere, keyShifts } from '../../src/problems/cryptography/common.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());

describe('cryptography claims', () => {
  it('Caesar shift 3: ATTACK AT DAWN becomes DWWDFN DW GDZQ and decrypts back', () => {
    const r = run('caesar', 'attack-at-dawn');
    expect(r.ciphertext).toBe('DWWDFN DW GDZQ');
    expect(r.decrypted).toBe('ATTACK AT DAWN');
  });
  it('Vigenère: helloworld with KEY gives rijvsuyvjn (Wikipedia tabula recta example)', () => {
    expect(vigenere('helloworld', keyShifts('KEY'))).toBe('rijvsuyvjn');
  });
  it('frequency attack breaks Caesar on the 12-letter message and on the 250-letter paragraph', () => {
    expect(run('caesar-break', 'attack-at-dawn')).toMatchObject({ foundKey: 3, recovered: true });
    expect(run('caesar-break', 'paragraph')).toMatchObject({ foundKey: 3, recovered: true });
    expect(run('caesar', 'paragraph').summary['Letters shifted']).toBe(250);
  });
  it('a single letter D is guessed as E (shift 25)', () => {
    expect(run('caesar-break', 'rsa-example')).toMatchObject({ foundKey: 25, decrypted: 'E', recovered: false });
  });
  it('Vigenère attack: recovers LEMON from the paragraph (length 5); fails on ATTACK AT DAWN (HEBKW) and on the 18-letter key (CSNXTO)', () => {
    const p = run('vigenere-break', 'paragraph');
    expect(p.summary['Key found']).toBe('LEMON');
    expect(p.recovered).toBe(true);
    const a = run('vigenere-break', 'attack-at-dawn');
    expect(a.summary['Key found']).toBe('HEBKW');
    expect(a.recovered).toBe(false);
    expect([...'ATTACK AT DAWN'].filter((c) => /[A-Z]/.test(c)).length).toBe(12);
    const l = run('vigenere-break', 'long-key');
    expect(l.summary['Key found']).toBe('CSNXTO');
    expect(l.recovered).toBe(false);
    expect('CRYPTOGRAPHYISHARD'.length).toBe(18);
    expect(Math.round(250 / 18)).toBe(14);
  });
  it('RSA: A (65) encrypts to 2790 with d = 413; 20 multiplications against 16 + 412 = 428', () => {
    const r = run('rsa', 'rsa-example');
    expect(r.ciphertext).toBe('2790');
    expect(r.summary.d).toBe(413);
    expect(r.summary.Multiplications).toBe(20);
    expect(16 + 412).toBe(428);
  });
  it('RSA without padding: both e letters of "see" become 1313', () => {
    expect(run('rsa', 'repeated-letters').ciphertext.split(' ').slice(0, 3)).toEqual(['1230', '1313', '1313']);
  });
});
