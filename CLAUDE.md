# Maropost Design System — AI Agent Context

> This file is the single entry point for Claude CLI, Cursor, and any AI coding assistant working on this project. Read this first.

## What This Project Is

A **Vue 3 + Vuetify 3 playground** that mirrors the real Maropost SaaS platform (commerce + marketing for merchants, similar to Shopify + Mailchimp). It's used for:

- Rapid UX prototyping with AI coding tools ("vibe coding")
- Design system development and documentation via Storybook
- Stakeholder review via Vercel preview deployments

This is NOT a production app — it uses mock data and has no backend API.

---

## Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | Vue 3 (Composition API, `<script setup>`) | 3.5 |
| UI Library | Vuetify 3 (Material Design 3) | 3.12 |
| Build | Vite | 7.x |
| Language | TypeScript (strict) | 5.9 |
| State | Pinia | 3.x |
| Routing | Vue Router | 5.x |
| Icons | Lucide (`lucide-vue-next`) | 1.x |
| Docs | Storybook 9 (`@storybook/vue3-vite`) | 9.1.x |
| Tokens | Custom build script (zero-dep) | — |

---

## File Structure

```
├── CLAUDE.md                  ← YOU ARE HERE
├── CLAUDE_CODE_PROMPT.md      ← Full product spec (live app observations, data shapes, UX rules)
├── .cursorrules               ← Cursor IDE rules
├── .storybook/                ← Storybook config (main.ts, preview.ts, theme.ts)
├── docs/
│   ├── design-system.md       ← Component API reference + patterns
│   ├── development.md         ← Local dev workflow
│   ├── deployment.md          ← Vercel setup
│   ├── figma-integration.md   ← Token sync with Figma
│   └── personas/              ← 4 merchant personas
├── maropost-screenshots/      ← 50+ screenshots of the real app
├── src/
│   ├── components/            ← components and their co-located stories (see Component Inventory); a few Product parts have no story yet (DESIGN_AUDIT.md)
│   │   ├── Mp*.vue / ModuleLandingPage.vue ← 30 top-level design-system components
│   │   ├── layout/            ← MpHeader (the top bar as a frame) + AppBar (this app's bar: MpHeader filled with MpSearchBar, MpAccountDropdown, MpHelpMenu, MpNotificationsMenu, MpUserDropdown and its own menus) + AppSidebar (left nav, collapsible rail)
│   │   ├── copilot/           ← 44 Dv* Da Vinci surfaces (4 Catalog Co-Pilot; 9 for a store being made: `DvStoreBrief`, `DvBrandCard`, `DvBrandBook`, `DvStoreComposer`, `DvStoreCatalog`, `DvStoreProductDrawer`, `DvStoreFrame` (the live store), `DvStoreLaunch`, `DvStoreOpened`). **Every answer's card is `DvAnswerCard`** (head, body, foot; the sentence above says the finding, the card shows the shop's own thing and never repeats it); `DvIntentCardList` draws an answer's cards from plain data: `DvFigureCard` / `DvChartCard` (a figure, with its chart), `DvJobCard` (orders, stock, best sellers, coupons), `DvTodayCard` (what needs doing), `DvSegmentCard`, `DvCampaignCard`, `DvJourneyCard`, `DvEngineCard`, `DvPlaceCard` and `DvTourListCard` (the way to a page and the guided tours); `DvPills` are the suggestions under an answer + voice/ (7 orbit voice components)
│   │   ├── dashboards/        ← 8 dashboard containers + widgets/ (5) + wizard/ (4) + builder/ (the widget builder's parts: `WidgetSentence`, the widget as a sentence whose choices are `SentenceWord`s, `ChartTiles`, each chart drawn with the widget's own figures, and `WidgetFigures`, the finding and the figures beside the card; how it looks is `docs/design/VISUAL_DNA.md`; its page is `views/Dashboards/WidgetBuilder.vue`, its rules `src/widgetBuilder/`). Every widget's card is `MpWidgetCard`; `DashboardWidgetCard` gives it the widget's data and `DashboardWidgetActionMenu` is the items of its kebab. `DashboardDateField` is Start date and End date in both dashboards' date menus (a field that opens `v-date-picker`; never `type="date"` there). A card takes a change of date range through `useStaggeredValue` (`src/composables/`, on `src/utils/staggerQueue.ts`): one card at a time, the ones on screen first, so 25 cards and eight charts never redraw in one update. `DashboardChartWidget` hands Apex a copy of its options every time (`ownCopy`): Apex writes on what it is given, and a re-created chart that read its own mark back drew blank
│   │   ├── apps/              ← AppMark (a partner app's tile, `color.appMark.<id>`), on the App Directory (Product/Apps stories)
│   │   ├── billing/           ← BillingPlanRow (one line of the plan: what it did this month, and its price), on Account & Billing (Product/Billing stories)
│   │   ├── marketing/         ← Journey flow column, mini preview, add-step menu; `EmailThumb`, `landing/LandingThumb` and `FormThumb` (an email, a landing page or a form drawn small from its own blocks) and `LibraryImagePicker` (a picture from the image library, for an image block)
│   │   ├── maropay/           ← 23 Maropay* product surfaces (Product/Maropay stories), incl. the Maropay card a store's Payments page sells from, the overview's money panel and the setup timeline
│   │   ├── chatbot/           ← ChatbotSiteCrawl — the Knowledge base's website source: find pages, pick, extract (Product/Chatbot story)
│   │   ├── b2b/               ← TradeDocumentList, the documents a business sent with its business account application; WhoForChooser, who a price list is for (everyone, a contact list, customers by name), with CustomerPickerDialog; ItemPrices, ItemPricesDrawer, PriceSteps and PriceListPreview, a price list's prices by quantity and what its shoppers pay; StaffOrderLine, a product on an order staff take for a company (Product/B2B stories); CompanyTaxCard, TaxExemptionFields and TaxExemptionDrawer, whether a company pays the store's tax and the certificate that says it need not; TaxInPrices and StoreTaxDrawer, a store's tax and whether its business buyers see prices without it; OwnFieldInputs, the store's own fields in a form of the team's
│   │   ├── marketplace/       ← MarketplaceConnectionCard and MarketplaceActivityFeed, a marketplace channel's connection and sync activity (Product/Marketplace stories)
│   │   ├── partners/          ← The partner portal's own parts (Product/Partners stories): PartnerMark (a company's or app's tile), PartnerFigures (a page's main figures; one short card on a phone), PartnerFunnel, PartnerRating, PartnerReviews (with replies), PartnerReviewDialog, PartnerSteps (a review, a referral, a hand-over or a request for a second person on its way), PartnerSayDialog (one thing to say and who reads it, such as what was fixed), PartnerTermRows (what a partner earns, a row for each way), PartnerFormProgress (what a form still needs), PartnerAppTile (an app in the app store: picture, logo, words, no box), PartnerAppCard (the same on the listing form), PartnerAppListing and PartnerInstallDialog (an app as merchants see it), PartnerPageHead and PartnerPictures (the head and the pictures of an app's or an agency's page; its layout is `_listing.scss`), PartnerAgencyPage and PartnerWorkField (an agency, and the stores it built), PartnerThemeForm, PartnerReferralLinks (its parts stand in the grid of the card they are in), PartnerStagePath (how far a referred customer got), PartnerFormDrawer (every form of the portal that opens in a drawer, and a record with something to answer: it asks before anything typed is lost, also when another page or partner is chosen beside it), PartnerLeaveQuestion (the question itself, for a dialog or a page that is a form), PartnerSaveBar (Save and Discard at the foot of the window while a long form has changes), PartnerTierChip, PartnerTierSteps and PartnerTierTable (a partner's tier, and what each tier gives)
│   │   ├── merchandising/     ← MerchProductCard; MerchTrySearch (search the store, with results from `src/composables/useMerchSearch.ts`, the order Search preview shows) and MerchSalesSources (where its sales came from), on a store's Merchandising overview; and a store's package on its pages: MerchPackageCard, MerchLimitNote, MerchAddButton, MerchLocked, MerchSessionBanner (Product/Merchandising/Packages)
│   │   ├── refunds/           ← RefundReasonsDrawer, the reasons a refund can be given for, edited from Analytics › Refunds (Product/Analytics story)
│   │   ├── transitional/      ← Components only the current live app needs (Storybook › Transitional): MpBreadcrumb, MpAlertModal, MpTreeDropdown, MpGridTable, and recipe stories. Only `src/current/` (the replica of the current live app) imports from it (`npm run transitional:check`)
│   │   ├── products/          ← ProductMediaField — a product's pictures on the product forms; ProductShopPreview, the product as its shop tile, filling in beside the product form; SwatchHexField, VariantGrid and ProductSizeGuideCard (a product's colours, variants and size chart); SizeChartTable and SizeChartDrawer (Products › Size charts); VehicleFitmentCard and VehicleFitmentDrawer (the vehicles an auto part fits); CollectionMatchesCard (the products a collection holds right now, beside its conditions); AdjustStockDrawer and StockAdjustmentRequest (Products › Inventory: changing one item's stock by hand, and approving or declining it; who may approve is `src/composables/useStockApproval.ts`) (Product/Products stories)
│   │   └── settings/          ← SettingsSection, SettingsPlaceholder, settingsMenu (rail = MpSectionRail)
│   ├── current/               ← The replica of the current live app at `/current` (uat.maropost.com, account 2002172) in the design system: same menu, pages, controls and wording, skin only (at the product owner's ask, 16 Dec 2026: the Dashboard is drawn in the target look as phase one of the live dashboard, opens on Commerce, and its four dashboards are chosen from the menu's Dashboard or the switch in its header, `kit/subscriptions.ts` saying which the account has; every page head, table head and folder control is the target's too, with nothing live lacks, see `docs/current-app/recipe.md`; `kit/stores.ts` is the web stores Sales Channels and the dashboard list; since 17 Dec 2026 Settings, a web store's own pages and theme builder (`pages/commerce/stores/`) and the campaign wizards are in the target look as well, `routes.ts` choosing a screen's frame by address: `shell/SettingsShell.vue`, `shell/StoreShell.vue`, `shell/MerchShell.vue` or the builder's own; Merchandising (Unified) opens `/current/merchandise/:accountId/stores`: the store selection drawn from the Merchandising Figma file, then a store's pages under the new Merchandising UI's first-wave menu (the product owner's review of 17 Dec 2026): Overview (Analytics' reports are its tabs), Search › Default Merchandising, Search Preview and Synonyms, Smart Collections › Collections, Default Merchandising and Collection Campaigns, Recommendations › Recommendation Engines, Fields and Filters › Data Preview; each page is the target app's own Merchandising screen (`src/views/Merchandising/`) mounted as it is, `shell/MerchShell.vue` giving it the store's sales channel and the replica's addresses through `src/composables/useMerchLinks.ts`, so the two prototypes show the same Merchandise Cloud; what the first wave lacks (Promo cards as a menu item, Page Redirects, Blacklisting, Content, Filters, Colour mapping) is only on the target, and Banners is on neither (removed 17 Dec 2026: the feature is being retired); the live app's menu, addresses and wording are recorded in `docs/current-app/specs/merchandising-unified.md`; its top bar has the new account menu, ahead of live, since 28 Dec 2026: "?" Help, and Settings in the user menu in place of the gear; the user menu is also the one place to switch account; Service and ticketing (`pages/service/`) are the target's own views mounted as they are, their links kept inside `/current` by `kit/serviceLinks.ts` through `src/composables/useServiceLinks.ts`; so are Subscription plans, the trial-ended page, Account & Billing and Get Started for an account someone signed up for at `/current/signup` (`kit/trialAccount.ts` is the one file that reads its plan and setup; links through `kit/plgLinks.ts` and `src/composables/usePlgLinks.ts`); so is the Chatbots flow (`pages/accounts/chatbot/`, the menu's Chatbots under DaVinci AI, which live does not have: the list, the archive, conversations and the builder, linked through `kit/chatbotLinks.ts` and `src/composables/useChatbotLinks.ts`)). `nav/currentMenu.ts` (the live menu), `routes.ts` (a screen is registered by its file: `pages/<live path without the account id>/page.vue`; every other address shows "Not rebuilt yet"), `shell/` (layout, top bar, notifications, user menu; the sidebar is `AppSidebar` with a `menu`), `kit/` (`CurPage`, `CurTable`, `CurNotBuilt`, `seed.ts`). The one consumer of `src/components/transitional/`; nothing but the router imports from it. How to build a screen: `docs/current-app/recipe.md`
│   ├── business/              ← The demo business, stated once — pure TS, node:test-importable: Scooter Village's size (`profile.ts`), its 40 products (`catalogue.ts`) and the picture drawn for each (`productArt.ts`; the stores' clothing range is `storeArt.ts`, and `src/utils/productPicture.ts` gives any product its photo or its drawing), 60 days of web orders (`orders.ts`) and in-store sales (`storeSales.ts`), its 54,000 contacts (`contacts.ts`), what a product costs the shop (`cost` in `catalogue.ts`, on 33 of the 40), its ad spend and shipping cost per order (`profile.ts`), where each order came from (`attribution.ts`), storefront visits (`traffic.ts`) and the monthly series (`series.ts`). Stores build their rows from these; no page types in a total
│   ├── maropay/               ← Maropay domain logic — pure TS, node:test-importable (see docs/maropay/)
│   ├── marketplace/           ← Marketplace sales channels (Amazon, Walmart, eBay, TikTok Shop, Temu through Cresco's Marketplace Maximizer) — pure TS, node:test-importable: the marketplaces offered (`catalog.ts`), a channel's connection and its Syncing / Connected / Sync issue state (`connection.ts`), listings (`listings.ts`), tracking sent back, returns and cancellations (`afterSale.ts`), the activity feed (`activity.ts`), the seeded Amazon and eBay channels that own the shop's Amazon and eBay orders (`seeds.ts`) and what the browser keeps (`storage.ts`, `pending.ts`); kept per account by `src/stores/useSalesChannels.ts` and `useMarketplaces.ts`. Cresco's own screens are simulated in `src/views/Partners/CrescoConnect.vue` (see docs/marketplace/)
│   ├── partners/              ← The partner portal (app partners, agencies, Trusted Advisors; outside any merchant account), all its sides — pure TS, node:test-importable: companies, types and tiers (`model.ts`), what each tier gives and takes (`tiers.ts`: an agency's marks are decided, the rest is a PROPOSAL, and its page says so), and what it pays (`rates.ts`: an agency's and an advisor's commission as in the public partner agreement, Maropost's share of app sales as a proposal, and a partner's own terms over both: `termsOf(company, own)`, never a rate read beside it; `terms.ts` says them in words); what takes two people (`approvals.ts`: freeze or unfreeze an app, suspend or reactivate a partner, terms of its own; whoever asked cannot approve), what a suspension does and how a status then reads (`suspension.ts`, `shownStatus`); an app's listing, statuses, keys and the review agent's checks (`apps.ts`), themes (`themes.ts`), the agency profile and which version the directory shows (`profile.ts`), referrals, the partner's link and its campaigns (`referrals.ts`), what a partner earns by month, at its rates, and which payouts wait (`earnings.ts`), the same statements cut by app, partner and month for Maropost's reports (`reports.ts`; no page adds up sales itself), sandbox accounts and handing one over (`accounts.ts`), its own company: details, roles, team, documents, agreement (`office.ts`), what Home asks for (`tasks.ts`), what happened lately and what of it the bell tells (`activity.ts`), what the search in the top bar finds (`search.ts`, ranked as the app's own `src/navigation/appSearch.ts`), steps (`steps.ts`), the help chat's answers (`helper.ts`); the app store (`appStore.ts`), the sample partners' pictures and logos (`pictures.ts`, made by `scripts/partner-pictures/`; how they look: `docs/design/partner-pages.md`), the directory: what a sentence asks for, who comes first and in which words the list says so, a page with its tiers' headings (`directory.ts`), the visiting merchant (`visitor.ts`); Maropost's reviews, funnels and queues (`maropost.ts`) and who applied, with the checks that let a company in at once (`applications.ts`); menus, with which pages are new (`menu.ts`), made-up partners (`seeds*.ts`) and what the browser keeps under `mp.partner-portal.v1` (`storage.ts`). `src/stores/usePartnerNetwork.ts` holds every record for all sides; `usePartnerPortal`, `usePartnerOffice`, `usePartnerMarket` and `usePartnerAdmin` are the sides' own (see docs/partner-portal/decisions.md)
│   ├── merchandising/         ← Merchandising rules — pure TS, node:test-importable: the fields a merchandising rule or a recommendation filter tests and the values each offers, read from the store's own products (`ruleFields.ts`), a store's report (what it sold, Merchandise Cloud's part, and the search, collection and recommendation rows) worked out for a demo store from the revenue its page states and the products it sells (`reports.ts`), a promo campaign's cards (`promoCards.ts`), the filters a store's search and smart collections offer, their product and value counts read from its products, their order and the ones made from a tag prefix (`filters.ts`), and colour mapping: the colour names products use, grouped into swatches (`colorMapping.ts`); kept per channel by `src/stores/useMerchandising.ts` (Merchandising › Channel setup › Filters and Colour mapping, `src/views/Merchandising/`). The storefront does not read the filters or colour groups yet. Also Collection Campaign rules (`campaigns.ts`): where a campaign and a rule stand (Live, Scheduled, Draft, Disabled, Expired), what stops a campaign from being saved, the dates its rules must stay inside, which collections another rule already holds, duplicate, the list's order, and how a span of dates and times reads (`runsLabel`, `timeZoneLabel`); what Search preview finds on a sample-data channel and why each product ranks where it does, or the explanation laid over the storefront's own order on a store with its own catalogue (`searchPreview.ts`); content sources that search shows beside products, their fields' four switches and what a query finds in them (`contentSearch.ts`). The Merchandising screens link and find their channel through `src/composables/useMerchLinks.ts`, so the replica at `/current` can mount them; used by the target's Merchandising (`src/views/Merchandising/CollectionCampaigns.vue`, whose rail is Overview with the reports as tabs, Search and Smart Collections each with one Default merchandising page of three tabs, Recommendations, Channel Setup) and by the replica at `/current`
│   ├── plg/                   ← What an account's plan means — pure TS, node:test-importable: which clouds a plan opens and how each is billed (`plan.ts`), coupons (`promo.ts`), and Merchandising's packages (`merchandising.ts`: what each package includes from the packaging sheet, what a free trial may make, sessions, which page is which feature), selling them (`merchPlans.ts`: the four packages with their prices and card lines, the lowest one that suits what a store has set up and why, the packages in a cart), what a plan costs per cycle (`price.ts`) and two-step sign-in (`twoStep.ts`). `Plans` (its Merchandising tab is per store), `Checkout`, `TrialEnded` and Account & Billing are the pages; a locked page links to them with `useMerchPackage().plansFor(feature)`, and paying returns to it. A package belongs to a **store** (`PlgAccountState.merchandising`, by channel); every Commerce store has Basic, an account's trial has the trial's, and the accounts that come with the prototype have everything (`merchPlanOf`). Pages ask `useMerchPackage()`; `useMerchandising` asks it again in every create, copy and upload (`roomFor`, `engineRoom`, `campaignRoom`) and serves the shop only what is included. An account someone signed up for shows only its own records (`useAccountRecords`) and starts with one empty, connected store (`useDemoStores().createTrialStore`)
│   ├── settings/              ← An account's API keys, webhooks and domains — pure TS, node:test-importable (`accountSetup.ts`); kept per account under `mp.account-setup.v1` by `src/stores/useAccountSetup.ts` (Settings › API keys, HTTP Post URLs, DNS Setup)
│   ├── navigation/            ← The side menu as data (`appMenu.ts`: `buildNavGroups`) and the apps under it (`apps.ts`: the App Directory's list, one partner per thing Maropost does not do; the menu shows the connected ones) — pure TS, node:test-importable; `AppSidebar` draws it and Da Vinci's places are built from it
│   ├── davinci/               ← Da Vinci rules — pure TS, node:test-importable (prompt routing, the places it can take someone to, chart-request resolution, what to suggest on each page and after an answer (`followUps.ts`), what the shop needs doing today (`today.ts`; counted once by `src/composables/useDaVinciToday.ts` for the start panel, the answer and the advisor's facts), which answers show the shop's own rows (`shopQuestions.ts`), the products a recommendation engine would show (`engineProducts.ts`), history, what a message means to an open campaign brief (`campaignTurn.ts`), which figure a money question asks for (`moneyAsked.ts`), what it asks for beyond a total, which is said before the figure (`figureScope.ts`), the many ways a date is written, in one form (`datesWritten.ts`), what applying a product draft writes into the form (`draftFields.ts`), and the jobs it does in the account (`jobs/`: `ask.ts` reads them, `ship.ts` reads "mark orders 128874 and 128873 as shipped" piece by piece, `card.ts` is what a job's card holds and what "yes" or "cancel that" means to it; `src/composables/useDaVinciJobs.ts` looks things up and does them after Confirm. Prices, a product's place in the store, stock and draft orders are `goods.ts` over one reader each (`price.ts`, `inStore.ts`, `stock.ts`, `draftOrder.ts`), with `products.ts` for which product a name fits, word for word; each reader also writes its request out in full (`…Said`), which it reads the same way again: that is what a chip sends, what an open question holds and what a short message after a card changes. `useDaVinciGoods.ts` and `useDaVinciDrafts.ts` prepare, do and undo them; a card holds how things stand and how they will, and neither Confirm nor Undo goes over what changed since. Journeys, campaigns, text messages, tags and exports of contacts are `marketing.ts` over `campaigns.ts`, `textMessage.ts` and `people.ts`, in the same shape (days to come: `when.ts`); `useDaVinciCampaigns.ts` and `useDaVinciContacts.ts` do them (who is in a list, a segment or a described group: `src/composables/useAudienceMembers.ts`, shared with the Lists page's export), and sending or switching on only opens the page. Subscriptions are `subscriptions.ts` and business applications, trade invoices and invitations `business.ts`, both done by `useDaVinciBusiness.ts`: a delivery skipped or moved and a subscription paused or resumed on the card, everything that takes money, ends something, decides or lets somebody in on its own page, opened at its form (`?start=` on a subscription, `?invoice=` on Invoices, `useRbac().inviteDraft` for the invitation, whose address never goes into the page's). Support tickets are `tickets.ts`, done by `useDaVinciTickets.ts`: one summed up, some listed, assigned, closed or given a priority, and a reply put in the ticket's reply box, never sent; what it says of a ticket and its order is `src/service/answer.ts`, where an internal note never reaches a reply. A customer's own words stay on the card and out of the message, which goes on to the advisor. A job accounts for every word of its request: one it does not understand is asked about, never passed over); tests/davinci/)
│   ├── storeMaker/            ← A store Da Vinci makes with a merchant — pure TS, node:test-importable: the brief and its three stages, and the next question (`brief.ts`); what the first message says (`idea.ts`: name, goods, buyers, feel); the brand and how a request changes it (`brand.ts`), its colours made readable whatever was picked, named, and read from photos (`colors.ts`), the starting looks by feel and kind of shop (`looks.ts`); everything Da Vinci says and the answers it offers (`conversation.ts`); the AI's answers checked field by field over the rules' own, so a brand is whole with the AI off (`aiAnswers.ts`); the catalog read out of a message (products, prices, counts, choices; a price is only ever one the merchant wrote), photos put on products, and one set to offer (`catalog.ts`), its side of the conversation (`catalogReplies.ts`), and a drawing of a product in the brand's colours while it has no photo (`productArt.ts`, 34 shapes); the store built from the brief (`blueprint.ts`, the shape every demo store has) and what each was made from, kept in the browser so it can be built again (`madeStores.ts`; found by `demoStoreFor` but never in `DEMO_STORES`), the rehearsed pottery shop with photos of its own (`sample.ts`); changing the store by talking: the parts and words of its home page (`home.ts`), what a request means and does (`storeEdits.ts`), and only what differs between two builds put into the store, so what was changed by hand stays (`storeDiff.ts`); the frame that shows it (`frame.ts`), which reads the browser's storage and never writes to it (`frameSandbox.ts`, the first import of `main.ts`); what the store can do beyond selling, asked for in the conversation (`features.ts`, its words in `featureReplies.ts`): bookings, subscribe and save, business accounts; and what the browser keeps per account under `mp.store-maker.v1:<accountId>` (`storage.ts`). `src/stores/useStoreMaker.ts` runs the conversation, `/api/store-brief` (`src/server/storeBrief.ts`) is the AI's part, and the page is `/accounts/:id/da-vinci/store` (`src/views/DaVinci/DaVinciStoreMaker.vue`). The store is live beside the conversation and hidden from shoppers (`webStore.unopened`) until Launch; after that a change is a draft with Undo until Publish (`src/stores/useStoreChanges.ts`: the theme's own draft, and products, name, menus and pages at Publish). How it works and how to show it: `docs/store-builder/da-vinci-store.md`. A new free trial opens on that page after sign-up (`/signup`), and Da Vinci fills the empty store the trial comes with (`useDemoStores().ownStoreOf`, `fill`, `unfill`) instead of adding a second
│   ├── segments/              ← Segment rules — pure TS, node:test-importable: the Next-Gen builder's option sets (`catalog.ts`), a segment and its rules, what a criterion needs, its one-line summary and how many contacts it holds (`model.ts`; who is in it in plain words, for the Segments list, is `plainWords.ts`; an edit moves the segment's own count the way its rules moved), what Build with AI makes of a description (`fromDescription.ts`), the sample segments with their rules (`seeds.ts`), who is in a segment or a list of the demo company, as many as it states (`members.ts`), tags put on many contacts at once, kept for the day (`tagChanges.ts`), and what the browser keeps per account under `mp.segments.v1:<accountId>` (`storage.ts`); the Next-Gen builder (`src/views/Contacts/CreateSegmentNextGen.vue`) creates at `/segments/next-gen` and edits at `/segments/:segmentId/edit`
│   ├── services/maropay/      ← Deterministic mock adapter for the payments partner
│   ├── commerce/              ← What can be changed of a product without its form, and what the demo company's own products keep for the day (`productChange.ts`; `changeProduct` in useCommerce); order fulfillment rules — pure TS, node:test-importable: the steps a fulfillment takes (pack, pick carrier, ship, deliver), what each shows on its order, carriers and tracking numbers (`fulfillment.ts`); and stock: the stores and warehouses stock is held at (`stockLocations.ts`), a stocktake's rules (what is counted, scan and undo, a count sheet import, what stops a post, counts that overlap, a scan told apart from a typed quantity, and approval: a submitted line is fixed and carries its difference past the goods that move meanwhile, a recount opens only the lines asked for, what differences are worth at cost, `stocktake.ts`), stock changed by hand (the reasons that fit a change; units taken off by someone without "Approve stocktakes and stock adjustments" are a one-item request kept among the stocktakes, `kind: 'adjustment'`, that changes nothing until it is approved, `stockAdjustment.ts`), the barcode each product has in the demo data (`barcode.ts`) how inventory reads on screen (`stockDisplay.ts`); which products an automated collection's conditions match (`collectionRules.ts`); what open orders and people hold back from sale (`reservations.ts`, drawn by Products › Reservations through `orderHolds` in `useCommerce`); and refunds: each refund an order keeps and the reasons a team picks from (`refunds.ts`), and the Refunds report's rows and splits, which always come to what the orders say was given back (`refundReport.ts`; `src/stores/useRefunds.ts` runs it over the orders and keeps an account's own reasons in the browser). `src/stores/stockLedger.ts` keeps each SKU's units per location, the stocktakes and the stock movements in the browser (`mp.commerce.inventory.v1`); `useCommerce` exposes it, the register sells from it, and an existing product's form is saved through it (`saveProductForm`: stock typed there is in Movements, and open counts, requests and kits follow the product); and a day at the registers, by the hour, store, person and product (`storeDay.ts`, drawn by `src/components/retail/StoreDay.vue`), and what each sales channel sold (`channelSales.ts`)
│   ├── subscriptions/         ← Subscription rules — pure TS, node:test-importable: plans (price per delivery, display rounding, charge dates, purchase options; a plan of one fixed delivery, or one with delivery options that each have a discount; renewal rules such as a starter kit that renews as refills, a minimum number of orders before cancelling) and the subscriptions shoppers hold on them (`contracts.ts`: skip, skip a chosen date, pause, change plan, swap product, quantity, address, cancel, renewals, failed renewals with their reason), what shoppers may change themselves (`settings.ts`) and order types plus the 30-day upcoming-orders export (`orders.ts`)
│   ├── b2b/                   ← Business account rules — pure TS, node:test-importable: a store's trade settings and the customer groups (`settings.ts`), business account applications (`applications.ts`: apply with the documents the store asks for, the application's number, approve with a customer group into a new company or as a buyer of one that is there, reject with an internal note, withdraw, reopen, revoke, who may apply again; the store and the applicant talk by email, so no messages are kept), the companies approvals make and which one an application matches (`companies.ts`: derived from approvals with saved parent details after revocation), users, a single admin across locations and order access (`accounts.ts`), credit, payment terms and invoices (`invoices.ts`), store-specific checkout cleanup (`restore.ts`), which price list a shopper buys by — for their customer group or naming them, the lowest price wins — and trade-priced products (`pricing.ts`), who a price list is for: everyone, a contact list, customers by name, and what a lower plan leaves (`whoFor.ts`, see docs/b2b/price-for-one-customer.md), prices by quantity and pack sizes: which quantities a list sells, what one costs at each, what a shopper is told (`quantity.ts`, see docs/b2b/price-by-quantity.md), an order staff take for a company: its prices, a price set by hand, how it can pay (`staffOrder.ts`, see docs/b2b/staff-order.md), quick order rows, order again and the minimum order (`ordering.ts`), and who may see prices and order — everyone, or approved trade buyers only (`settings.ts`: `access`, `pricesShownTo`); kept per store by `src/stores/useTradeAccounts.ts`; buying without tax (`tax.ts`: what a store adds at checkout, `webStore.tax`, only Torqline has one; staff's decision about a company by its certificate, kept with its records and followed by its shops; the tax an order keeps, `order.tax`; see docs/b2b/buying-without-tax.md); prices without tax (`tax.ts`: a store whose prices have its tax in them, `webStore.tax.included`, kept by `useSalesChannels.setTax`; its business buyers see them without it when `settings.withoutTax`, and `storefrontProducts` then gives them every price without it, so the cart, price lists and checkout need no rule of their own; `?tax=gst` on a store's Business accounts page sets GST for a demo; see docs/b2b/prices-without-gst.md); the rest of Release 1, see docs/b2b/release-1.md: companies and buyers from a file (`companyImport.ts`, `src/views/Contacts/CompanyImport.vue`), which products a company sees (`productAccess.ts`, kept as `records.access`; `src/views/Products/ProductAccess.vue`), and one login that buys for several businesses (`buyersOn` has a person once for each; `useStorefrontShopper.companyFor` is the one chosen on this tab, `useStorefrontCart.changeCompany` keeps a cart for each, `StorefrontBuyingFor` is the bar that says and switches it; `?as=<email>` on any storefront link opens the store as that buyer); faster ordering: a pasted list (`orderList.ts`), saved lists (`savedLists.ts`), quotes (`quotes.ts`), repeat orders (`repeatOrders.ts`), an emailed order read into one staff check (`emailOrder.ts`) and a store's own fields on companies, orders and quotes (`ownFields.ts`), worked with through `src/stores/useTradeDesk.ts` (see docs/b2b/release-2.md); and money: part payments and what happens over a credit limit (`invoices.ts`), who is late and statements (`statements.ts`), payment reminders (`reminders.ts`), which ways to pay a customer group sees (`payWays.ts`) and the books in Xero, MYOB or QuickBooks (`accounting.ts`), on Commerce › B2B › Statements and B2B Settings (see docs/b2b/release-3.md); and who may do what: a buyer's limits and rights (`buyerRules.ts`), orders somebody at the company approves (`approvals.ts`) and deposits (`deposits.ts`), with a salesperson for each company, worked with through `src/stores/useTradeTeam.ts` (see docs/b2b/release-4.md)
│   ├── bookings/              ← Bookings a store takes — pure TS, node:test-importable: what can be booked, when each week, for how many and at what price (`setup.ts`), the free times ahead, and placing and canceling a booking (`bookings.ts`), days and times out of a sentence (`read.ts`); kept per store by `src/stores/useBookings.ts`. The shopper's page is `/book` (`src/views/Storefront/StorefrontBooking.vue`), the merchant's the store's **Bookings** (`src/views/SalesChannels/StoreBookings.vue`), listed only for a store that takes them; Da Vinci adds them (`src/storeMaker/features.ts`)
│   ├── storefront/            ← Storefront rules — pure TS, node:test-importable: store catalogue (products hidden from the storefront are left out of every shopper list, `catalog.ts`) and product form rules, cart lines, price format, which countries and sample shopper a store's checkout has (`checkoutProfile.ts`), a store's campaigns and what their discount code takes off (`campaigns.ts`), what a connected store's search finds and what a product page recommends (`search.ts`), whether a store can be searched yet, shared by the storefront and the admin previews (`storeSearch.ts`), pack-shot art, what the demo store keeps in the browser (`demoStorage.ts`), collection filters (category, flavor, dietary, size, color, price, brand) and sort (`facets.ts`), list cards (`listing.ts`), the product page's choice, gallery and rows (`productPage.ts`), the shopper's orders (`shopperOrders.ts`), size chart editing (`sizeChartForm.ts`), whether a piece is for women or men and which size-chart columns it reads (`audience.ts`), which vehicles a part fits and the shopper's vehicle (`fitment.ts`, `vehicles.ts`) and the admin fitment form's rules (`fitmentForm.ts`), the demo store registry (`demoStores/`, with what Apply and Restore say in `demoStores/summary.ts`), the stores made with Create sales channel (`createdStores.ts`), the shopper's wishlist (`wishlist.ts`), a signed-in account's saved delivery and billing addresses at checkout — which picker a book gets, the search, Default / Recent / A–Z, what the store can't deliver to or bill (`addressBook.ts`, MCB-12397) — and every store's sample account's book (`sampleAddressBooks.ts`: its approved trade buyer keeps 120, else its sample shopper 12; Torqline's Northside Tire & Brake has its own 240), kept per store by `src/stores/useAddressBook.ts` and drawn by `StorefrontAddressBook`; the checkout's "Have an account? Sign in" and a `?account=sample` link sign that account in (the link also fills an empty cart), a new store's setup steps and its "Launch your store" checklist (`storeLaunch.ts`), the checkout as the store's checkout builder sets it (`checkoutSettings.ts`: one step or three, the checkout's own look, header and logo, express and payment methods' order and which show, delivery methods (paid express only where a store charges for it; the demo stores are free on every order) and options (signature, PO number, instructions), terms, the order summary, how saved addresses show), kept per store with its unpublished draft by `src/stores/useCheckoutSettings.ts` and built in `src/views/SalesChannels/StoreCheckoutBuilder.vue` (Store › Payments › Checkout builder; its preview is the store's checkout with `?preview=builder`), a supplement's facts, FAQ, claim badges, ratings and kit savings (`productContent.ts`), and the Vitaheal (demo), Northfold (demo), Torqline (demo), Lumos Home (demo), Aurora Outdoor (demo), Daybloom (demo) and Hallonvik Candy (demo, a candy maker that sells to the trade only, `hallonvikDemo.ts`) store seeds, whose photos are in `public/storefront/<store>/` (see docs/store-builder/)
│   ├── tour/                  ← The guided tours a link offers (`?tour=b2b`, `profit`, `marketplaces`, `subscriptions`, `merchandising`) — pure TS, node:test-importable: each tour's steps as data (the route a step opens, and by name what must be set up for it or which record it picks), where a tab is in one and what the tab keeps under `mp_demo_tour` (`tour.ts`). `src/stores/useDemoTour.ts` turns a step into a route and has the set-ups (signs the visitor in as an approved trade buyer or a subscriber, puts a sample order in an empty cart, fills sample profit figures when none are entered; the Merchandising tour signs up a sample company of its own, stages its trial step by step and removes it when the tour ends) and the resolvers; the card is `src/components/tour/DemoTourCard.vue`, docked once by `DemoTourHost` in `App.vue` (Product/Tour story). Profit (`?by=`), Subscribers (`?tab=failed`) and a marketplace channel (`?tab=`) open the view a step names
│   ├── visitor/               ← Who is using this browser — pure TS, node:test-importable: the visitor's name (`visitorName.ts`: what counts as a name, the first word a greeting says, initials, what the browser keeps under `mp_demo_visitor_name`) and whether the "New here?" tip was seen (`dashboardTip.ts`). `src/stores/useUserProfile.ts` is the one place every greeting, avatar and "by you" row reads it from
│   ├── widgetBuilder/         ← The widget builder's rules — pure TS, node:test-importable: what can be built from (six sources, each with its measures and fields, as plain data), which charts suit what was chosen, a query put right when a choice no longer fits, its name and filters in words, and the check on what the browser kept (`query.ts`); the figures, kept as what they are made of so an average over "All others" or a week is right, and handed to the dashboard's own widgets (`run.ts`); what the figures say in one true sentence, or none, and the figures short enough for the side card (`finding.ts`); and the ready-made widgets the builder can show the same figures for (`fromMetric.ts`). `src/stores/useWidgetFacts.ts` turns the account's records into the flat rows they read, with money from the Profit report's own facts. A built widget is an ordinary dashboard widget with `metricId: 'built'` and a `query`; read its descriptor with `getWidgetDescriptor`, never `getMetricDescriptor`
│   ├── profit/                ← The Profit report's rules — pure TS, node:test-importable: a period's sales as plain facts, the statement from net revenue to net income with where each line's figure comes from (data, estimated, entered, needed), the split by sales channel and by store that adds up to the whole (`statement.ts`), the gateway's and the marketplaces' fees (`rates.ts`), and what the merchant tells the report, kept per account under `mp.profit.v1:<accountId>` (`inputs.ts`: six operating cost buckets, a tax rate, a shipping cost per order, a simulated accounting connection; a first visit starts from the sample costs and tax rate), and the owner view of the month so far against the same days last month (`ownerView.ts`: five headline figures, break-even against the month's fixed costs, each cost of selling as its own share of revenue, gross profit by category, a watch list, up to three alerts, and each of them in the shape the dashboard's own widget takes); the year's two goals, net revenue and contribution profit, cut to the year, quarter or month with a forecast and what is needed per day (`goals.ts`, kept per account and year under `mp_goals_v1:<accountId>:<year>`; drawn by `src/components/profit/BusinessGoals.vue` on the dashboard's Overview and the Profit report); `src/stores/useProfit.ts` makes the facts from the orders (Analytics › Profit: Overview and Statement tabs, `src/components/profit/`, Product/Analytics stories; the Overview's blocks are the dashboard's `commerce_profit_*` widgets, which also lead the dashboard's Overview)
│   ├── changeNotes/           ← Change notes — one typed list (`notes.ts`) behind the What's new page (? menu › What's new)
│   ├── design-tokens/
│   │   ├── tokens.json        ← SOURCE OF TRUTH for all design values
│   │   ├── build.mjs          ← Generates SCSS/CSS/TS from tokens.json
│   │   └── generated/         ← Auto-generated (do not edit)
│   │       ├── _variables.scss
│   │       ├── variables.css
│   │       └── tokens.ts
│   ├── views/                 ← 80+ page views across 10 modules
│   │   ├── Analytics/         ← 14 report views; Live View's map is drawn from `src/assets/geo/world-110m.json` (country outlines, made by `scripts/geo/world-outline.mjs`), not from a tile server
│   │   ├── Commerce/          ← SalesOrders, DraftOrders, Fulfillments, FulfillmentDetail, Coupons, StoreSetup, SubscriptionPlans, SubscriptionPlanEditor (a plan with delivery options, on its own page), Subscribers, SubscriptionDetail, SubscriptionSettings
│   │   ├── Contacts/          ← AllContacts, Lists, Segments, Fields, Tags, SQL, etc.; WholesaleApplications and WholesaleApplicationDetail (business account applications: the queue and one application, with the documents it sent), Companies and CompanyDetail (the businesses approved for a business account, each with its buyers, anyone waiting to join, documents and history); all in the menu under Commerce › B2B, with Price Lists. A store's own trade settings are `SalesChannels/StoreTradeAccounts.vue`, in the store editor
│   │   ├── DaVinci/           ← AI dashboard + studio; DaVinciStoreMaker, where Da Vinci makes a store with the merchant
│   │   ├── Integrations/
│   │   ├── Maropay/           ← Payments prototype: overview, setup, transactions, payouts, disputes, settings
│   │   ├── Marketing/         ← Campaigns, Journeys, JourneyBuilder, Forms, Content, etc.
│   │   ├── Partners/          ← A partner's own pages, simulated: CrescoConnect (Marketplace Maximizer — connect a marketplace's seller account, map the catalogue, send products, return to Maropost); light whatever the theme (`.mp-force-light`, `color.light.partner.*`)
│   │   ├── PartnerPortal/     ← The partner's side (`/partners`): PortalFrame (menu and top bar, shared with Maropost's side; the routes are `fullPage` with meta `partnerPortal`, so App.vue draws no merchant chrome, tour or Da Vinci drawer), PartnerLayout, CompanyMenu (the partner you are in, and the others: the account button of the app, on the same `_account-pill.scss` and `account/SwitchList`), PlacesMenu (the nine-dot icon on every side: the future portal, today's portal at `/partners-today` (the same pages without what is new, under a strip that says so; the address alone decides, `PORTAL_ROUTE` and its guard `enterPortal` in `src/partners/menu.ts`, so link to a page by its name and it stays in the portal it is in), the app store, the directory, Maropost's side and the app, each with its address), PartnerUserMenu (you, the look and the sample data, no links), PortalSearch (the small search in the bar), PartnerHelp (the help chat) and a page for each item of the menu. Its frame is its own on purpose: the menu open with names, the company and its tier first. Do not bring the app's icon rail, "+" or Settings rail here (docs/partner-portal/decisions.md)
│   │   ├── PartnerMarket/     ← The partner portal's public side: AppStore and AppPage (`/apps`), AgencyDirectory (its rows are AgencyRow) and AgencyPage (`/agencies`), YourApps (`/your-apps`), GetStarted (`/get-started`, the form behind a referral link) and BecomePartner (`/become-a-partner`)
│   │   ├── PartnerAdmin/      ← Maropost's side (`/partner-admin`): what waits and both funnels, partners and who applied, a page for each partner (AdminPartner: what is going on, its figures, tier, terms and history; suspending, terms and tier start there), Approvals (the one place a second person decides, `?open=` one request), app pipeline and review, sales by app, themes, agency partners and their profiles, customer submissions, app billing, sandbox accounts
│   │   ├── Products/          ← ProductsList, Inventory (All stock, By location, Stocktakes, Movements, Imports as its tabs; `Stocktakes.vue` is the count list and one count, at `?view=stocktakes&count=`; a count in progress on a phone or handheld scanner (`xs`) is its own scan-first screen), Recommendations, TaxCategories, SizeCharts
│   │   ├── Service/           ← Tickets
│   │   ├── Settings/          ← Settings, Billing, Users, Profile
│   │   ├── Storefront/        ← Shopper storefront of a web store: home, collections, product, search (once the store is connected to Merchandise Cloud), cart, checkout, account (subscriptions, My orders and, for the company admin, Company orders and `account/company`) and an order page, and the store's chatbot widget (`StorefrontChat.vue`); a theme with `drawing: 'sections'` (Vitaheal, Northfold, Torqline, Lumos, Aurora, Hallonvik) also gets `StorefrontHeader`/`StorefrontFooter`, home sections (`sections/`), the product page (`product/`, with `StorefrontPurchaseOptions` for a store on plans), filters, quick add, `StorefrontVariantPicker` and `StorefrontSizeGuide`, the wishlist (`StorefrontWishlist.vue`, `src/stores/useStorefrontWishlist.ts`) when the header has its tool, and on a store that sells parts the vehicle selector (`StorefrontVehicleSelector`/`StorefrontVehicleDrawer`, the shopper's vehicle in `src/stores/useStorefrontVehicle.ts`) and `StorefrontFitBanner`; on either drawing, menu links that carry a panel (Vitaheal, Daybloom) open a mega menu (`StorefrontMegaPanel`) in `StorefrontHeader`; a store on the classic drawing (Daybloom) also gets an icon row on its home page and collapsible rows (`product/StorefrontProductRows`) on its product page; a product with a supplement's label (Vitaheal) shows `StorefrontRating` (stars), `StorefrontClaimBadges` (claim badges) and three reviews on its product page (the classic drawing's card shows the stars and badges too); a sections product template also draws any other section kind under the buy box (`StorefrontProductPage`, which shares the product as `STOREFRONT_PRODUCT`), as Vitaheal's storytelling sections do (`marquee`, `product-story`, `benefit-pillars`, `ingredient-cards`, `comparison-table`, `stats-strip`, `testimonials`, `faq`; rules in `src/storefront/productSections.ts`, a product's story and benefits in `detail.story` / `detail.benefits`), and the buy box's `stickyBar` keeps Add to cart at the foot of the window, and its `rowStyle: 'Rich'` draws the rows under it as one card with icons, summaries, steps, chips, plan cards and a Quality and testing row (`rowSummary`, `rowIcon` in `src/storefront/productPage.ts`); Vitaheal's home page has the strip, pillars, figures and quotes too, and `campaign-banner` (`CampaignBanner`), the store's running campaign with its code and a countdown to its end (`timeLeft`, `endsInText` in `src/storefront/campaigns.ts`), hidden while none runs, and the subscription collection explains subscribing above its grid (`StorefrontSubscribeSave`); on a store that takes business accounts the application page (`StorefrontTradeApply.vue`, `/trade/apply`, with a `StorefrontFileField` for each document the store asks for), where it stands on the account page (`StorefrontTradeStatus.vue`) and on the application's own page, the link an applicant keeps (`StorefrontTradeApplication.vue`, `/trade/applications/:id`), an approved buyer's trade prices on every page (`storefrontProducts`, `storefrontTrade.ts`, shared as `storefront.trade`) and Quick order (`StorefrontQuickOrder.vue`, `/quick-order`); on a store that shows prices to approved trade buyers only (`storefront.trade.pricesShown`), `StorefrontPricesHidden` takes the place of prices, Add to cart, the cart and the checkout; a product template's specs row can show chosen spec rows (`labels`), as Hallonvik's Allergens and ingredients row does (Product/Storefront stories) (P4-8, out of system)
│   │   └── Templates/         ← /templates page-archetype gallery (engineer reference, placeholder data)
│   ├── stores/                ← Pinia stores with mock data. An account someone signed up for starts empty: `ownRows.ts` (`keepOwnRows`) gives it its own lists, kept per account, and `src/composables/useAccountRecords.ts` its own products, orders, contacts and the rows of its stores. New sample data goes through one of the two, or a trial shows it
│   ├── plugins/vuetify.ts     ← Vuetify theme (light + dark) + global defaults
│   ├── router/index.ts        ← All routes (90+)
│   ├── router/access.ts       ← Whether the account may open a page: the gate's own rule (`meta.requires` / `requiresAny`), for anything that offers a page before going there
│   ├── router/pageKey.ts      ← When a page is made anew: for another record or account, never for a tab, a filter or a page replacing its own address. The router-views take it as their key; a page that follows its address itself sets `meta.samePage` (`tests/` covers it)
│   ├── router/staleChunk.ts   ← A page whose file went with a new version: opens the address asked for afresh, once, for a link and for Back (`tests/storefront/staleChunk.test.ts`)
│   ├── router/scroll.ts       ← Where the window scrolls after a navigation: a storefront page opened from another starts at its top, Back and Forward return to the saved place, a filter, sort or product choice keeps it, and an admin page does the same, in the window or in the pane marked `data-page-scroll` (`tests/storefront/scroll.test.ts`)
│   └── styles/
│       ├── global.scss        ← Global overrides, utilities, hover effects
│       └── app-styles.ts      ← Shared stylesheet manifest (app + Storybook)
├── vercel.json                ← One-click deploy config
└── package.json
```

