import { NextResponse } from 'next/server';
import { fetchRecentNotes } from '@/lib/affinity';
import { generateCallActions, readCallActionsCache } from '@/lib/callActions';

/**
 * POST /api/priorities/refresh
 * Forces a cache bust and re-extracts action items from the latest call notes.
 * Returns { ok: true, count: number, generatedAt: string }
 */
export async function POST() {
  const affinityKey = process.env.AFFINITY_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;

  if (!affinityKey) {
    return NextResponse.json({ error: 'AFFINITY_API_KEY not configured' }, { status: 503 });
  }
  if (!anthropicKey) {
    return NextResponse.json({ error: 'ANTHROPIC_API_KEY not configured' }, { status: 503 });
  }

  try {
    const notes = await fetchRecentNotes(affinityKey, 60);
    const actions = await generateCallActions(notes, anthropicKey);
    return NextResponse.json({ ok: true, count: actions.length, generatedAt: new Date().toISOString() });
  } catch (err) {
    console.error('[priorities/refresh]', err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

/**
 * GET /api/priorities/refresh — returns cache metadata
 */
export async function GET() {
  const cache = await readCallActionsCache();
  if (!cache) return NextResponse.json({ generatedAt: null, count: 0 });
  return NextResponse.json({ generatedAt: cache.generatedAt, count: cache.actions.length });
}
