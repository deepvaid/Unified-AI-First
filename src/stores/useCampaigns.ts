import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { FlowNode, JourneySettings } from '@/stores/journeyFlowData'
import { cloneFlowNodes, instantiateTemplate, seedJourneyFlows, templateById, triggerName } from '@/stores/journeyFlowData'
import { useAccountsStore } from '@/stores/useAccounts'
import { useOnboardingStore } from '@/stores/useOnboarding'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { stampOf } from '@/utils/stamp'
import { localDateKey } from '@/utils/localDate'
import { lastOccurrence, nextOccurrence } from '@/utils/sampleDates'
import { browserStorage, keepInBrowser } from '@/stores/demoKeep'
import { keepPerAccount } from '@/stores/marketingKeep'
import { isEditable, isWaiting, sendProgress, usesContent } from '@/marketing/campaignRules'
import { sampleCampaignContentId } from '@/marketing/sampleEmails'
import { isCampaign, isJourney, type WithFlow } from '@/marketing/storage'
import { activationBlocker } from '@/composables/useFlowTree'
import { demoSlot } from '@/storefront/demoStorage'
import { VITAHEAL_CHANNEL_ID } from '@/storefront/vitahealDemo'

/** The tag on an email that announces a store's campaign. */
export const STORE_CAMPAIGN_TAG = 'Store campaign'

export interface CampaignMetrics {
  sent: number
  opens: number
  clicks: number
  unsubscribes: number
  revenue: number
}

export interface CampaignOptimizations {
  sto: boolean
  tzo: boolean
  cto: boolean
  preSend: boolean
}

export type CampaignScheduleType = 'now' | 'scheduled'

/** UAT send methods. STO/CTO are entitlement-gated in production but modeled fully here. */
export type CampaignScheduleMethod = 'send_now' | 'priority' | 'tzo' | 'sto' | 'cto' | 'recurring'

export interface CampaignRecurringSchedule {
  mode: 'day-of-week' | 'repeat-every'
  /** Weekday codes for 'day-of-week' mode, e.g. ['Mon', 'Thu']. */
  days: string[]
  /** Interval unit for 'repeat-every' mode. */
  interval: 'Day' | 'Week' | 'Month' | 'Year'
  time: string
}

export type AbWinningCriteria =
  | 'top_choices'
  | 'open_rate'
  | 'click_rate'
  | 'manual'
  | 'click_to_open'
  | 'conversion_rate'

/** One variant of an A/B split test. Every field is required before send (UAT rule). */
export interface AbSplitGroup {
  id: number
  name: string
  contentId: number | null
  subject: string
  preheader: string
  fromName: string
  sizePercent: number | null
  date: string
  time: string
}

/** Full wizard configuration for an email (or A/B email) campaign — persisted as `Campaign.config`. */
export interface CampaignDraftInput {
  kind: 'email' | 'ab_email'
  name: string
  subject: string
  subjectB?: string
  preheader: string
  tag: string
  /** The audience by name, for list display, e.g. "VIP Members +2 more". */
  audienceSummary: string
  /** Every chosen list, segment and table by name, and how many contacts they came to when this was saved. */
  audienceNames?: string[]
  audienceContacts?: string
  audienceListIds: number[]
  audienceSegmentIds: number[]
  audienceTableIds: number[]
  brand: string
  senderName: string
  senderEmail: string
  replyTo: string
  language: string
  address: string
  suppressListIds: number[]
  suppressJourneyIds: number[]
  suppressSegmentIds: number[]
  suppressSecureListIds: number[]
  contentId: number | null
  showPreviewLink: boolean
  dynamicPreview: boolean
  spamCheckResult: string | null
  scheduleType: CampaignScheduleType
  scheduleDate: string | null
  scheduleTime: string | null
  timezone: string
  optimizations: CampaignOptimizations
  testSplitPercent?: number
  winnerCriteria?: 'opens' | 'clicks' | 'revenue'
  /** UAT-parity send method; when present it wins over the legacy `scheduleType`. */
  scheduleMethod?: CampaignScheduleMethod
  recurring?: CampaignRecurringSchedule
  /** 0–100 once a spam check has run; null = not checked yet. */
  spamScore?: number | null
  /** A/B campaigns only. */
  winningCriteria?: AbWinningCriteria
  splitGroups?: AbSplitGroup[]
}

export interface Campaign {
  id: number
  name: string
  folderId: string | null
  status: string
  sentDate: string | null
  /** When it was last paused. */
  changedAt?: number
  listName: string
  metrics: CampaignMetrics
  /** Full wizard configuration — present once a campaign has been through the Create Campaign wizard. */
  config?: CampaignDraftInput
  /**
   * The web store whose campaign this email announces (tagged STORE_CAMPAIGN_TAG).
   * An announcement saved before stores were told apart has none: it is Vitaheal's.
   */
  storeChannelId?: string
  /** When it started going out, for one sent or scheduled here (`sendProgress`). */
  sentAt?: string
  /** The email a sample sends: it has no configuration to name one. `campaignContentIds` reads either. */
  contentId?: number
}