---

## Component Inventory

45 top-level components (counts refreshed 2026-12-25). **Full reference:**
`docs/design-system/` (structure, Vuetify mapping, token plan, handoff) + Storybook autodocs (`npm run storybook`).

### Layout & structure

- **MpPageHeader** — `title`, `subtitle?`, `backTo?`, `level?`, `density?`, `eyebrow?`, `emphasis?` ('default'|'prominent') · slots `#actions`, `#tabs`, `#title-append` (a status chip beside the title — never squeeze it into `#tabs`). Every page's top section; `backTo` renders the back link on detail pages; `emphasis="prominent"` is the two-tone display masthead used on module landing pages.
- **MpSectionHeader** — `title`, `headingLevel?` · slot `#actions`. Section headings inside dashboard cards.
- **ModuleLandingPage** — `title`, `description?`, `childPages` ({ icon, title, fact, to }[]), `pagesTitle?` · slots `#actions`, default. A module's front door (Marketing, Content): the module's own work in the default slot (`.mp-landing-row` sets two cards side by side), then one compact list of its pages, each with a fact from the account. Never tiles that repeat the side menu.

### Data display

- **MpColumnChart** — `columns` ({ label, value, compare?, axis? }[]; `axis` is the text under a column when its label is too long, '' for none), `format?`, `ariaLabel` (required), `seriesLabel?`, `compareLabel?`. Columns over time (hours of a day, months of a year), one series or one against another in a quiet neutral, on `component.columnChart.*`; hover shows a column's figures and assistive tech gets them as a table. Three or more series, zoom or a legend of its own is a dashboard widget (Apex).
- **`.mp-figure-table`** (global class, `src/styles/figure-table.scss`) — a short read-only table inside a card: `__name` and `__note` in the first cell, `__bar-cell` with a `__bar`, `__num` for figures, `__extra` for what a phone drops. A list people filter, sort or select from is the Data Table pattern.
- **MpKpiCard** — `label`, `value`, `icon?`, `color?`, `trend?`, `trendPositive?`, `subStat?`, `period?` · slot `#sparkline`. Dashboard metric cards, 4-column row.
- **MpWidgetCard** — `title`, `subtitle?`, `value?`, `valueCaption?`, `trend?`, `trendPositive?`, `trendAgainst?`, `stats?` ({ label, value, tone?: 'warning' }[]), `draggable?`, `flush?` · slots default, `#lead`, `#title-append`, `#actions`, `#menu` (`MpMenuItem`s; the kebab shows only when given), `#value`, `#value-aside`, `#footer`. **The one dashboard widget card**: the current app's dashboards (`src/current/…/dashboard/DashCard.vue`, which adds Remove Widget, Move earlier / later and the native drag) and the target's (`dashboards/DashboardWidgetCard.vue`, which gives it a widget's data) both draw through it, so the two cannot drift; the current app's campaign report pages use it directly. Header on the card inset (`component.card.*`); the title's line is one control row (the title is padded to `control.height` and the controls beside it are centred on it), so a title sits at the same place in every card of a row whether its header has a date range, a kebab, a subtitle or nothing else; a subtitle hangs 4px under the title; titles wrap, never cut; controls wrap under the title when the two do not fit; grip and kebab are one tight pair at the end (`component.widget.action*`). `stats` or `#footer` fill one footer band with an edge-to-edge rule. `flush` drops the header and the inset for a widget that draws its own top row (KPI tile, tabs, attention banner); the pair then floats over the corner (`--mp-widget-card-tools-top` moves it for a one-line banner); `--mp-widget-card-aside-width` lets what is beside the figure take its own width. `draggable` only shows the grip and the grab cursor: the dashboard does the moving, and a drag starts from `.mp-widget-card__handle` (the header, or the grip on a flush card). **Never hand-roll a widget card.**
- **MpStatusChip** — `status`, `type?` ('order'|'fulfillment'|'payment'|'payout'|'dispute'|'method'|'readiness'|'campaign'|'contact'|'ticket'|'coupon'|'subscription'|'application'|'quote'|'priority'|'connection'|'stock'|'report'|'partner'|'general'), `size?` ('sm'|'md'|'lg'), `variant?` ('tonal'|'flat'|'outlined'), `showIcon?`. Workflow states in tables; color maps are automatic per type. Use `size="sm"` in data tables. `readiness` is Maropay's one map for its account/store state dimensions (Submitted ≠ Verified ≠ Ready to activate ≠ Live). `application` is a business account application's status (Pending waits on the merchant, Info requested on the applicant).
- **MpSourceCloudChip** — `dataSource`, `size?` ('sm'|'md'|'lg'), `iconOnly?`. Identifies a widget/KPI's source cloud.
- **MpTagChip** — `name`, `color` (`TagColor`: sky|green|slate|amber|violet|blue|orange|red), `size?` ('sm'|'md'), `removable?` · emits `remove`. A user-defined tag (service desk tags): soft pill on the theme-flipping `--tag-<hue>-container` / `--tag-<hue>-on-container` aliases (`mp-theme-aliases.css`, from the `color.{light,dark}.tag.<hue>` pairs), long names truncate with a `title`, the remove button is named "Remove tag <name>". Categorical, not a state — states stay `MpStatusChip`.
- **MpListRow** — `title?`, `subtitle?`, `eyebrow?`, `meta?`, `variant?` ('plain'|'divided'|'boxed'), `emphasis?`, `density?`, `to?`/`href?`/`clickable?` · slots `#lead`, default, `#title`, `#subtitle`, `#trailing`. The one list-row geometry — activity feeds, checklists, suggestion menus. `subtitle` makes a two-line row (14 title that wraps + muted 13 line); `#title`/`#subtitle` take rich content and keep the styling. Resolves its own tag from whichever target prop is set. Never hand-roll a repeating row, or its title/subtitle spans.
- **MpDataTableToolbar** — `searchPlaceholder?`, `activeFilters?`, `totalCount?`, `headers?`, `quickFilter?` ({ key, label, icon?, multiple?, options }) · models `v-model:search`, `v-model:quickFilterValue` · slots `#title`, `#actions`, `#filter-content` (filter drawer). Always above `v-data-table`. `quickFilter` promotes one high-traffic filter to a checkbox pill at the **head of the control row, before the Filter button** — the long tail stays in the drawer, and the consumer still owns filtering, its `activeFilters` entry and clearing the model. `multiple: false` makes it an exclusive mode toggle (list panel, no Clear, closes on pick, model holds exactly one value). The Filter button badges `activeFilters` minus the promoted key; when the promoted filter was the table's only one, drop `#filter-content` and the Filter button goes with it. Every control in the row is `component.control.height` (40) — give a new one the token, not a number.
- **MpExpandableList** — `items` (string[]), `visible?` (chips before "+N more", default 1), `emptyText?`. A list of values in the space of one: the first as a chip, then "+N more" that opens the rest in a panel, one value to a line, on hover, click or Enter. The panel has one size limit however many values there are (`component.expandableList.panelMaxWidth` 320, where a value wraps · `panelMaxHeight` 316 = eight and a half rows, where it scrolls and the cut row shows there is more). **The overflow cell of a table** (a product's collections); never hand-roll the chip + tooltip pair, and never put a list of unknown length in a tooltip. Pass `emptyText` in a table so an empty cell says so.
- **MpProgressCard** — `done`, `total`, `title?`, `caption?`, `hideCount?`, `actionLabel?` + `to?`. Progress through a known set of tasks: ring with the percentage, title (the count by default), caption, bar. Opens the Get started page; on a task page it takes the task as its title and ends in a link back. (Was `OnboardingProgressBanner`; "banner" is the edge strip here.) Quotas and limits are `MpUsageMeter`.
- **MpChecklist** — `groups` ({ id, title, description?, tasks: { id, title, state: 'todo'|'done'|'skipped', meta?, icon?, description?, note? }[] }[]), `headingLevel?` (2) · model `v-model:expanded` (open task id or null) · slot `#actions="{ task }"` · exposes `focusTask(id)`. Groups of tasks, each a heading with its count over a card of rows; one task open at a time. The page owns the data and the buttons (Get started). Steps done in order in one sitting are `MpWizardShell`.
- **MpFolderSelect** — `folders`, `counts?`, `totalCount?`, `label?` · emits `manage`. Folder filter menu above foldered lists.

### Feedback

- **MpAlert** — `tone?` ('info'|'success'|'warning'|'error'), `title?`, `live?` ('off'|'polite'|'assertive', auto by tone), `dismissible?`, `icon?` (string|false) · emits `dismiss` · slots default (body), `#actions`. **The one in-page feedback block** — rounded, borderless soft fill on the semantic container pairs, enforced role/aria-live (`live="off"` = a plain block: no role, no live region — for static furniture or an alert inside an already-live region such as the Da Vinci transcript). **Never a raw `v-alert` in new code.** Transient = `useToast`; frame-wide = `MpBanner`; whole-surface failure = `MpErrorState`.
- **MpBanner** — `tone?` (same 4), `message?` (or default slot), `icon?` (string|false), `dismissible?`, `dismissLabel?` · emits `dismiss` · slot `#actions`. **The full-width edge strip** (square, bottom hairline, `component.banner.minHeight` 44) — mounts at the top of `<v-main>` or a page region. PlgTrialBanner composes it. Alert = in-page block · banner = edge strip; don't swap.
- **MpChatBubble** — `side?` ('start'|'end'), `tone?` ('neutral'|'accent'|'solid'), `author?`, `time?`, `loading?` · slots `#avatar`, default (pre-line body: line breaks kept), `#footer`, `#actions` (a per-message ⋯ menu at the end of the meta row). **The one transcript message** on `component.bubble.*`; side and tone are independent axes (the Tickets thread left-aligns both roles, tint carries the role). Re-skin via the `--mp-bubble-*` custom-prop seam, never `:deep`. Merchant-chrome simulations (chatbot widget preview, SMS phone mock) and the flagship Da Vinci bot stay bespoke.
- **MpEmptyState** — `title`, `icon?`, `description?`, `actionLabel?`, `actionIcon?`, `headingLevel?`, `variant?` ('stack'|'launcher'), `emphasis?` ('default'|'prominent'), `illustration?`, `tone?` ('neutral'|'error') · emits `action`. Every table/list MUST have one (empty = nothing to show).
- **MpErrorState** — composes `MpEmptyState` with `role="alert"`, the error tone and retry defaults; takes its `emphasis` and `illustration`. Error = something failed; don't merge with empty states.
- **MpIllustration** — `name` ('start-here'|'empty-orders'|'empty-products'|'empty-contacts'|'empty-campaigns'|'empty-content'|'empty-messages'|'empty-payments'|'empty-reports'|'empty-generic'|'connect'|'no-results'|'not-found'|'no-access'|'error'), `size?` ('sm'|'md'|'lg' → 120/160/180). The drawings for first-run, missing and failed pages: one object of flat planes in Da Vinci's ring of dots (`src/assets/illustrations/halo.ts`, from the mark's own numbers). A drawing paints with the component's `--il-*` set, never a colour, so one file is right in both themes. Shown through `MpEmptyState` / `MpErrorState` with `emphasis="prominent" illustration="…"`; a search with no matches (a table or a gallery) and small cards keep the icon: a chosen status tab or filter counts as a search (`:emphasis="filtering ? 'default' : 'prominent'"`).
- **MpLoader** — `size?` ('sm'|'md'|'lg' → 32/80/160), `label?`, `value?` (0–100; not a number = no value yet), `silent?`. Da Vinci's ring of dots as a loader (`src/lib/davinci-orb/loader.ts`, the mark's own dots on its one shared ticker; `sm` has larger ones): a lit arc travels round, or the dots fill to `value`. The label sits in a `role="status"` ("Loading", hidden, without one) and names the `progressbar`; `silent` takes the role off, for a button or a page that announces the wait and its end in one live region of its own; still under reduced motion, stopped while out of sight. Takes a button's own ink in a `v-btn` `#loader`; on another filled surface set `--mp-loader-arc: currentColor`. A demo for now (`/templates/loader`): skeletons and spinners in the product stay.
- **MpFloatingBulkBar** — `count`, `total?` · emits `clear` · default slot (actions). Shows on row selection; auto-hides at 0.
- **MpTableSkeleton** — `rows?`, `columns?`, `showHeader?`. Loading placeholder inside table cards.
- **MpComingSoonTiles** — `icon`, `title`, `description?`, `tiles` ({ icon, title, desc }[]), `smCols?`, `mdCols?`, `headingLevel?` (2|3|4, default 3). "Planned, not built yet" panel. Coming-soon = the surface doesn't exist yet; don't use it where `MpEmptyState` belongs.

