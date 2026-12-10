# cloud-computing examples

Every command below runs from the repository root with Node.js 22.20 or newer (or 24.5 and newer). There is nothing to install.

## Look up one term

```bash
node scripts/glossary.mjs define "federated learning"
```

```text
Federated Learning [ai_and_ml]
  What is federated learning?
  Learn about federated learning, a decentralized ML technique that trains a model across devices while keeping data local.
```

`define` matches the whole term name, ignoring case. When nothing matches it exits with status 1 and suggests `search`.

## Search names and descriptions

```bash
node scripts/glossary.mjs search kubernetes
```

This prints every entry whose name or description contains the text, for example `Kubernetes` and `A Kubernetes Cluster`.

## List a section

```bash
node scripts/glossary.mjs list databases
```

Output is tab-separated (`section<TAB>term`), so it pipes cleanly into other tools:

```bash
node scripts/glossary.mjs list ai_and_ml | cut -f2 | sort
```

## Validate the glossary after an edit

```bash
node scripts/glossary.mjs check
```

The check confirms that the JSON block at the end of `README.md` parses, that every entry has a topic and description, and that each `###` heading has a matching JSON entry and the reverse. It exits 1 and prints each problem when they disagree. `npm test` runs the same check plus tests for the parser and the CLI.

## Use the glossary from your own code

The helpers in `scripts/glossary.mjs` are exported, so you can load the data in a Node script:

```js
import { readFileSync } from 'node:fs';
import { parseJsonBlock, entries, search } from './scripts/glossary.mjs';

const data = parseJsonBlock(readFileSync('README.md', 'utf8'));
console.log(entries(data).length); // 153
for (const e of search(data, 'containerized')) console.log(e.topic);
```

Or skip the helpers and read the JSON block directly: it is the last fenced `json` block in `README.md`, shaped as `{ "<section>": [{ "topic", "question", "description" }] }`. `question` is `null` for the few entries that have no question form.
