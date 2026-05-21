/**
 * lib/actionExtraction.ts
 * Fetches content from Notion meeting notes and Slack, then uses Claude
 * to extract structured action items with pillar assignments.
 * Server-only — never import from client components.
 */

import Anthropic from '@anthropic-ai/sdk';
import { createHash } from 'crypto';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ActionPillar = 'discover' | 'engage' | 'commit' | 'accelerate' | 'fundraising' | 'operations';
export type ActionSource = 'notion' | 'slack' | 'email' | 'affinity';

export type ExtractedAction = {
  id: string;
  text: string;
  pillar: ActionPillar;
  owner: string | null;
  source: ActionSource;
  sourceRef: string | null;
  sourceTitle: string | null;
  sourceDate: string;
  dueDate: string | null;
};

// ─── Cache ────────────────────────────────────────────────────────────────────

import { readJson, writeJson } from '@/lib/store';

const CACHE_KEY = 'action-items-cache';
const CACHE_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

type Cache = {
  generatedAt: string;
  actions: ExtractedAction[];
};

export async function readActionsCache(): Promise<Cache | null> {
  return readJson<Cache | null>(CACHE_KEY, null);
}

export function isActionsCacheFresh(cache: Cache): boolean {
  return Date.now() - new Date(cache.generatedAt).getTime() < CACHE_TTL_MS;
}

async function writeCache(cache: Cache): Promise<void> {
  await writeJson(CACHE_KEY, cache);
}

// ─── Stable ID ────────────────────────────────────────────────────────────────

function stableId(source: string, ref: string, text: string): string {
  const hash = createHash('md5').update(`${source}::${ref}::${text}`).digest('hex').slice(0, 12);
  return `act-${hash}`;
}

// ─── Notion ───────────────────────────────────────────────────────────────────

type SourceDoc = {
  ref: string;
  title: string;
  url: string | null;
  source: ActionSource;
  text: string;
  date: string;
};

async function fetchNotionDocs(token: string, daysBack = 7): Promise<SourceDoc[]> {
  const since = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000).toISOString();

  const searchResp = await fetch('https://api.notion.com/v1/search', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Notion-Version': '2022-06-28',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      filter: { value: 'page', property: 'object' },
      sort: { direction: 'descending', timestamp: 'last_edited_time' },
      page_size: 20,
    }),
  });

  if (!searchResp.ok) {
    console.error('[actionExtraction] Notion search failed:', searchResp.status, await searchResp.text());
    return [];
  }

  const searchData = await searchResp.json();
  const recentPages = (searchData.results ?? []).filter(
    (p: { last_edited_time: string }) => p.last_edited_time >= since
  );

  const docs: SourceDoc[] = [];

  for (const page of recentPages.slice(0, 12)) {
    try {
      const titleProp = Object.values(page.properties ?? {}).find(
        (p: unknown) => (p as { type: string }).type === 'title'
      ) as { title: Array<{ plain_text: string }> } | undefined;
      const title =
        titleProp?.title?.map((t) => t.plain_text).join('') || 'Untitled';

      const blocksResp = await fetch(
        `https://api.notion.com/v1/blocks/${page.id}/children?page_size=100`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Notion-Version': '2022-06-28',
          },
        }
      );
      if (!blocksResp.ok) continue;

      const blocksData = await blocksResp.json();
      const lines: string[] = [];

      for (const block of blocksData.results ?? []) {
        const richText = (block[block.type] as { rich_text?: Array<{ plain_text: string }> })?.rich_text;
        if (richText) {
          const text = richText.map((t) => t.plain_text).join('');
          if (text.trim()) lines.push(text);
        }
      }

      const text = lines.join('\n');
      if (text.length < 40) continue;

      docs.push({
        ref: page.id as string,
        title,
        url: page.url as string,
        source: 'notion',
        text: text.slice(0, 5000),
        date: (page.last_edited_time as string)?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
      });
    } catch (err) {
      console.error('[actionExtraction] Notion page error:', err);
    }
  }

  return docs;
}

// ─── Slack ────────────────────────────────────────────────────────────────────

async function fetchSlackDocs(token: string, channelIds: string[], daysBack = 3): Promise<SourceDoc[]> {
  const oldest = Math.floor((Date.now() - daysBack * 24 * 60 * 60 * 1000) / 1000).toString();
  const docs: SourceDoc[] = [];

  for (const channelId of channelIds) {
    try {
      const resp = await fetch(
        `https://slack.com/api/conversations.history?channel=${channelId}&oldest=${oldest}&limit=80`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!resp.ok) continue;

      const data = await resp.json();
      if (!data.ok) {
        console.error('[actionExtraction] Slack channel error:', channelId, data.error);
        continue;
      }

      const messages: string[] = (data.messages ?? [])
        .filter((m: { type: string; subtype?: string; text?: string }) =>
          m.type === 'message' && !m.subtype && (m.text?.length ?? 0) > 15
        )
        .map((m: { text: string }) => m.text);

      if (messages.length === 0) continue;

      let channelName = channelId;
      try {
        const infoResp = await fetch(`https://slack.com/api/conversations.info?channel=${channelId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const infoData = await infoResp.json();
        if (infoData.ok) channelName = infoData.channel?.name ?? channelId;
      } catch { /* ignore */ }

      docs.push({
        ref: channelId,
        title: `#${channelName}`,
        url: null,
        source: 'slack',
        text: messages.join('\n---\n').slice(0, 4000),
        date: new Date().toISOString().slice(0, 10),
      });
    } catch (err) {
      console.error('[actionExtraction] Slack error:', err);
    }
  }

  return docs;
}

