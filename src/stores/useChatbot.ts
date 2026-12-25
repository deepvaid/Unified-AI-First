import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { dayStamp, startedLabel } from '@/chatbot/chatbotSettings'
import { localDateKey } from '@/maropay/model'
import { useAccountsStore } from '@/stores/useAccounts'
import { browserStorage, keepPerChannel, warnNotKept } from '@/stores/demoKeep'
import { usePlgStore } from '@/stores/usePlg'
import { slotAt } from '@/storefront/demoStorage'
import { demoChannelRecord, demoSnapshotOf } from '@/stores/useSalesChannels'
import { DEMO_STORES, canApplyTheme } from '@/storefront/demoStores'
import type { AssistantProfileId } from '@/storefront/demoStores'
import { historyFor } from '@/storefront/demoStores/install'
import type { InstallChannel } from '@/storefront/demoStores/install'
import { DAYBLOOM_CHANNEL_ID } from '@/storefront/daybloomDemo'
import { NORTHFOLD_CHANNEL_ID } from '@/storefront/northfoldDemo'
import { TORQLINE_CHANNEL_ID } from '@/storefront/torqlineDemo'
import { LUMOS_CHANNEL_ID } from '@/storefront/lumosDemo'
import { AURORA_CHANNEL_ID } from '@/storefront/auroraDemo'
import { HALLONVIK_CHANNEL_ID } from '@/storefront/hallonvikDemo'
import { VITAHEAL_CHANNEL_ID } from '@/storefront/vitahealDemo'

/** A prompt is just its text — the assistant works out the intent itself. */
export interface QuickPrompt {
  id: number
  text: string
  enabled: boolean
}
export const MAX_QUICK_PROMPTS = 5

/** One indexed piece of a source: a crawled page, a questionnaire answer, a file section. */
export interface KnowledgeEntry {
  title: string
  text: string
  url?: string
}

export interface KnowledgeSource {
  id: number
  name: string
  icon: string
  items: number
  meta: string
  status: 'Active' | 'Disabled' | 'Indexing'
  enabled: boolean
  /** What the source contributed. The builder preview answers from these. */
  entries?: KnowledgeEntry[]
}

export type PreChatFieldType = 'Text' | 'Email' | 'Phone' | 'Text Area'
export interface PreChatField {
  id: number
  label: string
  type: PreChatFieldType
  placeholder: string
  required: boolean
}

export interface BusinessHour {
  day: string
  enabled: boolean
  open: string
  close: string
}

export interface ShoppingConfig {
  enabled: boolean
  source: 'catalog' | 'featured'
  showPrices: boolean
  allowAddToCart: boolean
  checkoutUrl: string
}

export interface OrderTrackingConfig {
  enabled: boolean
  allowGuest: boolean
  guestPortal: string
  resendEmail: boolean
  accountSync: boolean
}

export interface ChatbotConfig {
  // General
  storeName: string
  // Kept with a chatbot but no longer offered in the builder, because no chat reads them: the address,
  // Instagram, store type and logo name here, `shopping.source` and `.checkoutUrl`, and `orderTracking`'s
  // `guestPortal`, `resendEmail` and `accountSync`.
  address1: string
  address2: string
  instagram: string
  storeType: string | null
  storeUrl: string
  // Appearance
  brandName: string
  brandSubtitle: string
  logoName: string | null
  /** The logo in the chat's header and on its launcher, as a data URL. Absent or empty: an icon. */
  logoUrl?: string
  primaryColor: string
  position: 'left' | 'right'
  /** Text shown beside the launcher; off = the launcher shows the logo alone. */
  launcherText: string
  launcherTextEnabled: boolean
  welcomeMessage: string
  // Sections
  businessHours: BusinessHour[]
  quickPrompts: QuickPrompt[]
  knowledgeSources: KnowledgeSource[]
  preChatEnabled: boolean
  skipForLoggedIn: boolean
  preChatFields: PreChatField[]
  shopping: ShoppingConfig
  orderTracking: OrderTrackingConfig
  /**
   * The knowledge the store's assistant answers shoppers with
   * (src/chatbot/assistantProfiles.ts). A demo store's theme brings its own. Unset: 'wellness'.
   */
  assistantProfile?: AssistantProfileId
}

export type ChatbotStatus = 'Active' | 'Inactive' | 'Disabled' | 'Archived'
export interface Chatbot {
  id: number
  store: string
  storeUrl: string
  /** The sales channel (web store) this chatbot serves, if it is linked to one. */
  channelId: string | null
  status: ChatbotStatus
  /** Set until it is first published: shoppers cannot get it yet, so it cannot be switched on. */
  unpublished?: true
  conversations: number
  createdOn: string
  lastModified: string
  archivedOn?: string
  /** Its settings as last published: what a shopper's chat uses. The builder edits the draft (draftFor). */
  config: ChatbotConfig
}

/** What the builder edits: the settings and the store it serves, as they will be once published. */
export interface ChatbotDraft {
  channelId: string | null
  config: ChatbotConfig
}

export interface ChatbotMessage {
  from: 'shopper' | 'bot'
  text: string
  time: string
}
export interface ChatbotConversation {
  id: string
  chatbotId: number
  /** The store the chat was on. Absent on a sample chat, and on one kept before 22 December 2026 (its chatbot's own store). */
  channelId?: string
  visitor: string
  /** A chat on a store: when it started, as an ISO time (startedLabel words it). A sample chat: words. */
  startedAt: string
  topic: string
  resolved: boolean
  messages: ChatbotMessage[]
}

