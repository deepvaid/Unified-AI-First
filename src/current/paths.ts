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

/**
 * The checkout both apps share: a full page, as live's is Chargebee's. It leads back into /current
 * with the addresses the order carries (kit/plgLinks.ts).
 */
export function checkoutUrl(accountId: string): string {
  return `/accounts/${accountId}/checkout`
}

/** The target app's account whose web stores the replica's Sales Channels and Dashboard list. */
export const STOREFRONT_ACCOUNT_ID = '2000290'

/**
 * The other address outside `/current`: a web store's storefront, which the shopper sees. Open store
 * and a web store's row open it in a new tab, as live opens the store's own site.
 */
export function storefrontUrl(channelId: string): string {
  return `/accounts/${STOREFRONT_ACCOUNT_ID}/sales_channels/${channelId}/storefront`
}
