/**
 * lib/callActions.ts
 * Extracts Boreal team action items from Affinity AI-notetaker call notes,
 * with file-based caching to avoid re-running Anthropic on every request.
 *
 * Server-only — never import from client components.
 */

import Anthropic from '@anthropic-ai/sdk';
import { createHash } from 'crypto';
import type { AffinityNote } from './affinity';
import type { Priority, PriorityLevel, ActionPillar } from '@/app/api/priorities/route';
import { readJson, writeJson } from '@/lib/store';

// ─── Cache ────────────────────────────────────────────────────────────────────

const CACHE_KEY = 'call-actions-cache';
const CACHE_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export type CallAction = {
  id: string;
  text: string;
  company: string | null;
  owner: string | null;
  priorityLevel: PriorityLevel | null;
  tag: string | null;
  pillar: ActionPillar | null;
  noteId: number;
  noteDate: string;
};

type Cache = {
  generatedAt: string;
  latestNoteId: number | null;
  actions: CallAction[];
};

export async function readCallActionsCache(): Promise<Cache | null> {
  return readJson<Cache | null>(CACHE_KEY, null);
}

export function isCallActionsCacheFresh(cache: Cache): boolean {
  return Date.now() - new Date(cache.generatedAt).getTime() < CACHE_TTL_MS;
}

async function writeCache(cache: Cache): Promise<void> {
  await writeJson(CACHE_KEY, cache);
}

// ─── HTML helpers ─────────────────────────────────────────────────────────────

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extract the text from a named section (e.g. "NEXT STEPS") in the note.
 * Stops at the next known section header.
 */
function extractSection(text: string, section: string): string {
  const upper = text.toUpperCase();
  const idx = upper.indexOf(section.toUpperCase());
  if (idx === -1) return '';
  const OTHER_SECTIONS = ['AGENDA', 'KEY HIGHLIGHTS', 'NEXT STEPS', 'ACTION ITEMS', 'DECISIONS', 'SUMMARY'];
  let end = text.length;
  for (const s of OTHER_SECTIONS) {
    if (s === section.toUpperCase()) continue;
    const i = upper.indexOf(s, idx + section.length + 10);
    if (i !== -1 && i < end) end = i;
  }
  return text.slice(idx + section.length, end).trim();
}

// ─── Stable ID generation ─────────────────────────────────────────────────────

function stableId(noteId: number, text: string): string {
  const hash = createHash('md5').update(`${noteId}::${text}`).digest('hex').slice(0, 12);
  return `cn-${hash}`;
}

// ─── Valid owners ─────────────────────────────────────────────────────────────

const VALID_OWNERS = new Set(['sam', 'david', 'jd', 'samuel-l']);
const VALID_PILLARS = new Set(['discover', 'engage', 'commit', 'accelerate', 'fundraising', 'operations']);

// ─── Main extraction ──────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are an analyst at Boreal Ventures, a Canadian B2B SaaS venture capital firm.

You receive structured meeting notes (NEXT STEPS sections from AI-notetaker call summaries). Your job is to extract action items that belong to Boreal Ventures team members ONLY.

Boreal team — use EXACTLY these owner IDs:
- "sam"      → Samuel Jobin-Morissette (appears as "Sam", "Samuel", "Samuel Jobin", "Samuel Jobin-Morissette")
- "david"    → David Charbonneau (appears as "David", "David Charbonneau", "DC")
- "jd"       → JD St-Martin (appears as "JD", "J.D.", "JD St-Martin", "JD Saint-Martin")
- "samuel-l" → Samuel Lariviere (appears as "Samuel L", "Samuel Lariviere", "SL")

Priority guide:
- "A" → Blocking, time-sensitive, investor/LP-facing, or critical to a deal closing
- "B" → Important for portfolio company progress, deal advancement, or relationship maintenance
- "C" → Nice-to-have, informational, or longer-horizon
- null → Unclear

Pillar assignment — every action MUST be assigned to exactly one of 5 pillars:
- "discover"    → Sourcing, deal-flow discovery, market research, prospecting, network expansion. New prospects entering the funnel, scout intros, market mapping.
- "engage"      → First meetings, outreach to prospects, sending decks, intros for deals not yet in DD. Building rapport with founders pre-investment.
- "commit"      → Due diligence, IC memos, term sheets, reference calls, closing mechanics. Everything between "we like this deal" and "we wired the money".
- "accelerate"  → Post-investment portfolio work: GTM support, hiring help, board work, fundraising support for portfolio cos, M&A on portfolio.
- "fundraising" → OUR OWN fund-side work: raising Boreal's fund (LP outreach, fund docs), LPAC meetings, capital calls, LP reporting. NOT helping portfolio cos raise — that's "accelerate".

If genuinely ambiguous, pick the pillar of the company's CURRENT relationship stage: pre-meeting=discover, post-meeting/pre-DD=engage, in-DD=commit, post-investment=accelerate.

Rules:
- SKIP actions assigned to founders, portfolio company employees, or external people — only extract Boreal team actions
- If a Boreal team member commits to something (sends, introduces, follows up, reviews), include it
- Condense verbose descriptions to a concise action (max 80 chars, start with a verb)
- Set company to the startup/portfolio company name, or null for internal Boreal tasks
- Set tag to EXACTLY one of these 5 canonical labels (must match casing exactly): "Discover", "Engage", "Commit", "Accelerate", "Fundraising"
  • Discover    → sourcing, new prospects, market research, intros that bring deals INTO our funnel
  • Engage      → first meetings, outreach to prospects, intros TO prospects, building rapport pre-DD
  • Commit      → due diligence, IC memos, term sheets, reference calls, closing mechanics
  • Accelerate  → post-investment portfolio work (GTM help, hiring, board, M&A on portfolio cos)
  • Fundraising → fund-side work: raising our own fund, LP relations, LPAC, capital calls
