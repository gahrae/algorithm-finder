// "Download all": every algorithm's folder must run as it is under Node, and
// print the same answer the site computes.
import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { problemIds, problemFiles } from '../scripts/project.mjs';
import { exampleFiles, pickExample, runOn, toSource } from '../src/lib/example.js';
import { zip } from '../src/lib/zip.js';

const modules = import.meta.glob('/src/problems/*/index.js', { eager: true });
const root = process.cwd();
const load = async (path) => {
  try {
    return readFileSync(join(root, path), 'utf8');
  } catch {
    return undefined;
  }
};
const only = process.env.PROBLEMS?.split(',').map((s) => s.trim()).filter(Boolean);
const answerOf = (res) => {
  const { trace, ...answer } = res;
  return JSON.stringify(answer);
};

describe('example input printer', () => {
  it('prints values that read back as the same value', () => {
    for (const v of [[], {}, [1, 2, 3], { a: 1, 'b-c': [{ x: 1, y: 2 }] }, Array.from({ length: 300 }, (_, i) => i * 1.5), { s: 'it\'s "quoted"\n', n: null, t: true, inf: Infinity }]) {
      expect(new Function(`return ${toSource(v)};`)()).toEqual(v);
    }
  });

  it('wraps long lists', () => {
    const lines = toSource({ values: Array.from({ length: 200 }, (_, i) => i) }).split('\n');
    expect(lines.length).toBeGreaterThan(5);
    for (const l of lines) expect(l.length).toBeLessThanOrEqual(90);
  });
});

describe('zip', () => {
  it('makes a zip that unzip accepts', () => {
    const dir = mkdtempSync(join(tmpdir(), 'af-zip-'));
    try {
      const file = join(dir, 'x.zip');
      writeFileSync(file, zip([{ name: 'a/one.txt', text: 'hello' }, { name: 'a/two.js', text: 'export const é = "ü";\n' }]));
      let out;
      try {
        out = execFileSync('unzip', ['-t', file], { encoding: 'utf8' });
      } catch (e) {
        if (e.code === 'ENOENT') return; // no unzip here
        throw e;
      }
      expect(out).toContain('No errors detected');
      expect(execFileSync('unzip', ['-p', file, 'a/two.js'], { encoding: 'utf8' })).toBe('export const é = "ü";\n');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('download folders', () => {
  it('every algorithm has an example, and its usage.js runs under Node with the same answer', async () => {
    // DOWNLOAD_DIR=/some/dir keeps the folders there for a look.
    const keep = process.env.DOWNLOAD_DIR;
    const dir = keep ?? mkdtempSync(join(tmpdir(), 'af-download-'));
    try {
      const expected = {};
      for (const id of problemIds(root).filter((p) => !only || only.includes(p))) {
        const pm = modules[`/src/problems/${id}/index.js`];
        const files = problemFiles(root, id);
        const problem = JSON.parse(readFileSync(files.problem, 'utf8'));
        for (const algo of pm.algorithms) {
          const content = JSON.parse(readFileSync(`${files.dir}/${algo.meta.id}.json`, 'utf8'));
          if (content.example) expect(pm.presets.map((p) => p.id), `${id}/${algo.meta.id} example`).toContain(content.example);
          const example = pickExample(pm, algo, content.example);
          expect(example, `${id}/${algo.meta.id} accepts no example input`).toBeTruthy();
          if (content.example) expect(example.preset.id, `${id}/${algo.meta.id} refuses its chosen example`).toBe(content.example);
          const out = await exampleFiles({
            problemId: id,
            problemName: problem.name,
            kind: pm.kind,
            algoId: algo.meta.id,
            algoName: content.name,
            code: readFileSync(`${files.dir}/${algo.meta.id}.js`, 'utf8'),
            load,
            example,
            pageUrl: `https://example.org/problem/${id}/${algo.meta.id}/`,
          });
          for (const f of out) {
            mkdirSync(dirname(join(dir, f.name)), { recursive: true });
            writeFileSync(join(dir, f.name), f.text);
          }
          expected[`${id}-${algo.meta.id}`] = answerOf(runOn(pm.kind, algo, example.input));
        }
      }
      // One Node process imports every usage.js in turn and reports what it printed.
      const runner = join(dir, 'run-all.mjs');
      writeFileSync(
        runner,
        `const out = {};
for (const folder of ${JSON.stringify(Object.keys(expected))}) {
  const logged = [];
  console.dir = console.log = (...a) => logged.push(a);
  try {
    const m = await import('./' + folder + '/usage.js');
    const { trace, ...answer } = m.result;
    out[folder] = { answer: JSON.stringify(answer), printed: logged.length };
  } catch (e) {
    out[folder] = { error: String(e.stack ?? e) };
  }
}
process.stdout.write(JSON.stringify(out));`,
      );
      const results = JSON.parse(execFileSync(process.execPath, [runner], { encoding: 'utf8', maxBuffer: 1 << 28 }));
      for (const [folder, answer] of Object.entries(expected)) {
        expect(results[folder].error, folder).toBeUndefined();
        expect(results[folder].printed, `${folder} prints the answer`).toBeGreaterThan(0);
        expect(results[folder].answer, `${folder} answer`).toBe(answer);
      }
      expect(Object.keys(results).length).toBe(Object.keys(expected).length);
    } finally {
      if (!keep) rmSync(dir, { recursive: true, force: true });
    }
  }, 120000);
});
