import { NextResponse } from 'next/server';
import { spawn } from 'child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync, statSync } from 'fs';
import path from 'path';
import { readAllCompletedIds } from '@/lib/completions';

// ─── Types ────────────────────────────────────────────────────────────────────

export type EmailCategory = 'action_required' | 'fyi';

export type EmailAction = {
  id: string;
  ownerEmail: string;
  ownerName: string;
  ownerId: string;
  subject: string;
  from: string;
  fromName: string;
  received: string;
  ageHours: number;
  category: EmailCategory;
  snippet: string;
  reason: string;
};

export type EmailActionsResponse = {
  items: EmailAction[];
  summary: { action_required: number; fyi: number; total: number };
  fetchedAt: string;
  _stale?: boolean;
  _refreshing?: boolean;
  _firstLoad?: boolean;
  _error?: string;
};

// ─── Config ───────────────────────────────────────────────────────────────────

const CACHE_PATH = path.join(process.cwd(), 'data', 'email-actions.json');
const LOCK_PATH = path.join(process.cwd(), 'data', 'email-actions.lock');
const ERROR_PATH = path.join(process.cwd(), 'data', 'email-actions.error');
const STALE_AFTER_MS = 30 * 60 * 1000; // 30 minutes
const LOCK_TIMEOUT_MS = 5 * 60 * 1000;
const CLAUDE_BIN = process.env.CLAUDE_BIN ?? '/Users/sjobin/.local/bin/claude';

// Maps email → display name + team id (matches lib/team.ts)
const TEAM: Record<string, { name: string; id: string }> = {
  'sjobin@boreal.vc':       { name: 'Sam Jobin',          id: 'sam' },
  'dcharbonneau@boreal.vc': { name: 'David Charbonneau',  id: 'david' },
  'jdstmartin@boreal.vc':   { name: 'JD St-Martin',       id: 'jd' },
  'slariviere@boreal.vc':   { name: 'Samuel Larivière',   id: 'samuel-l' },
};

// ─── Cache & lock helpers ─────────────────────────────────────────────────────