export interface PreviewProduct {
  id: number
  name: string
  icon: string
  price: number
  salePrice?: number
}

function defaultConfig(store: string, storeUrl: string): ChatbotConfig {
  return {
    storeName: store,
    address1: '',
    address2: '',
    instagram: '',
    storeType: null,
    storeUrl,
    brandName: store,
    brandSubtitle: '24×7 Support Chat',
    logoName: null,
    primaryColor: '#2563EB',
    position: 'left',
    launcherText: 'Need help?',
    launcherTextEnabled: true,
    welcomeMessage: 'Hello! How can I help you today?',
    businessHours: [
      { day: 'Monday', enabled: true, open: '09:00', close: '17:00' },
      { day: 'Tuesday', enabled: true, open: '09:00', close: '17:00' },
      { day: 'Wednesday', enabled: true, open: '09:00', close: '17:00' },
      { day: 'Thursday', enabled: true, open: '09:00', close: '17:00' },
      { day: 'Friday', enabled: true, open: '09:00', close: '17:00' },
      { day: 'Saturday', enabled: false, open: '10:00', close: '14:00' },
      { day: 'Sunday', enabled: false, open: '10:00', close: '14:00' },
    ],
    quickPrompts: [
      { id: 1, text: 'Track my order', enabled: true },
      { id: 2, text: 'Shop for items', enabled: true },
      { id: 3, text: 'Email invoice', enabled: true },
      { id: 4, text: 'FAQs & Help', enabled: true },
    ],
    knowledgeSources: [
      {
        id: 1, name: 'Frequently asked questions', icon: 'globe', items: 12, meta: 'Added 16 Jul 2026', status: 'Active', enabled: true,
        entries: [
          { title: 'Shipping and delivery', text: 'Standard delivery takes 3–5 business days and is free on orders over $75. Express delivery arrives in 1–2 business days.', url: `${storeUrl}/shipping` },
          { title: 'Returns and refunds', text: 'You can return unworn items within 30 days for a full refund. Refunds go back to the original payment method within 5 business days.', url: `${storeUrl}/returns` },
          { title: 'Payment methods', text: 'We accept Visa, Mastercard, American Express, PayPal and Apple Pay.', url: `${storeUrl}/payments` },
        ],
      },
      {
        id: 2, name: 'Help Articles', icon: 'file-text', items: 12, meta: 'Uploaded 16 Jul 2026', status: 'Active', enabled: true,
        entries: [
          { title: 'Sizing guide', text: 'Our sizes run true to size. Each product page has a size chart, and you can exchange for a different size free of charge.' },
          { title: 'Gift cards', text: 'Gift cards are delivered by email, never expire, and can be used with any other discount.' },
        ],
      },
      { id: 3, name: 'Complete Website (34 pages)', icon: 'globe', items: 10, meta: 'Last updated 15 Jul 2026', status: 'Disabled', enabled: false },
      { id: 4, name: 'Support Docs', icon: 'file-text', items: 8, meta: 'Uploaded 14 Jul 2026', status: 'Indexing', enabled: true },
    ],
    preChatEnabled: true,
    skipForLoggedIn: true,
    preChatFields: [
      { id: 1, label: 'First name', type: 'Text', placeholder: 'Enter your first name', required: true },
      { id: 2, label: 'Last name', type: 'Text', placeholder: 'Enter your last name', required: true },
      { id: 3, label: 'Email', type: 'Email', placeholder: 'Enter your email address', required: true },
      { id: 4, label: 'How can we help?', type: 'Text Area', placeholder: 'Describe your question or issue', required: true },
    ],
    shopping: {
      enabled: true,
      source: 'catalog',
      showPrices: true,
      allowAddToCart: true,
      checkoutUrl: '',
    },
    orderTracking: {
      enabled: true,
      allowGuest: true,
      guestPortal: '',
      resendEmail: true,
      accountSync: true,
    },
  }
}

/** The sample knowledge is the demo company's: in an account someone signed up for a chatbot has none until it is given some. */
function newConfig(store: string, storeUrl: string, accountId = ''): ChatbotConfig {
  const config = defaultConfig(store, storeUrl)
  return usePlgStore().signedUp(accountId) ? { ...config, knowledgeSources: [] } : config
}