export type JourneyStatus = 'Active' | 'Paused' | 'Draft'

export interface Journey {
  id: number
  name: string
  trigger: string
  status: JourneyStatus
  enrolled: number
  completed: number
  revenue: number
  created: string
  /** Set whenever the flow or status is persisted from the builder. */
  updatedAt?: string
  /** When it was last paused or switched on. */
  changedAt?: number
  settings?: JourneySettings
}

/** Saved emails are only read back when they still look like campaigns. */
function isCampaignList(value: unknown): value is Campaign[] {
  return Array.isArray(value) && value.every((c: Partial<Campaign> | null) =>
    !!c && typeof c.id === 'number' && typeof c.name === 'string' && typeof c.status === 'string' && !!c.metrics && !!c.config)
}

/**
 * The seeded campaigns, dated from today. They were written with fixed dates, so by December the
 * newest send was in July, three were "scheduled" for the March before and two had been "sending"
 * since then. A sent campaign keeps its month and day and is the latest one that has passed (Black
 * Friday stays in late November), a scheduled one is the next to come, and one that is sending is
 * sending today. A year in a campaign's name follows its date.
 */
function inSeason(seeded: Campaign[], today: Date = new Date()): Campaign[] {
  return seeded.map((campaign) => {
    if (!campaign.sentDate) return campaign
    const sentDate = campaign.status === 'Scheduled' ? nextOccurrence(campaign.sentDate, today)
      : campaign.status === 'Sending' ? localDateKey(today)
        : lastOccurrence(campaign.sentDate, today)
    return { ...campaign, sentDate, name: campaign.name.replace(/\b20\d\d\b/, sentDate.slice(0, 4)) }
  })
}

/** The email contents a campaign sends: one, one for each split group, or none chosen yet. */
export function campaignContentIds({ config, contentId }: Pick<Campaign, 'config' | 'contentId'>): number[] {
  const ids = config ? (config.splitGroups?.length ? config.splitGroups.map((group) => group.contentId) : [config.contentId]) : [contentId]
  return [...new Set(ids.filter((id): id is number => typeof id === 'number'))]
}

/** When it goes out, for `sendProgress`. Sent now, every split group goes out at once. */
const sendTimes = ({ scheduleDate: date, scheduleTime: time, scheduleMethod, splitGroups }: CampaignDraftInput) =>
  ({ date, time, groups: scheduleMethod === 'send_now' ? undefined : splitGroups })

