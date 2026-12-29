import { rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = process.env.LUMEN_DATA_DIR || path.join(root, 'data');
const file = path.join(dir, 'db.json');

rmSync(file, { force: true });
console.log(`Lumen data store cleared (${file}). The next request will re-seed the demo data.`);
