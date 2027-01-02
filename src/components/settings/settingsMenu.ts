import type { MpSectionRailGroup } from '@/components/MpSectionRail.vue'

export interface SettingsItem {
  slug: string
  label: string
  routeName: string
  /** Extra route names that keep this item highlighted (e.g. detail pages). */
  match?: string[]
  /** Renders a launch (↗) icon and points to an area outside the Settings shell. */
  external?: boolean
}

export interface SettingsGroup {
  title: string
  items: SettingsItem[]
}

export const SETTINGS_GROUPS: SettingsGroup[] = [
  {
    title: 'Your Preferences',
    items: [
      { slug: 'general', label: 'Profile & security', routeName: 'SettingsGeneral' },
      { slug: 'notifications', label: 'Preferences', routeName: 'SettingsNotifications' },
    ],
  },
  {
    title: 'Account Management',
    items: [
      { slug: 'account-defaults', label: 'Account Defaults', routeName: 'SettingsAccountDefaults' },
      { slug: 'account-billing', label: 'Account & Billing', routeName: 'Billing', external: true },
      { slug: 'users-permissions', label: 'Users', routeName: 'SettingsUsersPermissions' },
      { slug: 'partner-access', label: 'Partner access', routeName: 'SettingsPartnerAccess' },
      { slug: 'roles', label: 'Roles & Permissions', routeName: 'SettingsRoles', match: ['SettingsRoleDetail'] },
      { slug: 'audit-log', label: 'Audit Log', routeName: 'SettingsAuditLog' },
    ],
  },
  {
    title: 'Platform Setup',
    items: [
      { slug: 'api-keys', label: 'API keys', routeName: 'SettingsApiKeys' },
      { slug: 'http-post-urls', label: 'HTTP Post URLs', routeName: 'SettingsHttpPostUrls' },
      { slug: 'dns-setup', label: 'DNS Setup', routeName: 'SettingsDnsSetup' },
      { slug: 'integrations', label: 'Integrations', routeName: 'SettingsIntegrations' },
      { slug: 'background-jobs', label: 'Background jobs', routeName: 'SettingsBackgroundJobs' },
    ],
  },
  {
    title: 'Store Setup',
    items: [
      { slug: 'payment-account', label: 'Payment Account', routeName: 'SettingsPaymentAccount' },
    ],
  },
  {
    // One section per kind of Service setting (3 Nov call: "a Service heading,
    // then the items under it"). Inbox detail + create keep Inboxes lit.
    title: 'Service',
    items: [
      { slug: 'service-inboxes', label: 'Inboxes', routeName: 'SettingsServiceInboxes', match: ['SettingsServiceInbox', 'SettingsServiceInboxCreate'] },
      { slug: 'service-reply-templates', label: 'Reply Templates', routeName: 'SettingsServiceReplyTemplates' },
      { slug: 'service-ticket-types', label: 'Ticket Types', routeName: 'SettingsServiceTicketTypes' },
      { slug: 'service-tags', label: 'Tags', routeName: 'SettingsServiceTags' },
      { slug: 'service-agents', label: 'Agents', routeName: 'SettingsServiceAgents' },
    ],
  },
  {
    title: 'AI',
    items: [
      { slug: 'ai-settings', label: 'AI Settings', routeName: 'SettingsAiSettings' },
    ],
  },
]

/**
 * Adapts SETTINGS_GROUPS to the shape MpSectionRail consumes.
 *
 * Phase 4 (P4-7) deleted `SettingsSidebar.vue`, which was a near-verbatim
 * reimplementation of MpSectionRail at its own item height — the rail already
 * had the `title` + `searchable` props for exactly this "Settings flavor".
 * The rail highlights on `match`, so each item's own route name leads its match
 * set, followed by any detail routes that should keep it lit.
 */
/** `waiting`: by page, how many things on it wait for an answer. */
export function settingsRailGroups(accountId: string, waiting: Record<string, number> = {}): MpSectionRailGroup[] {
  return SETTINGS_GROUPS.map((group) => ({
    title: group.title,
    items: group.items.map((item) => ({
      slug: item.slug,
      label: item.label,
      to: { name: item.routeName, params: { accountId } },
      match: [item.routeName, ...(item.match ?? [])],
      external: item.external,
      count: waiting[item.slug] || undefined,
    })),
  }))
}
