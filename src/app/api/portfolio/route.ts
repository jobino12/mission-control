import { NextResponse } from 'next/server';
import { fetchDeals } from '@/lib/affinity';
export type { Deal } from '@/lib/affinity';

// Portfolio: all portfolio companies across funds
const PORTFOLIO_STATUSES = [
  'Portfolio Company (BVII)',
  'Portfolio Company (BVI)',
  'Portfolio Company (BVE)',
] as const;

const FUND_ORDER: Record<string, number> = {
  'Portfolio Company (BVII)': 0,
  'Portfolio Company (BVI)': 1,
  'Portfolio Company (BVE)': 2,
};

export async function GET() {
  const apiKey = process.env.AFFINITY_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'AFFINITY_API_KEY is not set. Add it to .env.local.' },
      { status: 500 }
    );
  }
  try {
    const deals = await fetchDeals(apiKey, [...PORTFOLIO_STATUSES]);
    deals.sort((a, b) => {
      const fundDiff = (FUND_ORDER[a.status ?? ''] ?? 9) - (FUND_ORDER[b.status ?? ''] ?? 9);
      if (fundDiff !== 0) return fundDiff;
      return a.company.localeCompare(b.company);
    });
    return NextResponse.json({ deals });
  } catch (err) {
    console.error('[api/portfolio]', err);
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
