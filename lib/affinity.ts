/**
 * lib/affinity.ts — shared Affinity Dealflow fetch logic
 * Import only from server-side code (route handlers / server components).
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export type DealStatus =
  | 'New'
  | 'Leads'
  | 'Intro Call'
  | 'Basecamp'
  | 'Under Review'
  | 'Due Diligence'
  | 'Portfolio Company (BVII)'
  | 'Portfolio Company (BVI)'
  | 'Portfolio Company (BVE)'
  | 'Passed';

export type Deal = {
  id: string;
  affinityId: number;
  company: string;
  domain: string;
  status: DealStatus | null;
  sector: string | null;        // Boreal's own sector dropdown
  industry: string[] | null;    // Affinity-enriched industry tags
  vertical: string | null;
  investmentRound: string | null;
  roundSize: number | null;
  borealInvestment: number | null;
  arr: number | null;
  yoyGrowth: number | null;
  capitalRaised: number | null;
  owners: string[];
  description: string | null;
  location: string | null;
  nextSteps: string | null;
  dateAdded: string;
};

// ─── Affinity config ──────────────────────────────────────────────────────────

const AFFINITY_API_BASE = 'https://api.affinity.co';
const DEALFLOW_LIST_ID = 302571;

const FIELD_IDS = [
  'field-5168525', // Status
  'field-5168526', // Owners
  'field-5168527', // Round Size
  'field-5168529', // Investment Round
  'field-5168532', // Boreal Investment
  'field-5168534', // Sector (Boreal's own dropdown)
  'field-5231512', // Vertical
  'field-5583461', // ARR
  'field-5583462', // YoY Growth %
  'field-5583468', // Capital Raised to date $
  'field-5736122', // Next Steps
  'affinity-data-description',
  'affinity-data-industry',   // Enriched industry tags
  'affinity-data-location',
];

// ─── Internal Affinity API types ──────────────────────────────────────────────

type AffinityFieldValue = {
  type: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any;
};

type AffinityField = {
  id: string;
  name: string;
  value: AffinityFieldValue;
};

type AffinityEntity = {
  id: number;
  name: string;
  domain: string;
  domains: string[];
  fields: AffinityField[];
};

type AffinityListEntry = {
  id: number;
  listId: number;
  createdAt: string;
  type: string;
  entity: AffinityEntity;
};

type AffinityListResponse = {
  data: AffinityListEntry[];
  pagination: { prevUrl: string | null; nextUrl: string | null };
};

// ─── Entry mapper ─────────────────────────────────────────────────────────────

function mapEntry(entry: AffinityListEntry): Deal {
  const fields = entry.entity.fields ?? [];
  const getField = (id: string): AffinityFieldValue | null =>
    fields.find((f) => f.id === id)?.value ?? null;

  const status = getField('field-5168525');
  const owners = getField('field-5168526');
  const roundSize = getField('field-5168527');
  const investmentRound = getField('field-5168529');
  const borealInvestment = getField('field-5168532');
  const sector = getField('field-5168534');
  const vertical = getField('field-5231512');
  const arr = getField('field-5583461');
  const yoyGrowth = getField('field-5583462');
  const capitalRaised = getField('field-5583468');
  const nextSteps = getField('field-5736122');
  const description = getField('affinity-data-description');
  const industryRaw = getField('affinity-data-industry');
  const location = getField('affinity-data-location');

  const ownersArr: Array<{ firstName: string; lastName: string }> =
    Array.isArray(owners?.data) ? owners.data : [];

  // enriched industry: array of strings or array of {text} objects
  let industryArr: string[] | null = null;
  if (Array.isArray(industryRaw?.data) && industryRaw.data.length > 0) {
    industryArr = industryRaw.data.map((v: string | { text?: string }) =>
      typeof v === 'string' ? v : (v?.text ?? '')
    ).filter(Boolean);
  }

  const loc: { city?: string; state?: string; country?: string } | null =
    location?.data ?? null;
  const locationStr = loc
    ? [loc.city, loc.state, loc.country].filter(Boolean).join(', ') || null
    : null;

  return {
    id: String(entry.id),
    affinityId: entry.entity.id,
    company: entry.entity.name,
    domain: entry.entity.domain ?? '',
    status: (status?.data?.text as DealStatus) ?? null,
    sector: (sector?.data?.text as string) ?? null,
    industry: industryArr,
    vertical: (vertical?.data?.text as string) ?? null,
    investmentRound: (investmentRound?.data?.text as string) ?? null,
    roundSize: typeof roundSize?.data === 'number' ? roundSize.data : null,
    borealInvestment:
      typeof borealInvestment?.data === 'number' ? borealInvestment.data : null,
    arr: typeof arr?.data === 'number' ? arr.data : null,
    yoyGrowth: typeof yoyGrowth?.data === 'number' ? yoyGrowth.data : null,
    capitalRaised: typeof capitalRaised?.data === 'number' ? capitalRaised.data : null,
    owners: ownersArr.map((p) => `${p.firstName} ${p.lastName}`),
    description: typeof description?.data === 'string' ? description.data : null,
    location: locationStr,
    nextSteps: (nextSteps?.data?.text as string) ?? null,
    dateAdded: entry.createdAt,
  };
}

// ─── Notes types ─────────────────────────────────────────────────────────────

export type AffinityNoteV1 = {
  id: number;
  type: number | string;
  content: string;
  created_at: string;
  creator: { first_name: string; last_name: string } | null;
  organization_ids: number[];
  person_ids: number[];
};

export type AffinityNote = {
  id: number;
  type: 'ai-notetaker' | 'interaction' | 'entities' | string;
  transcriptId: number | null;
  createdAt: string;
  updatedAt: string;
  content: { html: string };
  creator: {
    id: number;
    firstName: string;
    lastName: string;
    primaryEmailAddress: string;
    type: string;
  } | null;
  interaction: { id: number; type: string } | null;
  mentions: unknown[];
};

// ─── Public fetch function ────────────────────────────────────────────────────

/**
 * Fetch all entries from the Dealflow list, optionally filtered by status.
 * Results are sorted: active deals first, Passed last.
 */
