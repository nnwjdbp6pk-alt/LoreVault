import path from 'node:path';
import chokidar from 'chokidar';
import { openDatabase, upsertEntity, upsertFts, search as searchFts } from './db';
import { getIndexDatabasePath, initializeVault } from './vault';
import { scanMarkdownFiles } from './parser';
import { resolveLinks } from './linkResolver';
import { BuildIndexResult, ParsedDocument } from '../types';
import { computeHash, extractWikiLinks, normalizeDate, slugify } from '../utils';

function validateRequiredFields(doc: ParsedDocument): { id: string; type: string; title: string } {
  const id = doc.frontmatter.id;
  const type = doc.frontmatter.type ?? doc.folderType;
  const title = doc.frontmatter.title;

  if (!id || !type || !title) {
    throw new Error(`Missing required frontmatter fields (id/type/title): ${doc.relativePath}`);
  }

  return { id, type: String(type), title: String(title) };
}

export function buildIndex(vaultPath: string): BuildIndexResult {
  initializeVault(vaultPath);
  const dbPath = getIndexDatabasePath(vaultPath);
  const db = openDatabase(dbPath);

  db.transaction(() => {
    db.exec('DELETE FROM links; DELETE FROM relations; DELETE FROM events; DELETE FROM fts_entities; DELETE FROM entities;');

    for (const doc of scanMarkdownFiles(vaultPath)) {
      const { id, type, title } = validateRequiredFields(doc);
      const slug = doc.frontmatter.slug ? String(doc.frontmatter.slug) : slugify(title);
      const tags = Array.isArray(doc.frontmatter.tags) ? doc.frontmatter.tags.map(String) : [];
      const status = doc.frontmatter.status ? String(doc.frontmatter.status) : 'draft';
      const summary = doc.frontmatter.summary ? String(doc.frontmatter.summary) : '';
      const contentHash = computeHash(doc.content);

      upsertEntity(db, {
        id,
        type,
        title,
        slug,
        path: doc.relativePath,
        tagsJson: JSON.stringify(tags),
        status,
        summary,
        updatedAt: doc.updatedAt,
        contentHash,
      });

      upsertFts(db, id, title, doc.content, tags.join(' '), summary);

      for (const link of extractWikiLinks(doc.content)) {
        db.prepare('INSERT INTO links (from_id, to_slug, to_id) VALUES (?, ?, NULL) ON CONFLICT(from_id, to_slug) DO UPDATE SET to_id = NULL')
          .run(id, link.slug);
      }

      const relationSources: Array<{ key: 'participants' | 'locations' | 'factions'; relType: string }> = [
        { key: 'participants', relType: 'participant' },
        { key: 'locations', relType: 'location' },
        { key: 'factions', relType: 'faction' },
      ];

      for (const source of relationSources) {
        const values = doc.frontmatter[source.key];
        if (!Array.isArray(values)) continue;

        for (const toId of values) {
          db.prepare('INSERT INTO relations (from_id, rel_type, to_id, meta_json) VALUES (?, ?, ?, ?)')
            .run(id, source.relType, String(toId), '{}');
        }
      }

      if (type === 'event') {
        db.prepare(
          'INSERT INTO events (id, date_start_norm, date_end_norm, arc, importance) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET date_start_norm=excluded.date_start_norm, date_end_norm=excluded.date_end_norm, arc=excluded.arc, importance=excluded.importance',
        ).run(
          id,
          normalizeDate(doc.frontmatter.date_start),
          normalizeDate(doc.frontmatter.date_end),
          doc.frontmatter.arc ? String(doc.frontmatter.arc) : '',
          doc.frontmatter.importance ? Number(doc.frontmatter.importance) : null,
        );
      }
    }
  })();

  const brokenLinks = resolveLinks(db);
  const entityCount = (db.prepare('SELECT COUNT(*) as count FROM entities').get() as { count: number }).count;
  const linkCount = (db.prepare('SELECT COUNT(*) as count FROM links').get() as { count: number }).count;

  db.close();

  return { entityCount, linkCount, brokenLinks };
}

export function rebuildIndex(vaultPath: string): BuildIndexResult {
  return buildIndex(vaultPath);
}

export function search(vaultPath: string, query: string) {
  const db = openDatabase(getIndexDatabasePath(vaultPath));
  const rows = searchFts(db, query);
  db.close();
  return rows;
}

/**
 * Phase-1 watcher skeleton: ready for incremental indexing hooks in next phase.
 */
export function createVaultWatcher(vaultPath: string): chokidar.FSWatcher {
  return chokidar.watch(
    ['articles/**/*.md', 'characters/**/*.md', 'locations/**/*.md', 'events/**/*.md', 'factions/**/*.md'].map((p) => path.join(vaultPath, p)),
    { ignoreInitial: true },
  );
}
