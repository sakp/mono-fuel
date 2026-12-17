#!/usr/bin/env node
// Applies supabase/migrations/*.sql to your Supabase Postgres.
//
//   npm run db:migrate
//
// Reads POSTGRES_URL_NON_POOLING (falls back to POSTGRES_URL) from .env.local.
// The migrations are additive/idempotent. Each file runs in its own transaction.
//
// TLS: Supabase's database certificate is signed by a private CA that Node does
// not trust by default, so verification is relaxed unless you point
// SUPABASE_CA_CERT_FILE at the CA certificate downloaded from
// Supabase Dashboard -> Project Settings -> Database -> SSL Configuration.

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.resolve(here, '../supabase/migrations');

const raw = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
if (!raw) {
  console.error('Missing POSTGRES_URL_NON_POOLING / POSTGRES_URL. Run: npm run db:migrate (loads .env.local)');
  process.exit(1);
}

// Parse the URL ourselves: pg chokes on Supabase's extra query params
// (e.g. `supa=base-pooler.x`) and we never want to print the URL anyway.
const url = new URL(raw);
const ssl = process.env.SUPABASE_CA_CERT_FILE
  ? { ca: await readFile(process.env.SUPABASE_CA_CERT_FILE, 'utf8'), rejectUnauthorized: true }
  : { rejectUnauthorized: false };

const client = new pg.Client({
  host: url.hostname,
  port: Number(url.port || 5432),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: url.pathname.slice(1) || 'postgres',
  ssl,
  connectionTimeoutMillis: 15_000,
});

const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort();

try {
  await client.connect();
  console.log(`Connected to ${url.hostname}`);
  for (const file of files) {
    const sql = await readFile(path.join(migrationsDir, file), 'utf8');
    try {
      await client.query('begin');
      await client.query(sql);
      await client.query('commit');
      console.log(`  applied ${file}`);
    } catch (err) {
      await client.query('rollback');
      throw new Error(`${file}: ${err.message}`);
    }
  }
  const { rows } = await client.query(
    `select table_name from information_schema.tables
      where table_schema = 'public' and table_name like 'fuel\\_%' order by 1`,
  );
  console.log('Tables present:', rows.map((r) => r.table_name).join(', '));
} catch (err) {
  console.error('Migration failed:', err.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