- Tag and pillar should usually be the SAME value for deal-flow items (Discover/Engage/Commit/Accelerate). Fundraising is the one tag that has no matching pillar — items tagged Fundraising should still pick the closest pillar (usually Accelerate).

Output: valid JSON array only, no markdown fences, no explanation. Each object MUST have: noteId, owner, text, company, priority, tag, pillar.`;

type NoteSummary = {
  noteId: number;
  date: string;
  creatorName: string;
  agendaContext: string;
  nextSteps: string;
};

/**
 * Run Anthropic extraction on a batch of notes.
 * Returns extracted + cached actions.
 */
export async function generateCallActions(
  notes: AffinityNote[],
  anthropicKey: string
): Promise<CallAction[]> {
  const anthropic = new Anthropic({ apiKey: anthropicKey });

  // Build compact note summaries — only NEXT STEPS + brief agenda context
  const summaries: NoteSummary[] = notes
    .slice(0, 25) // cap at 25 notes per batch
    .flatMap((n): NoteSummary[] => {
      const text = stripHtml(n.content?.html ?? '');
      const agenda = extractSection(text, 'AGENDA').slice(0, 300);
      const nextSteps = extractSection(text, 'NEXT STEPS');
      if (!nextSteps || nextSteps.length < 20) return [];
      return [{
        noteId: n.id,
        date: n.createdAt.slice(0, 10),
        creatorName: n.creator
          ? `${n.creator.firstName} ${n.creator.lastName}`.trim()
          : 'Unknown',
        agendaContext: agenda,
        nextSteps: nextSteps.slice(0, 2500),
      }];
    });

  if (summaries.length === 0) return [];

  const userPrompt = summaries
    .map(
      (s) =>
        `=== NOTE ${s.noteId} | ${s.date} | by ${s.creatorName} ===\nContext: ${s.agendaContext}\nNEXT STEPS: ${s.nextSteps}`
    )
    .join('\n\n');

  let raw = '';
  try {
    const response = await anthropic.messages.create({
      model: 'claude-3-5-haiku-20241022',
      max_tokens: 2500,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userPrompt }],
    });
    raw = response.content[0].type === 'text' ? response.content[0].text : '';
  } catch (err) {
    console.error('[callActions] Anthropic error:', err);
    return [];
  }

  // Parse JSON — handle fenced or bare arrays
  const jsonMatch = raw.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    console.error('[callActions] No JSON array found in response');
    return [];
  }

  let items: Array<{
    noteId: number;
    owner: string | null;
    text: string;
    company: string | null;
    priority: string | null;
    tag: string | null;
    pillar: string | null;
  }>;

  try {
    items = JSON.parse(jsonMatch[0]);
  } catch {
    console.error('[callActions] Failed to parse JSON');
    return [];
  }

  const noteMap = new Map(summaries.map((s) => [s.noteId, s]));

  const actions: CallAction[] = items
    .filter((item) => item.text?.trim())
    .map((item) => {
      const summary = noteMap.get(item.noteId);
      const pillar = item.pillar?.trim().toLowerCase() ?? '';
      return {
        id: stableId(item.noteId, item.text),
        text: item.text.trim().slice(0, 120),
        company: item.company?.trim() || null,
        owner: item.owner && VALID_OWNERS.has(item.owner) ? item.owner : null,
        priorityLevel: (['A', 'B', 'C'] as string[]).includes(item.priority ?? '')
          ? (item.priority as PriorityLevel)
          : null,
        tag: item.tag?.trim() || null,
        pillar: VALID_PILLARS.has(pillar) ? (pillar as ActionPillar) : null,
        noteId: item.noteId,
        noteDate: summary?.date ?? '',
      };
    });

  // Write to cache
  const cache: Cache = {
    generatedAt: new Date().toISOString(),
    latestNoteId: notes[0]?.id ?? null,
    actions,
  };
  await writeCache(cache);

  return actions;
}

// ─── Cache → Priority converter ───────────────────────────────────────────────

export function callActionsToPriorities(
  actions: CallAction[],
  completedIds: Set<string>,
  metadataStore: Record<string, {
    owner?: string | null;
    priorityLevel?: PriorityLevel | null;
    dueDate?: string | null;
    pillar?: ActionPillar | null;
  }>
): Priority[] {
  return actions
    .filter((a) => !completedIds.has(a.id))
    .map((a) => {
      const meta = metadataStore[a.id] ?? {};
      return {
        id: a.id,
        text: a.text,
        company: a.company,
        companyPage: null, // no direct page link yet
        source: 'suggested' as const,
        tag: a.tag,
        done: false,
        owner: meta.owner !== undefined ? meta.owner : a.owner,
        priorityLevel: meta.priorityLevel !== undefined ? meta.priorityLevel : a.priorityLevel,
        dueDate: meta.dueDate ?? null,
        pillar: meta.pillar !== undefined ? meta.pillar : a.pillar,
        createdAt: a.noteDate ? `${a.noteDate}T00:00:00.000Z` : null,
      };
    });
}
