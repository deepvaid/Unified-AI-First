/**
 * Where the replica of the current live app lives: `/current` + the live path.
 * `/current/accounts/2002172/contacts` is live `/accounts/2002172/contacts`.
 *
 * Pure TS (no Vue, no `@/`), so the route table and the menu stay out of the page chunks.
 */
export const CURRENT_PREFIX = '/current'

/** The live account the screens were captured from. It is not a sandbox account, so no sandbox data or gate follows it. */
export const CURRENT_ACCOUNT_ID = '2002172'

/** A replica address from a live one: `cur('/accounts/2002172/contacts')`. */
export function cur(livePath: string): string {
  return `${CURRENT_PREFIX}${livePath.startsWith('/') ? livePath : `/${livePath}`}`
}

/** The live path of a replica address, for the "Not rebuilt yet" page. */
export function livePathOf(path: string): string {
  return path.startsWith(CURRENT_PREFIX) ? path.slice(CURRENT_PREFIX.length) || '/' : path
}
