import { NextResponse, NextRequest } from 'next/server';
import {
  fetchOrgNotesV1,
  fetchPersonNotesV1,
  findPersonByEmail,
  stripHtml,
  type AffinityNoteV1,
} from '@/lib/affinity';

export type NoteItem = {
  id: number;
  typeLabel: string;
  snippet: string;
  date: string;
  author: string | null;
};

const TYPE_LABEL: Record<string | number, string> = {
  0: 'Note', 1: 'Call', 2: 'Email', 3: 'Meeting',
  note: 'Note', call: 'Call', email: 'Email', meeting: 'Meeting',
  'ai-notetaker': 'AI Meeting Note', interaction: 'Interaction',
};

function mapNote(n: AffinityNoteV1): NoteItem {
  return {
    id: n.id,
    typeLabel: TYPE_LABEL[n.type] ?? 'Note',
    snippet: stripHtml(n.content ?? '').slice(0, 200),
    date: n.created_at,
    author: n.creator
      ? `${n.creator.first_name ?? ''} ${n.creator.last_name ?? ''}`.trim() || null
      : null,
  };
}

// GET /api/affinity-comms?orgId=12345
// GET /api/affinity-comms?email=foo@bar.com
export async function GET(req: NextRequest) {
  const apiKey = process.env.AFFINITY_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'AFFINITY_API_KEY not set' }, { status: 500 });
  }

  const orgId = req.nextUrl.searchParams.get('orgId');
  const email = req.nextUrl.searchParams.get('email');

  if (orgId) {
    const raw = await fetchOrgNotesV1(apiKey, Number(orgId), 3);
    return NextResponse.json({ notes: raw.map(mapNote) });
  }

  if (email) {
    const person = await findPersonByEmail(apiKey, email);
    if (!person) return NextResponse.json({ notes: [] });
    const raw = await fetchPersonNotesV1(apiKey, person.id, 3);
    return NextResponse.json({ notes: raw.map(mapNote) });
  }

  return NextResponse.json({ error: 'orgId or email param required' }, { status: 400 });
}
