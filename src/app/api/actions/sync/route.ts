import { NextResponse } from 'next/server';
import { extractActions, readActionsCache } from '@/lib/actionExtraction';

// POST /api/actions/sync — force a full re-extraction from all sources
export async function POST() {
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  if (!anthropicKey) {
    return NextResponse.json({ error: 'ANTHROPIC_API_KEY not configured' }, { status: 503 });
  }

  const notionToken = process.env.NOTION_TOKEN;
  const slackToken = process.env.SLACK_BOT_TOKEN;
  const slackChannels = process.env.SLACK_CHANNEL_IDS?.split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (!notionToken && !slackToken) {
    return NextResponse.json(
      { error: 'No sources configured. Set NOTION_TOKEN or SLACK_BOT_TOKEN in .env.local.' },
      { status: 503 }
    );
  }

  try {
    const actions = await extractActions(anthropicKey, notionToken, slackToken, slackChannels);
    return NextResponse.json({
      ok: true,
      count: actions.length,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[actions/sync]', err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

// GET /api/actions/sync — return sync metadata
export async function GET() {
  const cache = await readActionsCache();
  if (!cache) return NextResponse.json({ generatedAt: null, count: 0 });
  return NextResponse.json({ generatedAt: cache.generatedAt, count: cache.actions.length });
}
