import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { entries, parseHeadings, parseJsonBlock } from '../scripts/glossary.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const readme = read('README.md');
const html = read('docs/index.html');
const total = entries(parseJsonBlock(readme)).length;
const sections = [...parseHeadings(readme).values()].filter((s) => s.terms.length);
const termName = (t) => (typeof t === 'string' ? t : t.title || t.name);
const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

test('site has a canonical link and absolute Open Graph and Twitter images', () => {
  assert.match(html, /<link rel="canonical" href="https:\/\/nirholas\.github\.io\/cloud-computing\/">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/nirholas\.github\.io\/cloud-computing\/assets\/og-image\.png">/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
  assert.match(html, /<meta name="twitter:image" content="https:\/\//);
  assert.ok(readFileSync(join(root, 'docs/assets/og-image.png')).subarray(1, 4).toString() === 'PNG');
});

test('site states the same term count as the glossary', () => {
  assert.match(html, new RegExp(`\\b${total} (cloud computing|terms|cloud, AI/ML)`));
  assert.ok(!html.match(/\b(\d+) terms/g)?.some((m) => m !== `${total} terms` && !sections.some((s) => m === `${s.terms.length} terms`)));
});

test('site lists every glossary term under its section with the right count', () => {
  for (const s of sections) {
    assert.ok(html.includes(`Show the ${s.terms.length} terms`), `${s.title} count`);
    for (const t of s.terms) {
      const name = termName(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      assert.ok(html.includes(`<li>${name}</li>`), `missing term ${name}`);
    }
  }
});

test('JSON-LD parses and defines every term', () => {
  const block = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1];
  const graph = JSON.parse(block)['@graph'];
  const set = graph.find((n) => n['@type'] === 'DefinedTermSet');
  assert.equal(set.hasDefinedTerm.length, total);
  assert.ok(graph.some((n) => n['@type'] === 'SoftwareSourceCode'));
  const faq = graph.find((n) => n['@type'] === 'FAQPage');
  for (const q of faq.mainEntity) assert.ok(decode(html).includes(q.name), q.name);
});

test('sitemap and the site copy of llms.txt are present and in step with the root', () => {
  assert.match(read('docs/sitemap.xml'), /<loc>https:\/\/nirholas\.github\.io\/cloud-computing\/<\/loc>/);
  assert.equal(read('docs/llms.txt'), read('llms.txt'));
});

test('the README FAQ and the stated Node requirement match package.json', () => {
  const engines = JSON.parse(read('package.json')).engines.node;
  assert.equal(engines, '^22.20.0 || >=24.5.0');
  for (const text of [readme, read('docs/getting-started.md'), read('docs/examples.md'), html]) {
    assert.match(text, /Node\.js 22\.20 or newer/);
    assert.doesNotMatch(text, /Node\.js 18/);
  }
  const faq = readme.slice(readme.indexOf('## FAQ'), readme.indexOf('## Star History'));
  const n = (faq.match(/^### /gm) || []).length;
  assert.ok(n >= 5 && n <= 9, `FAQ has ${n} questions`);
});