### Forms & selection

- **MpDrawerWrapper** — `title`, `subtitle?`, `size?` ('sm'|'md'|'lg' → 440/480/640), `guarded?` · model `v-model` · emits `close` · slots default, `#footer`, `#footerStart`. **The one drawer frame** (it was `MpFormDrawer` until 2026-12-15; LiquidSky's name, because it also holds filters and folder management, not only forms). Right-side drawer for create/edit forms. Never `v-dialog` for forms. Shares MpDialog's header/body/footer contract exactly.
- **MpFormGrid** — `cols?` (1|2) · slot default. **The one form layout container.** Its gap *is* the field rhythm (`component.field.groupGap`); child classes `mp-form-grid__full` (span both columns) and `mp-form-grid__trailing` (field + trailing icon button in its own fixed `control.height` track, so the input's right edge still lands on the form's right edge). A field never sets its own margin.
- **MpFormSection** — `title`, `description?`, `required?`, `headingLevel?` (3). **The one in-form section heading** ("GENERAL", "EXPIRATION DATE"). Owns the space above and below itself via `component.field.sectionGap`. Replaced seven hand-rolled patterns.
- **MpFormField** — `label`, `required?`, `hint?`, `error?` · slot default exposes `{ labelId, descriptionId }`. Label + hint/error + aria for **composite** controls only (chip groups, radio groups, tile pickers). **Never wrap a Vuetify input** — those own their own label via the `label` prop, which renders as an identical static top label.
- **MpSplitPane** — `size` (v-model, start-pane px), `defaultSize`, `min`, `maxRatio?` (0.5), `ariaLabel`, `controls?`, `stacked?` ('start'|'end'|null), `step?` (16) · slots `#start`, `#end`. **The one resizable master–detail split** (Service inbox list | ticket). WAI-ARIA window splitter: drag, ←/→, Home/End, Enter/double-click resets. Renders clamped to the container but only the user changes the model — persist it yourself. `stacked` = one pane at a time, both kept mounted. Tokens `layout.inboxListMinWidth`, `layout.splitHandleWidth`. Its separator is `MpSplitHandle`.
- **MpSplitHandle** — `size` (v-model, px of the pane it sizes), `min`, `max`, `defaultSize`, `ariaLabel`, `controls?`, `side?` ('start'|'end'), `step?` (16) · emits `dragging`. **The separator on its own** (hairline, grip, drag, keys, aria): use it directly only when the sized pane is docked at the end of a layout `MpSplitPane` can't wrap (the ticket's side panel, `side="end"`); the consumer lays out the panes and clamps the width.
- **MpRichTextArea** — `modelValue` (HTML; empty emits `''`), `label?`/`ariaLabel?`, `required?`, `hint?`, `error?`, `placeholder?`, `rows?` (min lines, default 5; scrolls past 2×), `disabled?`, `tagGroups?` ({ title, tags: { key, label }[] }[]) · `v-model`. **The one rich-text field** (Tiptap 3): Bold/Italic/Underline · lists · Link popover · Quote · Insert tag (types `{{KEY}}`), in the outlined-field look with the static top label. `role="toolbar"` with roving tabindex; the editable is `role="textbox"` wired to label/hint/error. Plain text stays `v-textarea`.
- **MpOptionCard** — `selected?`, `title`, `description?`, `icon?`, `to?`/`href?`, `headingLevel?`, `emphasis?` ('default'|'prominent': a solid accent card for the one recommended option of a group) · slots default, `#title-append`, `#media`. The chooser-gallery card in two modes (resolve-your-own-tag): pass `selected` for a keyboard-operable toggle (wizard select-then-commit galleries); pass `to`/`href` for a real link (click-to-go choosers) — never `:selected="false"` to fake a plain card.
- **MpSegmentedControl** — `modelValue` (v-model, `string | null`), `items` ({ value, label?, icon?, disabled?, tooltip? }[]), `size?` ('sm'|'md', md = `control.height`), `mandatory?` (default true), `ariaLabel` (required). **The one segmented toggle** — padded track + pill segments on `component.segmented.*`. An `icon` makes a segment icon-only (square) and its `label` becomes the `aria-label`. **Never a raw `v-btn-toggle` for a new switcher** — the global normalization only keeps legacy sites presentable.
- **MpFilterButton** — `count?` (applied filters; 0 = no badge), `label?` ('Filter'), `icon?` (string|false), `appendIcon?` (`chevron-down` when it opens a menu). The Filter button on its own: outlined, `control.height`, count badge, the count in its accessible name. Opens nothing itself; attrs fall through to the button. `MpDataTableToolbar` composes it for its drawer button and quick-filter pill, so **use it directly only outside a table toolbar** (Service inbox header).
- **MpSplitButton** — `label`, `icon?`, `items` ({ key, title, subtitle?, icon?, disabled?, danger?, divider?, to? }[]), `emphasis?` ('default' outlined | 'prominent' primary), `disabled?`, `menuLabel?` · emits `select` (key). A button with a chevron that opens a short list of actions ("New product ▾" → product, kit). One hit target; no items = disabled. **Never hand-roll the v-menu + v-btn + v-list trio for a page action.** Row actions stay `MpRowActionsMenu`.
- **MpStatusToggle** — `status` ('Active'|'Paused'|'Draft') · emits `toggle`. Status switch + label cell; disabled on Draft.
- **MpManageFoldersDrawer** — `scope`, `counts?` · emits `deleted`. Folder CRUD drawer (composes MpDrawerWrapper).
- **MpMoveToFolderDialog** — `scope`, `currentFolderId`, `itemLabel?` · emits `move`. Move-to-folder form dialog.

