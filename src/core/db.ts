import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { EntityRecord } from '../types';

const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');

export interface SearchResult {
  id: string;
  title: string;
  type: string;
  slug: string;
  summary: string;
  rank: number;
}

export function initDatabase(dbPath: string): Database.Database {
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.exec(schemaSql);
  return db;
}

export function openDatabase(dbPath: string): Database.Database {
  return new Database(dbPath);
}

export function upsertEntity(db: Database.Database, entity: EntityRecord): void {
  const stmt = db.prepare(`
    INSERT INTO entities (id, type, title, slug, path, tags_json, status, summary, updated_at, content_hash)
    VALUES (@id, @type, @title, @slug, @path, @tagsJson, @status, @summary, @updatedAt, @contentHash)
    ON CONFLICT(id) DO UPDATE SET
      type=excluded.type,
      title=excluded.title,
      slug=excluded.slug,
      path=excluded.path,
      tags_json=excluded.tags_json,
      status=excluded.status,
      summary=excluded.summary,
      updated_at=excluded.updated_at,
      content_hash=excluded.content_hash
  `);

  stmt.run(entity);
}

export function upsertFts(
  db: Database.Database,
  entityId: string,
  title: string,
  content: string,
  tags: string,
  summary: string,
): void {
  const row = db.prepare('SELECT rowid FROM entities WHERE id = ?').get(entityId) as { rowid: number } | undefined;
  if (!row) return;

  db.prepare('INSERT INTO fts_entities(rowid, title, content, tags, summary) VALUES (?, ?, ?, ?, ?) ON CONFLICT(rowid) DO UPDATE SET title=excluded.title, content=excluded.content, tags=excluded.tags, summary=excluded.summary')
    .run(row.rowid, title, content, tags, summary);
}

export function search(db: Database.Database, query: string): SearchResult[] {
  const stmt = db.prepare(`
    SELECT e.id, e.title, e.type, e.slug, e.summary, bm25(fts_entities) as rank
    FROM fts_entities
    JOIN entities e ON e.rowid = fts_entities.rowid
    WHERE fts_entities MATCH ?
    ORDER BY rank
    LIMIT 50
  `);

  return stmt.all(query) as SearchResult[];
}
