/**
 * Current-user identity.
 *
 * For now this is hardcoded to 'sam'. When real SSO is added (Phase A of the
 * UX plan), this is the ONE place that needs to change to read from the auth
 * session — every consumer that calls getCurrentUserId() picks up the new
 * source automatically.
 */
export function getCurrentUserId(): string {
  return 'sam';
}