export const useCampaignsStore = defineStore('campaigns', () => {
  const sampleCampaigns = (): Campaign[] => inSeason([
    { id: 1, name: 'Black Friday 2025 — Early Access VIP', folderId: 'cmp-promotions', status: 'Sent', sentDate: '2025-11-22', listName: 'VIP Customer Circle', metrics: { sent: 312, opens: 287, clicks: 134, unsubscribes: 2, revenue: 18420.50 } },
    { id: 2, name: 'Welcome Series #1 — Glad to Have You!', folderId: 'cmp-automated', status: 'Sent', sentDate: '2025-11-15', listName: 'Newsletter Subscribers', metrics: { sent: 4231, opens: 3812, clicks: 1921, unsubscribes: 12, revenue: 9231.00 } },
    { id: 3, name: 'Cyber Monday Flash Sale — 24 Hours Only', folderId: 'cmp-promotions', status: 'Sent', sentDate: '2025-11-25', listName: 'Master Subscriber List', metrics: { sent: 45231, opens: 21432, clicks: 8912, unsubscribes: 234, revenue: 98432.75 } },
    { id: 4, name: 'Product Launch: Boltline Commuter Max', folderId: 'cmp-announcements', status: 'Sent', sentDate: '2025-12-01', listName: 'Product Announcements', metrics: { sent: 32891, opens: 14523, clicks: 4821, unsubscribes: 89, revenue: 34521.00 } },
    { id: 5, name: 'December Holiday Gift Guide 2025', folderId: 'cmp-seasonal', status: 'Sent', sentDate: '2025-12-08', listName: 'Master Subscriber List', metrics: { sent: 45231, opens: 18921, clicks: 6431, unsubscribes: 156, revenue: 45234.50 } },
    { id: 6, name: 'Year End Recap & Thank You', folderId: null, status: 'Sent', sentDate: '2025-12-30', listName: 'Master Subscriber List', metrics: { sent: 45231, opens: 23412, clicks: 2341, unsubscribes: 45, revenue: 12340.00 } },
    { id: 7, name: 'January Sale — New Year, New Deals', folderId: 'cmp-promotions', status: 'Sent', sentDate: '2026-01-02', listName: 'Master Subscriber List', metrics: { sent: 44891, opens: 16789, clicks: 5432, unsubscribes: 123, revenue: 56789.25 } },
    { id: 8, name: 'Valentine\'s Day Gift Ideas — Treat Someone Special', folderId: 'cmp-seasonal', status: 'Sent', sentDate: '2026-02-05', listName: 'Master Subscriber List', metrics: { sent: 44891, opens: 14532, clicks: 4231, unsubscribes: 98, revenue: 29871.00 } },
    { id: 9, name: 'Re-Engagement Campaign — We Miss You!', folderId: 'cmp-automated', status: 'Sent', sentDate: '2026-02-14', listName: 'Lapsed 90 Days', metrics: { sent: 4201, opens: 1234, clicks: 312, unsubscribes: 89, revenue: 8912.50 } },
    { id: 10, name: 'Spring Collection Preview — First Look', folderId: 'cmp-seasonal', status: 'Scheduled', sentDate: '2026-03-20', listName: 'Master Subscriber List', metrics: { sent: 0, opens: 0, clicks: 0, unsubscribes: 0, revenue: 0 } },
    { id: 11, name: 'VIP Exclusive — Secret Sale Event', folderId: 'cmp-promotions', status: 'Scheduled', sentDate: '2026-03-15', listName: 'VIP Customer Circle', metrics: { sent: 0, opens: 0, clicks: 0, unsubscribes: 0, revenue: 0 } },
    { id: 12, name: 'Product Update: Boltline Trail 500 Now In Stock', folderId: 'cmp-announcements', status: 'Draft', sentDate: null, listName: 'Product Announcements', metrics: { sent: 0, opens: 0, clicks: 0, unsubscribes: 0, revenue: 0 } },
    { id: 13, name: 'Abandoned Cart Reminder — Complete Your Order', folderId: 'cmp-automated', status: 'Sending', sentDate: '2026-03-07', listName: 'Abandoned Cart Recovery', metrics: { sent: 1823, opens: 892, clicks: 412, unsubscribes: 8, revenue: 12340.00 } },
    { id: 14, name: 'Customer Feedback Survey — Share Your Thoughts', folderId: null, status: 'Draft', sentDate: null, listName: 'Master Subscriber List', metrics: { sent: 0, opens: 0, clicks: 0, unsubscribes: 0, revenue: 0 } },
    { id: 15, name: 'Flash Sale — 4 Hours Only, 40% Off Sitewide', folderId: 'cmp-promotions', status: 'Sent', sentDate: '2026-02-28', listName: 'Master Subscriber List', metrics: { sent: 44891, opens: 31234, clicks: 12891, unsubscribes: 489, revenue: 134521.75 } },
    { id: 16, name: 'New Arrival Alert — Halocap Light-Up Helmet', folderId: 'cmp-announcements', status: 'Sent', sentDate: '2026-02-20', listName: 'Product Announcements', metrics: { sent: 32891, opens: 12341, clicks: 3892, unsubscribes: 67, revenue: 23421.00 } },
    { id: 17, name: 'Loyalty Points Expiring — Use Them Before April', folderId: 'cmp-transactional', status: 'Sent', sentDate: '2026-02-25', listName: 'VIP Customer Circle', metrics: { sent: 312, opens: 289, clicks: 198, unsubscribes: 1, revenue: 4521.50 } },
    { id: 18, name: 'Spring Cleaning Sale — Clear Out Old Stock', folderId: 'cmp-promotions', status: 'Scheduled', sentDate: '2026-03-21', listName: 'Master Subscriber List', metrics: { sent: 0, opens: 0, clicks: 0, unsubscribes: 0, revenue: 0 } },
    { id: 19, name: 'Happy Birthday Coupon — A Gift from Us to You', folderId: 'cmp-automated', status: 'Sending', sentDate: '2026-03-07', listName: 'Master Subscriber List', metrics: { sent: 234, opens: 201, clicks: 143, unsubscribes: 0, revenue: 2341.00 } },
    { id: 20, name: 'Earth Day Campaign — Shop Sustainably', folderId: 'cmp-seasonal', status: 'Draft', sentDate: null, listName: 'Newsletter Subscribers', metrics: { sent: 0, opens: 0, clicks: 0, unsubscribes: 0, revenue: 0 } },
    { id: 21, name: 'Mother\'s Day Gift Guide — Perfect Picks for Mom', folderId: 'cmp-seasonal', status: 'Draft', sentDate: null, listName: 'Master Subscriber List', metrics: { sent: 0, opens: 0, clicks: 0, unsubscribes: 0, revenue: 0 } },
    { id: 22, name: 'Win Back — 30-Day Lapsed Customers', folderId: 'cmp-automated', status: 'Sent', sentDate: '2026-01-15', listName: 'Re-engagement 2024', metrics: { sent: 8912, opens: 2341, clicks: 512, unsubscribes: 234, revenue: 8921.25 } },
    { id: 23, name: 'Product Review Request — How Did We Do?', folderId: 'cmp-transactional', status: 'Sent', sentDate: '2026-02-10', listName: 'Master Subscriber List', metrics: { sent: 1234, opens: 891, clicks: 412, unsubscribes: 3, revenue: 0 } },
    { id: 24, name: 'Weekend Only Deal — Shop Before Monday', folderId: 'cmp-promotions', status: 'Draft', sentDate: null, listName: 'Master Subscriber List', metrics: { sent: 0, opens: 0, clicks: 0, unsubscribes: 0, revenue: 0 } },
    { id: 25, name: 'New Blog: "10 Ways To Make Your Commute Easier"', folderId: 'cmp-newsletter', status: 'Draft', sentDate: null, listName: 'Newsletter Subscribers', metrics: { sent: 0, opens: 0, clicks: 0, unsubscribes: 0, revenue: 0 } },
    // Mar–Aug 2026 sends. The earlier history mixes 312-recipient VIP notes with
    // 45k blasts, so any "last N sends" chart drew a couple of towers next to
    // invisible slivers; these are the regular full-list campaigns the volume
    // chart compares (29k–48k), and they carry the calendar up to the current
    // month instead of stopping in February.
    { id: 26, name: 'Spring Ride Season Kickoff — 25% Off Scooters', folderId: 'cmp-seasonal', status: 'Sent', sentDate: '2026-03-12', listName: 'Master Subscriber List', metrics: { sent: 42310, opens: 19240, clicks: 6120, unsubscribes: 132, revenue: 68420.00 } },
    { id: 27, name: 'Easter Weekend Sale — Two Days Only', folderId: 'cmp-promotions', status: 'Sent', sentDate: '2026-04-03', listName: 'Master Subscriber List', metrics: { sent: 38921, opens: 15890, clicks: 4980, unsubscribes: 98, revenue: 42310.50 } },
    { id: 28, name: 'New Season Gear Drop — Helmets & Pads', folderId: 'cmp-announcements', status: 'Sent', sentDate: '2026-04-24', listName: 'Product Announcements', metrics: { sent: 29840, opens: 13210, clicks: 4120, unsubscribes: 71, revenue: 31280.00 } },
    { id: 29, name: 'Mother\'s Day Picks — Gifts She\'ll Love', folderId: 'cmp-seasonal', status: 'Sent', sentDate: '2026-05-08', listName: 'Master Subscriber List', metrics: { sent: 44120, opens: 18730, clicks: 5340, unsubscribes: 121, revenue: 53910.25 } },
    { id: 30, name: 'Memorial Day Blowout — Up to 40% Off', folderId: 'cmp-promotions', status: 'Sent', sentDate: '2026-05-25', listName: 'Master Subscriber List', metrics: { sent: 46280, opens: 21450, clicks: 7210, unsubscribes: 187, revenue: 88240.00 } },
    { id: 31, name: 'Summer Commute Guide — Ride Smarter', folderId: 'cmp-newsletter', status: 'Sent', sentDate: '2026-06-16', listName: 'Newsletter Subscribers', metrics: { sent: 33750, opens: 14980, clicks: 3980, unsubscribes: 84, revenue: 27650.75 } },
    { id: 32, name: 'Fourth of July Flash — 4 Hours, 40% Off', folderId: 'cmp-promotions', status: 'Sent', sentDate: '2026-07-03', listName: 'Master Subscriber List', metrics: { sent: 47910, opens: 22840, clicks: 8120, unsubscribes: 203, revenue: 79340.00 } },
    { id: 33, name: 'Back to School Ride — Student Deals', folderId: 'cmp-seasonal', status: 'Sent', sentDate: '2026-07-28', listName: 'Master Subscriber List', metrics: { sent: 41230, opens: 17920, clicks: 5610, unsubscribes: 142, revenue: 46180.50 } },
    // August to October had no send at all, so Monthly Totals showed three months of silence.
    { id: 34, name: 'End of Summer Clearance — Last Chance', folderId: 'cmp-promotions', status: 'Sent', sentDate: '2026-08-20', listName: 'Master Subscriber List', metrics: { sent: 44870, opens: 19240, clicks: 6130, unsubscribes: 168, revenue: 61240.00 } },
    { id: 35, name: 'Labor Day Ride Sale — Weekend Only', folderId: 'cmp-seasonal', status: 'Sent', sentDate: '2026-09-04', listName: 'Master Subscriber List', metrics: { sent: 45010, opens: 20410, clicks: 6920, unsubscribes: 177, revenue: 72680.50 } },
    { id: 36, name: 'Fall Commuter Check — Lights, Locks & Tune-Ups', folderId: 'cmp-seasonal', status: 'Sent', sentDate: '2026-10-14', listName: 'Newsletter Subscribers', metrics: { sent: 18432, opens: 8110, clicks: 2540, unsubscribes: 61, revenue: 24310.25 } },
    // Late October to mid-December: only two small sends fell between Fall Commuter and Cyber Monday, so a
    // 30-day card in December compared a normal month with almost nothing. Numbered well past the rest, so
    // that a campaign already made in someone's browser keeps its own number.
    { id: 101, name: 'Halloween Night Ride — Lights & Reflectives', folderId: 'cmp-seasonal', status: 'Sent', sentDate: '2026-10-29', listName: 'Master Subscriber List', metrics: { sent: 45060, opens: 20120, clicks: 6480, unsubscribes: 158, revenue: 52340.00 } },
    { id: 102, name: 'Cold-Weather Gear Is Here — Gloves, Grips & Lights', folderId: 'cmp-announcements', status: 'Sent', sentDate: '2026-11-05', listName: 'Product Announcements', metrics: { sent: 32710, opens: 14390, clicks: 4710, unsubscribes: 82, revenue: 31880.50 } },
    { id: 103, name: 'Veterans Day Weekend Sale — Three Days Only', folderId: 'cmp-promotions', status: 'Sent', sentDate: '2026-11-11', listName: 'Master Subscriber List', metrics: { sent: 45110, opens: 20980, clicks: 7050, unsubscribes: 171, revenue: 63910.00 } },
    { id: 104, name: 'Holiday Ride List — Our Riders\' Favorites', folderId: 'cmp-seasonal', status: 'Sent', sentDate: '2026-11-18', listName: 'Master Subscriber List', metrics: { sent: 45180, opens: 19870, clicks: 6390, unsubscribes: 149, revenue: 48260.25 } },
    { id: 105, name: 'VIP Thank-You — First Look at the New Year', folderId: 'cmp-promotions', status: 'Sent', sentDate: '2026-12-10', listName: 'VIP Customer Circle', metrics: { sent: 312, opens: 281, clicks: 121, unsubscribes: 1, revenue: 9840.00 } },
    { id: 106, name: 'Last Order Dates for Holiday Delivery', folderId: 'cmp-announcements', status: 'Sent', sentDate: '2026-12-16', listName: 'Master Subscriber List', metrics: { sent: 45231, opens: 20260, clicks: 6870, unsubscribes: 137, revenue: 58120.75 } },
  ]).map((campaign) => {
    const contentId = sampleCampaignContentId(campaign.id)
    return contentId ? { ...campaign, contentId } : campaign
  })
  const campaigns = ref<Campaign[]>([])

  // ── Emails that announce a store's campaign ──────────────────────────
  // A demo store (Vitaheal (demo)) announces its campaigns by email (store editor ›
  // Campaigns). Those emails are kept in the browser, every store's in one slot
  // (mp.vitaheal-demo.emails.v1, as before), so the campaign still shows its email
  // after a reload. Each email names its store, so restoring one store removes
  // only that store's emails, and an account shows those of its own stores.
  const accounts = useAccountsStore()
  /** Someone signed up for the account whose campaigns are in the list. */
  let own = accounts.signedUp
  // One kept before emails named their store is Vitaheal's. In an account of someone's own, the tag alone is no announcement.
  const isAnnouncement = (campaign: Campaign): boolean => campaign.config?.tag === STORE_CAMPAIGN_TAG && (!own || !!campaign.storeChannelId)
  const storeOf = (email: Campaign): string => email.storeChannelId ?? VITAHEAL_CHANNEL_ID
  /** The demo accounts share theirs; an account someone signed up for has its own stores' only. */
  const isHere = (email: Campaign): boolean => {
    const accountId = useSalesChannelsStore().channels.find((channel) => channel.id === storeOf(email))?.accountId
    return own ? accountId === accounts.activeId : !accounts.accounts.find((account) => account.id === accountId)?.owner
  }
  /** Those of the other accounts' stores: kept with the rest, not in the list. */
  let elsewhere: Campaign[] = []
  const announcements = (): Campaign[] => [...campaigns.value.filter(isAnnouncement), ...elsewhere]
  const setAnnouncements = (list: Campaign[], others = campaigns.value.filter((c) => !isAnnouncement(c))): void => {
    elsewhere = list.filter((email) => !isHere(email))
    campaigns.value = [...list.filter(isHere), ...others]
  }
  const keptAnnouncements = demoSlot('emails', 1, browserStorage(), isCampaignList)
  setAnnouncements(keptAnnouncements.load() ?? [])
  const keptEmails = keepInBrowser(keptAnnouncements, announcements, (fromOtherTab) => setAnnouncements(fromOtherTab ?? []))

  // Every other campaign is kept per account (src/marketing/storage.ts): what was made, changed or
  // deleted here, never the samples as they came, which are dated from today.
  const { nextId: nextCampaignId } = keepPerAccount<Campaign>('campaigns', {
    samples: sampleCampaigns,
    isRow: isCampaign,
    read: () => campaigns.value.filter((c) => !isAnnouncement(c)),
    take: (rows) => {
      const emails = announcements()
      own = accounts.signedUp
      setAnnouncements(emails, rows)
      catchUp()
    },
  })
  /** Brings the campaigns made here to where they stand now. The samples, which have no configuration, stay as written. */
  function catchUp(now: Date = new Date()): void {
    for (const campaign of campaigns.value) {
      if (!campaign.config) continue
      const step = sendProgress(campaign, sendTimes(campaign.config), now)
      if (step) Object.assign(campaign, step)
    }
  }
  // An open page catches up by itself.
  if (typeof window !== 'undefined') window.setInterval?.(() => catchUp(), 20_000)

  /** Also past the announcements, wherever their stores are. */
  const newCampaignId = (): number => Math.max(nextCampaignId(), ...[...campaigns.value, ...elsewhere].map((c) => c.id + 1))

  /** Marks an email as the announcement of a campaign in that store (useStoreCampaigns.setEmailCampaign). */
  function markAnnouncement(emailId: number, channelId: string): void {
    const email = campaigns.value.find((c) => c.id === emailId)
    if (email) email.storeChannelId = channelId
  }

  /**
   * Removes a store's announcement emails, on its restore (src/stores/useDemoStores.ts).
   * Applying a theme keeps them. Other stores' emails stay.
   */
  function restoreDemoHistory(channelId: string): void {
    const others = announcements().filter((email) => storeOf(email) !== channelId)
    setAnnouncements(others)
    // What is left is saved as a change; with nothing left the slot goes, as it always has.
    if (others.length > 0) return
    keptAnnouncements.clear()
    keptEmails.adopt()
  }

  /** Applies the terminal status once the wizard's final action ("finalize") runs. */
  function applyFinalizeStatus(campaign: Campaign, input: CampaignDraftInput) {
    const method = input.scheduleMethod ?? (input.scheduleType === 'now' ? 'send_now' : 'tzo')
    if (method === 'send_now') {
      const now = new Date()
      campaign.status = 'Sending'
      campaign.sentAt = now.toISOString()
      campaign.sentDate = localDateKey(now)
    } else if (method === 'recurring') {
      campaign.status = 'Recurring'
      campaign.sentDate = null
    } else {
      campaign.status = 'Scheduled'
      campaign.sentDate = input.scheduleDate
    }
  }

  function backToDraft(campaign: Campaign) {
    campaign.status = 'Draft'
    campaign.sentDate = null
  }

  /** Stops a scheduled or recurring campaign: it is a draft again, with its schedule still filled in. */
  function pauseCampaign(id: number) {
    const campaign = getCampaign(id)
    if (!campaign || !isWaiting(campaign.status)) return
    backToDraft(campaign)
    campaign.changedAt = Date.now()
  }

  /** What is in it, wherever it is filed: another mark says that somebody has worked on it since. */
  const campaignStamp = (id: number): string | null => { const campaign = getCampaign(id); return campaign ? stampOf({ ...campaign, folderId: null }) : null }
  const journeyStamp = (id: number): string | null => { const journey = journeys.value.find((j) => j.id === id); return journey ? stampOf({ ...journey, folderId: null, flow: journeyFlows.value[id] }) : null }

  /** Puts a campaign that was just paused back in line, for the time it had. False when it has changed since, or that time has passed. */
  function resumeCampaign(id: number, was: Pick<Campaign, 'status' | 'sentDate'>): boolean {
    const campaign = getCampaign(id)
    if (!campaign || campaign.status !== 'Draft' || !isWaiting(was.status) || (was.sentDate && was.sentDate < localDateKey(new Date()))) return false
    // Its time came while it was paused: put back in line, it would go out at once.
    if (campaign.config && sendProgress({ status: was.status }, sendTimes(campaign.config), new Date())) return false
    Object.assign(campaign, { status: was.status, sentDate: was.sentDate, changedAt: undefined })
    return true
  }

  /** The campaigns that send one of these contents. */
  const campaignsWithContent = (contentIds: number[]): Campaign[] =>
    campaigns.value.filter((c) => (c.config ? usesContent(c.config, contentIds) : c.contentId !== undefined && contentIds.includes(c.contentId)))

  /** The scheduled and recurring ones among them. */
  const waitingWithContent = (contentIds: number[]): Campaign[] => campaignsWithContent(contentIds).filter((c) => isWaiting(c.status))

  /** Stops the campaigns whose content is being deleted: they can't go out without it. */
  function pauseWithoutContent(contentIds: number[]) {
    catchUp()
    waitingWithContent(contentIds).forEach(backToDraft)
  }

  /** Creates a new Draft campaign from wizard state. Pass `finalize: true` on the final "Schedule/Send" action. */
  function createCampaign(input: CampaignDraftInput, finalize = false): number {
    const id = newCampaignId()
    const campaign: Campaign = {
      id,
      name: input.name.trim() || 'Untitled campaign',
      folderId: null,
      status: 'Draft',
      sentDate: null,
      listName: input.audienceSummary || 'No audience selected',
      metrics: { sent: 0, opens: 0, clicks: 0, unsubscribes: 0, revenue: 0 },
      config: input,
    }
    if (finalize) applyFinalizeStatus(campaign, input)
    campaigns.value.unshift(campaign)
    const onboarding = useOnboardingStore()
    onboarding.complete('first-email')
    if (finalize) onboarding.complete('first-campaign')
    return id
  }

  /**
   * Updates an existing campaign from wizard state. Pass `finalize: true` on Schedule/Send. Without it a
   * scheduled campaign becomes a draft: a half-made change must not go out on its date.
   * False, and nothing is changed, when it has started sending meanwhile.
   */
  function updateCampaignDraft(id: number, input: CampaignDraftInput, finalize = false): boolean {
    catchUp()
    const campaign = campaigns.value.find(c => c.id === id)
    if (!campaign || !isEditable(campaign.status)) return false
    campaign.name = input.name.trim() || 'Untitled campaign'
    campaign.listName = input.audienceSummary || 'No audience selected'
    campaign.config = input
    if (finalize) applyFinalizeStatus(campaign, input)
    else if (isWaiting(campaign.status)) backToDraft(campaign)
    return true
  }

  function getCampaign(id: number): Campaign | undefined {
    return campaigns.value.find(c => c.id === id)
  }

  function moveToFolder(id: number, folderId: string | null) {
    const campaign = campaigns.value.find(c => c.id === id)
    if (campaign) campaign.folderId = folderId
  }

  /** Returns the copy's id. */
  function duplicateCampaign(id: number): number | undefined {
    const original = campaigns.value.find(c => c.id === id)
    if (!original) return undefined
    const index = campaigns.value.findIndex(c => c.id === id)
    const copyId = newCampaignId()
    campaigns.value.splice(index + 1, 0, {
      ...original,
      id: copyId,
      name: `${original.name} (Copy)`,
      status: 'Draft',
      sentDate: null,
      sentAt: undefined,
      config: original.config && { ...original.config, name: `${original.name} (Copy)` },
      metrics: { sent: 0, opens: 0, clicks: 0, unsubscribes: 0, revenue: 0 },
    })
    return copyId
  }

  function deleteCampaigns(ids: number[]) {
    campaigns.value = campaigns.value.filter(c => !ids.includes(c.id))
  }

  /** Nulls folderId on campaigns whose folder was deleted. */
  function reassignFolder(folderId: string) {
    for (const campaign of campaigns.value) {
      if (campaign.folderId === folderId) campaign.folderId = null
    }
  }

  const sampleJourneys = (): Journey[] => [
    { id: 1, name: 'Welcome Series — 5-Step Onboarding', trigger: 'List Join', status: 'Active', enrolled: 18432, completed: 14231, revenue: 89432.50, created: '2023-03-01' },
    { id: 2, name: 'Abandoned Cart — 3-Email Recovery', trigger: 'Cart Abandon', status: 'Active', enrolled: 4231, completed: 1892, revenue: 45231.00, created: '2023-05-15' },
    { id: 3, name: 'Post-Purchase — Thank You + Review Request', trigger: 'Order Complete', status: 'Active', enrolled: 28412, completed: 27891, revenue: 12340.00, created: '2023-04-10' },
    { id: 4, name: 'Win-Back — 90-Day Lapsed Customers', trigger: 'Inactivity 90d', status: 'Active', enrolled: 8912, completed: 2341, revenue: 23421.75, created: '2023-07-01' },
    { id: 5, name: 'Birthday Reward — Surprise & Delight', trigger: 'Birthday Date', status: 'Active', enrolled: 12893, completed: 10231, revenue: 67234.00, created: '2023-06-20' },
    { id: 6, name: 'VIP Upgrade — High Spend Customers', trigger: 'Tag Applied', status: 'Paused', enrolled: 312, completed: 289, revenue: 34521.00, created: '2024-01-15' },
    { id: 7, name: 'Referral Program — Share & Earn', trigger: 'Referral Link Click', status: 'Draft', enrolled: 0, completed: 0, revenue: 0, created: '2026-02-01' },
    { id: 8, name: 'SMS Opt-In Confirmation Flow', trigger: 'SMS Opt-In', status: 'Active', enrolled: 7892, completed: 7234, revenue: 0, created: '2024-03-10' },
  ]
  const journeys = ref<Journey[]>([])

  // ── Journey flow graphs ─────────────────────────────────────────────────────

  const journeyFlows = ref<Record<number, FlowNode[]>>({})

  // Kept per account like the campaigns, each journey with its flow.
  const { nextId: nextJourneyId } = keepPerAccount<WithFlow<Journey>>('journeys', {
    samples: () => {
      const flows = seedJourneyFlows()
      return sampleJourneys().map(j => ({ ...j, flow: flows[j.id] ?? [] }))
    },
    isRow: isJourney,
    read: () => journeys.value.map(j => ({ ...j, flow: journeyFlows.value[j.id] ?? [] })),
    take: (rows) => {
      journeyFlows.value = Object.fromEntries(rows.map(row => [row.id, row.flow]))
      journeys.value = rows.map(({ flow: _flow, ...journey }) => journey)
    },
  })

  function getFlow(id: number): FlowNode[] | undefined {
    return journeyFlows.value[id]
  }

  /**
   * Creates a journey from a template — or from pre-built nodes (Da Vinci drafts) — and returns the new
   * journey id. One to be enabled is only Active when its flow is complete; until then it is a draft.
   */
  function createJourney(payload: { name: string; templateId?: string; nodes?: FlowNode[]; settings: JourneySettings }): number {
    const id = nextJourneyId()
    const flow = payload.nodes
      ? payload.nodes.map(n => ({
          ...n,
          id: `j${id}-${n.id}`,
          children: n.children.map(c => (c === '' ? '' : `j${id}-${c}`)),
          config: { ...n.config },
          branchLabels: n.branchLabels ? [...n.branchLabels] : undefined,
        }))
      : instantiateTemplate(payload.templateId ?? 'scratch', id)
    const template = payload.templateId ? templateById[payload.templateId] : undefined
    journeys.value.unshift({
      id,
      name: payload.name,
      trigger: flow[0]?.title ?? template?.name ?? 'Custom',
      status: payload.settings.enabled && !activationBlocker(flow) ? 'Active' : 'Draft',
      enrolled: 0,
      completed: 0,
      revenue: 0,
      created: new Date().toISOString().slice(0, 10),
      settings: payload.settings,
    })
    journeyFlows.value[id] = flow
    return id
  }

  /** Returns why the journey can't be Active, when that is what was asked and its flow isn't complete. */
  function setJourneyStatus(id: number, status: JourneyStatus): string | null {
    const blocker = status === 'Active' ? activationBlocker(journeyFlows.value[id] ?? []) : null
    const journey = journeys.value.find(j => j.id === id)
    if (journey && !blocker) Object.assign(journey, { status, changedAt: Date.now() })
    return blocker
  }

  /** Persists a builder's node graph and name for a journey and stamps the updated time. */
  function saveJourneyFlow(id: number, nodes: FlowNode[], name: string) {
    const before = triggerName(journeyFlows.value[id])
    journeyFlows.value[id] = nodes.map(n => ({
      ...n,
      children: [...n.children],
      config: { ...n.config },
      branchLabels: n.branchLabels ? [...n.branchLabels] : undefined,
    }))
    const journey = journeys.value.find(j => j.id === id)
    if (!journey) return
    journey.name = name
    // The list's Trigger. The samples have a short name of their own for it, kept until their trigger changes.
    const trigger = triggerName(nodes)
    if (journey.settings || trigger !== before) journey.trigger = trigger
    journey.updatedAt = new Date().toISOString()
  }

  /** Clones a journey and its flow, suffixing the name like the legacy list does. */
  function duplicateJourney(id: number): number | undefined {
    const original = journeys.value.find(j => j.id === id)
    if (!original) return undefined
    const newId = nextJourneyId()
    const index = journeys.value.findIndex(j => j.id === id)
    journeys.value.splice(index + 1, 0, {
      ...original,
      id: newId,
      name: `${original.name} (Copy)`,
      status: 'Draft',
      enrolled: 0,
      completed: 0,
      revenue: 0,
      created: new Date().toISOString().slice(0, 10),
      updatedAt: undefined,
    })
    // Nobody has entered the copy yet.
    journeyFlows.value[newId] = cloneFlowNodes(journeyFlows.value[id] ?? [], `j${newId}`).map(n => ({ ...n, contacts: undefined }))
    return newId
  }

  function deleteJourney(id: number) {
    journeys.value = journeys.value.filter(j => j.id !== id)
    delete journeyFlows.value[id]
  }

  return {
    campaigns, sampleCampaigns, createCampaign, updateCampaignDraft, pauseCampaign, resumeCampaign, campaignStamp, journeyStamp, campaignsWithContent, waitingWithContent, pauseWithoutContent, getCampaign, moveToFolder, duplicateCampaign, deleteCampaigns, reassignFolder, catchUp, markAnnouncement, restoreDemoHistory,
    journeys, journeyFlows, getFlow, createJourney, setJourneyStatus,
    saveJourneyFlow, duplicateJourney, deleteJourney,
  }
})
