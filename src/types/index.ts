export type EntityType = 'article' | 'character' | 'location' | 'event' | 'faction';

export interface EntityFrontmatter {
  id?: string;
  type?: EntityType | string;
  title?: string;
  slug?: string;
  tags?: string[];
  status?: string;
  summary?: string;
  updated?: string;
  date_start?: unknown;
  date_end?: unknown;
  participants?: string[];
  locations?: string[];
  factions?: string[];
  arc?: string;
  importance?: number;
}

export interface ParsedDocument {
  relativePath: string;
  absolutePath: string;
  folderType: EntityType;
  frontmatter: EntityFrontmatter;
  content: string;
  updatedAt: number;
}

export interface EntityRecord {
  id: string;
  type: string;
  title: string;
  slug: string;
  path: string;
  tagsJson: string;
  status: string;
  summary: string;
  updatedAt: number;
  contentHash: string;
}

export interface BuildIndexResult {
  entityCount: number;
  linkCount: number;
  brokenLinks: Array<{ fromId: string; toSlug: string }>;
}