export async function fetchDeals(
  apiKey: string,
  statuses?: DealStatus[]
): Promise<Deal[]> {
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };

  const params = new URLSearchParams({ limit: '100' });
  for (const fid of FIELD_IDS) {
    params.append('fieldIds', fid);
  }

  const allEntries: AffinityListEntry[] = [];
  let nextUrl: string | null = `${AFFINITY_API_BASE}/v2/lists/${DEALFLOW_LIST_ID}/list-entries?${params.toString()}`;

  while (nextUrl) {
    const res = await fetch(nextUrl, { headers, next: { revalidate: 300 } });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Affinity API error: ${res.status} — ${body}`);
    }
    const json: AffinityListResponse = await res.json();
    allEntries.push(...json.data);
    nextUrl = json.pagination.nextUrl;
  }

  let deals = allEntries.map(mapEntry);

  if (statuses && statuses.length > 0) {
    deals = deals.filter((d) => d.status !== null && statuses.includes(d.status));
  }

  // Sort by most recently added
  deals.sort(
    (a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime()
  );

  return deals;
}

// ─── Company contact lookup (v1 API) ──────────────────────────────────────────

export type AffinityContact = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
};

// In-memory cache, keyed by lowercased company name. Lives for the lifetime of
// the Node process. 10-minute TTL — long enough to avoid hammering Affinity
// across rapid Run Task clicks, short enough that new contacts get picked up.
const CONTACT_CACHE: Map<string, { at: number; contacts: AffinityContact[] }> = new Map();
const CONTACT_TTL_MS = 10 * 60 * 1000;

/**
 * Look up the contacts associated with a company in Affinity.
 * Returns up to 30 persons (firstName, lastName, primary email).
 *
 * Uses the v1 API because v2 doesn't expose person↔organization associations
 * in a single round-trip the way v1 does.
 */
export async function fetchCompanyContacts(
  apiKey: string,
  companyName: string
): Promise<AffinityContact[]> {
  const key = companyName.trim().toLowerCase();
  const cached = CONTACT_CACHE.get(key);
  if (cached && Date.now() - cached.at < CONTACT_TTL_MS) return cached.contacts;

  const headers = { Authorization: `Bearer ${apiKey}` };

  // 1. Search organizations by name — take the top match
  const searchUrl = `https://api.affinity.co/organizations?term=${encodeURIComponent(companyName)}&page_size=5`;
  const searchRes = await fetch(searchUrl, { headers, next: { revalidate: 600 } });
  if (!searchRes.ok) {
    CONTACT_CACHE.set(key, { at: Date.now(), contacts: [] });
    return [];
  }
  const searchJson = await searchRes.json() as { organizations: Array<{ id: number; name: string; domain: string | null }> };
  if (!searchJson.organizations?.length) {
    CONTACT_CACHE.set(key, { at: Date.now(), contacts: [] });
    return [];
  }

  // Prefer exact (case-insensitive) name match, else closest substring, else first
  const exact = searchJson.organizations.find((o) => o.name.toLowerCase() === key);
  const substring = searchJson.organizations.find((o) =>
    o.name.toLowerCase().includes(key) || key.includes(o.name.toLowerCase())
  );
  const org = exact ?? substring ?? searchJson.organizations[0];

  // 2. Fetch the full org record to get associated person IDs
  const orgRes = await fetch(`https://api.affinity.co/organizations/${org.id}`, { headers, next: { revalidate: 600 } });
  if (!orgRes.ok) return [];
  const orgJson = await orgRes.json() as { person_ids: number[] };
  const personIds = (orgJson.person_ids ?? []).slice(0, 30);

  // 3. Batch-fetch person details in parallel
  const contacts = await Promise.all(personIds.map(async (id): Promise<AffinityContact | null> => {
    try {
      const res = await fetch(`https://api.affinity.co/persons/${id}`, { headers, next: { revalidate: 600 } });
      if (!res.ok) return null;
      const p = await res.json() as {
        id: number;
        first_name: string;
        last_name: string;
        primary_email: string | null;
        emails: string[];
      };
      const email = p.primary_email ?? p.emails?.[0] ?? '';
      if (!email) return null;
      return { id: p.id, firstName: p.first_name ?? '', lastName: p.last_name ?? '', email };
    } catch {
      return null;
    }
  }));

  const filtered = contacts.filter((c): c is AffinityContact => c !== null);
  CONTACT_CACHE.set(key, { at: Date.now(), contacts: filtered });
  return filtered;
}

