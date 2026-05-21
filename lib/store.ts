/**
 * Persistence abstraction.
 *
 * - In development (no KV env vars): reads/writes JSON files in `data/`
 *   exactly the way the app did before.
 * - In production on Vercel (KV_REST_API_URL set by the Vercel KV addon):
 *   uses Vercel KV (Upstash Redis) so state survives across deploys.
 *
 * All callers — API routes, lib/*.ts helpers — go through these two
 * functions. The store key matches the old filename without the
 * `.json` extension (e.g. `action-items`, `priorities`, `comments`).
 *
 * Both functions are async. Local FS calls are wrapped in fs/promises.
 */

import { readFile, writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');

function isKvAvailable(): boolean {
  return !!process.env.KV_REST_API_URL && !!process.env.KV_REST_API_TOKEN;
}

export async function readJson<T>(key: string, fallback: T): Promise<T> {
  if (isKvAvailable()) {
    const { kv } = await import('@vercel/kv');
    const v = await kv.get<T>(key);
    return (v ?? fallback) as T;
  }

  // Local FS fallback — preserves the existing dev workflow exactly.
  const filePath = path.join(DATA_DIR, `${key}.json`);
  if (!existsSync(filePath)) return fallback;
  try {
    const raw = await readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function writeJson<T>(key: string, value: T): Promise<void> {
  if (isKvAvailable()) {
    const { kv } = await import('@vercel/kv');
    await kv.set(key, value);
    return;
  }

  // Local FS fallback
  if (!existsSync(DATA_DIR)) await mkdir(DATA_DIR, { recursive: true });
  const filePath = path.join(DATA_DIR, `${key}.json`);
  await writeFile(filePath, JSON.stringify(value, null, 2), 'utf-8');
}

/**
 * For migration script — list all known keys we manage.
 * Keep in sync with whoever calls readJson/writeJson.
 */
export const STORE_KEYS = [
  'action-items',
  'priorities',
  'comments',
  'deal-overrides',
  'deal-notes',
  'fund-tasks',
  'email-actions',
  'call-actions-cache',
  'action-items-cache',
  'lps',
  'lp-communications',
] as const;

export type StoreKey = (typeof STORE_KEYS)[number];
