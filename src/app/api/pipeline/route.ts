import { NextResponse } from 'next/server';
import { fetchDeals } from '@/lib/affinity';
export type { Deal } from '@/lib/affinity';

// Pipeline: active deals being actively evaluated
const PIPELINE_STATUSES = ['Intro Call', 'Under Review', 'Due Diligence'] as const;

export async function GET() {
  const apiKey = process.env.AFFINITY_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'AFFINITY_API_KEY is not set. Add it to .env.local.' },
      { status: 500 }
    );
  }
  try {
    const deals = await fetchDeals(apiKey, [...PIPELINE_STATUSES]);
    return NextResponse.json({ deals });
  } catch (err) {
    console.error('[api/pipeline]', err);
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
