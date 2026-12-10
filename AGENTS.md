# cloud-computing Development Guidelines

> A plain-language glossary of cloud computing, AI/ML, data, and infrastructure terms.

## Project Overview

cloud-computing is a Markdown glossary with a small dependency-free Node.js CLI
(`scripts/glossary.mjs`). The whole glossary lives in `README.md`: 153 terms grouped under seven topic headings, with the
same content mirrored as a JSON block at the end of that file. There is no build step and no
dependency install. To validate a change run `node scripts/glossary.mjs check` (the JSON
block must parse and every entry in it must have a matching `###` heading above, and the
reverse) and `npm test`. When you add or remove a term, update both the heading and the JSON
block, and the term count stated in the README intro.

### Terminal Management

- **Always use background terminals** (`isBackground: true`) for every command so a terminal ID is returned
- **Always kill the terminal** after the command completes, whether it succeeds or fails — never leave terminals open
- Do not reuse foreground shell sessions — stale sessions block future terminal operations in Codespaces
- In GitHub Codespaces, agent-spawned terminals may be hidden — they still work. Do not assume a terminal is broken if you cannot see it
- If a terminal appears unresponsive, kill it and create a new one rather than retrying in the same terminal

## Contributing

- Follow the existing code style
- Test changes before submitting PRs
- Update documentation when adding features
- See [CONTRIBUTING.md](CONTRIBUTING.md) for full guidelines
