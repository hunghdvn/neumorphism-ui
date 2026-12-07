// Reads the invalid state Chromium exposes to assistive technology (CDP Accessibility domain).
// Usage (from the repo root): node docs/superpowers/reports/invalid-state/ax-invalid.mjs <page>
//   probe       plain HTML: does aria-invalid="false" win over the inferred invalid state?
//   components  the library's form controls (run `pnpm build` first)
// Prints `case | expected | invalid` and exits with 1 when a row does not match.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const mode = process.argv[2];
if (mode !== 'probe' && mode !== 'components') {
  console.error('usage: ax-invalid.mjs probe|components');
  process.exit(2);
}
const repo = process.cwd();
const require = createRequire(resolve(repo, 'package.json'));
const { chromium } = require('@playwright/test');

const files = {
  '/': ['text/html', readFileSync(resolve(import.meta.dirname, `${mode}.html`))],
};
if (mode === 'components') {
  files['/neu.css'] = ['text/css', readFileSync(resolve(repo, 'packages/tokens/neu.css'))];
  files['/neu.min.js'] = [
    'text/javascript',
    readFileSync(resolve(repo, 'packages/elements/cdn/neu.min.js')),
  ];
}
const server = createServer((req, res) => {
  const file = files[req.url.split('?')[0]];
  if (!file) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': file[0] }).end(file[1]);
}).listen(0);

const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction(() => window.__ready === true);
const cdp = await page.context().newCDPSession(page);
await cdp.send('Accessibility.enable');

/** The invalid state of the element an expression returns: 'true' or 'false'. */
async function invalidOf(expression) {
  const { result } = await cdp.send('Runtime.evaluate', { expression });
  if (!result.objectId) throw new Error(`no element for ${expression}`);
  const { nodes } = await cdp.send('Accessibility.getPartialAXTree', {
    objectId: result.objectId,
    fetchRelatives: false,
  });
  const value = nodes[0]?.properties?.find((p) => p.name === 'invalid')?.value?.value;
  return value && value !== 'false' ? 'true' : 'false';
}

const rows = [];
if (mode === 'probe') {
  const cases = await page.evaluate(() =>
    [...document.querySelectorAll('[data-expect]')].map((el) => [el.id, el.dataset.expect]),
  );
  for (const [id, expected] of cases) {
    const el = `document.getElementById(${JSON.stringify(id)})`;
    const target = `(${el}.dataset.target === 'shadow' ? ${el}.shadowRoot.querySelector('input') : ${el})`;
    rows.push([id, expected, await invalidOf(target)]);
  }
} else {
  // The element users focus: the inner control, the combobox, or the host itself.
  const focusNode = {
    'text-field': "shadowRoot.querySelector('input')",
    textarea: "shadowRoot.querySelector('textarea')",
    'number-field': "shadowRoot.querySelector('input')",
    select: 'shadowRoot.querySelector(\'[data-ref="combobox"]\')',
    checkbox: null,
    switch: null,
    'radio-group': null,
    slider: null,
  };
  const read = async (moment) => {
    for (const [id, node] of Object.entries(focusNode)) {
      const el = `document.getElementById(${JSON.stringify(id)})`;
      const expected = moment === 'after submit' ? 'true' : 'false';
      rows.push([`${id}, ${moment}`, expected, await invalidOf(node ? `${el}.${node}` : el)]);
    }
  };
  await read('at load');
  await page.click('button[type="submit"]');
  await read('after submit');
  // Put each control right, as a user or the page's script would.
  await page.evaluate(() => {
    const $ = (id) => document.getElementById(id);
    $('text-field').value = 'a@b.co';
    $('textarea').value = 'Hello';
    $('number-field').value = '3';
    $('select').value = 'b';
    $('checkbox').checked = true;
    $('switch').setCustomValidity('');
    $('radio-group').value = 'm';
    $('slider').setCustomValidity('');
  });
  await read('after fix');
}

const width = Math.max(...rows.map((r) => r[0].length), 4);
console.log(`${'case'.padEnd(width)} | expected | invalid`);
let failed = 0;
for (const [id, expected, actual] of rows) {
  const ok = expected === actual;
  if (!ok) failed++;
  console.log(`${id.padEnd(width)} | ${expected.padEnd(8)} | ${actual}${ok ? '' : '   <-- MISMATCH'}`);
}
if (errors.length) console.log(`page errors: ${errors.join('; ')}`);
await browser.close();
server.close();
process.exit(failed || errors.length ? 1 : 0);
