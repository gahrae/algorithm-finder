// Every number quoted in the Matrix Multiplication page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/matrix-multiplication/index.js';
import { randomMatrix } from '../../src/problems/matrix-multiplication/presets.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const run = (id, preset) => algo(id).solve(pm.presets.find((p) => p.id === preset).input()).summary;

describe('matrix multiplication claims', () => {
  it('multiplications: naive x·y·z, Strassen 7^k', () => {
    expect(run('naive', 'two').Multiplications).toBe(8);
    expect(run('strassen', 'two').Multiplications).toBe(7);
    expect(run('strassen', 'two').Additions).toBe(18);
    expect(run('naive', 'eight').Multiplications).toBe(512);
    expect(run('strassen', 'eight').Multiplications).toBe(343);
    expect(run('naive', 'sixteen').Multiplications).toBe(4096);
    expect(run('strassen', 'sixteen').Multiplications).toBe(2401);
    expect(run('naive', 'rectangular').Multiplications).toBe(36);
  });
  it('Strassen additions: 18, 198, 1,674, 12,870', () => {
    expect(run('strassen', 'two').Additions).toBe(18);
    expect(run('strassen', 'four').Additions).toBe(198);
    expect(run('strassen', 'eight').Additions).toBe(1674);
    expect(run('strassen', 'sixteen').Additions).toBe(12870);
  });
  it('total operations: 8 × 8 naive 960 (448 additions) vs Strassen 2,017; 16 × 16 7,936 vs hybrid 8,656 vs Strassen 15,271', () => {
    expect(run('naive', 'eight')).toMatchObject({ Additions: 448, 'All operations': 960 });
    expect(run('strassen', 'eight')['All operations']).toBe(2017);
    expect(run('naive', 'sixteen')['All operations']).toBe(7936);
    expect(run('strassen-hybrid', 'sixteen')).toMatchObject({ Multiplications: 3136, Additions: 5520, 'All operations': 8656 });
    expect(run('strassen', 'sixteen')['All operations']).toBe(15271);
    expect(run('strassen-hybrid', 'eight')['All operations']).toBe(1072);
    for (const p of pm.presets) expect(run('naive', p.id)['All operations']).toBeLessThanOrEqual(Math.min(run('strassen', p.id)['All operations'], run('strassen-hybrid', p.id)['All operations']));
  });
  it('padding: 5 × 5 and 3 × 6 · 6 × 2 become 8 × 8 (343 multiplications) vs 125 and 36; hybrid 1,072 vs 225', () => {
    expect(run('strassen', 'five')).toMatchObject({ Multiplications: 343, 'Padded size': 8 });
    expect(run('naive', 'five')).toMatchObject({ Multiplications: 125, 'All operations': 225 });
    expect(run('strassen', 'rectangular')).toMatchObject({ Multiplications: 343, 'Padded size': 8 });
    expect(run('strassen-hybrid', 'five')['All operations']).toBe(1072);
  });
  it('the hybrid needs fewer operations than the triple loop at 64 × 64, but not at 32 × 32', () => {
    const ops = (id, n) => algo(id).solve({ A: randomMatrix(n, n, 7), B: randomMatrix(n, n, 8) }).summary['All operations'];
    expect(ops('strassen-hybrid', 32)).toBeGreaterThan(ops('naive', 32));
    expect(ops('strassen-hybrid', 64)).toBeLessThan(ops('naive', 64));
  });
});
