// The Hallonvik Candy (demo) store as a blueprint: a Swedish candy maker's trade
// catalogue for US and Canadian retailers, in US dollars, with prices for approved trade
// buyers only and no subscriptions. Its data is in src/storefront/hallonvikDemo.ts, built
// from the install context, so on its home channel it has ids 8001-8018 and installed in
// another store it has that store's ids, channel and domain, and every link follows them.

import {
  HALLONVIK_ADMIN, HALLONVIK_BLOG_SEO, HALLONVIK_CHANNEL, HALLONVIK_CHATBOT, HALLONVIK_CHROME, HALLONVIK_CONVERSATIONS,
  HALLONVIK_PHOTO_DIR, HALLONVIK_SEEDED_AT, HALLONVIK_THEME_STYLES, HALLONVIK_TRADE_SETTINGS, hallonvikCampaigns, hallonvikCollections,
  hallonvikContent, hallonvikMenus, hallonvikMerchandising, hallonvikProducts, hallonvikThemeTemplates, hallonvikTradeApplications,
} from '../hallonvikDemo.ts'
import { copySettings } from '../../b2b/settings.ts'
import { checkoutProfile } from '../checkoutProfile.ts'
import { tradeHistory } from './tradeHistory.ts'
import type { DemoStoreBlueprint } from './types.ts'

const SLOT = 8

export const HALLONVIK_BLUEPRINT: DemoStoreBlueprint = {
  id: 'hallonvik',
  slot: SLOT,
  seedVersion: 1,
  homeChannel: {
    ...HALLONVIK_CHANNEL,
    webStore: { ...HALLONVIK_CHANNEL.webStore!, blueprint: { original: 'hallonvik', slot: SLOT } },
  },
  admin: {
    ...HALLONVIK_ADMIN,
    // HALLONVIK_CUSTOMERS_LIST_ID (useCdpEntities) and HALLONVIK_CAMPAIGN_CONTENT_ID (useContent).
    audienceListId: 908,
    announcementContentId: 9007,
    timezone: 'America/Chicago',
  },
  photoDir: HALLONVIK_PHOTO_DIR,
  capabilities: { subscriptions: false, variantPicker: false, sizeGuide: false, vehicleFitment: false },
  card: {
    name: 'Hallonvik',
    version: '1.0',
    kind: 'Candy wholesale',
    description: 'A warm, playful theme for a candy maker that sells to the trade: raspberry and cream, rounded headings, pick and mix and bagged candy, a filter by candy type, a full spec sheet on every product, and prices for approved trade buyers only.',
    thumbnail: `${HALLONVIK_PHOTO_DIR}/theme.jpg`,
  },
  industry: 'food',
  // A product the merchant adds without a picture gets a bag of candy.
  packShot: { shape: 'bag' },
  build(ctx) {
    const currency = HALLONVIK_CHANNEL.webStore!.currency!
    return {
      theme: {
        id: `theme-${ctx.prefix}`,
        name: 'Hallonvik',
        version: '1.0',
        publishedAt: HALLONVIK_SEEDED_AT,
        styles: { ...HALLONVIK_THEME_STYLES },
        templates: hallonvikThemeTemplates(ctx),
      },
      // No locale: prices read "$31.50", and receipts keep US dates.
      market: { currency },
      products: hallonvikProducts(ctx),
      collections: hallonvikCollections(ctx),
      chrome: HALLONVIK_CHROME,
      menus: hallonvikMenus(ctx),
      content: hallonvikContent(ctx),
      blogSeo: HALLONVIK_BLOG_SEO,
      campaigns: hallonvikCampaigns(ctx),
      merchandising: hallonvikMerchandising(ctx),
      chatbot: { config: HALLONVIK_CHATBOT, assistantProfile: 'confectionery' },
      plans: [],
      sizeCharts: [],
      // Delivery only, to the US and Canada from the US warehouse: every other country buys from
      // the export team. The order keeps the address typed at checkout.
      checkout: { ...checkoutProfile(currency), countries: ['United States', 'Canada'], keepsAddress: true, pickup: false, expressDelivery: false },
      // The catalogue prices are the trade prices, so no price list takes anything off them.
      trade: { settings: copySettings(HALLONVIK_TRADE_SETTINGS), priceLists: [] },
    }
  },
  history(ctx) {
    return { subscriptions: [], conversations: HALLONVIK_CONVERSATIONS, ...tradeHistory(hallonvikTradeApplications(ctx.today), ctx.today) }
  },
}
