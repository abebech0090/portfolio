import 'dotenv/config';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { getPool, closePool } from '../config/database.js';

const migrationsUrl = new URL('../migrations/', import.meta.url);
const migrationDirectory = fileURLToPath(migrationsUrl);
const migrationFiles = (await readdir(migrationDirectory))
  .filter((name) => /^\d+_.*\.sql$/.test(name))
  .sort();
const pool = getPool();

try {
  for (const migrationFile of migrationFiles) {
    const sql = await readFile(new URL(migrationFile, migrationsUrl), 'utf8');
    await pool.query('BEGIN');
    await pool.query(sql);
    await pool.query('COMMIT');
    console.log(`Applied ${migrationFile}.`);
  }
} catch (error) {
  await pool.query('ROLLBACK').catch(() => undefined);
  console.error('Database migration failed:', error.message);
  process.exitCode = 1;
} finally {
  await closePool();
}
