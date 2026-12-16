// Database handler — auto-loads src/schemas/ and initializes SQLite databases
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

// Recreate __dirname and resolve schema & db root paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCHEMAS_DIR = path.resolve(__dirname, '../schemas');
const DB_ROOT = path.resolve(__dirname, '../../db');

export const description = 'Dynamically loads schema modules from src/schemas/ and opens SQLite handles on client.db.';

export async function initDb(client) {
  const db = {};
  if (!fs.existsSync(SCHEMAS_DIR)) return db;

  const schemaFiles = fs.readdirSync(SCHEMAS_DIR).filter((f) => f.endsWith('.js'));

  for (const file of schemaFiles) {
    const mod = await import(pathToFileURL(path.join(SCHEMAS_DIR, file)).href);
    const folder = mod.folder || path.basename(file, '.js');
    const dirPath = path.join(DB_ROOT, folder);

    fs.mkdirSync(dirPath, { recursive: true });
    db[folder] = {};

    // Open each .db file defined in the schema module and apply its SQL
    for (const [dbName, schemaSql] of Object.entries(mod.schemas || {})) {
      const conn = new DatabaseSync(path.join(dirPath, `${dbName}.db`), { timeout: 5000 });
      conn.exec(`PRAGMA journal_mode = WAL; ${schemaSql}`);
      db[folder][dbName] = conn;
    }
  }

  if (client) client.db = db;
  console.log('[DB_LOAD] SQLite schemas loaded and databases initialized.');
  return db;
}