const CONVERSATION_SEED: Omit<ChatbotConversation, 'id' | 'chatbotId'>[] = [
  {
    visitor: 'Priya Nair', startedAt: 'Today, 10:42 AM', topic: 'Order status', resolved: true,
    messages: [
      { from: 'shopper', text: 'Hi, where is my order #88592?', time: '10:42 AM' },
      { from: 'bot', text: 'Order #88592 is out for delivery and should arrive today before 6 PM.', time: '10:42 AM' },
      { from: 'shopper', text: 'Great, thank you!', time: '10:43 AM' },
      { from: 'bot', text: 'You’re welcome. Anything else I can help with?', time: '10:43 AM' },
    ],
  },
  {
    visitor: 'Guest visitor', startedAt: 'Today, 9:15 AM', topic: 'Returns', resolved: true,
    messages: [
      { from: 'shopper', text: 'What is your return policy?', time: '9:15 AM' },
      { from: 'bot', text: 'You can return unworn items within 30 days for a full refund. Refunds go back to the original payment method within 5 business days.', time: '9:15 AM' },
      { from: 'shopper', text: 'Do I pay for return shipping?', time: '9:16 AM' },
      { from: 'bot', text: 'Returns are free — you’ll get a prepaid label by email once you start the return.', time: '9:16 AM' },
    ],
  },
  {
    visitor: 'Marcus Lee', startedAt: 'Yesterday, 6:08 PM', topic: 'Product search', resolved: true,
    messages: [
      { from: 'shopper', text: 'Looking for red boots in size 11', time: '6:08 PM' },
      { from: 'bot', text: 'Here are a few great matches: Crimson Leather Boots, Cherry Ankle Boots and Ruby Chelsea Boots.', time: '6:08 PM' },
      { from: 'shopper', text: 'Add the Crimson ones to my cart', time: '6:10 PM' },
      { from: 'bot', text: 'Added Crimson Leather Boots (size 11) to your cart.', time: '6:10 PM' },
    ],
  },
  {
    visitor: 'Guest visitor', startedAt: 'Yesterday, 2:31 PM', topic: 'Delivery area', resolved: false,
    messages: [
      { from: 'shopper', text: 'Do you deliver to postcode 4870?', time: '2:31 PM' },
      { from: 'bot', text: 'I don’t have delivery details for that postcode yet. I can create a ticket so the team gets back to you — what’s your name and email?', time: '2:31 PM' },
      { from: 'shopper', text: 'Sam Carter, sam@example.com', time: '2:33 PM' },
      { from: 'bot', text: 'Thanks, Sam. I’ve raised a ticket and the team will reply by email.', time: '2:33 PM' },
    ],
  },
  {
    visitor: 'Elena Rossi', startedAt: 'Mon, 11:20 AM', topic: 'Invoice', resolved: true,
    messages: [
      { from: 'shopper', text: 'Can you email me the invoice for my last order?', time: '11:20 AM' },
      { from: 'bot', text: 'Done — I’ve sent the invoice for order #88410 to the email on your account.', time: '11:20 AM' },
    ],
  },
  {
    visitor: 'Guest visitor', startedAt: 'Mon, 8:02 AM', topic: 'Sizing', resolved: true,
    messages: [
      { from: 'shopper', text: 'Do your shoes run small?', time: '8:02 AM' },
      { from: 'bot', text: 'Our sizes run true to size. Each product page has a size chart, and exchanges for a different size are free.', time: '8:02 AM' },
    ],
  },
]

let seq = 0
/** The sample chatbots, the same ids every time. */
function sampleChatbots(): Chatbot[] {
  seq = 0
  return [
    make('Johny Style Store', 'https://johny-style.sss.com', 'Active', 1298, 'Jan 1, 2025', 'Nov 11, 2025', { channelId: 'neelam-store' }),
    make('Tech Gizmo Store', 'https://techgizmo.store.com', 'Active', 1298, 'Jan 1, 2025', 'Nov 11, 2025', { primaryColor: '#6D28D9' }),
    make('Gourmet Delights', 'https://gourmet-delights.com', 'Disabled', 752, 'Feb 15, 2023', 'Dec 31, 2024', { primaryColor: '#DD7A3B' }),
    make('Fashion Hub', 'https://fashionhub.com', 'Inactive', 2014, 'Mar 10, 2023', 'Aug 15, 2024', { primaryColor: '#C0559A', channelId: 'shopify-fashion' }),
    make('Home Essentials', 'https://homeessentials.org', 'Active', 890, 'Jun 5, 2024', 'May 20, 2026', { primaryColor: '#7BC67B' }),
    make('Eco-Friendly Goods', 'https://ecofriendlygoods.net', 'Active', 1120, 'Apr 12, 2023', 'Jan 5, 2026', { primaryColor: '#7BC67B' }),
    make('Pet Paradise', 'https://petparadise.com', 'Active', 1450, 'Dec 9, 2022', 'Nov 30, 2025', { primaryColor: '#E9C74A' }),
    make('Fitness First', 'https://fitnessfirst.com', 'Inactive', 1020, 'Sep 20, 2021', 'Jul 15, 2024', { primaryColor: '#1F2933' }),
    make('Book Nook', 'https://booknook.org', 'Active', 630, 'Jan 25, 2023', 'Mar 1, 2025', { primaryColor: '#7CB9D6' }),
    make('Seasonal Popup Store', 'https://seasonal-popup.com', 'Archived', 1298, 'Jan 1, 2025', 'Nov 11, 2025', { archivedOn: 'Nov 11, 2025' }),
    make('Holiday 2024 Store', 'https://holiday24.store.com', 'Archived', 842, 'Oct 1, 2024', 'Jan 2, 2025', { archivedOn: 'Jan 2, 2025' }),
    make('Legacy Storefront', 'https://legacy.store.com', 'Archived', 410, 'Mar 3, 2022', 'Jun 30, 2024', { archivedOn: 'Jun 30, 2024' }),
  ]
}

// ── The other chatbots ───────────────────────────────────────────────────────
// A chatbot made here, and a sample one that was changed, are kept per account.