### Navigation

- **MpFilterTabs** — `tabs` ({ label, key, count? }[]), `ariaLabel?`, `controlsId?` · model `v-model` (active key). Tab filtering above data tables.
- **MpSearchBar** — `items` ({ id, kind: 'ask'|'action'|'nav', sectionLabel, icon, title, subtitle? }[], already filtered), `tabs?`, `placeholder?`, `ariaLabel` (required), `shortcut?`, `panelWidth?` (px, 640; narrower for a small field) · models `v-model` (query), `v-model:open`, `v-model:tab` · emits `select` · slots `#brand` (mark in the panel footer), `#empty` (said when `items` is empty). The app bar's search field (the `.appbar-search` pill) and the panel it opens: a combobox over a flat list under optional type tabs. It shows what it is given; the app filters and acts on `select`. One per bar. Table search stays `MpDataTableToolbar`.
- **MpHeader** (`layout/`) — slots `#start`, `#actions`, `#end`, default (overlays). **The app bar as a frame**: `v-app-bar` at `layout.appbarHeight`, the insets, the spacer and the rule before `#end`. It draws no part. `AppBar` is this app's composition of it; the shell skins hook on its `.mp-appbar` class, so never rebuild the bar by hand.
- **MpSectionRail** — **the one in-content rail** (Settings, Retail, Merchandising and the store editor all compose it; a bespoke `SettingsSidebar` was deleted in Phase 4). `ariaLabel` (required), `groups` ({ title?, items: { slug, label, icon?, to, match?, count?, external?, locked? }[] }[]; `locked` = a crown, the plan leaves the section out), `title?`, `backTo?`/`backLabel?`, `identity?` ({ name, caption?, icon? }), `switcherOptions?`/`switcherLabel?`, `searchable?`/`searchPlaceholder?` · slot `#footer` · emits `switch`. In-content 260px section rail for shell layouts (store editor, Settings-style workspaces); active = `route.name` ∈ item.match. The global AppSidebar auto-minimizes while a rail shell is on screen (route meta `railShell`/`storeEditor`). At 900px and below the rail collapses to one disclosure row naming the current section, which opens the same content in a capped scroll box.
- **MpWizardSteps** — `steps` (string[]), `current` (1-based). Passive wizard step indicator with `aria-current`.

