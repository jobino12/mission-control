/**
 * One-time migration: copy local data/*.json into Vercel KV.
 *
 * USAGE
 *   1. Pull production env vars locally:
 *        vercel env pull .env.production.local
 *   2. Run:
 *        npx tsx scripts/migrate-to-kv.ts
 *
 * This reads every key listed in lib/store.ts STORE_KEYS, finds the matching
 * file in data/, and uploads it to KV under that key. Existing KV values are
 * overwritten — the script is idempotent.
 */

import { readFileSync, existsSync } from 'fs';
import path from 'path';
import { kv } from '@vercel/kv';
import { STORE_KEYS } from '../lib/store';

async function main() {
  if (!process.env.KV_REST_API_URL || !process.env.KV_REST_API_TOKEN) {
    console.error('❌ Missing KV env vars. Run: vercel env pull .env.production.local');
    process.exit(1);
  }

  const dataDir = path.join(process.cwd(), 'data');
  let migrated = 0;
  let skipped = 0;

  for (const key of STORE_KEYS) {
    const filePath = path.join(dataDir, `${key}.json`);
    if (!existsSync(filePath)) {
      console.log(`⚠️  ${key}: no local file at ${filePath} — skipping`);
      skipped += 1;
      continue;
    }
    try {
      const raw = readFileSync(filePath, 'utf-8');
      const value = JSON.parse(raw);
      await kv.set(key, value);
      const size = (raw.length / 1024).toFixed(1);
      console.log(`✅  ${key}: ${size} KB uploaded`);
      migrated += 1;
    } catch (err) {
      console.error(`❌  ${key}: failed —`, err);
    }
  }

  console.log(`\nDone. ${migrated} migrated, ${skipped} skipped.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
