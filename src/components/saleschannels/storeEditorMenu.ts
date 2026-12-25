// Store editor section rail — data-driven menu (mirrors settings/settingsMenu.ts).
// Live pages only: sections appear here once their page exists (UAT parity A06b);
// unbuilt legacy sections (General, Integrations, Store Settings) are NOT listed.

export interface StoreEditorItem {
  slug: string
  label: string
  icon: string
  /** Route to navigate to (per-channel; needs accountId + channelId params). */
  routeName: string
  /** Route names that keep this item highlighted (the section's editors/children). */
  match: string[]
}

export const STORE_EDITOR_ITEMS: StoreEditorItem[] = [
  { slug: 'overview', label: 'Overview', icon: 'layout-dashboard', routeName: 'SalesChannelDetail', match: ['SalesChannelDetail'] },
  { slug: 'themes', label: 'Themes', icon: 'palette', routeName: 'StoreThemes', match: ['StoreThemes'] },
  // Opens the full-screen checkout builder, as Themes' Customize opens the theme builder.
  { slug: 'checkout', label: 'Checkout', icon: 'shopping-cart', routeName: 'StoreCheckoutBuilder', match: ['StoreCheckoutBuilder'] },
  { slug: 'navigation', label: 'Navigation', icon: 'list-tree', routeName: 'StoreNavigation', match: ['StoreNavigation', 'StoreNavigationMenuCreate', 'StoreNavigationMenuEdit'] },
  { slug: 'pages', label: 'Pages', icon: 'file-text', routeName: 'StorePages', match: ['StorePages', 'StorePageCreate', 'StorePageEdit'] },
  { slug: 'blogs', label: 'Blogs', icon: 'rss', routeName: 'StoreBlogs', match: ['StoreBlogs', 'StoreBlogCreate', 'StoreBlogEdit'] },
  { slug: 'campaigns', label: 'Campaigns', icon: 'megaphone', routeName: 'StoreCampaigns', match: ['StoreCampaigns'] },
  { slug: 'assets', label: 'Assets', icon: 'image', routeName: 'StoreAssets', match: ['StoreAssets'] },
  { slug: 'payments', label: 'Payments', icon: 'wallet', routeName: 'StorePayments', match: ['StorePayments', 'StorePaymentsMaropay'] },
  { slug: 'chatbot', label: 'Chatbot', icon: 'bot-message-square', routeName: 'StoreChatbot', match: ['StoreChatbot'] },
  { slug: 'trade', label: 'Business accounts', icon: 'briefcase-business', routeName: 'StoreTradeAccounts', match: ['StoreTradeAccounts'] },
  // Shown for a store that takes bookings, or has some (StoreEditorSidebar).
  { slug: 'bookings', label: 'Bookings', icon: 'calendar-check', routeName: 'StoreBookings', match: ['StoreBookings'] },
]

/** Section root for the current route — used by the store switcher to land on the same section. */
export function sectionRootForRoute(routeName: string | undefined): string {
  if (!routeName) return 'SalesChannelDetail'
  const item = STORE_EDITOR_ITEMS.find((entry) => entry.match.includes(routeName))
  return item?.routeName ?? 'SalesChannelDetail'
}
