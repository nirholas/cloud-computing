# Getting started with cloud-computing

A plain-language glossary of cloud computing, AI/ML, data, and infrastructure terms: 153 entries grouped by topic, each with a one-line explanation of what the term means and why it matters.

## Read it

Open the [README](../README.md) and browse the seven sections, or use the [documentation site](https://nirholas.github.io/cloud-computing/).

## Use the command-line lookup

```bash
git clone https://github.com/nirholas/cloud-computing.git
cd cloud-computing
node scripts/glossary.mjs define "Kubernetes"
```

This needs Node.js 22.20 or newer (or 24.5 and newer). There are no dependencies.

## Verify the install

```bash
node scripts/glossary.mjs check
npm test
```

`check` should print `ok: 153 terms, headings and JSON block agree`, and `npm test` should report every test passing.

## Next steps

- [Examples](./examples.md) shows each command and how to load the glossary from your own code.
- The [README](../README.md) is the complete reference.
- Found a problem? [Open an issue](https://github.com/nirholas/cloud-computing/issues).
