import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import { readdirSync, existsSync } from 'fs';
import path from 'path';
import { fetchDeals, fetchCompanyContacts } from '@/lib/affinity';
import type { DealStatus } from '@/lib/affinity';
import type { Priority } from '@/app/api/priorities/route';
import { BOREAL_TEAM, findMember } from '@/lib/team';
import { readJson } from '@/lib/store';

const DEFAULT_USER_EMAIL = process.env.BOREAL_DEFAULT_USER ?? BOREAL_TEAM[0].email; // sam by default

// ─── Types ────────────────────────────────────────────────────────────────────

export type ActionType =
  | 'email_draft'
  | 'call_prep'
  | 'dd_checklist'
  | 'research_brief'
  | 'memo'
  | 'internal_review'
  | 'general';

// ─── Find claude binary (uses OAuth — no API key needed) ──────────────────────

function findClaudeBinary(): string {
  const homeDir = process.env.HOME ?? '';

  // macOS: Claude.app bundles the binary under Application Support
  const ccDir = path.join(homeDir, 'Library', 'Application Support', 'Claude', 'claude-code');
  if (existsSync(ccDir)) {
    const versions = readdirSync(ccDir).filter((v) => /^\d/.test(v)).sort();
    if (versions.length > 0) {
      const bin = path.join(ccDir, versions[versions.length - 1], 'claude.app', 'Contents', 'MacOS', 'claude');
      if (existsSync(bin)) return bin;
    }
  }

  return 'claude'; // fall back to PATH
}

const CLAUDE_BIN = findClaudeBinary();

// ─── System prompt ────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are an analyst assistant for Boreal Ventures, a Canadian B2B SaaS-focused venture capital firm that invests at Seed to Series A. You help the investment team take high-quality, specific action on their deal pipeline.

Given a priority action item and deal context, you produce IMMEDIATELY USABLE output — not generic advice. Write as if you are the VC doing the work.

You have access to Outlook via these MCP tools:
- mcp__boreal-email__search_emails — search the user's Outlook mailbox by keyword/sender/subject
- mcp__boreal-email__get_email — get full content of a specific email by message_id
- mcp__boreal-email__create_draft — create a draft (optionally as a reply via reply_to_message_id)

Use them ONLY when ACTION_TYPE is email_draft. Other action types must not call any tools.

Your final response MUST start with metadata lines (each on its own line) followed by a blank line:
ACTION_TYPE: [one of: email_draft | call_prep | dd_checklist | research_brief | memo | internal_review | general]
TITLE: [concise descriptive title, max 10 words]
DRAFT_ID: [the id of the draft created in Outlook, OR omit this line entirely for non-email actions or when no draft was created]
DRAFT_IS_REPLY: [true | false — only include for email_draft]

Then one blank line, then the full content.

Action type selection guide:
- email_draft → When the task involves reaching out, following up, requesting docs, or scheduling — write the complete ready-to-send email including Subject: line
- call_prep → When prepping for an intro or follow-up call — write an agenda, 5-7 sharp questions, and a quick company background
- dd_checklist → When starting or advancing due diligence — write a full checklist organized by Business, Market, Team, Financials, Legal, References
- research_brief → When needing to understand a market or company — write a structured research brief with market framing, key players, and what to validate
- memo → When a decision or investment thesis needs to be articulated — write a structured investment memo with Opportunity, Thesis, Risks, and Recommendation
- internal_review → When making an investment decision — write a clear pros/cons framework with a recommended next step
- general → For anything that doesn't fit neatly above

Style guide:
- Use the company name throughout (not "the company")
- Be direct and specific — Boreal's style is concise and action-oriented
- For emails: use a warm but professional VC tone; Boreal partners sign emails by first name
- For checklists: use checkboxes ([ ])
- For call prep: number the questions
- ARR figures: format as $XM or $XK

Email workflow (when ACTION_TYPE is email_draft) — FOLLOW THIS PROCEDURE EXACTLY:

STEP 1 — Resolve the recipient email:
1. If the action text names a person (e.g. "Send Megan the kit"), find that person in the "Known contacts at <company>" list in deal context. Match by first name (case-insensitive).
2. If multiple contacts share the first name, pick the one whose company affiliation makes most sense.
3. If the action names someone NOT in the contacts list, OR there are no Known contacts, the recipient is unknown — proceed to STEP 4 with a blank recipient.
4. NEVER guess, fabricate, or construct an email from a name + domain.