const ownSlot = (accountId: string) =>
  slotAt(`mp.chatbots.v1:${accountId}`, browserStorage(), (value: unknown): value is unknown[] => Array.isArray(value))

/** The account's own chatbots: the ones made in this browser, the samples as they were left (none in an account someone signed up for), and their drafts. */
function loadOwn(accountId: string): { created: Chatbot[]; samples: Chatbot[]; drafts: Map<number, ChatbotDraft> } {
  // Made in any case: a new chatbot's id counts on from theirs.
  const made = sampleChatbots()
  const samples = usePlgStore().signedUp(accountId) ? [] : made
  const drafts = new Map<number, ChatbotDraft>()
  const kept = new Map<number, Chatbot>()
  for (const saved of (ownSlot(accountId).load() ?? []).filter(isOwnChatbot)) {
    const { draft, ...bot } = saved
    kept.set(bot.id, bot)
    if (isDraft(draft)) drafts.set(bot.id, draft)
  }
  const sampleIds = new Set(samples.map((bot) => bot.id))
  const created = [...kept.values()].filter((bot) => !sampleIds.has(bot.id))
  seq = Math.max(seq, ...created.map((bot) => bot.id))
  return { created, samples: samples.map((bot) => kept.get(bot.id) ?? bot), drafts }
}

function make(
  store: string,
  storeUrl: string,
  status: ChatbotStatus,
  conversations: number,
  createdOn: string,
  lastModified: string,
  extra: Partial<Pick<Chatbot, 'archivedOn' | 'channelId'>> & { primaryColor?: string } = {},
): Chatbot {
  const config = defaultConfig(store, storeUrl)
  if (extra.primaryColor) config.primaryColor = extra.primaryColor
  return {
    id: ++seq,
    store,
    storeUrl,
    channelId: extra.channelId ?? null,
    status,
    conversations,
    createdOn,
    lastModified,
    archivedOn: extra.archivedOn,
    config,
  }
}

// ── The demo stores' chatbots ────────────────────────────────────────────────
// A demo store's chatbot (Vitaheal (demo)) is the one that also runs on its
// storefront (StorefrontChat.vue). Its settings and the chats shoppers have with
// it are kept in the browser with the rest of that store's data, so what is
// published in the builder reaches the store's own tab, an unpublished draft is
// still there after a reload, a chat on the store shows up under Conversations,
// and "Restore original store" puts everything back. Its settings come
// from the theme the store runs (src/storefront/demoStores/); its id, whether it
// is on and its chats are the store's own, so applying another theme keeps them.

/** A demo store's chatbot id: 99 + the store's slot, clear of the ids `make` hands out. */
function demoChatbotId(slot: number): number {
  return 99 + slot
}

/** Vitaheal (demo)'s chatbot (store slot 2). */
export const VITAHEAL_CHATBOT_ID = 101

/** How a demo store's chatbot is listed: the seeded stores' own have a past, any other starts now. */
const SEEDED_LISTING: Record<string, Pick<Chatbot, 'conversations' | 'createdOn' | 'lastModified'>> = {
  [VITAHEAL_CHANNEL_ID]: { conversations: 214, createdOn: 'Nov 16, 2026', lastModified: 'Nov 18, 2026' },
  [NORTHFOLD_CHANNEL_ID]: { conversations: 138, createdOn: 'Nov 19, 2026', lastModified: 'Nov 19, 2026' },
  [TORQLINE_CHANNEL_ID]: { conversations: 176, createdOn: 'Nov 23, 2026', lastModified: 'Nov 23, 2026' },
  [LUMOS_CHANNEL_ID]: { conversations: 152, createdOn: 'Nov 24, 2026', lastModified: 'Nov 24, 2026' },
  [AURORA_CHANNEL_ID]: { conversations: 164, createdOn: 'Nov 24, 2026', lastModified: 'Nov 24, 2026' },
  [HALLONVIK_CHANNEL_ID]: { conversations: 87, createdOn: 'Dec 7, 2026', lastModified: 'Dec 7, 2026' },
  [DAYBLOOM_CHANNEL_ID]: { conversations: 152, createdOn: 'Nov 24, 2026', lastModified: 'Nov 24, 2026' },
}

/**
 * What of a demo chatbot is kept: whether it is on, how it is set up, the store it serves and the
 * builder's draft. A chatbot saved before 22 December 2026 has only `status` and `config`: shoppers
 * saw every edit then, so that one configuration is what is published, and there is no draft.
 */
interface KeptChatbot extends Pick<Chatbot, 'status' | 'config' | 'channelId' | 'lastModified'> {
  /** The unpublished changes, or null when there are none. */
  draft: ChatbotDraft | null
}

function isConfig(value: unknown): value is ChatbotConfig {
  const config = value as Partial<ChatbotConfig> | null | undefined
  return !!config && typeof config.brandName === 'string' && typeof config.welcomeMessage === 'string'
    && Array.isArray(config.quickPrompts) && Array.isArray(config.knowledgeSources)
    && Array.isArray(config.preChatFields) && Array.isArray(config.businessHours) && !!config.shopping && !!config.orderTracking
}

function isDraft(value: unknown): value is ChatbotDraft {
  const draft = value as Partial<ChatbotDraft> | null | undefined
  return !!draft && (draft.channelId === null || typeof draft.channelId === 'string') && isConfig(draft.config)
}

