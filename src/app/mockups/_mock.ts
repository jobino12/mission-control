/**
 * Shared mock data + helpers for /mockups/* preview pages.
 * NOT used by any real product code — these pages are static UX previews.
 */

// AVATAR_COLOR was moved to @/lib/avatarColor so the real /my-day route can share it.
export { AVATAR_COLOR } from '@/lib/avatarColor';

export const PILLAR_STYLE = {
  discover:    { label: 'Discover',    bg: '#EEF2FF', color: '#4338CA' },
  engage:      { label: 'Engage',      bg: '#FEF3C7', color: '#B45309' },
  commit:      { label: 'Commit',      bg: '#FCE7F3', color: '#BE185D' },
  accelerate:  { label: 'Accelerate',  bg: '#D1FAE5', color: '#047857' },
  fundraising: { label: 'Fundraising', bg: '#FFEDD5', color: '#C2410C' },
  operations:  { label: 'Operations',  bg: '#DDE5E3', color: '#26403D' },
} as const;

export type PillarId = keyof typeof PILLAR_STYLE;

export const STATUS_STYLE = {
  open:         { label: 'Open',        dot: '#A3A3A3', bg: '#F0EFEA', color: '#404040' },
  in_progress:  { label: 'In Progress', dot: '#F59E0B', bg: '#FEF3C7', color: '#92400E' },
  blocked:      { label: 'Blocked',     dot: '#EF4444', bg: '#FEE2E2', color: '#991B1B' },
  done:         { label: 'Done',        dot: '#16A34A', bg: '#C7F29C', color: '#1F4D1F' },
} as const;

export type StatusId = keyof typeof STATUS_STYLE;

export const PRIORITY_STYLE = {
  P0: { label: 'P0', color: '#991B1B', bg: '#FEE2E2' },
  P1: { label: 'P1', color: '#B45309', bg: '#FEF3C7' },
  P2: { label: 'P2', color: '#525252', bg: '#F0EFEA' },
} as const;

export type PriorityId = keyof typeof PRIORITY_STYLE;

export type MockTask = {
  id: string;
  title: string;
  pillar: PillarId;
  assigneeId: string;
  status: StatusId;
  priority: PriorityId | null;
  dueDate: string | null;
  commentCount?: number;
  objective?: string;
};