function ensureDataDir() {
  const dir = path.dirname(CACHE_PATH);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

function readCache(): EmailActionsResponse | null {
  if (!existsSync(CACHE_PATH)) return null;
  try {
    return JSON.parse(readFileSync(CACHE_PATH, 'utf-8')) as EmailActionsResponse;
  } catch {
    return null;
  }
}

function writeCache(data: EmailActionsResponse) {
  ensureDataDir();
  writeFileSync(CACHE_PATH, JSON.stringify(data, null, 2));
}

function isCacheStale(cache: EmailActionsResponse | null): boolean {
  if (!cache) return true;
  return Date.now() - new Date(cache.fetchedAt).getTime() > STALE_AFTER_MS;
}

function isRefreshInProgress(): boolean {
  if (!existsSync(LOCK_PATH)) return false;
  try {
    const age = Date.now() - statSync(LOCK_PATH).mtimeMs;
    if (age > LOCK_TIMEOUT_MS) {
      unlinkSync(LOCK_PATH);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function acquireLock(): boolean {
  if (isRefreshInProgress()) return false;
  ensureDataDir();
  writeFileSync(LOCK_PATH, String(Date.now()));
  return true;
}

function releaseLock() {
  if (existsSync(LOCK_PATH)) {
    try { unlinkSync(LOCK_PATH); } catch {}
  }
}

function writeError(message: string) {
  ensureDataDir();
  writeFileSync(ERROR_PATH, JSON.stringify({ message, at: new Date().toISOString() }));
}

function readError(): string | null {
  if (!existsSync(ERROR_PATH)) return null;
  try {
    const data = JSON.parse(readFileSync(ERROR_PATH, 'utf-8'));
    if (Date.now() - new Date(data.at).getTime() > 5 * 60 * 1000) return null;
    return data.message;
  } catch {
    return null;
  }
}

function clearError() {
  if (existsSync(ERROR_PATH)) {
    try { unlinkSync(ERROR_PATH); } catch {}
  }
}

// ─── Claude subprocess ────────────────────────────────────────────────────────

function runClaude(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    // detached: true means the child runs in its own process group, so when
    // Next.js's dev-mode hot reload tears down the route module, the child is
    // not killed by the SIGTERM that propagates to the route's process group.
    const proc = spawn(
      CLAUDE_BIN,
      ['-p', prompt, '--allowedTools', 'mcp__boreal-email__list_emails', '--output-format', 'text'],
      { env: process.env, timeout: 300_000, stdio: ['ignore', 'pipe', 'pipe'], detached: true },
    );
    proc.unref();

    let stdout = '';
    let stderr = '';
    proc.stdout?.on('data', (chunk: Buffer) => { stdout += chunk.toString(); });
    proc.stderr?.on('data', (chunk: Buffer) => { stderr += chunk.toString(); });
    proc.on('close', (code: number | null) => {
      if (code === 0) resolve(stdout.trim());
      else reject(new Error(`Claude exited ${code}: ${stderr.slice(0, 300)}`));
    });
    proc.on('error', (err: Error) => reject(err));
  });
}

// ─── Prompt ───────────────────────────────────────────────────────────────────

function buildPrompt(now: string): string {
  const users = Object.keys(TEAM).map((e) => `- ${e}`).join('\n');
  return `You are an email triage assistant for a Boreal Ventures, a VC fund. Current UTC time: ${now}.

TASK: Fetch emails for 4 team members, classify them, and return a JSON report categorising each one.

STEP 1 — Fetch inboxes. Call list_emails for EACH of these users with limit 30:
${users}

STEP 2 — Filter to emails received in the LAST 24 HOURS only. Discard anything older.

STEP 3 — Classify each remaining email into ONE of three buckets:

ACTION_REQUIRED — the team member must reply or take a concrete action:
• A real person sent a direct message with a question, request, or call to action
• Intro emails awaiting acknowledgement
• Deal-flow outreach from a founder or investor
• Business inquiries with explicit asks ("can you...", "could you...", "let me know...")
• Follow-ups from someone who hasn't heard back
• Time-sensitive items (signing deadlines, RSVPs to specific events)

FYI — informational, worth knowing but no action required:
• Updates from portfolio companies (no question, just news)
• Newsletter content from a real person summarising an industry trend
• Forwarded materials sent for awareness
• CC'd on a thread where the team member is observing, not leading
• Confirmations of meetings already accepted

NOTIFICATION — skip these entirely, do NOT include them in the output:
• Sender domains containing: noreply, no-reply, notifications, mailer-daemon, alerts, do-not-reply
• Marketing newsletters and mailing lists (Beehiiv, Mailchimp blasts)
• Event registration confirmations (Luma, Eventbrite system mails)
• Calendar sync / calendar invite emails
• OTP codes, verification emails, password reset
• Docusign / e-signature system notifications
• System notifications from SaaS tools (Fly.io, Google, Microsoft system mails, Slack digests)
• Internal emails FROM another Boreal team member (${Object.keys(TEAM).join(', ')}) — skip

STEP 4 — For each kept email (action_required and fyi only):
• Calculate ageHours = (${now} minus received timestamp) / 3600
• Write a one-sentence "reason" explaining why it's categorised this way ("Founder asking for intro to Y", "Confirming meeting time", etc.)

STEP 5 — Return ONLY the raw JSON below. No markdown fences, no preamble, no commentary.

{
  "items": [
    {
      "id": "<email id from the API>",
      "ownerEmail": "<team member email>",
      "subject": "<subject line>",
      "from": "<sender email>",
      "fromName": "<sender display name>",
      "received": "<ISO 8601 timestamp>",
      "ageHours": <float>,
      "category": "<action_required | fyi>",
      "snippet": "<first 140 chars of snippet>",
      "reason": "<one-sentence explanation>"
    }
  ],
  "summary": { "action_required": <n>, "fyi": <n>, "total": <n> },
  "fetchedAt": "${now}"
}

If nothing qualifies: {"items":[],"summary":{"action_required":0,"fyi":0,"total":0},"fetchedAt":"${now}"}`;
}

// ─── Background refresh ───────────────────────────────────────────────────────

async function backgroundRefresh(): Promise<void> {
  if (!acquireLock()) return;

  const now = new Date().toISOString();
  try {
    const raw = await runClaude(buildPrompt(now));

    const jsonStart = raw.indexOf('{');
    const jsonEnd = raw.lastIndexOf('}');
    if (jsonStart === -1 || jsonEnd === -1) {
      throw new Error('No JSON found in Claude response');
    }

    const parsed = JSON.parse(raw.slice(jsonStart, jsonEnd + 1)) as EmailActionsResponse;

    for (const item of parsed.items) {
      const member = TEAM[item.ownerEmail];
      item.ownerName = member?.name ?? item.ownerEmail;
      item.ownerId = member?.id ?? '';
    }

    parsed.summary = {
      action_required: parsed.items.filter((i) => i.category === 'action_required').length,
      fyi: parsed.items.filter((i) => i.category === 'fyi').length,
      total: parsed.items.length,
    };
    parsed.fetchedAt = now;

    writeCache(parsed);
    clearError();
  } catch (err) {
    console.error('[email-actions refresh]', err);
    writeError((err as Error).message);
  } finally {
    releaseLock();
  }
}

// ─── Route ────────────────────────────────────────────────────────────────────

export async function GET(req: Request) {
  // Email triage relies on spawning the Claude CLI as a subprocess and writing
  // lock files — neither works on Vercel's serverless filesystem. In production
  // we just return an empty list so the rest of the app keeps working.
  if (process.env.VERCEL) {
    return NextResponse.json({
      items: [],
      summary: { action_required: 0, fyi: 0, total: 0 },
      fetchedAt: new Date().toISOString(),
      _stale: false,
      _refreshing: false,
    });
  }

  const url = new URL(req.url);
  const forceRefresh = url.searchParams.get('refresh') === '1';

  const cached = readCache();
  const stale = isCacheStale(cached);
  const refreshing = isRefreshInProgress();
  const error = readError();

  if ((forceRefresh || stale) && !refreshing) {
    void backgroundRefresh();
  }

  if (cached) {
    // Filter out emails the user has already marked done in either store.
    const completed = await readAllCompletedIds();
    const items = cached.items.filter((i) => !completed.has(i.id));
    return NextResponse.json({
      ...cached,
      items,
      summary: {
        action_required: items.filter((i) => i.category === 'action_required').length,
        fyi: items.filter((i) => i.category === 'fyi').length,
        total: items.length,
      },
      _stale: stale,
      _refreshing: refreshing || forceRefresh || stale,
      _error: error ?? undefined,
    });
  }

  return NextResponse.json({
    items: [],
    summary: { action_required: 0, fyi: 0, total: 0 },
    fetchedAt: '',
    _firstLoad: true,
    _refreshing: true,
    _error: error ?? undefined,
  });
}