type SavedChatbot = Pick<KeptChatbot, 'status' | 'config'> & Partial<KeptChatbot>

function isKeptChatbot(value: unknown): value is SavedChatbot {
  const kept = value as Partial<KeptChatbot> | null
  return !!kept && typeof kept.status === 'string' && isConfig(kept.config)
}

/** A chatbot that is no demo store's, as an account's browser keeps it: made here, or a sample one that was changed. */
type OwnChatbot = Chatbot & { draft: ChatbotDraft | null }

function isOwnChatbot(value: unknown): value is OwnChatbot {
  const kept = value as Partial<OwnChatbot> | null
  return isKeptChatbot(value) && !!kept && typeof kept.id === 'number' && typeof kept.store === 'string' && typeof kept.storeUrl === 'string'
    && typeof kept.conversations === 'number' && typeof kept.createdOn === 'string' && typeof kept.lastModified === 'string'
    && (kept.channelId === null || typeof kept.channelId === 'string')
}

const copyOf = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

function isConversationList(value: unknown): value is ChatbotConversation[] {
  return Array.isArray(value) && value.every((c: Partial<ChatbotConversation> | null) =>
    !!c && typeof c.id === 'string' && typeof c.chatbotId === 'number' && Array.isArray(c.messages))
}

/** A store, with its account where it is a sales channel already. */
type BotChannel = InstallChannel & { accountId?: string }

const listingOf = (channel: InstallChannel) => SEEDED_LISTING[channel.id] ?? { conversations: 0, createdOn: 'Just now', lastModified: 'Just now' }

/** A store's chatbot as the theme it runs now sets it up: on, with that theme's settings (the defaults for a blank store). */
function seededChatbot(channel: BotChannel): KeptChatbot {
  const { lastModified } = listingOf(channel)
  const storeUrl = `https://${channel.webStore!.domain}`
  const seed = demoSnapshotOf(channel)?.chatbot
  // The snapshot is a fresh copy: the config is changed in place, and the seed must stay as written.
  const config: ChatbotConfig = seed
    ? { ...newConfig(channel.name, storeUrl, channel.accountId), ...seed.config, assistantProfile: seed.assistantProfile }
    : newConfig(channel.name, storeUrl, channel.accountId)
  return { status: seed?.off ? 'Inactive' : 'Active', config, channelId: channel.id, lastModified, draft: null }
}

function demoChatbot(channel: BotChannel): Chatbot {
  const { status, config, channelId } = seededChatbot(channel)
  return {
    id: demoChatbotId(channel.webStore!.blueprint!.slot),
    store: channel.name,
    storeUrl: `https://${channel.webStore!.domain}`,
    channelId,
    status,
    ...listingOf(channel),
    config,
  }
}

