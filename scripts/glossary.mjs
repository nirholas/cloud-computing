#!/usr/bin/env node
// Reads the glossary in README.md and answers lookups from the command line.
// Usage:
//   node scripts/glossary.mjs check             validate the README (headings vs JSON block)
//   node scripts/glossary.mjs list [section]    list terms, optionally for one section
//   node scripts/glossary.mjs define <term>     print the entry for a term (case-insensitive)
//   node scripts/glossary.mjs search <text>     find terms whose name or description match
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const README = join(dirname(fileURLToPath(import.meta.url)), '..', 'README.md');

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

/** Parse the `##` sections and `###` term headings of the markdown body. */
export function parseHeadings(markdown) {
  const body = markdown.split(/^```json$/m)[0];
  const sections = new Map();
  let current = null;
  for (const line of body.split('\n')) {
    const h2 = /^## (.+)$/.exec(line);
    if (h2) {
      current = { title: h2[1].trim(), terms: [] };
      sections.set(slug(current.title), current);
      continue;
    }
    const h3 = /^### (.+)$/.exec(line);
    if (h3 && current) current.terms.push(h3[1].trim());
  }
  return sections;
}

/** Extract and parse the fenced JSON block that mirrors the glossary. */
export function parseJsonBlock(markdown) {
  const match = /^```json\n([\s\S]*?)\n```$/m.exec(markdown);
  if (!match) throw new Error('README.md has no ```json block');
  return JSON.parse(match[1]);
}

/** Flatten the JSON block into entries that carry their section key. */
export function entries(data) {
  return Object.entries(data).flatMap(([section, list]) =>
    list.map((e) => ({ section, ...e })),
  );
}

/** Return a list of human-readable problems; empty means the glossary is consistent. */
export function check(markdown) {
  const problems = [];
  const headings = parseHeadings(markdown);
  const data = parseJsonBlock(markdown);
  const seen = new Set();
  for (const [section, list] of Object.entries(data)) {
    const md = headings.get(section);
    if (!md) {
      problems.push(`JSON section "${section}" has no matching ## heading`);
      continue;
    }
    for (const e of list) {
      for (const key of ['topic', 'question', 'description']) {
        if (key === 'question' && e.question === null) continue;
        if (typeof e[key] !== 'string' || !e[key].trim()) {
          problems.push(`${section}: entry "${e.topic ?? '?'}" is missing "${key}"`);
        }
      }
      const id = `${section}/${e.topic}`;
      if (seen.has(id)) problems.push(`duplicate entry ${id}`);
      seen.add(id);
      if (!md.terms.includes(e.topic)) {
        problems.push(`${section}: "${e.topic}" is in the JSON block but has no ### heading`);
      }
    }
    for (const t of md.terms) {
      if (!list.some((e) => e.topic === t)) {
        problems.push(`${section}: "${t}" has a ### heading but is not in the JSON block`);
      }
    }
  }
  for (const [section, md] of headings) {
    if (md.terms.length > 0 && !(section in data)) {
      problems.push(`## ${md.title} has terms but no JSON section "${section}"`);
    }
  }
  return problems;
}

export function find(data, term) {
  const q = term.trim().toLowerCase();
  return entries(data).filter((e) => e.topic.toLowerCase() === q);
}

export function search(data, text) {
  const q = text.trim().toLowerCase();
  return entries(data).filter(
    (e) => e.topic.toLowerCase().includes(q) || e.description.toLowerCase().includes(q),
  );
}

function format(e) {
  return `${e.topic} [${e.section}]\n  ${e.question ? `${e.question}\n  ` : ''}${e.description}`;
}

function main(argv) {
  const [cmd, ...rest] = argv;
  const markdown = readFileSync(README, 'utf8');
  if (cmd === 'check') {
    const problems = check(markdown);
    const total = entries(parseJsonBlock(markdown)).length;
    if (problems.length) {
      console.error(problems.join('\n'));
      return 1;
    }
    console.log(`ok: ${total} terms, headings and JSON block agree`);
    return 0;
  }
  const data = parseJsonBlock(markdown);
  if (cmd === 'list') {
    const only = rest[0] ? slug(rest[0]) : null;
    const list = entries(data).filter((e) => !only || e.section === only);
    if (!list.length) {
      console.error(`no terms for section "${rest[0]}". Sections: ${Object.keys(data).join(', ')}`);
      return 1;
    }
    for (const e of list) console.log(`${e.section}\t${e.topic}`);
    return 0;
  }
  if (cmd === 'define' && rest.length) {
    const hits = find(data, rest.join(' '));
    if (!hits.length) {
      console.error(`no exact term "${rest.join(' ')}". Try: node scripts/glossary.mjs search "${rest.join(' ')}"`);
      return 1;
    }
    console.log(hits.map(format).join('\n\n'));
    return 0;
  }
  if (cmd === 'search' && rest.length) {
    const hits = search(data, rest.join(' '));
    if (!hits.length) {
      console.error(`nothing matches "${rest.join(' ')}"`);
      return 1;
    }
    console.log(hits.map(format).join('\n\n'));
    return 0;
  }
  console.error('usage: node scripts/glossary.mjs check | list [section] | define <term> | search <text>');
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = main(process.argv.slice(2));
}
