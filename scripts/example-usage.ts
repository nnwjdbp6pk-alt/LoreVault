import path from 'node:path';
import { initializeVault, buildIndex, search } from '../src';

const vaultPath = process.argv[2] ?? path.join(process.cwd(), 'example-vault');

initializeVault(vaultPath);
const result = buildIndex(vaultPath);
console.log('Index build result:', result);

const hits = search(vaultPath, process.argv[3] ?? 'kingdom');
console.log('Search hits:', hits);
