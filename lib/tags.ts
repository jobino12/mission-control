/**
 * lib/tags.ts
 * Canonical tag taxonomy + colour mapping for action items.
 *
 * Six categories: the 4 deal-flow pillars (Discover, Engage, Commit,
 * Accelerate), Fundraising for fund-side work (LP relations, capital raises
 * for our own fund), and Operations as the catch-all for internal ops
 * (hiring, legal, finance, vendors, IT). Colours mirror the pillar palette
 * so tag chips and pillar chips read as one consistent system.
 */

export type CanonicalTag =
  | 'Discover'
  | 'Engage'
  | 'Commit'
  | 'Accelerate'
  | 'Fundraising'
  | 'Operations';

export type TagStyle = {
  bg: string;
  color: string;
};

export const TAG_META: Record<CanonicalTag, TagStyle> = {
  Discover:    { bg: '#EEF2FF', color: '#4338CA' }, // indigo — sourcing
  Engage:      { bg: '#FEF3C7', color: '#B45309' }, // amber — outreach
  Commit:      { bg: '#FCE7F3', color: '#BE185D' }, // pink — DD/close
  Accelerate:  { bg: '#D1FAE5', color: '#047857' }, // emerald — portfolio
  Fundraising: { bg: '#FFEDD5', color: '#C2410C' }, // orange — own-fund LP work
  Operations:  { bg: '#DDE5E3', color: '#26403D' }, // teal-tint — internal ops
};

const DEFAULT_STYLE: TagStyle = { bg: '#F3F4F6', color: '#4B5563' };

/**
 * Map any legacy tag string into one of the 5 canonical buckets. Lets us keep
 * old cached values rendering correctly while we migrate.
 */
const LEGACY_TAG_MAP: Record<string, CanonicalTag> = {
  'Portfolio Support': 'Accelerate',
  'Intro': 'Engage',
  'Follow-up': 'Engage',
  'Deal Review': 'Commit',
  'Due Diligence': 'Commit',
  'Fundraise': 'Fundraising',
  'Internal': 'Accelerate',
};

export function normalizeTag(tag: string | null | undefined): CanonicalTag | null {
  if (!tag) return null;
  if (tag in TAG_META) return tag as CanonicalTag;
  if (tag in LEGACY_TAG_MAP) return LEGACY_TAG_MAP[tag];
  return null;
}

export function getTagStyle(tag: string | null | undefined): TagStyle {
  const normalized = normalizeTag(tag);
  if (!normalized) return DEFAULT_STYLE;
  return TAG_META[normalized];
}

export const CANONICAL_TAGS: CanonicalTag[] = [
  'Discover',
  'Engage',
  'Commit',
  'Accelerate',
  'Fundraising',
  'Operations',
];
