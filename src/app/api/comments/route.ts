import { NextResponse, NextRequest } from 'next/server';
import { randomUUID } from 'crypto';
import { readJson, writeJson } from '@/lib/store';

export type Comment = {
  id: string;
  taskId: string;
  authorId: string;
  body: string;                  // raw text; @mentions stored as "@<userId>" tokens
  mentionedUserIds: string[];
  createdAt: string;             // ISO
};

type StoredData = {
  comments: Comment[];
};

const EMPTY_STORE: StoredData = { comments: [] };

async function readStore(): Promise<StoredData> {
  const s = await readJson<Partial<StoredData>>('comments', EMPTY_STORE);
  return { comments: s.comments ?? [] };
}

async function writeStore(data: StoredData): Promise<void> {
  await writeJson('comments', data);
}

// GET /api/comments?taskId=<id> — comments for a single task, oldest first
export async function GET(req: NextRequest) {
  const taskId = req.nextUrl.searchParams.get('taskId');
  if (!taskId) return NextResponse.json({ error: 'taskId required' }, { status: 400 });

  const store = await readStore();
  const comments = store.comments
    .filter((c) => c.taskId === taskId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return NextResponse.json({ comments });
}

// POST /api/comments
// Body: { taskId, authorId, body, mentionedUserIds }
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { taskId, authorId, body: text, mentionedUserIds } = body as {
    taskId?: string;
    authorId?: string;
    body?: string;
    mentionedUserIds?: string[];
  };

  if (!taskId)  return NextResponse.json({ error: 'taskId required' }, { status: 400 });
  if (!authorId) return NextResponse.json({ error: 'authorId required' }, { status: 400 });
  if (!text?.trim()) return NextResponse.json({ error: 'body required' }, { status: 400 });

  const store = await readStore();
  const comment: Comment = {
    id: `c-${randomUUID()}`,
    taskId,
    authorId,
    body: text.trim(),
    mentionedUserIds: Array.isArray(mentionedUserIds) ? mentionedUserIds : [],
    createdAt: new Date().toISOString(),
  };
  store.comments.push(comment);
  await writeStore(store);

  return NextResponse.json({ comment });
}
