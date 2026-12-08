import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { check, entries, find, parseHeadings, parseJsonBlock, search } from '../scripts/glossary.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readme = readFileSync(join(root, 'README.md'), 'utf8');
const cli = (...args) =>
  spawnSync(process.execPath, [join(root, 'scripts', 'glossary.mjs'), ...args], { encoding: 'utf8' });

test('the shipped README is internally consistent', () => {
  assert.deepEqual(check(readme), []);
});

test('the README claims the same number of terms as the JSON block holds', () => {
  const claimed = Number(/(\d+) entries grouped by topic/.exec(readme)[1]);
  assert.equal(entries(parseJsonBlock(readme)).length, claimed);
});

test('every ### heading is counted once across sections', () => {
  const headings = [...parseHeadings(readme).values()].reduce((n, s) => n + s.terms.length, 0);
  assert.equal(headings, entries(parseJsonBlock(readme)).length);
});

test('check reports a term that lost its JSON entry', () => {
  const md = '## Demo\n\n### Alpha\nText\n\n### Beta\nText\n\n```json\n' +
    JSON.stringify({ demo: [{ topic: 'Alpha', question: null, description: 'a' }] }) + '\n```\n';
  assert.deepEqual(check(md), ['demo: "Beta" has a ### heading but is not in the JSON block']);
});

test('check reports a JSON entry with no heading and a missing description', () => {
  const md = '## Demo\n\n### Alpha\nText\n\n```json\n' +
    JSON.stringify({ demo: [{ topic: 'Alpha', question: null }, { topic: 'Gamma', question: 'q', description: 'g' }] }) +
    '\n```\n';
  assert.deepEqual(check(md), [
    'demo: entry "Alpha" is missing "description"',
    'demo: "Gamma" is in the JSON block but has no ### heading',
  ]);
});

test('find is case-insensitive and exact; search matches descriptions', () => {
  const data = parseJsonBlock(readme);
  assert.equal(find(data, 'FEDERATED learning').length, 1);
  assert.equal(find(data, 'federated').length, 0);
  assert.ok(search(data, 'containerized').some((e) => e.topic === 'Kubernetes'));
});

test('cli: check exits 0 on the real README', () => {
  const r = cli('check');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ok: \d+ terms/);
});

test('cli: define prints the entry, and exits 1 for an unknown term', () => {
  const hit = cli('define', 'federated learning');
  assert.equal(hit.status, 0);
  assert.match(hit.stdout, /decentralized ML technique/);
  const miss = cli('define', 'no such term');
  assert.equal(miss.status, 1);
  assert.match(miss.stderr, /no exact term/);
});

test('cli: list rejects an unknown section and lists a known one', () => {
  assert.equal(cli('list', 'nonsense').status, 1);
  const r = cli('list', 'Databases');
  assert.equal(r.status, 0);
  assert.ok(r.stdout.split('\n').filter(Boolean).every((l) => l.startsWith('databases\t')));
});
