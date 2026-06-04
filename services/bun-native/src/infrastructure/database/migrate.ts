import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import postgres from 'postgres';
import { loadConfig } from '../config/config';

async function migrate() {
  const config = loadConfig();
  const sql = postgres(config.databaseUrl, { max: 1 });
  const migrationPath = join(import.meta.dir, '../../../drizzle/0000_init.sql');
  const migrationSql = readFileSync(migrationPath, 'utf-8');
  await sql.unsafe(migrationSql);
  await sql.end();
  console.log('Migration applied successfully');
}

migrate().catch((err) => {
  console.error(err);
  process.exit(1);
});
