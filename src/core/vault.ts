import fs from 'node:fs';
import path from 'node:path';
import { initDatabase } from './db';

const REQUIRED_DIRS = ['articles', 'characters', 'locations', 'events', 'media', '_index'];
const OPTIONAL_DIRS = ['factions'];

/**
 * Ensures that LoreVault folder layout exists before indexing.
 * This keeps the vault file-first and allows users to create projects from an empty folder.
 */
export function initializeVault(vaultPath: string): { dbPath: string } {
  if (!fs.existsSync(vaultPath)) {
    fs.mkdirSync(vaultPath, { recursive: true });
  }

  for (const dir of [...REQUIRED_DIRS, ...OPTIONAL_DIRS]) {
    const fullPath = path.join(vaultPath, dir);
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
    }
  }

  const dbPath = path.join(vaultPath, '_index', 'index.sqlite');
  initDatabase(dbPath);

  return { dbPath };
}

export function getIndexDatabasePath(vaultPath: string): string {
  return path.join(vaultPath, '_index', 'index.sqlite');
}
