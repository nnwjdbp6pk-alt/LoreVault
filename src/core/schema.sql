CREATE TABLE IF NOT EXISTS entities (
  id TEXT PRIMARY KEY,
  type TEXT,
  title TEXT,
  slug TEXT UNIQUE,
  path TEXT UNIQUE,
  tags_json TEXT,
  status TEXT,
  summary TEXT,
  updated_at INTEGER,
  content_hash TEXT
);

CREATE TABLE IF NOT EXISTS links (
  from_id TEXT,
  to_slug TEXT,
  to_id TEXT NULL,
  PRIMARY KEY(from_id, to_slug)
);

CREATE TABLE IF NOT EXISTS relations (
  from_id TEXT,
  rel_type TEXT,
  to_id TEXT,
  meta_json TEXT
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  date_start_norm TEXT,
  date_end_norm TEXT,
  arc TEXT,
  importance INTEGER
);

CREATE VIRTUAL TABLE IF NOT EXISTS fts_entities USING fts5(
  title,
  content,
  tags,
  summary,
  content='entities',
  content_rowid='rowid'
);