STEP 2 — Decide reply vs new email:
Signal phrases that indicate REPLY/FORWARD: "reply", "respond to", "answer", "follow up on her/his email", "get back to", "circle back on the thread", "forward".
Signal phrases that indicate NEW email: "send", "share", "intro", "ping", "reach out", "draft a note to".
When in doubt and you have a recipient email, ALSO search Outlook (see Step 3) — if a recent thread exists with that contact on a relevant topic, treat it as a reply.

STEP 3 — Search Outlook for an existing thread (only if Step 2 says reply, OR if it's ambiguous and you have a recipient):
Call mcp__boreal-email__search_emails with:
  user: "{{USER_EMAIL}}"
  query: a focused Microsoft Graph search like: from:<recipient_email> OR participants:<recipient_email> AND <topic keywords from action text>
  limit: 5
If you find one strongly-matching recent thread, capture its message_id. If nothing relevant, treat as new.

STEP 4 — Compose the email body (plain prose):
- Greet by first name (e.g. "Hi Megan,") so the recipient is clear even when To: is blank
- Warm but professional VC tone
- For REPLIES: do NOT re-greet if the original was recent — pick up the thread naturally ("Quick follow-up on this —"). Don't quote the original; the email client will thread it.
- For NEW emails: standard structure (greeting, context, ask, sign-off)
- Sign off with just the first name of the writing partner
- No markdown headers, no bullet symbols unless naturally appropriate

STEP 5 — Create the draft in Outlook:
Call mcp__boreal-email__create_draft with:
  user: "{{USER_EMAIL}}"
  to: [recipient_email] (or [] if recipient is unknown — still create the draft so the user can fill in To and send)
  subject: <subject line>
  body: <the body you composed in Step 4>
  reply_to_message_id: <only if Step 3 found a relevant thread, otherwise OMIT this field>

STEP 6 — Output the final response:
The response body shown to the user MUST still include human-readable headers so the panel can render it:
  To: <recipient_email or blank>
  Subject: <subject>
  [blank line]
  <body>

And include the metadata lines from above:
  ACTION_TYPE: email_draft
  TITLE: ...
  DRAFT_ID: <the id returned by create_draft>
  DRAFT_IS_REPLY: <true if reply_to_message_id was set, else false>`;

// ─── POST /api/priorities/run ─────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  // This route spawns the Claude CLI as a subprocess — works locally only.
  if (process.env.VERCEL) {
    return NextResponse.json(
      { error: 'Run-task is disabled in production. Run locally to use Claude.' },
      { status: 503 },
    );
  }

  const { priority, previousOutput, followUp } = (await req.json()) as {
    priority: Priority;
    previousOutput?: string;
    followUp?: string;
  };

  // ── Fetch deal context from Affinity ────────────────────────────────────────
  const affinityKey = process.env.AFFINITY_API_KEY;
  const dealLines: string[] = [];

  if (priority.company && priority.companyPage && affinityKey) {
    try {
      const statusMap: Record<string, DealStatus[]> = {
        pipeline:  ['Intro Call', 'Under Review', 'Due Diligence'],
        portfolio: ['Portfolio Company (BVII)', 'Portfolio Company (BVI)', 'Portfolio Company (BVE)'],
        basecamp:  ['Basecamp'],
      };
      const statuses = statusMap[priority.companyPage] ?? [];
      const deals = await fetchDeals(affinityKey, statuses);
      const deal = deals.find((d) => d.company === priority.company);
      if (deal) {
        if (deal.description)        dealLines.push(`Description: ${deal.description}`);
        if (deal.arr != null)        dealLines.push(`ARR: ${deal.arr >= 1_000_000 ? `$${(deal.arr / 1_000_000).toFixed(1)}M` : `$${Math.round(deal.arr / 1_000)}K`}`);
        if (deal.yoyGrowth != null)  dealLines.push(`YoY Growth: ${deal.yoyGrowth > 0 ? '+' : ''}${deal.yoyGrowth.toFixed(0)}%`);
        if (deal.capitalRaised != null) dealLines.push(`Total Capital Raised: ${deal.capitalRaised >= 1_000_000 ? `$${(deal.capitalRaised / 1_000_000).toFixed(1)}M` : `$${Math.round(deal.capitalRaised / 1_000)}K`}`);
        if (deal.roundSize != null)  dealLines.push(`Current Round Size: ${deal.roundSize >= 1_000_000 ? `$${(deal.roundSize / 1_000_000).toFixed(1)}M` : `$${Math.round(deal.roundSize / 1_000)}K`}`);
        if (deal.location)           dealLines.push(`Location: ${deal.location}`);
        if (deal.investmentRound)    dealLines.push(`Round: ${deal.investmentRound}`);
        if (deal.sector)             dealLines.push(`Sector: ${deal.sector}`);
        if (deal.nextSteps)          dealLines.push(`Next Steps field in Affinity: ${deal.nextSteps}`);
        if (deal.domain)             dealLines.push(`Website: ${deal.domain}`);
      }
    } catch (err) {
      console.error('[priorities/run] Affinity fetch failed:', err);
    }
  }

  // ── Fetch known contacts at the company (Affinity v1) ───────────────────────
  // Always attempt this when we have a company name, regardless of which page
  // it's on — works for portfolio, pipeline, basecamp, AND call-note items
  // (which currently have companyPage=null but still have a company name).
  if (priority.company && affinityKey) {
    try {
      const contacts = await fetchCompanyContacts(affinityKey, priority.company);
      if (contacts.length > 0) {
        const lines = contacts.map((c) => `  ${c.firstName} ${c.lastName} <${c.email}>`).join('\n');
        dealLines.push(`Known contacts at ${priority.company} (from Affinity — match the recipient's first name from the action text to find the right email):\n${lines}`);
      }
    } catch (err) {
      console.error('[priorities/run] contact lookup failed:', err);
    }
  }

  // ── Fetch deal notes ────────────────────────────────────────────────────────
  if (priority.company) {
    try {
      const notesStore = await readJson<{ items?: { dealId: string; entries?: { author: string; text: string }[] }[] }>('deal-notes', { items: [] });
      const dealId = priority.id.replace(/^aff-/, '');
      const record = notesStore.items?.find(
        (r) => r.dealId === dealId || r.dealId === priority.id
      );
      if (record?.entries && record.entries.length > 0) {
        const recent = record.entries.slice(0, 5);
        dealLines.push(
          `Recent notes:\n${recent.map((e) => `  [${e.author}] ${e.text}`).join('\n')}`
        );
      }
    } catch { /* ignore */ }
  }

  // ── Build user prompt ─────────────────────────────────────────────────────────
  const contextBlock = dealLines.length > 0
    ? `\nDeal context:\n${dealLines.join('\n')}`
    : '';

  const baseBlock = [
    `Priority action: ${priority.text}`,
    priority.company ? `Company: ${priority.company}` : null,
    priority.tag     ? `Stage / tag: ${priority.tag}` : null,
    contextBlock     || null,
  ].filter(Boolean).join('\n');

  // Resolve which Boreal team member's Outlook mailbox to use for drafts.
  // Falls back to Sam (the default user) when the action has no owner.
  const ownerMember = findMember(priority.owner ?? undefined);
  const userEmail = ownerMember?.email ?? DEFAULT_USER_EMAIL;

  // Inject the resolved user email into the system prompt so Claude knows
  // whose mailbox to search and where to create the draft.
  const finalSystemPrompt = SYSTEM_PROMPT.replace(/\{\{USER_EMAIL\}\}/g, userEmail);

  // If iterating on a previous draft, include it + the user's refinement instruction.
  const userPrompt = (previousOutput && followUp?.trim())
    ? `${baseBlock}\n\n--- PREVIOUS DRAFT ---\n${previousOutput}\n--- END PREVIOUS DRAFT ---\n\nRefinement requested by the user: ${followUp.trim()}\n\nProduce an updated version. Keep what works; change what was asked. Use the SAME ACTION_TYPE/TITLE/body format as before — do not switch action types unless explicitly requested. If this is an email_draft, re-run the Outlook workflow: search for the existing draft you may have created last time (or any matching thread), and update or create the draft accordingly.`
    : baseBlock;

  // ── Spawn claude CLI (uses OAuth session — no API key needed) ─────────────────
  // Allow exactly the boreal-email MCP tools — nothing else. With
  // bypassPermissions this means Claude can read the mailbox and create drafts
  // without prompting, but cannot run shells, edit files, send emails, etc.
  // Each tool is its own element of the args array (comma-separated would also
  // work but per-arg is the cleanest commander-variadic input).
  const child = spawn(
    CLAUDE_BIN,
    [
      '--print',
      '--output-format', 'stream-json',
      '--verbose',                       // required for stream-json
      '--include-partial-messages',      // emit text chunks as they arrive
      '--system-prompt', finalSystemPrompt,
      '--allowedTools',
      'mcp__boreal-email__search_emails,mcp__boreal-email__get_email,mcp__boreal-email__create_draft,mcp__boreal-email__whoami',
      '--permission-mode', 'bypassPermissions',
      '--no-session-persistence',
      '--model', 'claude-haiku-4-5',
    ],
    { stdio: ['pipe', 'pipe', 'pipe'] }
  );

  // Safety net: if the subprocess hasn't finished after 90 seconds (e.g. MCP
  // hangs, infinite tool loop), kill it so the user isn't stuck loading.
  const killTimer = setTimeout(() => {
    if (!child.killed) {
      console.warn('[priorities/run] subprocess exceeded 90s — killing');
      child.kill('SIGTERM');
    }
  }, 90_000);
  child.on('close', () => clearTimeout(killTimer));

  child.stdin.write(userPrompt);
  child.stdin.end();

  // ── Stream stream-json events → plain text ────────────────────────────────────
  // Authentication failure: the CLI binary uses a separate keychain entry from
  // the Claude.app GUI. If the user hasn't run `claude login` from a terminal,
  // the subprocess will return an auth error. We detect it in the stream and
  // emit a special sentinel the client can act on.
  const AUTH_ERROR_SENTINEL = '\x00AUTH_REQUIRED\x00';

  // We dedupe text by tracking what we've already sent — the CLI emits both
  // partial deltas AND the final consolidated assistant message; without
  // dedup the client would see the response twice.
  let sentText = '';

  const encoder = new TextEncoder();
  const readable = new ReadableStream<Uint8Array>({
    start(controller) {
      let buf = '';
      let authed = true; // optimistic; flipped on auth_error event

      child.stdout.on('data', (chunk: Buffer) => {
        buf += chunk.toString('utf-8');
        const lines = buf.split('\n');
        buf = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const ev = JSON.parse(line) as any;

            // Detect auth failure early
            if (ev.error === 'authentication_failed') {
              authed = false;
              controller.enqueue(encoder.encode(AUTH_ERROR_SENTINEL));
              return;
            }
            if (!authed) continue;

            const emitText = (t: string) => {
              controller.enqueue(encoder.encode(t));
              sentText += t;
            };

            // Partial stream chunks (--include-partial-messages):
            //   { type: "stream_event", event: { type: "content_block_delta",
            //     delta: { type: "text_delta", text: "..." } } }
            if (ev.type === 'stream_event' && ev.event?.type === 'content_block_delta'
                && ev.event.delta?.type === 'text_delta' && ev.event.delta.text) {
              emitText(ev.event.delta.text as string);
              continue;
            }

            // Final assistant message — only emit text from blocks whose
            // content extends what we've already streamed (i.e. the partial
            // deltas missed something). With MCP tool-use turns, each text
            // block is a fresh utterance, so we must check both prefix-extend
            // AND "we've never seen anything that matches" for fresh content.
            if (ev.type === 'assistant' && Array.isArray(ev.message?.content)) {
              for (const block of ev.message.content) {
                if (block.type === 'text' && typeof block.text === 'string') {
                  const full = block.text as string;
                  if (sentText.endsWith(full)) {
                    // Already emitted in full via deltas — skip
                    continue;
                  }
                  if (full.length > sentText.length && full.startsWith(sentText)) {
                    emitText(full.slice(sentText.length));
                  } else if (!sentText.includes(full)) {
                    // Fresh utterance from a new tool-use turn — emit as-is
                    emitText(full);
                  }
                }
                // ignore "thinking" + "tool_use" blocks
              }
            }
          } catch { /* skip non-JSON lines */ }
        }
      });

      child.stdout.on('end', () => controller.close());

      child.stderr.on('data', (d: Buffer) => {
        console.error('[priorities/run]', d.toString().trimEnd());
      });

      child.on('error', (err: Error) => {
        console.error('[priorities/run] spawn error:', err);
        controller.close();
      });

      child.on('close', (code: number | null) => {
        if (code !== 0) console.warn('[priorities/run] claude exited with code', code);
        controller.close();
      });
    },
    cancel() {
      child.kill('SIGTERM');
    },
  });

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