// ─── Extraction prompt ────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are an analyst at Boreal Ventures, a Canadian B2B SaaS venture capital firm.

You receive content from meeting notes, Slack messages, and emails. Extract action items that belong to the Boreal Ventures team ONLY.

Boreal team — use EXACTLY these owner IDs:
- "sam"      → Samuel Jobin-Morissette (Sam, Samuel, Jobin)
- "david"    → David Charbonneau (David, Dave, DC)
- "jd"       → JD St-Martin (JD, J.D.)
- "samuel-l" → Samuel Lariviere (Samuel L, Larry, SL)

Pillar assignment — assign each action to EXACTLY one of these pillars:
- "discover"    → Sourcing, outbound prospecting, partner funds, ecosystem building, network expansion, deal flow generation
- "engage"      → First meetings, outreach to founders, preliminary review, CRM updates, intro calls, benchmarking
- "commit"      → Due diligence, term sheets, investment decisions, legal review, closing process, cap table
- "accelerate"  → Portfolio company support, go-to-market help, intros for portfolio cos, value creation, board prep, follow-on rounds
- "fundraising" → LP relations, our own fund's capital raise, LPAC, quarterly LP reporting, investor updates
- "operations"  → Internal ops: hiring, legal/compliance, finance/accounting, vendors/IT, office, team logistics, anything non-deal

Rules:
- SKIP actions for founders, external people, or portfolio company employees
- SKIP vague or non-actionable statements
- Condense to a crisp action (max 100 chars, start with a verb)
- Extract dueDate only if explicitly mentioned (format: YYYY-MM-DD), otherwise null
- Set owner to the team ID, or null if unclear

Output valid JSON array only — no markdown fences, no explanation:
[{ "sourceRef": "page-or-channel-id", "text": "...", "pillar": "discover|engage|commit|accelerate|fundraising|operations", "owner": "sam|david|jd|samuel-l|null", "dueDate": "YYYY-MM-DD|null" }]`;

// ─── Main extraction ──────────────────────────────────────────────────────────

export async function extractActions(
  anthropicKey: string,
  notionToken?: string,
  slackToken?: string,
  slackChannels?: string[]
): Promise<ExtractedAction[]> {
  const docs: SourceDoc[] = [];

  if (notionToken) {
    const notionDocs = await fetchNotionDocs(notionToken);
    docs.push(...notionDocs);
  }

  if (slackToken && slackChannels?.length) {
    const slackDocs = await fetchSlackDocs(slackToken, slackChannels);
    docs.push(...slackDocs);
  }

  if (docs.length === 0) {
    console.warn('[actionExtraction] No source docs found — check NOTION_TOKEN / SLACK_BOT_TOKEN');
    return [];
  }

  const userPrompt = docs
    .map(
      (d) =>
        `=== ${d.source.toUpperCase()} | ref:${d.ref} | "${d.title}" | ${d.date} ===\n${d.text}`
    )
    .join('\n\n');

  const anthropic = new Anthropic({ apiKey: anthropicKey });

  let raw = '';
  try {
    const response = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 3000,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userPrompt }],
    });
    raw = response.content[0].type === 'text' ? response.content[0].text : '';
  } catch (err) {
    console.error('[actionExtraction] Anthropic error:', err);
    return [];
  }

  const jsonMatch = raw.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    console.error('[actionExtraction] No JSON array in response');
    return [];
  }

  let items: Array<{
    sourceRef: string;
    text: string;
    pillar: string;
    owner: string | null;
    dueDate: string | null;
  }>;

  try {
    items = JSON.parse(jsonMatch[0]);
  } catch {
    console.error('[actionExtraction] JSON parse failed');
    return [];
  }

  const VALID_PILLARS = new Set<string>(['discover', 'engage', 'commit', 'accelerate', 'fundraising', 'operations']);
  const VALID_OWNERS = new Set<string>(['sam', 'david', 'jd', 'samuel-l']);
  const docMap = new Map(docs.map((d) => [d.ref, d]));

  const actions: ExtractedAction[] = items
    .filter((item) => item.text?.trim() && VALID_PILLARS.has(item.pillar))
    .map((item) => {
      const doc = docMap.get(item.sourceRef) ?? docs[0];
      return {
        id: stableId(doc.source, item.sourceRef, item.text),
        text: item.text.trim().slice(0, 120),
        pillar: item.pillar as ActionPillar,
        owner: item.owner && VALID_OWNERS.has(item.owner) ? item.owner : null,
        source: doc.source,
        sourceRef: item.sourceRef,
        sourceTitle: doc.title,
        sourceDate: doc.date,
        dueDate: item.dueDate ?? null,
      };
    });

  // Deduplicate by id (same action from same source)
  const seen = new Set<string>();
  const unique = actions.filter((a) => {
    if (seen.has(a.id)) return false;
    seen.add(a.id);
    return true;
  });

  await writeCache({ generatedAt: new Date().toISOString(), actions: unique });
  return unique;
}