// ─── Notes fetch ──────────────────────────────────────────────────────────────

/**
 * Fetch recent notes from Affinity.
 * Returns only ai-notetaker notes (which have AGENDA + KEY HIGHLIGHTS + NEXT STEPS).
 */
export async function fetchRecentNotes(
  apiKey: string,
  daysBack = 60
): Promise<AffinityNote[]> {
  const since = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000).toISOString();
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };

  const allNotes: AffinityNote[] = [];
  let nextUrl: string | null =
    `${AFFINITY_API_BASE}/v2/notes?limit=50&filter=${encodeURIComponent(`createdAt>=${since}`)}`;

  while (nextUrl) {
    const res = await fetch(nextUrl, { headers, next: { revalidate: 600 } });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Affinity notes API error: ${res.status} — ${body}`);
    }
    const json = await res.json() as { data: AffinityNote[]; pagination: { nextUrl: string | null } };
    allNotes.push(...json.data);
    nextUrl = json.pagination.nextUrl;
    // Safety cap — stop at 200 notes
    if (allNotes.length >= 200) break;
  }

  return allNotes.filter((n) => n.type === 'ai-notetaker');
}

// ─── V1 notes helpers ─────────────────────────────────────────────────────────

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Fetch recent notes for an Affinity organization via v1 REST API. */
export async function fetchOrgNotesV1(
  apiKey: string,
  orgId: number,
  limit = 5
): Promise<AffinityNoteV1[]> {
  try {
    const headers = { Authorization: `Bearer ${apiKey}` };
    const url = `${AFFINITY_API_BASE}/notes?organization_id=${orgId}&limit=${limit}`;
    const res = await fetch(url, { headers, next: { revalidate: 300 } });
    if (!res.ok) return [];
    const json = await res.json() as { notes?: AffinityNoteV1[] } | AffinityNoteV1[];
    const notes = Array.isArray(json) ? json : (json.notes ?? []);
    return notes.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  } catch {
    return [];
  }
}

/** Find an Affinity person by email address via v1 REST API. */
export async function findPersonByEmail(
  apiKey: string,
  email: string
): Promise<{ id: number; firstName: string; lastName: string } | null> {
  try {
    const headers = { Authorization: `Bearer ${apiKey}` };
    const url = `${AFFINITY_API_BASE}/persons?term=${encodeURIComponent(email)}&page_size=5`;
    const res = await fetch(url, { headers, next: { revalidate: 600 } });
    if (!res.ok) return null;
    const json = await res.json() as { persons?: Array<{ id: number; first_name: string; last_name: string; primary_email: string | null; emails: string[] }> };
    const persons = json.persons ?? [];
    const emailLower = email.toLowerCase();
    const match =
      persons.find((p) => p.primary_email?.toLowerCase() === emailLower) ??
      persons.find((p) => p.emails?.some((e) => e.toLowerCase() === emailLower)) ??
      persons[0] ??
      null;
    if (!match) return null;
    return { id: match.id, firstName: match.first_name ?? '', lastName: match.last_name ?? '' };
  } catch {
    return null;
  }
}

/** Fetch recent notes for an Affinity person via v1 REST API. */
export async function fetchPersonNotesV1(
  apiKey: string,
  personId: number,
  limit = 5
): Promise<AffinityNoteV1[]> {
  try {
    const headers = { Authorization: `Bearer ${apiKey}` };
    const url = `${AFFINITY_API_BASE}/notes?person_id=${personId}&limit=${limit}`;
    const res = await fetch(url, { headers, next: { revalidate: 300 } });
    if (!res.ok) return [];
    const json = await res.json() as { notes?: AffinityNoteV1[] } | AffinityNoteV1[];
    const notes = Array.isArray(json) ? json : (json.notes ?? []);
    return notes.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  } catch {
    return [];
  }
}

export { stripHtml };
