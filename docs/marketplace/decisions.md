# Marketplace sales channels (Cresco / Marketplace Maximizer)

A third sales channel type, **Marketplace**, beside Web Store and Offline Store. A merchant sells on
Amazon, Walmart, eBay, TikTok Shop or Temu through **Marketplace Maximizer, powered by CrescoData**
(Cresco), the middleware between Maropost and the marketplaces.

Sources:
- PRD: *Integration – Cresco (Marketplace Maximizer)*, Confluence page 5899419653, linked from Jira
  epic MCB-10142 *Marketplace Connector (Cresco)*.
- UAT screenshots of the connect flow as built in MCC (New sales channel › Sell on Marketplace ›
  marketplace picker › Continue to Cresco › "Authenticating…").
- MEI-77 (QuickBooks Online for MCC) was shared only as a reference for how a connect and setup flow
  should feel. QuickBooks is not built here.

## Decisions

| # | Decision | Why |
|---|----------|-----|
| 1 | Entry point is the UAT one: Sales Channels › Create sales channel › **Marketplace** › pick a marketplace › **Continue to Cresco**. The Sales Channels list also has the PRD's **Connect more marketplaces** button, which opens the same step. | Mirrors what MCC built; the PRD's Integrations entry would be a second door to the same place. |
| 2 | Cresco's side is simulated in **a few screens** (`/accounts/:id/partners/cresco/connect`): Authenticating → Your business → Connect seller account → Map catalogue → Send products → Return to Maropost. | The demo needs to look complete; the PRD keeps all marketplace setup in Cresco, so we show it without redrawing Cresco's whole app. |
| 3 | The marketplace's own sign-in is **never drawn** and no credentials are asked for: "Connect {brand} account" waits, then shows the seller account as connected. | PRD: "Maropost never collects marketplace credentials." |
| 4 | Cresco's pages have their own light look (`color.light.partner.cresco.*` tokens, a three-bar mark, no real logo) and stay light in dark mode (`.mp-force-light` + a `maropostLight` theme provider). | They read as another company's site. |
| 5 | **Amazon** (Amazon US) and **eBay** (eBay US) are seeded as connected marketplace channels and **own the shop's existing Amazon and eBay orders**. Instagram Shop stays an order source that is not a channel. | The demo business already takes a little under half its web orders through marketplaces, so the channels show real orders with no change to any business total. Both list every product a marketplace takes, at the shop's own prices, because that is what their orders hold; an order with an in-store service or a gift card in it is the online store's. Orders older than the connection date stay. |
| 6 | eBay starts with a **sync issue**: three listings rejected, each with a reason that can be put right on the product in Maropost, and a link to it. Retry sends them again; they go Pending, then Live when the product has the missing weight or country of origin by now, else Failed again. The channel is Connected once all three are accepted, and an accepted listing stays so after a reload. | Shows the PRD's "failures are visible" story; Amazon shows a healthy channel. |
| 7 | A marketplace connected in the demo starts **Syncing** for a few seconds, then Connected with every chosen product Live and no orders yet (honest empty states). | A clean first connection; problems are shown on eBay. |
| 8 | One channel per marketplace per account: the picker leaves out marketplaces already connected and lists them underneath. No two channels of an account can have the same name. | Matches a seller account per marketplace. |
| 9 | Only marketplaces connected in this browser can be **disconnected**. The seeded Amazon and eBay cannot, so orders never point at a missing channel. For the same reason what they list can't be changed from Cresco's pages; opening the map step for a marketplace connected here shows its choices and saves changes to them. | Keeps the order data whole. |
| 10 | The channel page is a page of its own (`MarketplaceChannelDetail.vue`, rendered by the store shell for `type === 'marketplace'`): Overview · Products · Orders · Fulfilment · Returns · Cancellations · Activity. The web store's editor pages (themes, payments…) send a marketplace back to it. | PRD "Viewing a Marketplace"; a marketplace has no storefront, payments, chatbot or POS. |
| 11 | Day-to-day work stays in Maropost's own modules: products in Products, orders in Orders. **View in Orders** opens Orders filtered to the channel (by its id). The Products filter and a product's page read which marketplaces list it from the listings; the product form does not offer them as channels. | PRD "Behaviour". |
| 12 | Returns, cancellations and tracking updates are **read-only** views worked out from the channel's orders, and agree with them: a return is Refunded exactly when the order's money went back, an order cancelled or shipped here says so with the time it was done, and revenue leaves out cancelled orders and refunds. A tracking update the marketplace refuses is sent again by Cresco and confirmed within a day. | No returns model exists yet; the PRD asks only to see them in Maropost. |
| 13 | What is chosen on Cresco's pages is kept for the tab, so a refresh or Back never puts the defaults in its place. A price adjustment is between -90% and 500%. | A channel must list what the merchant chose, at a price above zero. |

