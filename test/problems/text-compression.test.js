// Every number quoted in the text compression page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/text-compression/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const bits = (algo, preset) => run(algo, preset).bits;

describe('text compression claims', () => {
  it('every answer decompresses to the original', () => {
    for (const p of pm.presets) for (const a of pm.algorithms) expect(pm.validate(p.input(), a.solve(p.input())), `${a.meta.id} on ${p.id}`).toBeNull();
  });
  it('long runs: RLE 5 runs, 80 bits from 1,440; Huffman 199 with 180 data bits; LZ77 300', () => {
    expect(run('run-length', 'runs').summary).toMatchObject({ Runs: 5, 'Compressed bits': 80, 'Original bits': 1440 });
    expect(bits('huffman', 'runs')).toBe(199);
    expect(run('huffman', 'runs').summary['Data bits']).toBe(180);
    expect(bits('lz77', 'runs')).toBe(300);
  });
  it('English: 85 chars, RLE 82 runs and 1,312 bits; Huffman 635 smallest; LZ77 940; LZW 675', () => {
    expect(pm.presets.find((p) => p.id === 'english').input().text.length).toBe(85);
    expect(run('run-length', 'english').summary).toMatchObject({ Runs: 82, 'Compressed bits': 1312, 'Original bits': 680 });
    expect(bits('huffman', 'english')).toBe(635);
    expect(bits('lz77', 'english')).toBe(940);
    expect(bits('lzw', 'english')).toBe(675);
  });
  it('repeated phrase: RLE 1,920 from 960; LZ77 18 triples and 360, smallest; Huffman 409', () => {
    expect(run('run-length', 'repeated').summary).toMatchObject({ 'Compressed bits': 1920, 'Original bits': 960 });
    expect(run('lz77', 'repeated').summary).toMatchObject({ Triples: 18, 'Compressed bits': 360 });
    expect(bits('huffman', 'repeated')).toBe(409);
    expect(Math.min(...pm.algorithms.map((a) => bits(a.meta.id, 'repeated')))).toBe(360);
  });
  it('DNA: Huffman 400 data bits + 39 tree bits; LZW 828', () => {
    expect(run('huffman', 'dna').summary).toMatchObject({ 'Data bits': 400, 'Tree bits': 39, 'Compressed bits': 439, 'Original bits': 1600 });
    expect(bits('lzw', 'dna')).toBe(828);
  });
  it('TOBEORNOT: LZW 16 codes, 144 bits from 192', () => {
    expect(run('lzw', 'tobe').summary).toMatchObject({ Codes: 16, 'Compressed bits': 144, 'Original bits': 192 });
  });
  it('all different: every method expands; LZW 324 least; Huffman tree 359, total 547 of 288', () => {
    for (const a of pm.algorithms) expect(bits(a.meta.id, 'all-different')).toBeGreaterThan(288);
    expect(bits('lzw', 'all-different')).toBe(324);
    expect(run('huffman', 'all-different').summary).toMatchObject({ 'Tree bits': 359, 'Compressed bits': 547 });
    expect(Math.min(...pm.algorithms.map((a) => bits(a.meta.id, 'all-different')))).toBe(324);
  });
});
