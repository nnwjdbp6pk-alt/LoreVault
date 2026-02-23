# LoreVault

Phase 0–1 backend foundation for a local file-based worldbuilding manager.

## What is implemented

- Vault initialization with required/optional folder bootstrap.
- SQLite database initialization at `vault/_index/index.sqlite`.
- Required schema tables and FTS5 virtual table.
- Full indexing pipeline:
  - recursive markdown scan
  - frontmatter parsing and validation (`id`, `type`, `title`)
  - slug autogeneration
  - SHA256 content hashing
  - entities/events/relations/link upserts
  - wiki-link extraction (`[[slug]]`, `[[slug|label]]`) ignoring code blocks and inline code
  - link resolution pass + broken link reporting
- FTS search helper.
- Incremental-ready watcher skeleton (chokidar) for next phase.

## Project structure

```text
src/
  core/
    vault.ts
    db.ts
    parser.ts
    indexer.ts
    linkResolver.ts
    schema.sql
  utils/
    index.ts
  types/
    index.ts
  index.ts
scripts/
  example-usage.ts
```

## Install and run

```bash
npm install
npm run check
npm run example -- /absolute/path/to/vault "search term"
```

## Example usage (code)

```ts
import { initializeVault, buildIndex, search } from './src';

const vaultPath = '/path/to/vault';
initializeVault(vaultPath);
const result = buildIndex(vaultPath);
const hits = search(vaultPath, 'kingdom');

console.log(result, hits);
```

## Notes

- Data is local-only; no server/cloud logic was added.
- `_index/index.sqlite` is derived and can be rebuilt with `rebuildIndex(vaultPath)`.