export const useChatbotStore = defineStore('chatbot', () => {
  // The seeded demo stores' chatbots come first (pure: no other store is read for them while this one sets up).
  const seededBots = DEMO_STORES.map((blueprint) => demoChatbot(blueprint.homeChannel))

  const accounts = useAccountsStore()
  /** Each sample chatbot as it is before anyone changes it: only a changed one is kept. */
  const untouched = new Map(sampleChatbots().map((bot) => [bot.id, JSON.stringify({ ...bot, draft: null })]))
  /** The chatbots that are no demo store's: this account's, as its browser has them. */
  const ownBots = loadOwn(accounts.activeId)

  const chatbots = ref<Chatbot[]>([...ownBots.created, ...seededBots, ...ownBots.samples])

  // The builder's working copy of each chatbot, its unpublished changes included. `config` is what
  // shoppers get, and changes only on publish.
  const drafts = ref(new Map<number, ChatbotDraft>())
  const publishedCopy = (bot: Chatbot): ChatbotDraft => ({ channelId: bot.channelId, config: copyOf(bot.config) })
  for (const bot of chatbots.value) drafts.value.set(bot.id, ownBots.drafts.get(bot.id) ?? publishedCopy(bot))

  const MAX_CHATBOTS = 20

  // A demo store's chatbot is never removed from the list (archiving only changes its status).
  /** Each demo store's own chatbot, by channel. */
  const demoBotIds = new Map<string, number>()
  /** The chats a demo store's chatbot had before the demo, by chatbot: history, seeded on the store's own channel only. */
  const pastChats = new Map<number, Omit<ChatbotConversation, 'id' | 'chatbotId'>[]>()
  const demoBot = (channelId: string): Chatbot | undefined => {
    const id = demoBotIds.get(channelId)
    return id === undefined ? undefined : getById(id)
  }
  /** Starts treating a chatbot as its demo store's own. */
  function registerDemoBot(bot: Chatbot): void {
    demoBotIds.set(bot.channelId!, bot.id)
    drafts.value.set(bot.id, publishedCopy(bot))
    pastChats.set(bot.id, historyFor(bot.channelId!, localDateKey(Date.now()))?.conversations ?? [])
  }
  /** A store back to blank (restored, or deleted) loses the chatbot its theme gave it, with its chats and what this browser kept of them. */
  function removeDemoBot(channelId: string, bot: Chatbot): void {
    keptChatbot.clear(channelId)
    keptChats.clear(channelId)
    liveChats.value = liveChats.value.filter((chat) => !onStore(channelId)(chat))
    chatbots.value = chatbots.value.filter((entry) => entry.id !== bot.id)
    drafts.value.delete(bot.id)
    demoBotIds.delete(channelId)
    pastChats.delete(bot.id)
    keptChatbot.adopt(channelId)
    keptChats.adopt(channelId)
  }
  /** The builder's changes to a chatbot that are not published yet, or null when there are none. */
  function unpublishedDraft(bot: Chatbot): ChatbotDraft | null {
    const draft = drafts.value.get(bot.id)
    return draft && JSON.stringify(draft) !== JSON.stringify({ channelId: bot.channelId, config: bot.config }) ? draft : null
  }
  /** Puts a demo store's chatbot as it is kept, or seeded, in place, with its draft. */
  function setUp(bot: Chatbot, { draft, ...kept }: KeptChatbot): void {
    Object.assign(bot, kept)
    drafts.value.set(bot.id, isDraft(draft) ? draft : publishedCopy(bot))
  }
  const seededFor = (channelId: string): KeptChatbot => seededChatbot(demoChannelRecord(channelId)!)
  // v2: Vitaheal's knowledge base speaks of US dollars and US delivery (2026-11-26). Every store's slot
  // moves: a store that took Vitaheal as its theme saved the kronor one under its own key.
  // v3: Vitaheal's knowledge base says when the 3-month supply can be cancelled and that shipping is free
  // on every order (2026-12-07), so settings saved before are not read again; every store's slot moves.
  const keptChatbot = keepPerChannel<SavedChatbot>('chatbot', 3, isKeptChatbot, {
    // A store back to blank has no chatbot: nothing to save, nothing to take.
    read: (channelId) => {
      const bot = demoBot(channelId)
      return (bot
        ? { status: bot.status, config: bot.config, channelId: bot.channelId, lastModified: bot.lastModified, draft: unpublishedDraft(bot) }
        : null) as KeptChatbot
    },
    take: (channelId, saved) => {
      const bot = demoBot(channelId)
      if (bot) setUp(bot, { ...seededFor(channelId), ...saved })
    },
  })

  // Chats shoppers had with a demo store's chatbots on its store, newest first.
  const liveChats = ref<ChatbotConversation[]>([])
  const onStore = (channelId: string) => (chat: ChatbotConversation): boolean =>
    (chat.channelId ? chat.channelId === channelId : chat.chatbotId === demoBotIds.get(channelId))
  /** A chat kept before 22 December 2026 says "Today, 6:08 PM" of the day it was held; its id has the real time. */
  const dated = (chat: ChatbotConversation): ChatbotConversation => {
    const at = chat.startedAt.startsWith('Today') ? /^live-(\d{13})$/.exec(chat.id)?.[1] : undefined
    return at ? { ...chat, startedAt: new Date(Number(at)).toISOString() } : chat
  }
  // v2: Vitaheal's seeded chats are a US store's (2026-11-26).
  const keptChats = keepPerChannel('conversations', 2, isConversationList, {
    read: (channelId) => liveChats.value.filter(onStore(channelId)),
    take: (channelId, saved) => { liveChats.value = [...(saved ?? []).map(dated), ...liveChats.value.filter((chat) => !onStore(channelId)(chat))] },
  })

  /** The stores whose chatbot is seeded and kept (attachStore): each only once. */
  const attached = new Set<string>()

  /**
   * Gives a store its chatbot as the theme it runs now sets it up, if it has none yet
   * (a store that started blank gets none until it takes a theme), then keeps its
   * settings, whether it is on and its chats: what this browser saved is read, never cleared.
   */
  function attachStore(channel: BotChannel): void {
    if (attached.has(channel.id)) return
    attached.add(channel.id)
    if (!demoBot(channel.id)) {
      if (!demoSnapshotOf(channel)) return
      const added = demoChatbot(channel)
      chatbots.value.unshift(added)
      registerDemoBot(added)
    }
    keptChatbot.attach(channel.id)
    keptChats.attach(channel.id)
  }
  // The seeded stores' chatbots are already listed first; they are only kept here.
  for (const bot of seededBots) registerDemoBot(bot)
  for (const blueprint of DEMO_STORES) attachStore(blueprint.homeChannel)

  // ── This account's own chatbots ────────────────────────────────────────────
  const isDemoBot = (bot: Chatbot): boolean => [...demoBotIds.values()].includes(bot.id)
  const own = (): Chatbot[] => chatbots.value.filter((bot) => !isDemoBot(bot))
  /** What is kept of them: the ones made here, and the samples that changed. */
  const ownRows = () => own()
    .map((bot): OwnChatbot => ({ ...bot, draft: unpublishedDraft(bot) }))
    .filter((row) => untouched.get(row.id) !== JSON.stringify(row))
  function takeOwn(accountId: string): void {
    const loaded = loadOwn(accountId)
    const demo = chatbots.value.filter(isDemoBot)
    for (const bot of own()) drafts.value.delete(bot.id)
    chatbots.value = [...loaded.created, ...demo, ...loaded.samples]
    for (const bot of own()) drafts.value.set(bot.id, loaded.drafts.get(bot.id) ?? publishedCopy(bot))
    knownOwn = JSON.stringify(ownRows())
  }
  let knownOwn = JSON.stringify(ownRows())
  // At once, so what one account has is never saved under another.
  watch(() => accounts.activeId, takeOwn, { flush: 'sync' })
  watch(ownRows, (rows) => {
    const now = JSON.stringify(rows)
    if (now === knownOwn) return
    knownOwn = now
    if (!ownSlot(accounts.activeId).save(rows)) warnNotKept()
  }, { deep: true })
  // Another tab changed them: follow it, as a demo store's chatbot does.
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (event.key === ownSlot(accounts.activeId).key) takeOwn(accounts.activeId)
    })
  }

  /** Saves a storefront chat as it goes: the same id replaces the earlier copy. */
  function recordConversation(conversation: ChatbotConversation): void {
    const index = liveChats.value.findIndex(c => c.id === conversation.id)
    if (index >= 0) liveChats.value[index] = conversation
    else liveChats.value.unshift(conversation)
  }

  /**
   * Sets a store's chatbot up as the theme it runs now has it, on restore and when
   * a theme is applied (src/stores/useDemoStores.ts). A store that has no chatbot
   * yet gets one, unless it started blank. Its id, whether it is on and its chats
   * stay. Does nothing for a store that cannot take a theme.
   */
  function reseedDemo(channelId: string): void {
    const channel = demoChannelRecord(channelId)
    if (!channel || !canApplyTheme(channel)) return
    // A store not kept yet comes in with what it saved: its chats, and whether its chatbot is on.
    attachStore(channel)
    const existing = demoBot(channelId)
    // A store that started blank has no chatbot until it takes a theme, and none again once it is blank.
    if (!demoSnapshotOf(channel)) {
      if (existing) removeDemoBot(channelId, existing)
      unlinkOthers(channelId)
      return
    }
    // A chatbot the merchant linked to the store already stays the store's.
    const taken = !existing && !!getByChannel(channelId)
    if (!existing) {
      const added = demoChatbot(channel)
      chatbots.value.unshift(added)
      registerDemoBot(added)
      keptChats.attach(channelId)
    }
    const bot = demoBot(channelId)!
    const { status, lastModified } = bot
    const link = taken ? null : bot.channelId
    keptChatbot.clear(channelId)
    setUp(bot, seededChatbot(channel))
    keptChatbot.attach(channelId)
    keptChatbot.adopt(channelId)
    // Whether it is on, and the store it serves, are the store's own: kept as a change from the seed, so they are saved.
    Object.assign(bot, { status, lastModified, channelId: link })
    drafts.value.get(bot.id)!.channelId = link
  }

  /**
   * Brings a store that can take a theme in with what this browser saved for it,
   * as the app starts (a store made from a theme; src/stores/useDemoStores.ts).
   * Nothing saved is cleared, so a chatbot switched off stays off. Does nothing a
   * second time, or for a store that cannot take a theme.
   */
  function attachDemo(channelId: string): void {
    const channel = demoChannelRecord(channelId)
    if (channel && canApplyTheme(channel)) attachStore(channel)
  }

  /**
   * Puts back what applying a theme keeps: the chatbot on, as seeded and serving its own store,
   * and no chats from the storefront (its earlier chats are seeded and stay). Restore only.
   */
  function restoreDemoHistory(channelId: string): void {
    const bot = demoBot(channelId)
    if (!bot) return
    unlinkOthers(channelId, bot.id)
    keptChatbot.clear(channelId)
    setUp(bot, seededFor(channelId))
    keptChatbot.adopt(channelId)
    keptChats.clear(channelId)
    liveChats.value = liveChats.value.filter((chat) => !onStore(channelId)(chat))
    keptChats.adopt(channelId)
  }

  function getById(id: number) {
    return chatbots.value.find(c => c.id === id)
  }
  /** The live (non-archived) chatbot serving a sales channel, if any. A store has one. */
  function getByChannel(channelId: string) {
    return chatbots.value.find(c => c.channelId === channelId && c.status !== 'Archived')
  }
  /** The chatbot a store's shoppers get: the one serving it, while it is switched on. */
  function onStorefront(channelId: string) {
    const bot = getByChannel(channelId)
    return bot?.status === 'Active' && !bot.unpublished ? bot : undefined
  }

  // ── The builder: a draft, published or discarded ───────────────────────────
  /** The settings the builder edits; nothing in it reaches a shopper before `publish`. */
  function draftFor(id: number): ChatbotDraft | undefined {
    return drafts.value.get(id)
  }
  function hasUnpublishedChanges(id: number): boolean {
    const bot = getById(id)
    return !!bot && unpublishedDraft(bot) !== null
  }
  /** The other chatbot serving a store, which this one takes the place of when it is published there. */
  function replacedOn(id: number, channelId: string | null): Chatbot | undefined {
    const serving = channelId ? getByChannel(channelId) : undefined
    return serving?.id === id ? undefined : serving
  }
  /** Every chatbot but `keep` stops serving the store, in its draft too. */
  function unlinkOthers(channelId: string, keep?: number): void {
    for (const bot of chatbots.value) {
      if (bot.id === keep || bot.channelId !== channelId) continue
      bot.channelId = null
      const draft = drafts.value.get(bot.id)
      if (draft?.channelId === channelId) draft.channelId = null
    }
  }
  /** The draft becomes what shoppers get, and a chatbot that was switched off goes on. A disabled or archived one stays as it is. */
  function publish(id: number): void {
    const bot = getById(id)
    const draft = drafts.value.get(id)
    if (!bot || !draft) return
    if (draft.channelId) unlinkOthers(draft.channelId, id)
    bot.channelId = draft.channelId
    bot.config = copyOf(draft.config)
    delete bot.unpublished
    if (bot.status === 'Inactive') bot.status = 'Active'
    bot.lastModified = dayStamp(new Date())
  }
  /** Back to what is published. */
  function discardDraft(id: number): void {
    const bot = getById(id)
    if (bot) drafts.value.set(id, publishedCopy(bot))
  }

  function create(store: string, storeUrl: string, channelId: string | null = null): number {
    const id = ++seq
    const today = dayStamp(new Date())
    const bot: Chatbot = {
      id,
      store,
      storeUrl,
      channelId,
      status: 'Inactive',
      unpublished: true,
      conversations: 0,
      createdOn: today,
      lastModified: today,
      config: newConfig(store, storeUrl, accounts.activeId),
    }
    drafts.value.set(id, publishedCopy(bot))
    chatbots.value.unshift(bot)
    return id
  }
  function setStatus(id: number, status: ChatbotStatus) {
    const c = getById(id)
    if (c && !(status === 'Active' && c.unpublished)) c.status = status
  }
  function archive(id: number) {
    const c = getById(id)
    if (c) { c.status = 'Archived'; c.archivedOn = dayStamp(new Date()) }
  }
  /** Back in the list, switched off. The store it served may have another chatbot by now: then it serves none. */
  function restore(id: number) {
    const c = getById(id)
    if (!c) return
    if (c.channelId && getByChannel(c.channelId)) {
      const draft = drafts.value.get(id)
      if (draft?.channelId === c.channelId) draft.channelId = null
      c.channelId = null
    }
    c.status = 'Inactive'
    c.archivedOn = undefined
  }

  /**
   * The chatbots the account sees: its own, and those that came with a store. An account someone signed
   * up for has only its own stores' among these, and the demo accounts do not see those.
   */
  const listed = computed(() => {
    const plg = usePlgStore()
    const storeOf = new Map([...demoBotIds].map(([channelId, id]) => [id, channelId]))
    return chatbots.value.filter((bot) => {
      const channelId = storeOf.get(bot.id)
      if (channelId === undefined) return true
      const accountId = demoChannelRecord(channelId)?.accountId ?? ''
      return plg.signedUp(accounts.activeId) ? accountId === accounts.activeId : !plg.signedUp(accountId)
    })
  })

  /**
   * How many chatbots the account has and may have, for the Chatbots page and a store's Chatbot
   * page. A sample account on a plan has the plan's meter, plus what was made here; without one it
   * has the chatbots in its list and room for MAX_CHATBOTS. -1: no limit.
   */
  const usage = computed(() => {
    const plg = usePlgStore()
    const live = listed.value.filter((bot) => bot.status !== 'Archived')
    const limit = plg.entitlements.chatbotLimit
    if (accounts.signedUp) return { used: live.length, limit }
    return plg.hasExplicitState
      ? { used: plg.usage.chatbots.used + live.filter((bot) => !isDemoBot(bot) && !untouched.has(bot.id)).length, limit }
      : { used: live.length, limit: limit === 0 ? 0 : MAX_CHATBOTS }
  })

  // Shopping-assistant preview catalog (no product images exist → icon thumbnails)
  const previewProducts = ref<PreviewProduct[]>([
    { id: 1, name: 'Crimson Leather Boots', icon: 'footprints', price: 149.99, salePrice: 129.99 },
    { id: 2, name: 'Cherry Ankle Boots', icon: 'footprints', price: 89.99, salePrice: 74.99 },
    { id: 3, name: 'Ruby Chelsea Boots', icon: 'footprints', price: 120.0, salePrice: 99.0 },
  ])

  /**
   * Recent conversations for a chatbot. Mock: every chatbot with traffic shows the same
   * handful of transcripts, so the page has realistic content without a backend.
   */
  function conversationsFor(chatbotId: number): ChatbotConversation[] {
    const bot = getById(chatbotId)
    if (!bot) return []
    // What shoppers just asked on the store it serves, then its earlier chats: a demo store's own, or the samples.
    const past = pastChats.get(chatbotId) ?? (bot.conversations === 0 ? [] : CONVERSATION_SEED)
    return [
      ...liveChats.value.filter(c => c.chatbotId === chatbotId).map(c => ({ ...c, startedAt: startedLabel(c.startedAt) })),
      ...past.map((c, i) => ({ ...c, id: `${chatbotId}-${i + 1}`, chatbotId })),
    ]
  }
  /** Every conversation a chatbot has had, the ones on its store in this browser included. */
  function conversationCount(chatbotId: number): number {
    return (getById(chatbotId)?.conversations ?? 0) + liveChats.value.filter(c => c.chatbotId === chatbotId).length
  }

  return {
    chatbots: listed, usage, getById: (id: number) => listed.value.find((bot) => bot.id === id),
    getByChannel, onStorefront, create, setStatus, archive, restore,
    draftFor, hasUnpublishedChanges, replacedOn, publish, discardDraft,
    conversationsFor, conversationCount, previewProducts, recordConversation, attachDemo, reseedDemo, restoreDemoHistory,
  }
})
