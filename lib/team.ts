export const BOREAL_TEAM = [
  { id: 'sam',      name: 'Sam',      fullName: 'Samuel Jobin-Morissette', initials: 'SJ', email: 'sjobin@boreal.vc'       },
  { id: 'david',    name: 'David',    fullName: 'David Charbonneau',        initials: 'DC', email: 'dcharbonneau@boreal.vc' },
  { id: 'jd',       name: 'JD',       fullName: 'JD St-Martin',             initials: 'JD', email: 'jd@boreal.vc'           },
  { id: 'samuel-l', name: 'Samuel L', fullName: 'Samuel Lariviere',         initials: 'SL', email: 'slariviere@boreal.vc'   },
] as const;

export type TeamMember = (typeof BOREAL_TEAM)[number];
export type TeamId = TeamMember['id'];

export function findMember(id: string | null | undefined): TeamMember | undefined {
  return BOREAL_TEAM.find((m) => m.id === id);
}
