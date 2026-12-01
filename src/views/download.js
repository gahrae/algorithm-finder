// "Download all" and the usage.js preview, shared by the problem page and
// the draft page. The builder and zip writer load on first use.
import { h } from '../lib/dom.js';
import { url } from '../lib/router.js';
import { loadSource } from '../lib/source-text.js';

/**
 * @param {object} o
 * @param {object} o.pm          the problem module (index.js)
 * @param {object} o.problem     the problem's content ({ id, name })
 * @param {object} o.algo        the algorithm module ({ meta, pseudocode, solve })
 * @param {string} o.name        the algorithm's display name
 * @param {() => string} o.code  the algorithm file's text (a function, so a draft can change)
 * @param {() => string} [o.preferred]  preset id chosen for the example, if any
 */
export function exampleTools({ pm, problem, algo, name, code, preferred = () => undefined }) {
  const getAlgo = typeof algo === 'function' ? algo : () => algo;
  const pageUrl = () => new URL(url(`/problem/${problem.id}/${getAlgo().meta.id}/`), location.origin).href;

  async function build() {
    const mod = getAlgo();
    if (!mod) throw new Error('The code does not load yet.');
    const { pickExample, exampleFiles } = await import('../lib/example.js');
    const example = pickExample(pm, mod, preferred());
    if (!example) throw new Error('It refuses or fails on every example input, so there is nothing to show in usage.js.');
    return exampleFiles({ problemId: problem.id, problemName: problem.name, kind: pm.kind, algoId: mod.meta.id, algoName: name(), code: code(), load: loadSource, example, pageUrl: pageUrl(), everyday: !!mod.meta.everyday });
  }

  const status = h('span.small.muted', { role: 'status' });
  const btn = h('button.btn', { type: 'button', title: 'A folder you can run: the code, its helpers, usage.js, index.html and a README' }, 'Download all (.zip)');
  btn.addEventListener('click', async () => {
    status.textContent = '';
    try {
      const files = await build();
      const { zip } = await import('../lib/zip.js');
      const folder = files[0].name.split('/')[0];
      const href = URL.createObjectURL(new Blob([zip(files)], { type: 'application/zip' }));
      const a = h('a', { href, download: `${folder}.zip` });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch (e) {
      status.textContent = `Not downloaded: ${e.message}`;
    }
  });

  /** Fills `el` with the usage.js text. */
  async function showUsage(el) {
    try {
      const files = await build();
      el.textContent = files.find((f) => f.name.endsWith('/usage.js')).text;
    } catch (e) {
      el.textContent = `// ${e.message}`;
    }
  }

  return { button: btn, status, showUsage, build };
}