### Overlays

- **MpDialog** — `title`, `subtitle?`, `eyebrow?`, `icon?`, `tone?` ('neutral'|'error'), `size?` ('sm'|'md'|'lg'), `fullscreen?`, `persistent?`, `dismissible?` (false = no close button either, for something that has to be done first), `flush?`, `guarded?` · model `v-model` · emits `close` · slots default, `#lead`, `#headerActions`, `#footer`, `#footerStart`. **The one modal shell.** Header / body / footer all on `component.dialog.padding`; the body is a flex column on `component.dialog.gap`, so form fields are spaced by the shell. This is what "never raw `v-dialog`" means — compose this. The header is as tall as its lines plus the padding (61 with a title, 81 with a subtitle; the 88 floor was removed 2026-12-15 to match LiquidSky's build), and it is a grid so the close button sits on the *title's* optical centre. `flush` is the supported way to drop the body inset — never `:deep(.mp-dialog__body)`.
- **MpConfirmDialog** — model `v-model`, `title`, `message`, `confirmLabel?`, `cancelLabel?` ('Cancel'), `danger?`, `consequences?` · emits `confirm`. Composes `MpDialog` at `size="sm"`. All confirm prompts (destructive → `danger`). When the action is itself a cancel ("Cancel order"), rename the dismiss ("Keep order").
- **MpRowActionsMenu** — `ariaLabel` (required), `itemLabel?` · default slot (`MpMenuItem`s). Kebab row-actions menu for list views: `role="menu"` panel opening `bottom end`, 40px trigger hit-area, click-swallowing trigger.
- **MpMenuItem** — `title`, `icon?`, `danger?`. The one action-menu item (`v-list-item` with `role="menuitem"` baked in; attrs/slots pass through; a `disabled` item also gets `aria-disabled`, which v-list-item omits). Destructive = `danger`, last, behind `<v-divider class="my-1" />`. Never a raw `v-list-item` in an action menu.
- **MpUserDropdown** — `accounts?` (the switcher's list; defaults to every account) · emits `find` · slot `#extra="{ close }"` (rows the app adds before Sign out). **The menu under your name, the same in every product and every account** (One account menu proposal, December 2026): avatar trigger (`.user-pill`), who you are, the account card with your role and Switch, *This account* (Account & billing, Users & roles, API keys, Integrations, Background jobs, All settings: the one way to Settings from the bar, which has no gear), *You* (Profile & security, Preferences, Language, Look: light, dark or auto), Find any page or setting, Sign out. Never vary its rows by product or role: a page a member may not change shows `settings/SettingsAskAdmin` (`useAccounts().canManage`). Store-driven like `MpNotificationsMenu` (`useAccounts`, `useUserProfile`, `useAppTheme`). One per app frame; `AppBar` puts its demo controls in `#extra`. Its rows share `src/styles/_user-menu-rows.scss` with the other bar menus.
- **MpAccountDropdown** — `accounts?`. The account button in the bar (name and number), which opens the accounts with a search by name or number. Shares `account/AccountSwitchList` with Switch in `MpUserDropdown`; its look is `src/styles/_account-pill.scss` and the list under it `account/SwitchList`, which the partner portal's CompanyMenu uses too. On a computer only: `AppBar` hides it at 1180px and below.
- **MpHelpMenu** — no props; attrs fall through to the button (`class="appbar-action-btn"`). **The "?" menu, the one place for help**: help center, chat, contact support, your support tickets, system status, roadmap, What's new, keyboard shortcuts. A help link goes nowhere else.
- **MpNotificationsMenu** — store-driven (`useNotifications`), or `feed?` (another app's own rows: the partner portal's; then it emits `read` / `readAll` and has no See all): bell trigger whose unread badge **wraps** the button (the app's v-badge convention, capped 99+), `aria-haspopup="dialog"` panel of notification rows mirroring the real UAT centre — **one generic icon** (the real feed has no classification; never invent severity here), absolute timestamps, a download action on report/export rows, See all (→ the `/accounts/:id/notifications` page) + Mark-all-read, `MpEmptyState` when caught up. The row is the shared `notifications/NotificationRow` (panel + page). One per app frame; attrs fall through to the bell (`class="appbar-action-btn"`). Transient confirmations stay `useToast`'s job.

### POS (Product › POS)

- **`Pos*`** in `src/components/pos/` — the in-store register's own kit (`PosButton`, `PosChip`, `PosBadge`, `PosTierChip`, `PosNotice`, `PosField`, `PosProductTile`, `PosCartLine`, `PosTotals`, `PosCustomerChip`, `PosTenderRow`, `PosSheet`). **Light-only** on `color.light.pos.*` + `component.pos.*` (44px touch floor); never alias them to `--pos-*`, which means *positive*. Used by `PosPreview` and documented under Storybook › Product › POS (Overview has the rules and the Figma kit mapping). Money arrives formatted; stock wording comes from `posStock()`.

### Transitional (current app only)

- **`src/components/transitional/`** — designed so LiquidSky can put the Marobase look on the current live app; **never used in a sandbox page or by another component**. Their one consumer is the replica of the current live app, `src/current/` at `/current` (see *Story hierarchy › Transitional*).
- **MpBreadcrumb** — `items` ({ title, to?, href?, disabled? }[]; the last is the current page, never a link), `ellipsis?` (cut long levels, one line), `ariaLabel?`. A trail of links above the page title, in the eyebrow's type with a chevron between levels, on `component.breadcrumb.*`. Future Maropost uses `MpPageHeader`'s `eyebrow` and `backTo` instead.
- **MpAlertModal** — `title`, `subtitle?`, `description?` (or default slot), `tone?` ('info'|'success'|'warning'|'error'), `icon?` (string|false), `position?` ('center'|'top-start'|'top-end'|'bottom-start'|'bottom-end', default bottom-end), `scrim?` (default: only in the centre), `size?` ('sm'|'md'), `confirmLabel?`, `cancelLabel?` ('Dismiss'; '' hides it) · model `v-model` · emits `confirm`, `cancel`. A notice with one call to action; composes `MpDialog`. With no scrim the page behind stays usable. Future Maropost uses `MpAlert`, `MpBanner`, a toast or `MpConfirmDialog`.
- **MpTreeDropdown** — `items` ({ id, title, children? }[]), `label`, `multiple?`, `leafOnly?`, `selectAll?`, `maxChips?`, `showPath?`, `placeholder?` · model `v-model` (one id, or with `multiple` the chosen leaf ids). A `v-autocomplete` whose list is a tree: arrow, checkbox, name, muted child count, levels stepping in by `component.tree.indent`; choosing a branch chooses its leaves; Select all is pinned. Future Maropost uses flat selects and `MpFolderSelect`.
- **MpGridTable** — `columns` ({ key, title, type?: 'text'|'number'|'currency'|'boolean', readonly?, prefix?, suffix? }[]), `itemKey?` ('id'), `ariaLabel` (required), `searchable?`, `searchPlaceholder?`, `history?` · model `v-model:rows` · emits `change` ({ row, key, value, previous }). A table whose cells are fields: a line between columns, cells `control.height` tall on `component.grid.*`, a focus ring on the cell's edge, arrow keys between cells, search and Undo / Redo above. Future Maropost reads in the Data Table pattern and edits in `MpDrawerWrapper`.
- **Recipes** (`Transitional/Recipes/…`, stories only) — Sticky Page Title.

### AI

- **MpDaVinciBot** — `initialChatMode?`, `initialMessages?`, `subtitle?`, `headerless?`, `visible?` (default true — the drawer hides without unmounting, so its host says when it is on screen; hidden = no speech, mic or toasts, but a reply in flight still lands) · emits `close`, `expand`. Da Vinci copilot surface hosting the `copilot/` Dv* components. The conversation, its open clarification and its history live in `useCopilotStore`; both surfaces (this and `DaVinciExperience`) answer through `useDaVinciResponder`.

---

## Coding Conventions

### Component Creation
1. Create `src/components/MpComponentName.vue` with `<script setup lang="ts">`
2. Type all props with `defineProps<T>()` and defaults with `withDefaults()`
3. Type all emits with `defineEmits<T>()`
4. Use scoped styles: `<style scoped>`
5. Write a co-located story: `MpComponentName.stories.ts`

### Prop vocabulary (settled in Phase 2, P2-1 / P2-7 — do not invent a third)

- **`size`** — always `'sm' | 'md' | 'lg'`, default `'md'`. Never Vuetify's
  `x-small|small|default` in a public API; map to it internally if the component wraps a
  Vuetify control.
- **`emphasis`** — always `'default' | 'prominent'`. This is the *only* visual-weight prop.
  Reach for it before inventing `display`, `expressive`, `hero`, `primary/secondary`.
- **`variant`** — reserved for genuinely different **structures**, with values named after the
  structure (`MpEmptyState` is `'stack' | 'launcher'`, `MpListRow` is
  `'plain' | 'divided' | 'boxed'`). If the only difference is weight, it is `emphasis`, not
  a variant.
- **`density`** — `'default' | 'compact'` for vertical rhythm.
- **`tone`** — two vocabularies, **deliberately not reconciled** (2026-08-31): surface-state
  tone `'neutral' | 'error'` on `MpDialog`/`MpEmptyState` (is this surface in an error state)
  vs feedback-severity tone `'info' | 'success' | 'warning' | 'error'` on `MpAlert`/`MpBanner`.
  They answer different questions — don't "unify" them.

### Composition

Molecules compose atoms; they do not re-implement them. Before writing button, card, chip or
list-row CSS in a molecule, use `v-btn`, `v-card`, `MpStatusChip` or **`MpListRow`**. Empty and
error surfaces compose `MpEmptyState` (`MpErrorState` is a thin wrapper over it, adding
`role="alert"` and the error tone).

Complex components compose those in turn. **Never a raw `v-dialog`** — compose `MpDialog`
(centred modals) or `MpDrawerWrapper` (create/edit forms); they share one `component.dialog.*`
rhythm so a modal and a drawer cannot drift apart. **Never a hand-rolled rail** — compose
`MpSectionRail`. **Never a hand-rolled repeating row** — compose `MpListRow`.

### Styling Rules
- **Never hardcode** colors, spacing, radius, or shadows — use Vuetify utilities or design tokens
- **One mechanism per layer**: Vuetify utilities in *templates* (`pa-4`, `ga-3`, `text-medium-emphasis`);
  `var(--mp-*)` tokens in *CSS*. Never a raw px literal in either. Don't mix the two for the same
  property on the same element
- **Always** use `<style scoped>` (never global styles in components)
- **Prefer** Vuetify utility classes (`d-flex`, `pa-4`, `gap-3`, `text-medium-emphasis`)
- **Cards**: Always `flat border rounded="lg"` (no elevation shadows); the inset is `class="mp-card-inset"` (`--compact`, `--spacious`), never a per-page padding rule
- **Links** in copy and table cells: `class="mp-link"` (global — accent colour, underline on hover/focus, focus ring)
- **Label/value pairs**: `<dl class="mp-label-value">` (labels sentence case, muted 12px); add `mp-label-value--inline` for label | value rows in a narrow panel
- **Buttons**: `text-transform: none` (already set in Vuetify defaults)
- **Font**: Inter (already configured globally)
- **`:has()`**: only a plain class or attribute inside it. A `:not()` (or `*`) inside `:has()` can be made true by any element, so the browser re-checks styles across the page on every DOM insertion anywhere in the app: one such rule in `MpFormGrid` cost about 9 ms per insertion on the dashboard and made each chart redraw take 150–200 ms instead of 30–40. Write two rules, each with one class in its `:has()`
- **Global stylesheets**: add to `src/styles/app-styles.ts` (the shared manifest), never directly to `src/main.ts` or `.storybook/preview.ts` — this keeps Storybook rendering identical to the app. See `.claude/rules/global-styles.md`

### Icon Usage
Icons are rendered via `lucide-vue-next` through a custom Vuetify icon set (`src/plugins/lucideIcons.ts`).

Use Lucide icon names in kebab-case wherever Vuetify accepts an icon string:
```html
<v-icon>settings</v-icon>
<v-btn prepend-icon="plus">Create</v-btn>
<v-text-field prepend-inner-icon="search" />
```

The name maps to the PascalCase Lucide export: `settings` → `Settings`, `chevron-down` → `ChevronDown`.
Browse icons at [lucide.dev/icons](https://lucide.dev/icons).

**Do not** use `mdi-*` strings for new code — they are only kept as a temporary fallback in the icon bridge.

### Data Table Pattern

**Live reference: `/templates/list`** (`src/views/Templates/TemplateListPage.vue`) — the same
composition running, with placeholder data and a spec panel. Copy the file, swap `placeholder.ts`
for a store. Every archetype below has one; see **Page templates** in Key References.

Every data table page follows this structure:
```
MpPageHeader (eyebrow, or backTo on a detail page, + action button)
  └── MpFilterTabs (All / Status1 / Status2)
  └── v-card flat border
        └── MpDataTableToolbar (search + filters + actions)
        └── v-data-table (with custom cell templates)
        └── MpEmptyState (when items.length === 0)
  └── MpFloatingBulkBar (when selections > 0)
```

### Form Pattern
```
v-btn @click="drawer = true"  → opens MpDrawerWrapper (or MpDialog for a short centred form)
  └── MpFormSection  title="General"
  └── MpFormGrid :cols="2"
        ├── bare Vuetify fields — no margins, no variant/density, `label` prop (renders as a static top label)
        ├── .mp-form-grid__full      → a field that spans both columns
        ├── .mp-form-grid__trailing  → a field + its delete button
        └── MpFormField              → a chip group / radio group / tile picker
  └── #footerStart slot: Back or Clear all   (optional)
  └── #footer slot: secondary then primary, right-aligned
```

**Spacing between fields is never a field's job.** The container owns it: the shell body and
`MpFormGrid` both gap on `component.field.groupGap` (16), `MpFormSection` adds `sectionGap` (24)
around a heading. An `mb-4` on a field inside a shell body lands *on top of* the shell's gap and
renders 32 — 275 of those were deleted in Phase 6.

**One label strategy, zero exceptions.** Vuetify's `label` prop names every input; the global
baseline (settings-form.scss) renders it as a **static top label** — 13px/500 `text.label` in
`--text-secondary`, `labelGap` (6) above the box, calm on focus *and* error (the 2px border and
the message carry the state). Placeholders are example values only, always visible while the
field is empty, and never repeat the label. The required mark is one pattern — a trailing ` *`
in the label text, or `required` on `MpFormField` / `MpFormSection` — and never lives inside a
placeholder. A control with no label of its own gets `MpFormField`, which renders the identical
label and wires `aria-labelledby` / `aria-describedby`; a Vuetify input is never wrapped,
because it already does both. Chrome (toolbar searches, table-cell editors, chat composers) uses
`placeholder` + `aria-label` instead — no label means no headroom, so it stays flush in a 40px
control row.

**Readonly and success are opt-in classes** (no Vuetify root class exists for either):
`class="mp-field-readonly"` beside the `readonly` prop (secondary fill, subtle hairline, value
stays primary — distinct from disabled), and `class="mp-field-success"` for validated-good
fields (2px success border + green message; pair with `append-inner-icon="circle-check"`;
error always wins). A `counter="N"` is always paired with a max-length rule — the counter only
reddens when a rule invalidates the field. Prefix/suffix affixes render muted; there is
deliberately no boxed-addon segment style.

**Field sizes are the `density` prop.** One ramp, `component.field.height`:
`density="compact"` → sm 32 · the default (`comfortable`) → md 40, equal to `control.height` so
a field and a button align · `density="default"` → lg 48. Forms use md; sm is for genuinely
dense chrome, lg for spacious marketing-style surfaces.

**Don't restate the theme defaults.** `variant="outlined"`, `density="comfortable"`,
`color="primary"` and `persistent-placeholder` are defaults on every field *and* (minus variant)
on the selection controls. `hide-details` defaults to `"auto"`, which reserves no height when
there is no message — setting it bare permanently suppresses validation, so keep it only for a
dense toolbar filter and say so in a comment. Textarea height comes from `rows` (3 normal,
5 long-form), never CSS.

### Status Chip Usage
Always use `MpStatusChip` for status columns. Pass the correct `type` prop:
- Orders table: `type="order"` for order status, `type="fulfillment"` for fulfillment, `type="payment"` for payment
- Campaigns table: `type="campaign"`
- Tickets: `type="ticket"`

### Change notes
Every change a viewer of the prototype would notice adds an entry to `src/changeNotes/notes.ts`.

---

## Design Tokens

All design values live in `src/design-tokens/tokens.json`. Run `npm run tokens:build` to regenerate outputs.

**Naming convention:** primitives are named by their **value**, roles by their **job**.
`var(--mp-space-12)` is 12px; `var(--mp-component-card-radius)` is whatever a card should be.
Reach for a role token when the system has already made the decision, a primitive otherwise.

**Key values** (regenerated from tokens.json, 2026-08-28):
- Spacing `space.*` → 2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 40, 48, 64, 80
  (4px grid from 16px up; 2px half-steps below it)
- Radius `radius.*` → 4, 8, 10, 12, 16, 20, `full` (9999px). **The four corner families are one
  deliberate concentric system** (P2-6, confirmed not a drift): 16 outer surfaces · 12 nested ·
  10 controls/inputs · 8 chips and menu items · 4 micro-marks · `full` for buttons and pills.
  Prefer the role alias (`--mp-component-card-radius`) over the primitive where one exists
- Font size `fontSize.*` → 10, 11, 12, 13, 14, 15, 16, 18, 20, 24, 28, 32, 40, 48.
  **Body is 14px.** Hero sizes live in `display.*`; named roles in `text.*`
- Roles `component.*` → `control.height` 40px · `button.radius` full ·
  `chip.radius` 8 · `input.radius` 10 · `menu.radius` 12 · `card.radius` 16 · `dialog.radius` 16
- **Menus** `component.menu.*` → `radius` 12 · `minWidth` 180 · `itemHeight` 36 · `itemPaddingBlock` 6.
  **Menus are deliberately denser than in-page rows** (36 vs `listItem.minHeight` 40 — transient
  chrome, not content; decided 2026-08-31). The global popover rule applies it to every v-menu
  overlay including select/autocomplete option lists; heights are floors, two-line rows grow.
  Don't "unify" this back to 40 — the split is the design
- **Segmented** `component.segmented.*` → `height` sm 32 / md 40 (= `control.height`) ·
  `itemHeight` sm 24 / md 32 · `padding` 4 · `radius` full. Consumed by `MpSegmentedControl` only
- **Coachmark** `component.coachmark.*` → `width` 320 (a ceiling; narrower on a phone) · `touchTarget` 44 ·
  `offset` 12 · `arrowSize` 12. Consumed by `DvDashboardTip`, the non-modal "New here?" tip under
  Da Vinci's Go to dashboard
- **Banners** `component.banner.minHeight` → 44 (between `control.height` 40 and the 48 table
  row floor). Consumed by `MpBanner`
- **Chat bubbles** `component.bubble.*` → `maxWidth` 88% · `paddingBlock` 10 · `paddingInline` 14 ·
  `radius` 12 · `tailRadius` 4 · `gap` 6. Consumed by `MpChatBubble`
- **Card insets** `component.card.*` → `padding` 20 (the standard) · `paddingCompact` 12 ·
  `paddingSpacious` 32 · `gap` 16 · `gapCompact` 8. **Use these, not a `pa-*` utility, on a
  card root.** A card needing a fourth value is a design bug, not a token gap
- **List rows** `component.listItem.*` → `minHeight` = `control.height` (40) · `paddingBlock` 8 ·
  `paddingInline` 12 · `gap` 12. A row, a button and a form field share one baseline
- **Form groups** `component.field.*` → `labelGap` 6 · `groupGap` 16 · `hintGap` 4 ·
  `sectionGap` 24 · `height.{sm,md,lg}` 32/40/48 (mapped from the `density` prop; md =
  `control.height`) · `labelHeight` 18 (the static top label's line box — a labelled field
  reserves `labelHeight + labelGap` of headroom). `groupGap` is what `MpFormGrid` gaps on;
  `sectionGap` is the air `MpFormSection` puts around a heading · `actionCollapseWidth` 260
  (a field narrower than this shows a label-row action as its mark only — container query)
- **States** `component.state.*` → `padding` 32 · `paddingProminent` 48 · `gap` 8 ·
  `minHeight` 240 · `minHeightProminent` 320 · `measure` 420 · `measureWide` 480 · `iconDisc` 80
- **Chips** `component.chip.height.{sm,md,lg}` → 20 / 24 / 32 · `paddingInline` 8
- **Tables** `component.table.*` → `rowMinHeight` 48 · `headerMinHeight` = `control.height` (40) ·
  `cellPaddingBlock` 14 · `cellPaddingInline` 16 · `cellPaddingInlineCompact` 8 ·
  `headerPaddingBlock` 8. The two heights are **floors, not caps** — a row holding a real control
  grows past them
- **Dialogs** `component.dialog.*` → `radius` 16 · `padding` 20 (all three bands) ·
  `paddingCompact` 16 (below `layout.breakpointCompact`) · `gap` 16 (body field rhythm) ·
  `headerGap` 8 · `footerGap` 8 · `width.{sm,md,lg}` 440 / 640 / 880.
  Shared by `MpDialog` **and** `MpDrawerWrapper`. The header has **no height of its own**: it is
  its lines plus `padding`, so a title sits 20 from the top, the bottom and the side
- **Drawers** `component.drawer.width.{sm,md,lg}` → 440 / 480 / 640, default md. Everything else
  about a drawer is `component.dialog.*`; only the width ramp differs. `layout.drawerWidth` is a
  legacy alias for the md stop
- **Toolbars** `component.toolbar.*` → `minHeight` 64 · `searchWidth` 300 · `searchMinWidth` 240 ·
  `titleMinWidth` 160 (the title column's floor before the controls wrap; the toolbar also stacks
  by its own width via a container query, so a docked drawer stacks it like a phone does)
- **Controls** `component.control.*` → `height` 40 · `touchTarget` 44 (the floor on a screen used by hand on the move:
  the handheld stocktake; the register has its own, `component.pos.touchTarget`)
- **Page header** `component.pageHeader.titleMinWidth` → 280 (the actions wrap under the title past it)
- **Transitional components** → `component.breadcrumb.*` (`gap` 4 · `separatorSize` 12 · `itemMaxWidth` 160) ·
  `component.tree.*` (`indent` 20 · `toggleSize` 24) · `component.grid.*` (`cellPaddingInline` 12 ·
  `columnMinWidth` 96). Consumed only by `src/components/transitional/`; they go when those components do
- **Nav** `component.nav.*` → `itemRadius` 8 · `groupGap` 16 · `activeBarInset` 6. Item height,
  padding and gap come from `component.listItem.*` — there is no second nav sizing scale
- **Widget actions** `component.widget.*` → `actionSize` 32 · `actionGap` 2 · `actionInset` 12. `listMinHeight` 160 is the least a list widget's scrolling list shows: the list takes what its row leaves it and never sets the row's height (`DashScroll.vue` on the `/current` dashboards; a chart there sits in `DashFill.vue`, which gives it the height its card has left).
  Widget *insets* come from `component.card.*`; this group is only the floating action overlay
- Colors: light theme primary `#0071A8`, secondary `#1a1814`, background `#f4f6fa` (dark theme
  under `color.dark.*`). **Every surface token has a declared foreground — see below**
- **One value per role, Vuetify included** (2026-12-21): the accent, the focus ring and `info` alias
  `primary`; the themes set `high-emphasis-opacity: 1` (light) and `border-color` = `color.*.border`
  at `border-opacity: 1` (both), so Vuetify's own text and borders are the tokens;
  `.text-medium-emphasis` draws `--text-muted` (`global.scss`). LiquidSky copies these four
  (Storybook › LiquidSky › Theme settings to copy), so do not undo one without telling them
- Shadows: sm (1px), md (4px), lg (8px) — use sparingly, prefer border
- Layout: sidebar 248px, rail 72px, section rail 260px, appbar 56px (`layout.appbarHeight`, the height the bar renders at; the app bar, the sidebar header and the content frame read the token), drawer 480px, content max 1280px,
  shopper preview 360px (`layout.previewPanelWidth`; side by side from a 840px page, `previewSplitWidth`)
- **Table column stops** `layout.tableColumns{Sm,Md,Lg}` → 480 / 720 / 900. The *table's own* width
  below which `hideBelow: 'sm' | 'md' | 'lg'` columns drop, for shells that provide
  `TABLE_FITS_CONTAINER` (Settings does: its tables are ~800px on a 1440px window, so window
  breakpoints kept columns that did not fit). `useResponsiveTableHeaders` also returns
  `isVisible(key)`: fold a dropped column's content into the first cell rather than lose it

### Colour pairing (non-negotiable)

**Naming convention: `on<Surface>`.** Material-style, matching the `onPrimary` /
`onSurfaceVariant` / `on*Container` names already in the file. Do not invent a second vocabulary
(`text-on-*`, `*-fg`, `*-ink` for new pairs).

**If an element sets a background, it sets a colour.** Never let text, an icon or a border on a
painted surface inherit its colour from an ancestor — that is exactly how dark text lands on a dark
surface when a theme flips. The pairs:

| Surface | Foreground |
|---|---|
| `--surface-*` (the whole ladder) | `--on-surface` · `--on-surface-muted` |
| `--ink-panel-bg` | `--ink-panel-fg` · `--ink-panel-muted-fg` · `--ink-panel-accent` · `--ink-panel-danger` |
| `--accent-default` / `--accent-container` | `--accent-on` / `--accent-on-container` |
| `--pos` / `--neg` / `--warn` | `--on-pos` / `--on-neg` / `--on-warn` |
| `--pos-soft` / `--neg-soft` / `--warn-soft` | `--pos-ink` / `--neg-ink` / `--warn-ink` |
| Vuetify `primary` / `success` / `error` / `warning` | `on-primary` / `on-success` / … |

`MpFloatingBulkBar` is the reference implementation; `sidebar-dark.css` is the reference for a
skin. **Never fix contrast by nudging a colour inside a component** — fix the token pair, then apply
it. If a pair cannot reach its ratio without changing brand colour, flag it rather than guessing.

**Verify with `npm run contrast:check`** (`scripts/check-contrast.mjs`). It reads the
`$contrastPairs` manifest in `tokens.json` and computes WCAG 2.1 ratios: 4.5:1 for text, 3:1 for
icons/large text/UI. Adding a surface token means adding its pair to that manifest. Levels
`decorative` and `disabled` are measured but never fail; `controlBoundary` (interactive-component
boundaries such as form-field borders) is enforced at 3:1. Chart series ramps and brand gradients are deliberately out of scope — see the Phase 5.5
changelog in `DESIGN_AUDIT.md`.

---

## NPM Scripts

| Command | What it does |
|---------|-------------|
| `npm run dev` | Start Vite dev server |
| `npm run build` | TypeScript check + Vite production build |
| `npm run storybook` | Start Storybook on :6006 |
| `npm run build-storybook` | Build Storybook to dist-storybook/ |
| `npm run storybook:smoke` | Builds `dist-storybook-smoke/` with Vue's development warnings on (a production build compiles them out), opens every story and fails on one that throws, logs an error or a Vue warning, or renders nothing; also checks the Theme toolbar, docs example heights and the LiquidSky map's story links |
| `npm run tokens:build` | Generate SCSS/CSS/TS from tokens.json |
| `npm run contrast:check` | WCAG 2.1 ratios for every declared surface/foreground token pair |
| `npm run transitional:check` | Transitional components stay apart: nothing outside `src/components/transitional/` and `src/current/` imports from it, nothing but the router imports from `src/current/`, `src/current/` has no stories, its stories are titled `Transitional/…` with the `transitional` tag, and no other story uses them (`scripts/check-transitional.mjs`; runs in the Vercel build after `canvas:check`) |
| `npm run current:check` | The replica at `/current` stays honest: links only inside `/current` (through `cur()`), no sandbox page (the Service, Chatbots, Merchandising and plan screens excepted) or future-Maropost part (copilot, tours, this app's user menu, and PLG but for a signed-up account's plan and trial), no raw `v-dialog`/`v-alert` or `mdi-`, tokens only in styles (and only tokens that exist), no email outside `example.*` (`scripts/check-current-app.mjs`; pass a folder to check one screen) |
| `npm run current:shots` | Screenshots of every rebuilt `/current` screen and the states its `shots.json` lists, from `dist/` (run `npx vite build` first) or `-- --base=<dev server>`, into `output/current-app/after/`, and the before/after sheet `output/current-app/index.html` beside the live captures in `before/` (git-ignored: they show UAT data). Fails on a console error, a Vue warning or a page with no heading (`scripts/current-shots.mjs`) |
| `npm run canvas:check` | The light page background is near-white #f9f9f9 with faint dots (the sales click-through Figma) and the dashboard's title and date row the card colour (`scripts/check-canvas-colours.mjs`; runs first in the Vercel build, so a branch that undoes them fails; `.claude/rules/canvas-colours.md` says why) |
| `npm run qa:export` | QA reference for LiquidSky: screenshots + computed-CSS spec per mapped story → `public/qa-reference/` (needs `build-storybook` first) |
| `npm run qa:compare` | Design vs LiquidSky build: side-by-side screenshots + a plain list of differences → `output/qa-compare/` (git-ignored; needs `LIQUIDSKY_STORYBOOK` in `.env.local`) |
| `npm run test:maropay` | Maropay domain + adapter tests (`node:test` over `tests/maropay/`) |
| `npm run test:business` | The demo business's generators in `src/business/` — orders, in-store sales and contacts come to the stated revenue and counts, lines add up, order sources and visits split as stated (`node:test` over `tests/business/`) |
| `npm run test:davinci` | Da Vinci routing, chart-request, history and conversation tests, what a segment, campaign or product request means, which page a request asks the way to and which tour it asks for (every menu page has a place), the pages the advisor may name, and the jobs: how a request is read, that asking changes nothing, that the button does what the card says and that Undo brings it back (`node:test` over `tests/davinci/`) |
| `node scripts/bug-hunt/davinci/<check>.mjs` | Da Vinci in the running app, with the advisor's answers replayed from recordings and quiet sound for the voice: start `serve.mjs --dist=dist --port=5296`, then `prompts` (every prompt of `tests/davinci/promptSet.ts`, `--on=drawer\|full\|voice`), `figures` (its figures against the stores and the pages), `voice` (the microphone and sound in every state), `walks` (the flows by voice, typing and keyboard) and `behaviours` (pressed twice, typed over, refreshed, offline). `record.mjs` is the only one that asks the real service, and counts its calls. With `--base=https://…` they run against a deployed site, whose own advisor answers (`live.mjs` counts those calls and stops at 75) |
| `npm run test:merchandising` | Merchandising rules in `src/merchandising/` — a rule's fields and values come from the store's products (colours and sizes from variants), a demo store's report is the store's own and adds up (rows to no more than Merchandise Cloud's part, that to less than revenue); a promo campaign's cards and what stops it saving, the filters and their counts from the products (a filter with no values is not listed, a tag prefix makes a filter), moving a filter, colour names grouped into swatches, a colour in one group only; and Collection Campaign rules: a campaign's and a rule's status from its dates, switch and rules, the messages that stop a save, a rule's dates inside its campaign, collections held by another rule, duplicate, the Overview's counts and the list's order, a span's label and the time zone's; Search preview's ranking (pins first, synonyms, rules, blacklisted products left out) and its explanation of the storefront's order; content sources, their field switches and what a query finds (`node:test` over `tests/merchandising/`) |
| `npm run test:segments` | Segment rules in `src/segments/` — what Build with AI makes of a description (the nine example prompts, counts, windows, amounts, a month, negation; nothing to test gives no rule), what a criterion needs before it is complete, summaries, the count (stricter values keep fewer, an edit moves the segment's own count), the sample segments' rules, a rule in plain words, and what the browser keeps (`node:test` over `tests/segments/`) |
| `npm run test:catalog` | Da Vinci Catalog Co-Pilot draft-generator tests (`node:test` over `tests/davinci-catalog/`) |
| `npm run test:dashboards` | The widget builder (`src/widgetBuilder/`): which charts suit, splits, filters and comparisons that add up, what the browser kept, and a built widget against the ready-made card with the same figure; and the queue a dashboard's cards take a new date range through (`src/utils/staggerQueue.ts`): the nearest card first, a slice at a time with a turn for the browser between, a card queued twice runs once, a cancelled one not at all (`node:test` over `tests/dashboards/`) |
| `npm run test:commerce` | Order fulfillment: the steps in `src/commerce/fulfillment.ts`, and fulfillments as the app keeps them (a fulfillment per store order, what the order and the shopper show, a reload, two tabs); and stock: a stocktake's rules (scan by barcode or SKU and undo, a count sheet import, what stops a post, overlapping counts, a count sent for approval: posted once, by its difference, and what needs a recount) and how inventory reads on screen; and refunds: an order's refunds come to what it gave back, every split of the Refunds report comes to its total, a refund keeps its reason and who gave it after a reload, an account's own reasons; and a web store's shoppers in Contacts: one contact for an email, counted once after a reload or an account switch, subscribed only by the news box; which products an automated collection matches, and what open orders hold back from sale (`node:test` over `tests/commerce/`) |
| `npm run test:chatbot` | Chatbot brand-colour contrast, the builder-preview responder, and the store assistant that answers shoppers on the Vitaheal (demo) storefront (`src/chatbot/storeAssistant.ts`: orders, subscriptions, a product for a wellness need, store questions; what is in a supplement and how to take it, `src/chatbot/supplementAnswers.ts`), the apparel assistant on the Northfold (demo) and Aurora Outdoor (demo) storefronts (`src/chatbot/clothingAnswers.ts`: size and fit from the size chart, fabric and care, and for outdoor wear waterproofing, warmth, layering and boot sizes), the auto-parts assistant on the Torqline (demo) storefront (`src/chatbot/partsAnswers.ts`: whether a part fits a vehicle, setting the shopper's vehicle, part numbers, a mechanic for safety work), the home assistant on the Lumos Home (demo) storefront (`src/chatbot/homeAnswers.ts`: sizes and whether a piece fits a space, materials, care, assembly, warranty, delivery), the supplements assistant on the Daybloom (demo) storefront (the wellness answers with that store's goals and subscription pages), and the candy wholesaler's assistant on the Hallonvik Candy (demo) storefront (`src/chatbot/candyAnswers.ts`: allergens, ingredients, case packs, shelf life, minimum order, business accounts; never a price to someone who cannot see prices) (`node:test` over `tests/chatbot/`) |
| `npm run test:settings` | An account's API keys, webhooks and domains in `src/settings/` — what stops one from being added, the records a domain needs, what the browser keeps (`node:test` over `tests/settings/`) |
| `npm run test:plg` | Plans in `src/plg/` — coupon maths and code validation, what buying, cancelling and a trial's end do to an account, what each Merchandising package includes read against the packaging sheet, its price, the package suggested for a store and why, a cart of packages per store, two-step sign-in, and as the app runs it: a trial's empty store, the sample products, every way of adding something against the trial's limits, sessions used up, Basic after the trial, and a next trial finding nothing of the last one (`node:test` over `tests/plg/`) |
| `npm run test:subscriptions` | Subscription rules in `src/subscriptions/` — plans (price per delivery, display rounding, charge dates, what a shopper is offered, plans with delivery options, renewal rules, minimum orders) and subscriptions (skip, pause, change plan, swap, quantity, address, cancel, renewals, failed renewals), self-service settings and order types — and the Vitaheal (demo) plans and subscribers (`node:test` over `tests/subscriptions/`) |
| `npm run test:b2b` | Business account rules in `src/b2b/` — applications (apply, approve, reject, withdraw, reopen, revoke, re-apply policy, duplicate hints), the documents sent with one, its number and companies, admin handoff, order access, payment terms, invoice settlement and B2B restore, the trade discount from price lists and trade-priced products, quick order, order again and the minimum order — with the Vitaheal (demo) trade seed, `useTradeAccounts` with the price lists a store keeps, across tabs, Apply and Restore, and the shopper's side as the app runs it: who is shown trade prices, the cart following them, bank transfer, and the Wholesale tag and PO number on an order; who sees prices and can order (`access.test.ts`) and Hallonvik's trade-only store (`hallonvikTrade.test.ts`) (`node:test` over `tests/b2b/`) |
| `npm run test:visitor` | The visitor's name in `src/visitor/` — which names are kept and which are refused (markup, digits, more than 30 characters), the first word and initials, what the browser keeps and that a hand-edited value is checked again (`node:test` over `tests/visitor/`) |
| `npm run test:store-maker` | A store Da Vinci makes, in `src/storeMaker/` — twenty ideas each reach a whole, readable brand with the AI off, what the first message says, one question at a time, each change a merchant can ask for, photo colours, the catalog read from twenty ways of saying it, no number the merchant did not write, photos on the right product, the set, the drawings, the AI's answers checked, a reload mid-reply; the store twenty ideas become (readable, every link leading somewhere, nothing left blank), how it follows a change, opens, survives a reload and is deleted, a browser with no room, the rehearsed shop end to end with no AI; an open store changed by chat (what each request means, each change undone exactly, a draft shoppers do not see, Publish, what was changed by hand kept, no reviews written); bookings, subscriptions and business accounts asked for, changed and taken out; a new trial's own store filled, limited to one, emptied again and followed in another tab — and the endpoint's four tasks (`node:test` over `tests/store-maker/`) |
| `npm run test:bookings` | Bookings in `src/bookings/` — days and times read out of a sentence and written back as the same week, the free times ahead and the places left, what stops a booking, what a booking keeps (`node:test` over `tests/bookings/`) |
| `npm run test:tour` | The guided tours in `src/tour/` — which tour a link names, each tour's steps (every step opens a route the app has, short titles and bodies), that what the steps say matches the seeds they show (the parts store's trade terms, eBay's rejected listings, Vitaheal's subscribers), moving through a tour, what the tab keeps and that a hand-edited value is checked again (`node:test` over `tests/tour/`) |
| `npm run test:partners` | The partner portal in `src/partners/` — what an app, a theme and an agency profile need before they are sent and the statuses they go through, keys, referrals and the link behind them, earnings that add up, freezing an app, suspending a partner and terms of its own (two people, what each side sees, which payouts wait, from which month terms count), Maropost's reports against App billing, sandbox accounts and handing one over, team, roles, payouts and the agreement, applying and who is in at once, the two portals' own addresses, the app store and the directory (a sentence finds agencies, who comes first, thousands of them a page at a time), Maropost's reviews, funnels and queues, the help chat's answers, what the search finds and the bell tells, the tiers (every step adds something, the marks agree with the sample partners, the commission is the partner agreement's), that every sample picture has its file, the sample partners and what the browser keeps, where a record that does not fit costs only itself (`node:test` over `tests/partners/`) |
| `npm run test:profit` | The Profit report in `src/profit/` — the lines add up, net revenue is Sales Summary's sales less what was not kept and the tax passed on, cost of goods from cost prices with an estimate where a product has none, fees, shipping, ad spend shared out by what the ads brought, net income waiting for operating costs and a tax rate, sales channels and stores adding up to the whole, a line as a share of revenue, what the browser keeps (a first visit starts from the sample costs, a clear is kept), the owner view (the month so far against the same days last month, break-even, each cost as a share of revenue adding up with what is left, categories adding up to revenue, the watch list, the alerts) — and as the app runs it over the demo orders (`node:test` over `tests/profit/`) |
| `npm run test:marketplace` | Marketplace sales channels in `src/marketplace/` — the marketplaces offered, listings and their retry, tracking, returns, cancellations and activity worked out the same way on every load, what the browser keeps — and as the app runs them: Amazon and eBay own the shop's Amazon and eBay orders, a retried eBay listing clears its sync issue, a marketplace connected here survives a reload and can be disconnected (`node:test` over `tests/marketplace/`) |
| `npm run test:storefront` | Storefront rules — the checkout builder's settings (what a kept value reads as, method order, delivery methods and their free label, three steps, the checkout's look), which products a store sells, the product form's stock and collection rules, cart lines, store price formatting, a store's checkout countries and sample shopper, store campaigns and discount codes, store search (pins, synonyms, redirects, blacklisted products) and product recommendations, what the demo store keeps in the browser, collection filters and sort, list cards, the product page, the shopper's orders, size charts, vehicle fitment and part numbers, theme variables, the theme library (every theme applied to every store and restored, stores made from a theme and deleted, theme copies, the store's own plans paused, what the dialogs say), the wishlist, a new store's setup steps and launch checklist — and the Vitaheal (demo), Northfold (demo), Torqline (demo), Lumos Home (demo), Aurora Outdoor (demo), Daybloom (demo) and Hallonvik Candy (demo) seeds checked against their reference tables (Hallonvik also: GTIN check digits, allergen consistency, its filters and two-row spec sheet) (`node:test` over `tests/storefront/`) |
| `npm run themes:thumbnails` | The theme library's pictures: serves a build, opens each demo store's storefront in Chrome and writes `public/storefront/<store>/theme.jpg` (`scripts/theme-thumbnails.mjs`; run `npm run build` first) |
| `npm run demo:video` | The sales film of the Vitaheal (demo) store: builds the app, then records the film `vitaheal-demo` (below) to `output/demo-video/vitaheal-demo.mp4`. Scenes are in `scripts/demo-video/films/vitaheal-demo.mjs`, on the sections drawing since 2026-12-11 (the home page's campaign countdown, Unwind's storytelling sections, the plan added from the bar at the foot of the window; master's later scenes, a plan with delivery options, fulfilment and the theme library with Aurora, are not in it); the live script is `docs/store-builder/vitaheal-demo-script.md` |
| `npm run demo:film -- --film=<name>` | A film of the demo, one per feature (`scripts/demo-video/record-film.mjs`): scenes in `scripts/demo-video/films/<name>.mjs` (copy `themes.mjs`), writes `output/demo-video/<name>.mp4` and `<name>.scenes.json` (git-ignored; each scene's start second and captions). Does not build: run `npm run build` first. `--fast` and `--only=2,3` for checking; `--offline` draws the web fonts with this Mac's own. A film that exports `narration` is spoken in Da Vinci's voice (`say` and `said` in a scene; `scripts/demo-video/narrate.mjs`; needs `GEMINI_API_KEY`, clips are kept in `output/demo-video/narration/`): `--silent` films it without, `--revoice=2,5` voices those lines again, `--remix` rebuilds the sound without filming. `whats-new` is the narrated film of what changed last, each part shown end to end in about seven minutes (the link, Profit, marketplaces, subscriptions, the B2B tour); `plg-merchandising` is the narrated film of Merchandising from a free trial to a paid package A film that exports `framed` (`store-from-idea`: Da Vinci makes a store, 78 s) is made by `scripts/demo-video/framed/` instead: the app in a window on bold color, word cards, camera moves and synthesized music, cut to the beat; `--steps=takes,picture,music`, `--takes=<names>` and `--stills=<beats>` work on a part of it |
| `npm run b2b:shots` | The pictures of the B2B walkthrough (`public/b2b-demo.html`), all of them in one run: opens `dist/` (run `npx vite build` first), follows the review as the guided tour replays it and the company with real saves, and writes `public/b2b-demo/<slide key>.jpg`. Fails on a slide with no picture, a page error or a word that left the product (`scripts/b2b-walkthrough-shots.mjs`) |
| `npm run tokens:watch` | Watch tokens.json and regenerate on save |
| `npm run demo:sweep` | Opens every page and every demo store's storefront, each with empty browser storage, and lists errors, Vue warnings, dead links, cut-off content and figures that change on a refresh. `-- --build` serves its own copy (no dev server needed); `-- --full` covers light and dark at 375, 768 and 1440; `-- --compare=<report.json>` lists only what is new (`scripts/demo-sweep.mjs`) |
| `node scripts/bug-hunt/<check>.mjs --base=<address>` | One question asked of every page: `dead-buttons`, `lost-edits`, `unknown-records`, `empty-forms`, `counts` (record count and search), `dates` (New York against Kolkata), `accounts`, `damaged-storage`, `typed-html`, `axe`, `contrast` (`--theme=dark`, `--control`), `speed`, `memory`. They read their pages from a sweep first run with `--out=output/bug-hunt/pages`, and write what to look at to `output/bug-hunt/found/` (`scripts/bug-hunt/lib.mjs`) |
| `npm run type-check` | Run vue-tsc type checking |
| `npm run preview` | Preview production build locally |

---

## Git Conventions

**PR checks** (`.github/workflows/pr-checks.yml`): the type check, every suite in `tests/` and the four static checks run on each pull request. Vercel's build runs neither the type check nor the tests.

**Branch naming:** `feature/`, `fix/`, `docs/`, `refactor/`
**Commit format:** `[type]: description`
**Types:** `feat`, `fix`, `docs`, `refactor`, `perf`, `test`, `chore`

Example: `[feat]: add MpDateRangePicker component with story`

---

## Key References

- `CLAUDE_CODE_PROMPT.md` — Full product spec with live app data shapes, UX pain points, anti-patterns
- `maropost-screenshots/` — 50+ screenshots of every real app section
- `docs/personas/` — Merchant personas for UX decisions
- `docs/design-system.md` — Living component + token reference
- **`/templates`** (`src/views/Templates/`) — page-archetype gallery: list, detail, form drawer,
  module landing, wizard, builder shell, surface states, loader. Each renders in the real app chrome with
  structural placeholder data and a toggleable spec panel (component tree, source file, the product
  pages that follow it, which token owns each gap). Reference only — never a product surface.
- **`docs/current-app/`** — the current live app in the design system (`/current`, leadership's ask of 15 Dec 2026): `recipe.md` (the skin-only rule, the kit, live pattern → component, the brief every screen is built from), `capture.md` (how a live screen is read into a spec, read only), `specs/<slug>.md` (one per live screen: structure and wording, no customer data) and `gaps.md` (what could not be captured, shell departures, components the design system lacks). The live screenshots stay in `output/current-app/before/`, never in git.
- **`docs/qa/`** — LiquidSky design QA without Figma, as three steps: **Compare** (`qa:compare`
  lists design-vs-build differences), **Approve** (designer tags Blocker / Must-fix / Nice-to-have),
  **Lock** (QA's Playwright baseline comes from the LiquidSky Storybook at approval, with a few
  full-page baselines so a component update cannot break a page unnoticed).
  `liquidsky-design-qa-process.md` is the process, `playwright-example.md` the two files QA needs.
  Reference parts live in `src/stories/qa/liquidskyMap.ts`, the matching LiquidSky stories and
  selectors in `liquidskyPairs.ts` (like-for-like parts only); Storybook shows the reference at
  Foundations › QA Reference. After changing a mapped component, re-run `qa:export` and commit the
  diff. Findings about the build never go in this repo — `output/qa-compare/` is ignored.
- **`docs/maropay/`** — Maropay payments prototype: `decisions.md` (locked decisions, limitations,
  production gaps) and `implementation-report.md` (review entry point, M01–M15 scenarios, results).
  Pure modules under `src/maropay/` and `src/services/maropay/` import each other by relative
  `.ts` path so Node can run the tests without the Vite `@/` alias.
- **`docs/store-builder/`** — the BKM Health build: `bkm-health-requirements.md` (requirements and gap
  report for the real MCC; never edit its statuses), `bkm-build-prompt.md` (the slice-by-slice build
  prompt) and `bkm-build-tracker.md` (prototype progress per slice and requirement). The demo store is
  sales channel `vitaheal-demo` ("Vitaheal", a fictional brand that stands in for BKM so sales can show it to any
  prospect), seeded from `src/storefront/vitahealDemo.ts`: sixteen supplements (2001-2016) in six goals, eight of them on its two plans, then the Unwind Starter Kit (2017), sold only on the 3-month supply and renewed as refills, and two refills that only renewals send, hidden from the storefront (2018 Unwind Refill, 2019 Clear Focus Refill). Its seed version is 6, so a browser that saved the store at seed 1 to 5 is seeded again on its next start. Its products, subscription plans, subscribers, campaigns, chatbot settings and chats, and its Merchandise Cloud connection and rules, are kept in this browser
  (`mp.vitaheal-demo.*` in localStorage) and put back from the store's Settings tab ("Restore original store").
  The store carries `webStore.demo`: its checkout uses plain words where another store shows a prototype note, and keeps the
  address typed at checkout on the order. Since 2026-11-25 it is a Swedish brand's US store: it sells in US dollars ("$39.99",
  and "$58.77" where an amount is charged), with US subscribers and the US checkout, and stays "Made in Sweden"; the kronor
  rules ("399 kr", "585,90 kr", the Swedish checkout) stay for any store set to SEK. Saved data from its kronor days is not
  read again (those storage slots moved to v2, for every store, since a store that took Vitaheal as its theme saved the same
  data under its own key).
  A second demo store, `northfold-demo` (Northfold, women's and men's clothing, US dollars, no subscriptions), is
  seeded from `src/storefront/northfoldDemo.ts`, keeps its data under `mp.demo-store.northfold-demo.*`, and has its
  walkthrough in `northfold-demo-script.md`. A third, `torqline-demo` (Torqline Auto Parts, everyday maintenance parts for ten
  popular US vehicles, US dollars, no subscriptions; it takes business accounts from repair shops and fleets, 25% off for the Wholesale group, and is the store the B2B tour runs on), is seeded from `src/storefront/torqlineDemo.ts`, keeps its data under
  `mp.demo-store.torqline-demo.*` (the shopper's chosen vehicle lives for the tab in sessionStorage), and has its
  walkthrough in `torqline-demo-script.md`. A fourth, `lumos-demo` (Lumos Home, furniture and home, US dollars, no
  subscriptions), is rebuilt from the live UAT theme Lumos with the look of the Lumos Figma style guide, is seeded from
  `src/storefront/lumosDemo.ts`, keeps its data under `mp.demo-store.lumos-demo.*` (the shopper's wishlist under
  `mp.storefront.wishlist.v1`), and has its walkthrough in `lumos-demo-script.md`. A fifth, `aurora-demo` (Aurora Outdoor,
  outdoor clothing and footwear for women and men, US dollars, no subscriptions), is rebuilt from the live UAT theme Aurora
  (its own header and footer, with a real serif for headings), is seeded from `src/storefront/auroraDemo.ts`, keeps its data
  under `mp.demo-store.aurora-demo.*`, and has its walkthrough in `aurora-demo-script.md`. A sixth, `daybloom-demo` (Daybloom, a US supplements store on the look of the
  Aurora theme: a mega menu by goal and format, supplement facts on every product, and one "Subscribe and save" plan with a
  delivery every 1, 2 or 3 months), is seeded from `src/storefront/daybloomDemo.ts`, keeps its data under
  `mp.demo-store.daybloom-demo.*`, and has its walkthrough in `daybloom-demo-script.md`. A seventh, `hallonvik-demo` (Hallonvik Candy, a Swedish candy maker selling
  to retailers, US dollars, no subscriptions, prices shown to approved trade buyers only), is seeded from
  `src/storefront/hallonvikDemo.ts`, keeps its data under `mp.demo-store.hallonvik-demo.*`, and has its walkthrough in
  `hallonvik-demo-script.md`. Each demo store is also a theme in the store's **Themes** page library, filed under an industry
  (`blueprint.industry`, `THEME_INDUSTRY_LABELS`: health, clothing, auto parts, home, outdoor, food and drink; Vitaheal and
  Daybloom are both under Health and wellness) that the library's tabs filter by:
  applying one makes the store a copy of that demo store (orders and subscribers stay; the store's own plans are paused),
  and "Restore original store" resets that store’s business applications, companies, B2B purchases, invoices and related fulfillment progress. Retail orders stay. Theme edits, copies and drafts are kept in the
  browser (`themes.v2`). Create sales channel can start a Store Builder store from a theme; such stores are kept in
  `mp.store-builder.created-stores.v1` and can be deleted from their Settings tab. A store made there opens on its setup steps, then has a
  "Launch your store" checklist on its overview (`src/storefront/storeLaunch.ts`). How it all works, the keys, and how to
  add another store: `demo-stores.md`; the QA checklist: `demo-stores-qa.md`.
- **`src/davinci/`** — the Da Vinci copilot's rules, in the same pure-module shape: which lane answers a
  prompt (`promptRouting`), which metric and view a chart request means and what to tell the merchant when
  it can't be drawn as asked (`widgetRequest`), clarification slots, follow-up chips, conversation history
  records and their caps (`history`), which segment a request describes and how many contacts it holds
  (`segmentRequest`), the occasion and goal a campaign request states (`campaignBrief`), which catalogue
  product a request names (`productMatch`), the places it can take someone to (`places`: every page of the
  side menu, built from `src/navigation/appMenu.ts`, and of Settings, each with what it is for and the words
  people use for it; a page added to the menu needs a note there) and which request asks the way to one or
  asks for a guided tour (`wayfinding`). Whether the account may open a page is the router's own rule,
  `src/router/access.ts`. Add a row to `tests/davinci/` for any misroute. The audit that started
  it is `docs/davinci-copilot-audit-2026-09.md`; the change log is in `DESIGN_AUDIT.md`.
- **`docs/partner-portal/decisions.md`** — the partner portal, every side: each page with whether today's portal has it, how today's
  statuses map to these, decisions, open questions and how to show it.
- **`docs/davinci-catalog/decisions.md`** — Da Vinci Catalog Co-Pilot in the Products module
  (PRD: Da Vinci Catalog Management): decisions, PRD → prototype map, demo guide with the
  `?catalog=` entitlement scenarios, analytics, limitations. Da Vinci drafts, Apply fills the form
  in memory, the form's own Save / Publish persists; credits move on Apply only.

---

# Marobase Design System — Working Rules

## What this is

Marobase is Maropost's design system, compliant with Liquid Sky. It currently has ZERO consumers. There are no backwards-compatibility constraints. Optimize for the ideal API and cleanest output, not for preserving existing code.

## Non-negotiable rules

- All spacing, sizing, radius, and color values MUST use design tokens. Never introduce a new hardcoded px/rem value. If a token is missing, add it to the token file first, then use it.
- Aesthetic bar: minimal and calm. Fewer borders, more whitespace, one accent color, consistent radius from the token scale. When in doubt between two paddings, pick the more generous one.
- Every component's stories follow the same template: Default, all variants in one grid story, all sizes in one grid story, states (hover / focus / disabled / error where relevant).
- Story hierarchy: **Foundations / Atoms / Molecules / Patterns**, plus **Transitional** and
  **Product** — see below. Nothing else may become a top-level bucket.
- Delete dead code, unused variants, and commented-out blocks rather than preserving them.
- Log every rename or breaking change in the session changelog.

## Story hierarchy

Six top-level buckets, and only these six. Two documentation-only pages sit above them: *Introduction* and *LiquidSky* (the map for developers of the LiquidSky production library); they hold no components and are not buckets. The tier a component belongs to is decided by one rule:

> **Atom** — a single control or mark: no internal regions, no `Mp*` dependency.
> **Molecule** — has internal regions (header/body/footer, trigger+panel) **or** composes another `Mp*`.
> **Pattern** — a reusable multi-component composition or app shell.
> **Transitional** — a component only the current live app needs; future Maropost does not use it.
> **Product** — a surface specific to one Maropost feature area.

**Why Product exists (Phase 5 decision, 2026-08-28).** The four design-system tiers were the
original rule, but most stories were feature surfaces — Da Vinci, Dashboards, Maropay, Marketing,
Merchandising, PLG, POS, RBAC, Sales Channels and others — that are *not* reusable patterns. Filing
them under `Patterns/` would have buried the ones that are. `Product/` keeps the design-system tiers honest and
signals "reference, not API" to anyone reading the sidebar. Logged in the Phase 5 changelog in
`DESIGN_AUDIT.md`.

**Why Transitional exists (decided with Deepak, 2026-12-14).** LiquidSky is putting the Marobase
look on the *current* live app, which has components future Maropost deliberately does not (a linked
breadcrumb trail is the first). They need a design, but filing them in the tiers would present them
as part of the future system. One question decides: **does a page of this sandbox use it today?**
Yes → its tier. No → Transitional.

- They live in `src/components/transitional/` only, with stories titled `Transitional/…`, tagged
  `transitional`, and opening with `transitionalDocs(why)` (`src/stories/storyTemplate.ts`).
- **Only `src/current/` imports from that folder** — the replica of the current live app at `/current`,
  which is the app these components were designed for. No sandbox view, no other component.
  `npm run transitional:check` fails the build otherwise, and also when anything but the router
  imports from `src/current/`.
- **No transitional props on a tier component** (no `sticky` on `MpPageHeader` for the current app's
  sake): that need is a Transitional component or story.
- Same standard as any component: tokens only, the prop vocabulary, the Variants / Sizes / States
  template. Its `liquidskyMap.ts` entry carries `transitional: { why, retireWhen }`.
- **Promote** when a sandbox page needs it: move the file to `src/components/`, retitle the story
  into its tier, drop the tag and the banner. **Retire** when the current app stops needing it:
  delete the files and the map entry.
- A hand-written pattern that sandbox pages already use is **not** Transitional when LiquidSky asks
  for it as a component: extract it into its tier (done for `MpFilterButton`, `MpSplitButton`,
  `MpExpandableList`, `MpProgressCard`, `MpChecklist`).
- A current-app need of a tier component is a **recipe story** under `Transitional/Recipes/`, not a
  prop (`StickyPageTitle.stories.ts`: a pinned `MpPageHeader`).

`Foundations/Overview`, `Introduction`, `LiquidSky`, `Transitional/Overview` and `Product/POS/Overview` are MDX pages
(`src/stories/**/*.mdx`, `src/components/pos/`, `src/components/transitional/`); everything else is CSF. The order is set once in `.storybook/preview.ts` → `storySort`.

**The Variants / Sizes / States template is for the design-system tiers** (Foundations, Atoms,
Molecules, Patterns) **and for Transitional**: `Default` bound to args, then `Variants`, `Sizes` (only if the component has a
`size` or measure prop; otherwise name the real axis: `Density`, `HeadingLevels`…) and `States`.
**Product stories are reference surfaces:** `Default` plus real scenario stories. A story that only
renders `<X v-bind="args" />` again is deleted, not kept as a template shell.

**Story helpers** (`src/stories/decorators.ts`, `storyTemplate.ts`): `overlayDocs()` on every story
that opens a dialog, drawer, menu or toast on mount (it gets its own frame on the docs page, so
overlays cannot stack and a play function only finds its own story); `isolateStorage` on a story that
seeds a store that persists to `localStorage`; `appShell` for the shell stories (stamps the app's
default `data-sidebar`, `data-shell` and `data-frame`); `grid()` / `stack()` take the component as an
object keyed by tag name: `grid({ MpAlert }, specimens)`. The preview router stubs any named route a
component links to, and carries `accountId` `2000290`. Run `npm run storybook:smoke` before pushing
story changes.

**No per-story dark clones.** The toolbar **Theme** global flips every story; a `DarkMode` twin of a
story is duplicated sidebar noise. The only exceptions are stories where the dark *palette itself* is
the subject (`Foundations/Colors`) or where dark is a different axis entirely (the `data-sidebar`
skins).

**Shared story helpers** live in `src/stories/`: `storyTemplate.ts` (the Variants/Sizes/States grid
renderer, and `bulkActions()`: a story that shows `MpFloatingBulkBar` names its actions and takes the
buttons from it, so every bar has the same button, label and icon per action), `fixtures.ts`
(realistic data), `decorators.ts` (the `measure` scale, `constrain`, `surfaceFrame`, `railFrame`,
`appShell`, `overlayDocs`, `isolateStorage`). Reach for these before writing another inline wrapper
`<div style="…">`.

## Token discipline

- Use Glob and Grep before opening files. Never read `node_modules`, `dist`, `build`, or lockfiles.
- `DESIGN_AUDIT.md` at repo root is the source of truth for findings. Read it at the start of every fix session. Check off items as done.
