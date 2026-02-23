import Database from 'better-sqlite3';

export interface BrokenLink {
  fromId: string;
  toSlug: string;
}

/**
 * Runs a second pass after entity ingest so all wiki targets can be resolved to IDs.
 */
export function resolveLinks(db: Database.Database): BrokenLink[] {
  db.prepare(`
    UPDATE links
    SET to_id = (
      SELECT e.id
      FROM entities e
      WHERE e.slug = links.to_slug
      LIMIT 1
    )
  `).run();

  return db.prepare('SELECT from_id as fromId, to_slug as toSlug FROM links WHERE to_id IS NULL ORDER BY from_id, to_slug').all() as BrokenLink[];
}
