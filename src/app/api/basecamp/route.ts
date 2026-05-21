import { NextResponse } from 'next/server';
import { fetchDeals } from '@/lib/affinity';
export type { Deal } from '@/lib/affinity';

// Basecamp: companies in the Basecamp program
export async function GET() {
  const apiKey = process.env.AFFINITY_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'AFFINITY_API_KEY is not set. Add it to .env.local.' },
      { status: 500 }
    );
  }
  try {
    const deals = await fetchDeals(apiKey, ['Basecamp']);
    return NextResponse.json({ deals });
  } catch (err) {
    console.error('[api/basecamp]', err);
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
