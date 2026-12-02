import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDatabase } from './database.ts';
import { seedInitialData } from './seed.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const snapshotsDir = path.resolve(__dirname, '../../snapshots');

const db = getDatabase();
const result = seedInitialData(db, snapshotsDir, true);
console.log('[cms-core-api] Seed result:', JSON.stringify(result, null, 2));
