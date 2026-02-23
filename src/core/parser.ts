import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { ParsedDocument, EntityType } from '../types';

const INDEXABLE_FOLDERS: EntityType[] = ['article', 'character', 'location', 'event', 'faction'];
const FOLDER_TO_TYPE: Record<string, EntityType> = {
  articles: 'article',
  characters: 'character',
  locations: 'location',
  events: 'event',
  factions: 'faction',
};

export function getIndexableFolders(vaultPath: string): string[] {
  return Object.keys(FOLDER_TO_TYPE)
    .map((folder) => path.join(vaultPath, folder))
    .filter((folderPath) => fs.existsSync(folderPath));
}

export function scanMarkdownFiles(vaultPath: string): ParsedDocument[] {
  const docs: ParsedDocument[] = [];

  for (const folderPath of getIndexableFolders(vaultPath)) {
    walkDir(folderPath, (filePath) => {
      if (!filePath.endsWith('.md')) return;

      const raw = fs.readFileSync(filePath, 'utf8');
      const { content, data } = matter(raw);
      const relativePath = path.relative(vaultPath, filePath);
      const folder = relativePath.split(path.sep)[0];
      const folderType = FOLDER_TO_TYPE[folder];
      if (!INDEXABLE_FOLDERS.includes(folderType)) return;

      const stat = fs.statSync(filePath);
      docs.push({
        absolutePath: filePath,
        relativePath,
        folderType,
        frontmatter: data,
        content,
        updatedAt: Math.floor(stat.mtimeMs),
      });
    });
  }

  return docs;
}

function walkDir(dir: string, onFile: (filePath: string) => void): void {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDir(fullPath, onFile);
    } else {
      onFile(fullPath);
    }
  }
}