## Where things are

| What | Where |
|---|---|
| Marketplaces offered, ids, category suggestions, prices | `src/marketplace/catalog.ts` |
| Connection block on a channel, Syncing / Connected / Sync issue | `src/marketplace/connection.ts` |
| Listings and their status, retry | `src/marketplace/listings.ts` |
| Tracking sent back, returns, cancellations | `src/marketplace/afterSale.ts` |
| Activity feed | `src/marketplace/activity.ts` |
| Seeded Amazon and eBay, order source → channel | `src/marketplace/seeds.ts` |
| What the browser keeps (`mp.marketplace.v1`) and the connection in progress (`mp.marketplace.pending.v1`, tab only) | `src/marketplace/storage.ts`, `pending.ts` |
| Channel model (`type: 'marketplace'`, `connectMarketplace`, `disconnectMarketplace`) | `src/stores/useSalesChannels.ts` |
| Listings, orders and activity per channel; Retry, Sync now | `src/stores/useMarketplaces.ts` |
| Create flow (Marketplace type + picker) | `src/views/SalesChannels/CreateSalesChannel.vue` |
| Cresco's screens | `src/views/Partners/CrescoConnect.vue` |
| Channel page | `src/views/SalesChannels/MarketplaceChannelDetail.vue`, `src/components/marketplace/` |
| Tests | `npm run test:marketplace` (`tests/marketplace/`) |

## Demo walkthrough

1. **Commerce › Sales Channels › Marketplaces**: Amazon (Healthy) and eBay (Sync issue).
2. Open **eBay**: the alert names three rejected listings → **Review listings** → each says what to fix.
   Open one → add the weight or country of origin under Attributes → **Save** (back at the rejected listings)
   → **Retry** → Pending, then Live. With all three fixed, eBay is Connected. Retry with nothing changed is rejected again.
3. Open **Amazon › Orders** → **View in Orders**: Orders filtered to Amazon.
4. Back on Sales Channels → **Connect more marketplaces** → pick **Walmart US** → **Continue to Cresco**.
5. Cresco: Authenticating → Your business → **Connect Walmart account** → Map catalogue (categories,
   products, price rule) → **Send 36 products** → **Return to Maropost**.
6. Walmart US opens Syncing, then Connected with 36 live listings and no orders yet.
7. To run it again: open Walmart US › **Disconnect Walmart US**. To put eBay's problems back, clear
   `mp.marketplace.v1` in the browser's storage.

The same walkthrough as a film (1:51, captions, no voice): `npm run build`, then
`npm run demo:film -- --film=marketplace` writes `output/demo-video/marketplace.mp4`. Its scenes are in
`scripts/demo-video/films/marketplace.mjs`; the film and the steps to do it live are on the team's
change-notes page in Confluence, under Demo walkthroughs.

## Not built

- QuickBooks Online (MEI-77).
- Editing listings, prices or stock per marketplace in Maropost (products are managed as today; Cresco
  carries them).
- Acting on returns and cancellations from the channel page (they are views).
- Instagram Shop as a channel.
- The Cresco account sign-up a merchant without Cresco would go through first (the demo account has Cresco
  enabled, as UAT's "Cresco is already enabled" says).
