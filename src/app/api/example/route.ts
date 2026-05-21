import { NextResponse } from 'next/server';

/**
 * API route for the example workflow.
 *
 * An API route is server-side code. The browser calls it at /api/example
 * and gets back JSON. The browser NEVER sees this file's code or any
 * secrets in it — that's why database queries and API keys live here.
 *
 * Right now this returns fake, hard-coded data so the starter runs with
 * zero setup. When you connect a real backend, replace the `deals`
 * array below with a real fetch. For example:
 *
 *   // const res = await fetch(`${process.env.INTERNAL_API_URL}/deals`, {
 *   //   headers: { Authorization: `Bearer ${process.env.INTERNAL_API_KEY}` },
 *   // });
 *   // const deals = await res.json();
 *
 * ...or a database query, etc. The shape you return is up to you — just
 * keep the page (src/app/example/page.tsx) in sync with it.
 */

export type Deal = {
  id: string;
  company: string;
  stage: 'Sourced' | 'Diligence' | 'Term Sheet' | 'Closed' | 'Passed';
  checkSize: number;
  owner: string;
  notes: string;
};

const deals: Deal[] = [
  { id: 'd1', company: 'Northwind Robotics', stage: 'Diligence', checkSize: 500000, owner: 'Maya', notes: 'Strong technical team, hardware margins need review.' },
  { id: 'd2', company: 'Lumen Health', stage: 'Term Sheet', checkSize: 1200000, owner: 'Sam', notes: 'Term sheet sent. Waiting on founder counter.' },
  { id: 'd3', company: 'Cobalt Analytics', stage: 'Sourced', checkSize: 250000, owner: 'Maya', notes: 'Intro from portfolio founder. First call next week.' },
  { id: 'd4', company: 'Drift Logistics', stage: 'Closed', checkSize: 800000, owner: 'Priya', notes: 'Closed last quarter. Performing ahead of plan.' },
  { id: 'd5', company: 'Verdant Energy', stage: 'Passed', checkSize: 0, owner: 'Sam', notes: 'Passed — capital intensity outside our thesis.' },
  { id: 'd6', company: 'Pixelforge', stage: 'Diligence', checkSize: 600000, owner: 'Priya', notes: 'Reference calls scheduled. Retention numbers look good.' },
];

export async function GET() {
  return NextResponse.json({ deals });
}
