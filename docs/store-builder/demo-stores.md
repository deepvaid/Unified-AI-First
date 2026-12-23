# Demo stores and the theme library

For developers working on the demo stores, the theme library, Apply, Restore, Start from a theme
and Delete store. It says where each piece lives, what the browser keeps, and how to add a store.
QA checks are in [demo-stores-qa.md](demo-stores-qa.md). The walkthroughs for sales are the seven
demo scripts listed below.

## The seven demo stores

Each demo store is a web store on account `2000290`, seeded when the app starts. Each one is also a
theme in the library, named after the store.

| Store | Channel id | Store # | Theme | Sells | Currency | Script |
|---|---|---|---|---|---|---|
| Vitaheal (demo) | `vitaheal-demo` | 12 | Vitaheal | Supplements, on subscription plans | USD (a Swedish brand's US store) | [vitaheal-demo-script.md](vitaheal-demo-script.md) |
| Northfold (demo) | `northfold-demo` | 13 | Northfold | Women's and men's clothing in sizes and colors | USD | [northfold-demo-script.md](northfold-demo-script.md) |
| Torqline Auto Parts (demo) | `torqline-demo` | 14 | Torqline | Auto parts with vehicle fitment | USD | [torqline-demo-script.md](torqline-demo-script.md) |
| Lumos Home (demo) | `lumos-demo` | 15 | Lumos | Furniture, lighting and decor, in fabrics and finishes | USD | [lumos-demo-script.md](lumos-demo-script.md) |
| Aurora Outdoor (demo) | `aurora-demo` | 16 | Aurora | Outdoor clothing and footwear for women and men, packs and accessories | USD | [aurora-demo-script.md](aurora-demo-script.md) |
| Daybloom (demo) | `daybloom-demo` | 17 | Daybloom | Supplements by goal and format, on a plan with delivery options | USD | [daybloom-demo-script.md](daybloom-demo-script.md) |
| Hallonvik Candy (demo) | `hallonvik-demo` | 18 | Hallonvik | Pick and mix tubs and cases of bagged candy, to retailers only: prices for approved trade buyers | USD | [hallonvik-demo-script.md](hallonvik-demo-script.md) |

| Store | Blueprint id | Slot | Products (home ids) | Photos | Fonts | Drawing | Chatbot profile |
|---|---|---|---|---|---|---|---|
| Vitaheal | `vitaheal` | 2 | 19 (2001-2019; 2018 and 2019 are refills hidden from the storefront) | `public/storefront/vitaheal/` | Inter | sections | `wellness` |
| Northfold | `northfold` | 3 | 20 (3001-3020) | `public/storefront/northfold/` | Instrument Serif, DM Sans | sections | `apparel` |
| Torqline | `torqline` | 4 | 21 (4001-4021) | `public/storefront/torqline/` | Barlow Condensed, Barlow | sections | `auto-parts` |
| Lumos | `lumos` | 5 | 20 (5001-5020) | `public/storefront/lumos/` | Inter | sections | `home` |
| Aurora | `aurora` | 6 | 20 (6001-6020) | `public/storefront/aurora/` | Source Serif 4, system-ui | sections | `apparel` |
| Daybloom | `daybloom` | 7 | 10 (7001-7010) | `public/storefront/daybloom/` | system-ui (Aurora's) | classic | `supplements` |
| Hallonvik | `hallonvik` | 8 | 18 (8001-8018) | `public/storefront/hallonvik/` (drawn SVG banners; products are drawn pack shots) | Space Grotesk, Figtree | sections | `confectionery` |

"Drawing" is how the storefront draws the theme. A theme whose styles say `drawing: 'sections'`
gets the richer storefront: header and footer settings, page templates, filters, quick add, the
variant picker and size guide, the vehicle selector on a store that sells parts, and the wishlist
when the header has its tool
([storefrontContext.ts](../../src/views/Storefront/storefrontContext.ts)). Daybloom is on the classic
drawing; Vitaheal moved to the sections drawing on 2026-11-25 (below).

Daybloom is the Aurora look: the classic drawing in Aurora's own colours and type. The classic
drawing draws three things for a theme that asks for them, so Atlas and Neelam, which do not,
look as before:

- **a mega menu**: a header link that carries a `menu` (`StorefrontNavLink` in
  [useStorefront.ts](../../src/stores/useStorefront.ts)) opens a panel of link columns with a picture
  tile ([StorefrontHeader.vue](../../src/views/Storefront/StorefrontHeader.vue)); in the phone menu it
  opens in place;
- **an icon row** on the home page (the `icon-row` section, drawn by the sections drawing's own
  component);
- **collapsible rows** on the product page (the `collapsible-row` block), among them a **Product
  facts table** filled from the product's `detail.specs` (a supplement's facts). The product editor
  shows a **Product facts** card on a product that has facts, or whose store's products do.

Daybloom also seeds what the subscriptions part of the feedback round added: a plan with delivery
options, and the product page's **Purchase options** block.

**Vitaheal has the same features since 2026-11-24**, in its own colours and type: a mega menu
("Shop" and "About"), a strip of four promises on the home page, facts on every product with
four rows under the description, a line under each collection's title, the subscription terms as
a policy page, and the Purchase options block. Its two plans of one fixed delivery, its prices
and its eight subscribers are as they were, and the 3-month supply is still chosen first.
Vitaheal's `seedVersion` was not raised for this (raising it writes a key in every browser on
the next start): a browser that had saved an edited Vitaheal theme kept that theme, without the
strip and the rows, until **Restore original store**, which every script starts with. Since
2026-11-25 the seed version is 3 (2 for the sixteen products, 3 for US dollars), and 4 since the
merge with the fast track (2026-12-08), so such a browser is seeded again on its next start
([Sixteen products](#sixteen-products-rubbeccas-second-review-2026-11-25),
[In US dollars](#vitaheal-in-us-dollars-akhilesh-2026-11-25),
[Labels, the starter kit and refills](#labels-the-starter-kit-and-refills-merged-2026-12-08)).

### Vitaheal on the Lumos look (feedback round, 2026-11-25)

**Why.** Rubbecca, who owns the PRD, asked on 20 November that the sales demo not lead with the
Aurora-like look, and suggested "Lumos style bare minimum". So Vitaheal moved from the classic
drawing to the sections drawing, in the Lumos theme's look, while Daybloom keeps the Aurora look on
the classic drawing.

**What changed** (all in [vitahealDemo.ts](../../src/storefront/vitahealDemo.ts)):

- **Styles:** `drawing: 'sections'`, Inter for headings and text, uppercase headings at weight
  500 and uppercase buttons, corners of 4, white cards of radius 8 with a soft shadow, a near-white
  surface and a pale navy tint, a 1328px page with 56px gutters, 64px hero and 32px section titles,
  and form fields edged at 3:1. The contrast pairs are checked in
  [vitahealDemo.test.ts](../../tests/storefront/vitahealDemo.test.ts).
- **Header and footer:** Inline, sticky and light in every template; a search field
  (`headerSearch: 'field'`, "Search supplements") that shows once the store is connected to
  Merchandise Cloud; a tagline, the newsletter as a footer column, and the legal links (privacy,
  terms, cookies) in the footer's bottom row. The Shop column gained **All products**, because the
  sections footer's column headings are not links. The mega menu ("Shop" and "About") is drawn by
  the sections header too, and opens in place in its phone drawer.
- **Home:** a hero with a **Made in Sweden** badge, a second button (**Subscribe and save**) and
  three figures that are the store's own facts (what a plan saves, free shipping, 30 days to try
  Unwind; the shipping figure said over $50 then, and "Free / Shipping on every order" since
  2026-12-08); the goals as a carousel on the tint; the range as a carousel; the two stories; the
  promises as centred cards. The home page's rich text and newsletter sections
  were dropped: the footer column carries the sign-up on every page. The hero has Lumos's words on
  the left: navy on a white wash, with **one job well** in the brand colour. White words over the
  photo's bright mist read at 1.4:1 to 2.6:1, so `hero.jpg` was re-cropped from the same Unsplash
  photo with the runner three-quarters across, past the wash.
- **Product page:** the Purchase options block first, then a **Description** row (open), then the
  four rows as before. The product detail opens on the lowest-priced choice and shows a quantity
  selector and a stock line (`preselectVariant`, `quantity`, `stockLine`), and draws no reviews.
  Since 2026-12-08 the rows and reviews are as in
  [Labels, the starter kit and refills](#labels-the-starter-kit-and-refills-merged-2026-12-08).
- **Collection page:** boxed cards four to a row, with quick add (it offers the plans), sort and a
  price filter (every product is the same brand and kind, so price is the filter that helps).
- **Theme library:** the theme is version 2.0 ("Vitaheal 2.0" in the admin), with a new card
  text. `capabilities.variantPicker` is now true: the sections product page lets the shopper pick
  a format or flavour.

**What stays:** the navy, the badge colours (violet sale, lime **Subscribe available**, black sold
out) and the wordmark; the products, plans, prices (in US dollars since later the same day: see
[In US dollars](#vitaheal-in-us-dollars-akhilesh-2026-11-25)), campaigns (the WINTER15 bar),
search rules, chatbot, pages, subscribers and every section and block id; checkout's consent and
terms, the account with subscriptions and orders, and chat.

**Seed version.** It stayed 1 for the move, so a browser that saved an edited Vitaheal theme
before it kept the classic look until **Restore original store**. The Themes page and Settings ›
Store data say so when a demo store runs an older edited copy of its own theme. Later the same day
the seed version went to 2 for the sixteen products, then to 3 for US dollars (below): such a
browser is seeded again on its next start, so it gets the new look too, and that note has nothing
left to show for Vitaheal.

**Added with it, for any store:** a theme row can be shown only on products sold on a plan
(`plansOnly` on a collapsible row); a subscription keeps the price of the format it was bought
on when the shopper changes plan (`contractUnitPrice` in `src/subscriptions/contracts.ts`); and
whether a store can be searched is one rule (`canSearch` in `src/storefront/storeSearch.ts`) that
the storefront and the admin's previews share.

### Sixteen products (Rubbecca's second review, 2026-11-25)

**Why.** Rubbecca reviewed the demo again on 25 November. She asked for more products ("a few
refill bags or general supplements"), and found that a product or collection opened scrolled to
the bottom of its page.

**The products** (in [vitahealDemo.ts](../../src/storefront/vitahealDemo.ts)). Eight more, after
Balance. Their variants number from the product, as the first eight's do (`productId * 10 + n`).

| Id | Product | Choice (Format) | Price (US dollars) | Goals |
|---|---|---|---|---|
| 2009 | Plant Protein | Can / Refill bag | 39.99 / 36.99 | Sport, Subscription |
| 2010 | Daily Greens | Can / Refill bag | 44.99 / 42.99 | Longevity, Subscription |
| 2011 | Vitamin D3 + K2 | none | 19.99 | Immunity |
| 2012 | Omega-3 | none | 32.99 | Longevity |
| 2013 | Magnesium | none | 22.99 | Sleep, Sport |
| 2014 | Creatine | Can / Refill bag | 29.99 / 27.99 | Sport, Subscription |
| 2015 | Vitamin C + Zinc | none | 17.99 | Immunity |
| 2016 | Daily Multi | none | 24.99 | Immunity |

They were added in kronor (399 / 369 kr for Plant Protein, and so on); the prices are in US dollars
since [later the same day](#vitaheal-in-us-dollars-akhilesh-2026-11-25).

- **Plans.** The plans read the Subscription collection, so both now take eight products
  (2001, 2002, 2003, 2005, 2006 and the three powders, 2009, 2010, 2014). Their cards say
  **Subscribe available**. The capsules and tablets are bought once.
- **Refill bags.** The bag is the cheaper format, so the card reads "From" its price and the page
  opens on it (`preselectVariant`). A shopper who links to the can still gets the can.
- **A sixth goal, Immunity** (collection 28, with a line under its title): last in the Shop panel's
  "Shop by goal", before Subscription in the footer's Shop column, and a fifth **Shop by goal** tile
  (`tile-immunity.jpg`). The goals now hold Subscription 8, Sport 6, Longevity 6, Sleep 3, Hydrate 1
  and Immunity 3 products.
- **Our range** shows twelve: the first eight, then Plant Protein, Daily Greens, Vitamin D3 + K2
  and Omega-3. The featured products section's **Products** slider now runs 2 to 12 for every
  store ([themeSections.ts](../../src/storefront/themeSections.ts)), and
  [FeaturedProducts.vue](../../src/views/Storefront/sections/FeaturedProducts.vue) stops at 12. Every
  other store asks for 8 or fewer, so nothing else moves.
- **Search.** A one-way synonym (`vh-syn-immune`): immune, cold, flu and winter lead to immunity.
  Magnesium's copy talks about tiredness, so "tired" now finds it without a synonym, and "sleep"
  finds it after Unwind and Nasal Strips.
- **Photos.** Two per product and the tile, in `public/storefront/vitaheal/`, each with a
  `CREDITS.md` row. `theme.jpg` stays: the store's first screen did not change.

**The chat** ([assistantProfiles.ts](../../src/chatbot/assistantProfiles.ts),
[storeAssistant.ts](../../src/chatbot/storeAssistant.ts)). The wellness profile has five more
needs:

| Need | Asked as | Suggests |
|---|---|---|
| immune support | "I keep catching colds", flu, "for the winter", zinc, vitamin D | Vitamin C + Zinc, Vitamin D3 + K2, Daily Multi |
| muscle and strength | protein, creatine, "build muscle", lifting weights | Plant Protein, Creatine |
| heart and brain | heart, omega-3, fish oil | Omega-3 |
| everyday vitamins | multivitamin, "vitamins and minerals" | Daily Multi, Vitamin D3 + K2, Vitamin C + Zinc |
| greens and fibre | greens, superfoods, vegetables, fibre | Daily Greens |

- A cold drink, a winter delivery or "What strength is Magnesium?" is no need: those words count
  only in a phrase like the ones above.
- "Protein after the gym" asks for muscle and strength only. The gym is when, not what. "I run and
  lift weights" asks for both needs.
- "Something for women" now matches Balance by its own word, "blend" (it read "month", which
  Vitamin D3 + K2's "For the dark months" also has). It still answers Balance, then Balance Refill.
- "I can't sleep" answers Unwind and Magnesium, because Magnesium is in the Sleep goal.
- **Refills.** A question about whether there is a refill (`refills.says` and `refills.asks` on
  the profile) is answered from each product's own choices (Refill, Refill bag, Bag) and from a
  product named "… Refill". "Do you sell refills?" names the eight that come in one, the newest
  first, with three cards. "Is there a refill bag for the protein?" names Plant Protein and its
  Refill bag. A product without one gets "No" and the names of those that have one, as text. A
  sold-out refill is said to be sold out. Any other refill question ("Are the refill bags
  recyclable?", "How do I refill the can?"), and returning or subscribing to a refill, goes to the
  store's pages, as before.
- A request that names no need ("What should I buy?", "What would you recommend I buy?") is
  matched without the words that ask for a suggestion and the words around them
  (`requestWordsIgnored`). So it asks what the shopper needs instead of matching product copy.
- Immune support takes a cold the shopper has or wants to avoid ("anything for a cold?", "I keep
  catching colds"), not a cold drink or cold hands, and winter, but not a delivery over the winter
  holidays. "Tired" now leads to steady energy, where Magnesium's "tiredness" puts it first.
- **Medical caution.** A shopper who names a condition or a medicine (a heart condition, blood
  thinners, warfarin, chemo, kidney problems, being immunocompromised…) gets the "I can’t give
  medical advice" answer before any need is matched. This caution is shared with Daybloom, so
  Daybloom gets it for those messages too.
- The help line now names protein and immune support.
- Daybloom's profile turns `refills` and `requestWordsIgnored` off. Apart from the wider medical
  caution, its answers and the other stores' are unchanged.

**Seed 2.** Vitaheal's `seedVersion` went to 2
([demoStores/vitaheal.ts](../../src/storefront/demoStores/vitaheal.ts)), the first blueprint to
raise it; it is 3 since the store moved to US dollars
([below](#vitaheal-in-us-dollars-akhilesh-2026-11-25)), and 4 since the merge with the fast track
([below](#labels-the-starter-kit-and-refills-merged-2026-12-08)). The others stay at 1. On the next start,
every store that runs the Vitaheal theme and recorded seed 1, or no seed, is seeded again and
records the seed it now holds (`reseedStale`). That is the home store in a browser that used it
before, a store that had Vitaheal applied, and a store made from it. So a reviewer who opened the
store before gets the sixteen products on their next visit.

| Dropped | Kept |
|---|---|
| Changes to products, plans and store campaigns. | Orders, and each fulfilment's progress (`mp.commerce.fulfillments.v1`). |
| Search rules added or changed (a `knackered` synonym). | Subscribers, new ones included. |
| Chatbot settings. | Chats. |
| Changes to the store's own theme. | Campaign announcement emails. |
| Products a merchant added to this store only. | Whether the chatbot is on. |
| | The Merchandise Cloud connection. |
| | The cart, with no "store changed" notice. |
| | Theme copies. |

Worth knowing:

- A copy of the theme that was published goes back to a Draft, and the store runs Vitaheal 2.0
  again.
- Winter wellness week forgets the email it was announced with. The email stays in Marketing.
- A store that applied the Vitaheal theme at seed 1 loses its changes the same way.
- A tab that was already open when another tab ran the reseed follows it when the saved slots go,
  but from its own code. A tab still running the build from before the new range seeds the eight
  products again, and anything it then saves (a product, a plan, the theme, a search rule) is saved
  over seed 2: every tab follows it, and a reload does not seed it again. Only **Restore original
  store** does. So close every tab of the old build before restoring.

So the first start in any browser, an empty one too, now writes one key:
`mp.vitaheal-demo.installed.v1`, `{ "blueprintId": "vitaheal", "seedVersion": 4, "appliedAt": … }`.
It names the store's own theme, so no theme counts as applied (the Themes page shows no "Copied
from"). A restore clears it and writes it again at once. A browser at seed 4 is not seeded again:
what it saved is read back.

**Fixed with it, for every store: a page opens at its top**
([src/router/scroll.ts](../../src/router/scroll.ts), the router's `scrollBehavior`). The router had
no scroll rule, so a page opened where the last one was scrolled to. Now:

- A storefront page opened from another page starts at its top: a route named `Storefront…`, on a
  new path.
- Back and Forward return to where the page was, on every page.
- A filter, a sort or a product's choice changes only the address's query, so the page keeps its
  place.
- Admin pages are unchanged: a link in the admin leaves the window where it is.

### Vitaheal in US dollars (Akhilesh, 2026-11-25)

**Why.** Akhilesh, from sales, asked for the Vitaheal demo in US dollars. Vitaheal is now a
Swedish brand's US store.

**What changed** (in [vitahealDemo.ts](../../src/storefront/vitahealDemo.ts) and
[demoStores/vitaheal.ts](../../src/storefront/demoStores/vitaheal.ts)):

- **Money.** `webStore.currency` is `USD` with no locale, so prices read "$39.99" everywhere and
  are no longer rounded to whole units; a charged amount reads "$58.77". Each kronor price kept
  its digits as a US price point (399 kr is $39.99, 279 kr is $27.99; the Electrolytes Starter
  Pack is $49.99, struck from $55.98). The plans are unchanged. Free shipping was over $50 in the
  announcement bar, the hero figure, the promise card and the policies; since 2026-12-08 shipping
  is free on every order, as the checkout never charged any, and all of them say so. The admin's
  revenue reads $184.5K, and the store's time zone is `America/New_York`.
- **Checkout and delivery.** USD has no checkout profile of its own, so the store gets the US one
  ([checkoutProfile.ts](../../src/storefront/checkoutProfile.ts)): Ava Brown, 200 Market Street,
  San Francisco, CA 94105, a State field, and the United States, Canada, Australia, New Zealand and
  the United Kingdom. The store sets `keepsAddress`, so the order keeps the typed address. Orders
  ship from where the products are stocked (no longer the Stockholm warehouse), and **Pick
  carrier** offers UPS first.
- **History and copy.** The eight seeded subscribers are Americans with US addresses (Emma Collins
  in Minneapolis…). Policies, the contact page and the chatbot's knowledge say business days, a
  2 pm ET cut-off, 9 am to 5 pm ET, delivery to the US, Canada, the UK, Australia and New Zealand,
  and "Prices are in US dollars". The theme card reads "A supplements store on subscription, in US
  dollars: …".
- **What stays.** "Made in Sweden", its badge, and the company Vitaheal AB in Stockholm. The
  Immunity line reads "Vitamins C and D and zinc, for the dark winter months."
- **Kronor stay in the code.** The SEK rules and their tests are unchanged: a store set to SEK
  still shows "399 kr" on its pages and "585,90 kr" when charged, with the Swedish checkout. No
  demo store uses them now.
- **Seed 3.** A browser that saved Vitaheal at seed 1 or 2 (in kronor) is seeded again on its next
  start, in dollars, as at seed 2 (the table above). Because the store's currency changed, more
  goes back. The blueprint says from which seed it sells in its present currency (`marketChangedAt`,
  3 for Vitaheal); for a browser recorded below it, `reseedStale` also runs `restoreHistory`, as a restore does (see
  [Restore](#restore)): the subscribers come back as seeded, chats and announcement emails are
  removed, and the Merchandise Cloud connection, the chatbot and the theme (its copies removed) are
  as seeded. It also empties the cart, so nothing is left in kronor. Orders stay as they were
  placed. **Restore original store** works as before.

### Labels, the starter kit and refills (merged 2026-12-08)

**Why.** The commerce fast track built Vitaheal's health and supplements theme and subscriptions
for BKM (2026-12-07) on the classic drawing. On 2026-12-08 it was merged with master, so they now
sit on the look above: the sections drawing, the sixteen products, the mega menu, the promises
strip and the Purchase options block, with plans with delivery options supported.

**The product page** ([StorefrontProductMain.vue](../../src/views/Storefront/product/StorefrontProductMain.vue),
data in [vitahealDemo.ts](../../src/storefront/vitahealDemo.ts) and
[productContent.ts](../../src/storefront/productContent.ts)). Each product carries a supplement's
label where it has one: a facts panel, other ingredients, how to use it, warnings and a few
questions. It has stars and claim badges under its title and three reviews under the product.
Each badge links to its section of the Quality and testing page (`/page/quality`); the footer's
Help column has that page and an FAQ page. The rows under the Purchase options block are:

1. **Description** (open);
2. the facts: a **Supplement facts** panel, or a **Product facts** table for a product without a
   panel (Nasal Strips and the eight added on 2026-11-25);
3. **Other ingredients**;
4. **How to use**;
5. **How subscriptions work**, only on a product sold on a plan (`plansOnly`);
6. **Warnings**;
7. **FAQ**;
8. **Shipping and returns**.

The store's FDA line is under the rows. The variant picker (flavour, can or bag, starter pack)
opens on the lowest-priced variant, with a was/now price for a variant on sale; every plan prices
from the chosen variant and the subscription keeps it. The Subscription collection explains
subscribing above the grid ([StorefrontSubscribeSave.vue](../../src/views/Storefront/StorefrontSubscribeSave.vue)).
A kit (a product with components) lists its parts and what it saves on its page.

**The starter kit and refills.** After the sixteen, Vitaheal has the **Unwind Starter Kit** (2017,
$99.99, a can and two refill bags), sold only on the 3-month supply
(`purchaseOption: 'subscription'`), and two refills hidden from the storefront
(`hiddenFromStorefront`), which only renewals send: **Unwind Refill** (2018) and **Clear Focus
Refill** (2019, seeded out of stock). They were 2009-2011 on the fast-track branch; master's
sixteen took those ids first. The 3-month supply renews the kit as three Unwind refill bags
($83.97 a delivery) and Clear Focus as three refill pouches, and asks for three deliveries before a
shopper can cancel; the monthly plan does not sell the kit. Its nine subscribers include Henry
Walsh on the kit after his first order, Emma Collins past her third order, Noah Patel with a
declined card and Maya Reyes with a renewal held because the refill is out of stock. Emma's and
Henry's orders are in Commerce, with ids from 700001 and numbers from #40001, clear of the
generated web orders (ids under 100000, numbers from #10000), the registers (100000 and up) and
checkouts (900001 and up, #20001 and up). The product page says what each later delivery sends and
costs, the cart, checkout, confirmation and order page repeat it, and the account page draws each
subscription as a card
([StorefrontSubscriptionCard.vue](../../src/views/Storefront/StorefrontSubscriptionCard.vue)) whose
actions follow the store's self-service settings (Commerce › Subscriptions › Settings).

**Copy.** Shipping is free on every order: the checkout charges none, and the announcement bar, the
hero's figure ("Free / Shipping on every order"), the promise card, the policies and the chatbot's
knowledge say so. Nothing promises cancelling at any time on the 3-month supply, and nothing
promises emails.

**Seed 4.** Vitaheal's `seedVersion` is 4, so a browser at seed 1, 2 or 3 is seeded again on its
next start, as at seed 2 (the table above). A browser below seed 3 also gets its history back, as
at seed 3. Orders stay as they were placed.

## What a theme is

A theme in the library is a whole store, not only a look. It is a **blueprint**: plain data that
builds everything a store holds. Applying a theme to a store makes that store a copy of the theme's
seed (not of the showcase store as it is now):

- its look: theme styles and the home, product, collection and cart templates;
- its products (with variants, fitment and size chart links, and on Vitaheal each supplement's
  facts, other ingredients, directions, warnings, questions, claim badges, rating and reviews:
  [productContent.ts](../../src/storefront/productContent.ts)), collections, menus, pages and blog
  settings, header and footer (on Vitaheal with the store's claim badges and its FDA line);
- its campaigns, search rules (synonyms, redirects, pinned results) and recommendation engines;
- its chatbot settings and the assistant profile the chatbot answers with;
- its subscription plans, size charts and checkout profile;
- its business account settings and the price lists that give a customer group its prices (Vitaheal,
  Torqline, and Hallonvik, which has settings and no price list: `StoreSnapshot.trade`);
- its currency and locale.

Do not confuse the library with the store's own themes. The **Themes installed** table on a
store's Themes page lists `StoreTheme` records
([useStoreThemes.ts](../../src/stores/useStoreThemes.ts)): the theme the store runs, published, and
any drafts or copies made from it.

## Where the code is

| File | What it holds |
|---|---|
| [demoStores/types.ts](../../src/storefront/demoStores/types.ts) | The types: `DemoStoreId`, `DemoStoreBlueprint`, `StoreSnapshot`, `StoreHistory`, `StoreBlueprintRef`, `InstallContext`, `ThemeCard`, `ThemeIndustry`, `StoreCapabilities`, `AdminFacts`, `SizeChart`. |
| [demoStores/index.ts](../../src/storefront/demoStores/index.ts) | `DEMO_STORES` (the library, in order), `THEME_INDUSTRY_LABELS` and `industriesOf` (the library's industry filter), `isDemoStoreId`, `demoStoreFor(id)`, `homeBlueprintOf(channelId)`, `isDemoChannelId`, `canApplyTheme(channel)`. |
| [demoStores/install.ts](../../src/storefront/demoStores/install.ts) | The id blocks (`contextFor`, `INSTALL_ID_FLOOR`, `MERCHANT_PRODUCT_ID_FLOOR`, `nextMerchantProductId`), `snapshotFor(channel, blueprintId, today)`, `historyFor`, the `installed` record (`installedSlot`, `readInstalled`, `writeInstalled`, `clearInstalled`), `currentBlueprintId` and `isSeedStale`. |
| [demoStores/summary.ts](../../src/storefront/demoStores/summary.ts) | The words every screen uses: `applySummary`, `restoreSummary`, `restoreParts`, `startSummary`, `themeFacts`, `currencyName`, `countWord`. |
| [demoStores/vitaheal.ts](../../src/storefront/demoStores/vitaheal.ts), [northfold.ts](../../src/storefront/demoStores/northfold.ts), [torqline.ts](../../src/storefront/demoStores/torqline.ts), [lumos.ts](../../src/storefront/demoStores/lumos.ts), [aurora.ts](../../src/storefront/demoStores/aurora.ts), [daybloom.ts](../../src/storefront/demoStores/daybloom.ts), [hallonvik.ts](../../src/storefront/demoStores/hallonvik.ts) | The seven blueprints. Their data is in [vitahealDemo.ts](../../src/storefront/vitahealDemo.ts), [northfoldDemo.ts](../../src/storefront/northfoldDemo.ts), [torqlineDemo.ts](../../src/storefront/torqlineDemo.ts), [lumosDemo.ts](../../src/storefront/lumosDemo.ts), [auroraDemo.ts](../../src/storefront/auroraDemo.ts), [daybloomDemo.ts](../../src/storefront/daybloomDemo.ts) and [hallonvikDemo.ts](../../src/storefront/hallonvikDemo.ts). |
| [createdStores.ts](../../src/storefront/createdStores.ts) | Stores made with Create sales channel: `CREATED_STORES_KEY`, `FIRST_CREATED_SLOT`, `MAX_STORE_SLOT`, `readCreatedStores`, `writeCreatedStores`, `nextStoreSlot`, `storeKeys`. |
| [demoStorage.ts](../../src/storefront/demoStorage.ts) | Storage keys: `DEMO_STORAGE_PREFIX`, `channelStoragePrefix`, `demoSlot`, `demoSlotFor`, `StorageLike`. |
| [demoKeep.ts](../../src/stores/demoKeep.ts) | How a Pinia store keeps its part in the browser: `browserStorage`, `keepInBrowser`, `keepPerChannel`. |
| [useDemoStores.ts](../../src/stores/useDemoStores.ts) | The orchestrator: `blueprintOf`, `snapshotOf`, `canApply`, `attach`, `apply`, `restore`, `isCreated`, `create`, `remove`, `applyPreview`, `restoreFacts`, `restorePreview`. |
| [StoreRestoreDialog.vue](../../src/components/saleschannels/StoreRestoreDialog.vue) | The one "Restore original store" confirm and toast, used by the Settings tab and the Themes page. |
| [theme-thumbnails.mjs](../../scripts/theme-thumbnails.mjs) | Captures each theme's thumbnail (see [Thumbnails](#thumbnails)). |

Everything under `src/storefront/` is pure TypeScript with relative `.ts` imports, so
`npm run test:storefront` runs it in Node.

## A blueprint's fields

| Field | What it is |
|---|---|
| `id` | `'vitaheal'`, `'northfold'`, `'torqline'`, `'lumos'`, `'aurora'`, `'daybloom'` or `'hallonvik'` (`DemoStoreId`). |
| `slot` | The home channel's slot (2-9). It is also the blueprint's digit in installed ids. |
| `seedVersion` | Bump it when the seed changes. A browser that saved data from an older seed then reseeds that store on the next start (`isSeedStale`, `reseedStale`). |
| `homeChannel` | The showcase store: the seeded `SalesChannel`, with `webStore.blueprint` set. |
| `admin` | What the store's own admin page says: revenue, the theme name, business facts, the audience list and email a campaign is announced with, the time zone. Never cloned. |
| `photoDir` | Where the photos are, as the browser asks for them: `/storefront/<slug>`. |
| `capabilities` | `subscriptions`, `variantPicker`, `sizeGuide`, `vehicleFitment`. For docs, tests and the theme card: features switch on from the data itself. All but Daybloom and Hallonvik (one variant per product) have `variantPicker`; Vitaheal and Daybloom have `subscriptions`. |
| `card` | How the theme shows in the library: `name`, `version`, `kind`, `description`, `thumbnail` (`<photoDir>/theme.jpg`). |
| `industry` | The industry the theme library's filter files it under (`ThemeIndustry`: `health`, `apparel`, `automotive`, `home`, `outdoor`, `food`; `THEME_INDUSTRY_LABELS` in index.ts names each). `card.kind` stays the line the card prints. |
| `packShot` | The drawing a product saved without photos gets (`garment`, `box`, `furniture`, `bag`). Absent: a can. Hallonvik's own products are drawn pack shots too: a `tub` for pick and mix, a `bag` for a case of bags. |
| `legacyHomeIds` | Vitaheal only: the variant and collection ids it had before the id blocks existed. |
| `build(ctx)` | Returns the `StoreSnapshot` for one store: theme, market, products, collections, chrome, menus, content, blog settings, campaigns, merchandising, chatbot, plans, size charts and checkout, and `trade` (business account settings and price lists) for a store that takes business accounts. |
| `history(ctx)` | What happened before the demo: subscriptions, earlier chats and business account applications. Seeded on the home channel only, never cloned. |

`snapshotFor(channel, blueprintId, today)` builds a snapshot once per store, blueprint and day and
hands every caller its own deep copy, so a caller may put it straight into reactive state.

## Which stores can take a theme

A store can take a theme when its record has `webStore.blueprint = { original, slot }`
(`canApplyTheme`). `original` is the blueprint it started from, or `null` for a store that started
blank. `slot` numbers the store in the id blocks.

| Slot | Store |
|---|---|
| 2, 3, 4, 5, 6, 7, 8 | Vitaheal, Northfold, Torqline, Lumos, Aurora, Daybloom, Hallonvik (their home channels) |
| 9 | Kept free for a demo store added later |
| 10-99 | Stores made with Create sales channel and Store Builder on (`FIRST_CREATED_SLOT` to `MAX_STORE_SLOT`, given by `nextStoreSlot`) |

Every other store has no `webStore.blueprint` and never gets one. These must never change, whatever
is applied or restored elsewhere:

| Store | Channel id | What it is |
|---|---|---|
| Neelam-Store (#9) | `neelam-store` | Mirrors the real UAT store #9. |
| Atlas Outfitters | `retest-sales-notification` | Maropay's primary store in its scenarios, and the Merchandising default. |
| Beta Sales Channel | `beta-sales-channel` | A seeded Store Builder store. |
| Max Test Store | `max-test-store` | A seeded web store without Store Builder. |
| Fashion Boutique | `shopify-fashion` | A Shopify store. |
| Home & Living Shopify | `shopify-home-sync` | A Shopify store. |
| POS Store, Mall Kiosk POS | `pos-store`, `mall-kiosk-pos` | Offline stores (POS). |

The demo stores' home channels sit last in the seeded list, and created stores are appended after
them, so earlier positions (Atlas first) keep deciding the "primary store" in Maropay. The tests
"the other stores are no demo store" in
[demoStoresApp.test.ts](../../tests/storefront/demoStoresApp.test.ts) and "no other store can take a
theme" in [themeSwap.test.ts](../../tests/storefront/themeSwap.test.ts) check that none of them can
be applied to or restored, and that nothing of theirs changes.

## Id blocks

Ids are unique by construction: one block per store and blueprint
([install.ts](../../src/storefront/demoStores/install.ts)).

| Where | Products | Variants | Collections |
|---|---|---|---|
| Vitaheal on its home channel | 2001-2019 | `productId * 10 + n` (20011...) | 23-28 |
| Northfold, Torqline, Lumos, Aurora, Daybloom, Hallonvik on their home channel | `slot * 1000 + n` (3001..., 4001..., 5001..., 6001..., 7001..., 8001...) | `productId * 100 + n` | `slot * 1000 + 900 + n` (3901..., 4901..., 5901..., 6901..., 7901..., 8901...) |
| A blueprint installed on store slot 2-9 | `storeSlot * 10000 + blueprintSlot * 1000 + n` (Torqline on Vitaheal: 42001...) | `productId * 100 + n` | product base `+ 900 + n` |
| A blueprint installed on store slot 10-99 | the same, plus 1,000,000 | `productId * 100 + n` | the same, plus 1,000,000 |
| A product a merchant creates | 100001 and up (`nextMerchantProductId`) | | |

Every installed id is at least `INSTALL_ID_FLOOR` (20000). The first store made from Torqline (slot
10) has products 1104001-1104021. String ids (sections, menus, pages, campaigns, rules, plans) take
`ctx.prefix`: the blueprint id at home, `<channelId>--<blueprintId>` elsewhere (the theme of
`test-garage` running Torqline is `theme-test-garage--torqline`).

A seeded price list takes its id from the product block (`ctx.ids.product(n)`: 2001 for Vitaheal's
Wholesale list at home). Price list ids only need to be unique among price lists, and a new one
made on the price list form gets the highest id plus one.

An id kept by history (a subscription to product 2001) points at nothing after another theme is
applied, never at another store's product. Every link inside a blueprint (theme sections, menus,
chrome, pages, chatbot, search pins) is built from the products that blueprint creates, so links
follow the ids. [demoStores.test.ts](../../tests/storefront/demoStores.test.ts) checks that every
link resolves on every install.

## What the browser keeps

### Per store, in localStorage

Each store keeps its parts under its own prefix (`channelStoragePrefix`):

- Vitaheal: `mp.vitaheal-demo.` (the prefix it always had, so older saved data stays readable).
- Every other store, created ones too: `mp.demo-store.<channelId>.` (a bare `mp.<id>.` could land
  on an app key such as `mp.maropay.`).

The key is `<prefix><name>.v<version>`. Two parts are at v2 (campaigns, conversations): they moved, with the chatbot, when Vitaheal went from kronor to US dollars (2026-11-26), so what a browser saved in kronor is not read again. The chatbot moved to v3 and themes to v2 with subscriptions for BKM (2026-12-07): Vitaheal's knowledge base and home text now say when the 3-month supply can be cancelled and that shipping is free on every order, so settings and themes saved before are not read again. Products moved to v2 then, and to v3 when Vitaheal's products took the health and supplements theme's fields (2026-12-07: supplement facts, other ingredients, directions, warnings, questions, claim badges, a rating and reviews), so products saved without them are not read again. Subscriptions moved to v2 on 2026-11-26 too, and to v3 with subscriptions for BKM (2026-12-07: a subscription keeps its renewal step, its minimum orders and why a renewal failed); plans moved to v2 the same day (renewal rules and a minimum number of orders). Products moved to v4 with it too: the new product fields (`purchaseOption`, `hiddenFromStorefront`) are optional, but Vitaheal gained the Unwind starter kit and two hidden refills, which its plans and subscribers name, and products saved at v3 (on the health and supplements theme's preview) do not have them. The slot names are shared by every store, so each move resets every store's saved data in that slot once, not only Vitaheal's: a browser that edited Northfold's products, say, sees them as seeded again, and every store's saved plans, subscriptions, themes and chatbot settings reset once on 2026-12-07. A part saves only a real change: a store nobody has touched
writes nothing and keeps following its seed.

| Key name | Kept by | What it holds | Apply | Restore |
|---|---|---|---|---|
| `installed.v1` | [install.ts](../../src/storefront/demoStores/install.ts) | The theme applied: `{ blueprintId, seedVersion, appliedAt }`. Absent: the store runs what it started with. On Vitaheal it is there from the first start and names Vitaheal itself: it records the seed the store holds (4). | Written first | Cleared first (on Vitaheal, written again at once) |
| `products.v4` | [useCommerce.ts](../../src/stores/useCommerce.ts) | The store's products, with a supplement's facts, ingredients, directions, warnings, questions, claim badges, rating and reviews where it has them, and how each is sold (on a plan only, or hidden from the storefront). | Replaced | Replaced |
| `size-charts.v1` | [useSizeCharts.ts](../../src/stores/useSizeCharts.ts) | Size charts. | Replaced | Replaced |
| `themes.v2` | [useStoreThemes.ts](../../src/stores/useStoreThemes.ts) | The store's themes (`themes`: what the builder shows, edits, copies and drafts) and each one as last published (`published`: what shoppers get, and what Discard goes back to). An edit stays private until **Publish**. `draftsPrivate` says so: a value saved without it, before 22 December 2026, is from when shoppers saw an edit as it was made, so the edits of the theme the store runs are taken as published. | Theme replaced, drafts kept | Drafts and copies removed |
| `content.v1` | [useStoreContent.ts](../../src/stores/useStoreContent.ts) | Pages, blog posts, policies and blog settings. The shop serves the active ones. | Replaced | Replaced |
| `menus.v1` | [useStoreNavigation.ts](../../src/stores/useStoreNavigation.ts) | Menus. The shop's header and phone menu follow the **Main menu**, its footer the **Footer menu**, and a mega-menu column the menu that carries its name ([storeMenus.ts](../../src/storefront/storeMenus.ts)); an inactive menu's links leave the shop. | Replaced | Replaced |
| `campaigns.v2` | [useStoreCampaigns.ts](../../src/stores/useStoreCampaigns.ts) | Store campaigns and their codes. | Replaced | Replaced |
| `merchandising.v1` | [useMerchandising.ts](../../src/stores/useMerchandising.ts) | Synonyms, redirects, pinned results, recommendation engines. | Replaced | Replaced |
| `merchandise.v1` | [useSalesChannels.ts](../../src/stores/useSalesChannels.ts) | The Merchandise Cloud connection (`connectedAt`). | Kept | Back as seeded |
| `chatbot.v3` | [useChatbot.ts](../../src/stores/useChatbot.ts) | The chatbot's settings as last published, the builder's unpublished draft, whether it is on and the store it serves. A chatbot that is no demo store's is under `mp.chatbots.v1:<accountId>`. | Settings and draft replaced; on/off and the store it serves kept | Back as seeded, on its own store |
| `conversations.v2` | [useChatbot.ts](../../src/stores/useChatbot.ts) | Chats shoppers had on the storefront. | Kept | Removed |
| `trade-companies.v1` | [useTradeAccounts.ts](../../src/stores/useTradeAccounts.ts) | Locations, users, admin appointments, activity, credit terms and invoices for this store. The sample orders' invoices are read back at what those orders come to now (`atSamplePrices`), so a changed sample price needs no `seedVersion`. |
| `plans.v2` | [useSubscriptions.ts](../../src/stores/useSubscriptions.ts) | Subscription plans, with their delivery options, their renewal rules (a product that renews as another, such as a starter kit as refills) and the orders a shopper takes before they can cancel. | The theme's come in, the store's own are paused | Back as seeded |
| `subscriptions.v3` | [useSubscriptions.ts](../../src/stores/useSubscriptions.ts) | Subscriptions shoppers hold, each with the renewal step and minimum it was bought with, deliveries skipped ahead, and why a renewal failed. Subscriptions saved before 2026-12-22 are read back with the marks they lacked (`withMarks`): which events placed an order, which Daybloom's seeded ones did not say, and that the merchant swapped the product. | Kept | Back as seeded |
| `subscription-settings.v1` | [useSubscriptions.ts](../../src/stores/useSubscriptions.ts) | What the store lets subscribers do themselves: skip, pause (and for how many deliveries), change plan or quantity, the cutoff before a charge, the cancel reasons. Starts as the defaults. | Back to the defaults | Back to the defaults |
| `price-lists.v1` | [useProductExtras.ts](../../src/stores/useProductExtras.ts) | The store's price lists (Products › Price lists): the ones the theme seeds, which name the store by id, and any made for its sales channel by name. Other channels' price lists are not kept. | Replaced | Replaced |
| `trade-settings.v1` | [useTradeAccounts.ts](../../src/stores/useTradeAccounts.ts) | Business account settings: on or off, who can see prices and order (`access`; settings saved without it read as everyone), default customer group, required fields, terms, re-apply policy, minimum order, bank transfer. | Replaced | Back as seeded |
| `trade-applications.v2` | [useTradeAccounts.ts](../../src/stores/useTradeAccounts.ts) | Business account applications sent on the storefront, with every decision made on them, the name, type and size of each document sent (never the file), and the company an approval put the buyer in. Companies are read from these, so they have no slot of their own. Applications saved as `v1` are not read again; ones saved before 22 December 2026 lose the messages a store and an applicant could then send (`savedApplication`). | Kept | Back as seeded |
| `launch.v1` | [useStoreLaunch.ts](../../src/stores/useStoreLaunch.ts) | A created store's launch steps marked done by hand: `["shipping", "taxes"]`. | Kept | Removed |
| `checkout.v1` | [useCheckoutSettings.ts](../../src/stores/useCheckoutSettings.ts) | The checkout builder's settings: what shoppers get (`published`), the merchant's unpublished `draft`, and `publishedAt`. Absent: the usual checkout. | Kept | Removed |

Not kept at all: collections ([useProductExtras.ts](../../src/stores/useProductExtras.ts)) and the
rest of the header and footer ([useStorefront.ts](../../src/stores/useStorefront.ts)). Each load
builds them from the theme the store runs, so edits to collections last for the tab only.

### Shared keys

| Key | Where | What it holds |
|---|---|---|
| `mp.vitaheal-demo.emails.v1` | [useCampaigns.ts](../../src/stores/useCampaigns.ts) | Every store's campaign announcement emails, in one slot (the key it always had). Each email names its store (`storeChannelId`), so a restore removes only that store's emails. |
| `mp.store-builder.created-stores.v1` | [createdStores.ts](../../src/storefront/createdStores.ts) | `{ stores, retired }`: the stores made with Create sales channel, as made, and the id and slot of each one deleted, which are never used again (what the app keeps by store id, such as Maropay sessions and orders, stays with the deleted store). |
| `mp.maropay.v2:<accountId>` | [useMaropay.ts](../../src/stores/useMaropay.ts) | Payments and checkout sessions. Orders placed on a storefront are rebuilt from it after a reload, so they survive Apply and Delete store, each with the sales channel and the location it was placed with (`placed`). Restore removes only the selected store’s B2B checkouts and related payments. |

### Per tab, in sessionStorage

The shopper's side lives for the browser tab, like a guest session. Each key holds one entry per
store.

| Key | What it holds | Apply and Restore |
|---|---|---|
| `mp.storefront.cart.v1` | The cart's lines. | Emptied. Every storefront page names what was taken out until the shopper dismisses it or adds something (`noticeFor`, `StorefrontStoreChanged`, kept in memory only). |
| `mp.storefront.code.v1` | The discount code applied in the cart. | Emptied with the cart. |
| `mp.storefront.cart-trade.v1` | The trade discount the cart's lines are priced at (absent: the usual prices). The cart re-prices its lines when the signed-in shopper's discount is not this one (`followTradeDiscount`). | Kept; the emptied cart has nothing to re-price. |
| `mp.storefront.shopper.v1` | The signed-in shopper's email. | Kept. |
| `mp.storefront.vehicle.v1` | The shopper's vehicle on an auto parts store. | Forgotten. |

### Other tabs, seed fixes, full storage

- **Another tab follows.** Each kept part listens for `storage` events on its own key and takes the
  new value (`keepInBrowser`). [useDemoStores.ts](../../src/stores/useDemoStores.ts) also listens to
  each store's `installed` key, so a tab reseeds the whole store when another tab applies or
  restores (a removed record is a restore, so its history goes back too), and to
  `mp.store-builder.created-stores.v1`, so a store made or deleted in another tab comes in or leaves.
- **A seed fix reaches every browser.** When a blueprint's `seedVersion` passes the one a store was
  seeded at (a store without an `installed` record counts as version 1), the store is reseeded on
  the next start and the new version is recorded. Vitaheal is at 4 since the merge with the fast
  track (2026-12-08; 3 since 2026-11-25). See
  [Sixteen products](#sixteen-products-rubbeccas-second-review-2026-11-25) for what a reseed keeps
  and drops, and [In US dollars](#vitaheal-in-us-dollars-akhilesh-2026-11-25) for what seed 3 adds
  when the currency changes; the other blueprints are at 1.
- **Storage full.** When the browser refuses a save, one warning toast says changes will be gone
  after a reload. Apply returns false if it cannot write the `installed` record.

## Apply

`useDemoStores().apply(channelId, blueprintId)`:

1. Returns false for a store that cannot take a theme.
2. Applying the theme the store started from is a restore (`restore(channelId)`).
3. Writes the store's `installed` record first, so another tab that sees a part cleared already
   reseeds it from the new theme. False if the browser refused it.
4. Asks every part to follow the blueprint the store now runs (`reseed`: each Pinia store's
   `reseedDemo`).
5. Empties the cart (and remembers what it held, so the storefront can say so) and forgets the
   shopper's vehicle.

| Replaced | Kept | Cleared |
|---|---|---|
| The published theme (the merchant's other themes stay, as drafts). Currency and locale. Products, collections, menus, pages, header and footer. Campaigns, search rules and recommendation engines. Chatbot settings and assistant profile. Size charts. Business account settings and the store's price lists. Plans: the theme's come in, plans an earlier theme brought go, and the store's own plans (seeded or made in it) stay listed, paused and no longer preselected. | Orders. Subscribers. Business account applications. Chats. The chatbot's id and whether it is on. The Merchandise Cloud connection. Theme drafts and copies. Campaign announcement emails. | The cart, with a notice naming what was taken out. The shopper's vehicle. |

An approved trade buyer stays one when a theme without business accounts is applied (Northfold on
Vitaheal, say), because applications are kept. They still have Quick order, checkout still names
their business, and their orders are tagged Wholesale. But the theme brings no price list, no
minimum order and no bank transfer, so they pay the usual prices, and Quick order and checkout say
plain prices, not trade prices. The same holds on a store that switches "Take business account
applications" off: that switch stops new applications and removes the apply links, not the access
of buyers already approved. Restore brings everything back.

"Who can see prices and order" (`TradeSettings.access`) can be set to approved trade buyers only,
for a wholesale-only store. Then anyone who is not an approved buyer signed in on that store sees
the catalogue without a price, a price filter or sort, Add to cart, express buttons or payment
marks, and is asked to sign in or apply instead; the cart and checkout show the same note. One rule
decides it, `pricesShownTo` in [settings.ts](../../src/b2b/settings.ts), read by every storefront
page through `storefront.trade.pricesShown`. Every demo store shows its prices to everyone but
Hallonvik, which sells to the trade only; a store that takes Hallonvik as its theme does the same.

`applyPreview(channelId, blueprintId)` lists what Apply does, for the confirm dialog
(`applySummary`). Applying Northfold to Vitaheal reads:

- 20 products replace the 19 in this store.
- Northfold’s look, 6 collections, 5 pages and menus replace this store’s.
- 3 campaigns, 9 search rules and 5 size charts replace this store’s.
- The chatbot answers as a clothing store.
- Business accounts are switched off, with their minimum order and bank transfer. Applications and approved buyers stay.
- This store’s price list is removed, so approved buyers pay the usual prices.
- Search works once this store connects to Merchandise Cloud.
- This store’s two subscription plans are paused, so no one new can subscribe; its nine subscribers keep their subscriptions.
- Changes you made to this store’s theme, products, pages, menus and campaigns are not kept: a restore brings back the original store, not your changes.
- Orders already placed stay. The cart is emptied.
- Restore original store puts this store back as it started.

On a store that runs no theme (made blank) the lines say what is added instead. They also say when
the store's size charts go, when plans an earlier theme brought are removed, and when search needs
Merchandise Cloud (part numbers included, on a parts theme), and when what subscribers can change
themselves goes back to the usual settings. A theme's page count is the Pages list's: policies and blog
posts are not in it. Business accounts and price lists are named whenever the store or the theme has
them. A copied campaign starts at no orders and no revenue: what it sold is its own store's.
Applying Hallonvik to a store that shows
its prices to everyone also says that only approved trade buyers who are signed in will see prices
and order and, since business applications stay with the store, whether the store has an approved buyer
yet; a theme that shows prices to everyone, applied to a trade-only store, says every shopper will
see them. Restore's dialog (`restorePreview`, `restoreSummary` and `restoreMessage`) names the theme
it goes back to, a currency that changes back, who sees prices when that changes back, plans an
applied theme brought, and a Merchandise Cloud connection that goes back. It names business accounts, the
checkout, launch steps marked done, changed saved addresses and self-service settings only where the store
has something to reset. Create sales channel's
summary of a Hallonvik copy (`startSummary`) says its prices are for approved trade buyers only.

## Stock

An order placed at a store's checkout takes its units from stock as it is placed, and shows in
Inventory's **Movements** as "Web order" with the order's number. The rules are in
[webOrderStock.ts](../../src/commerce/webOrderStock.ts); the ledger
([stockLedger.ts](../../src/stores/stockLedger.ts), `mp.commerce.inventory.v1`) moves the units and
remembers, under `webOrders`, what each order took and where.

- **Once.** Only placing the order takes units. Rebuilding it on a reload, in another tab or after a
  change of theme takes none; nor do the sample orders, or orders placed before 22 December 2026.
- **Paid or not.** An order on account or by bank transfer takes its units too: it goes straight to
  Fulfillment as picked, and can be shipped before the money is in. A declined card places no order.
- **From where.** The location the order ships from; when it has too few, the rest comes from the
  location with the most. An order for the shared catalogue ships from where its first product is kept.
- **Subscriptions.** The first order and each renewal take a whole delivery (three refill bags),
  hidden refills included, and a cart counts a 3-month supply as three units.
- **Kits.** One made with New kit takes its parts, and its count is how many the parts still make.
  The Unwind Starter Kit has a count of its own (60 boxes), so a box leaves and its parts stay.
- **Cancelling** an order that has not shipped puts back what it took ("Web order cancelled"). A
  **refund** changes no stock: the goods may not have come back.
- **Apply** and **Restore** replace the products, so the stock is as that theme seeds it. A demo that
  has sold a size out is put right by "Restore original store", or by a recount in Inventory.
- A draft order marked as paid takes nothing: neither it nor its order is kept after a reload.

## Restore

`useDemoStores().restore(channelId)` puts the store back as it started: it clears the `installed`
record, reseeds every part, then puts back what only a restore touches (`restoreHistory`):

- the Merchandise Cloud connection as seeded (Vitaheal disconnected, the other demo stores
  connected, a created store as it was made);
- the theme as seeded, with its drafts and copies removed;
- the chatbot's settings, with its storefront chats removed;
- the checkout as it was before the checkout builder, and the launch steps marked done;
- the sample account's saved addresses;
- the subscribers and the business account applications as seeded;
- the store's campaign announcement emails removed.

The cart is emptied and the vehicle forgotten. Retail orders stay, even when a shopper has
also placed a trade order. Stock is as seeded again; an order from before the
restore keeps nothing of it, so cancelling one puts no units on top ([Stock](#stock)). B2B companies, users, terms, orders and invoices return to their
starting state. The payment journal keeps other stores and the shared order counter. A
store-specific reset event also clears converted trade drafts in open tabs. Every store-specific key is gone
afterwards, apart from the shared emails key, which keeps the other stores' emails. On Vitaheal
the `installed` record is written again at once, to record seed 4.

A store that started blank goes back to blank: no theme, products, pages, plans or rules, and its
chatbot's settings back to none.

`restorePreview(channelId)` returns the dialog's lines (`restoreSummary`) and the wording of the
restore card and toast (`restoreParts`). `restoreFacts(channelId)` gives the counts behind them,
plus `original` (the theme the store started with) and `applied` (the theme it runs now, when that
is another one). The UI offers Restore in three places, all through `StoreRestoreDialog`:

- the store's **Settings** tab, **Store data** card;
- the **Current theme** card on the Themes page, while another theme is applied;
- the original theme's card in the library, while another theme is applied.

## The Themes page

Store editor › **Themes** ([StoreThemes.vue](../../src/views/SalesChannels/StoreThemes.vue)), top to
bottom:

1. **Current theme**: the theme the store runs. While another theme is applied it says when it was
   copied (`readInstalled(...).appliedAt`) and offers **Restore original store**.
2. **Theme library**: tabs that filter it by industry (**All** first, then one per industry the
   library has, with its count: `industriesOf`, `THEME_INDUSTRY_LABELS`), then one card per
   `DEMO_STORES` entry
   ([ThemeLibraryCard.vue](../../src/components/saleschannels/ThemeLibraryCard.vue)) with its
   thumbnail, name and version, kind, description and showcase store. The card that offers
   **Restore original store** stays in every tab, so a filter never hides it. A card is **Current**, or
   offers **Restore original store** (the store's original theme while another runs), or **Apply**.
   **Preview** opens the showcase store's storefront in a new tab; it is unavailable while the
   showcase store itself runs another theme. On a store that cannot take a theme, one info alert
   explains why and the cards offer Preview only.
3. **Themes installed**: Edit theme, Duplicate (a Draft "Copy of X" right after it), and Delete
   draft for drafts only.

## Start from a theme

Create sales channel ([CreateSalesChannel.vue](../../src/views/SalesChannels/CreateSalesChannel.vue))
adds a **Theme** step when the type is Web Store and **Enable Store Builder** is on: Blank
(preselected) or one card per theme. The Review step says what the store starts with
(`startSummary`), for example "A copy of Torqline: 21 products, 9 collections, 4 pages and 3
campaigns, priced in US dollars".

`useDemoStores().create(accountId, payload)` calls `createChannel` in
[useSalesChannels.ts](../../src/stores/useSalesChannels.ts), then `attach`es the new store, so every
part is seeded before its page opens. For a web store with Store Builder on:

- the id comes from the name (`Test Garage` → `test-garage`, with `-2` and so on when taken), and
  the domain is `<id>.maropost.store` unless one was typed (a host name: `domainProblem`), and Review
  shows it;
- it takes the next slot (`nextStoreSlot`) and gets `webStore.demo = true` and
  `webStore.blueprint = { original: payload.theme ?? null, slot }`;
- from a theme it comes up published, with the status Connected, priced in the theme's currency;
  blank, it needs setup and has no currency of its own (it prices in the account's Maropay
  settlement currency), and a restore puts it back to that;
- it is saved in `mp.store-builder.created-stores.v1` and added at the end of the list, so the store
  tab that **Show store** opens has it too;
- shoppers see the theme's brand (wordmark, footer, tab title), as on any store a theme is applied
  to: the copy is complete. The store's own name is what the admin shows.

A web store without Store Builder, an offline store, or a Store Builder store when no slot is left
(all of 10-99 taken) is made as before: at the top of the list, not kept in the browser, and it can
never take a theme.

### A new store's first minutes

A store made here opens on its own page in two stages
([storeLaunch.ts](../../src/storefront/storeLaunch.ts), pure):

1. **Setting up.** The page shows the store's setup steps and nothing else
   ([StoreSetupProgress.vue](../../src/components/saleschannels/StoreSetupProgress.vue)): its Commerce
   Cloud account, search (only when connected to Merchandise Cloud), the storefront (naming the
   theme), checkout, and its address. Each takes `SETUP_STEP_MS`. Where it stands is read from the
   store's `createdAt` (`setupProgress`), so nothing is stored: a reload or another tab shows the
   same step, and a store made earlier is simply ready. When the last step is done the page says
   "… is ready" and shows the overview. Nothing waits on it: the store's parts are seeded before
   the page opens, so the storefront already works.
2. **Launch your store.** The overview has the launch checklist where other stores have "Finish
   setup" ([StoreLaunchChecklist.vue](../../src/components/saleschannels/StoreLaunchChecklist.vue)):
   eight steps (`launchChecklist`). Five are read from the store (a stock location, a product, a
   published theme, a way to pay that shows on the checkout, its address). Three have nothing to read
   (name and logo, shipping, taxes): the merchant marks them done, can take that back, and [useStoreLaunch.ts](../../src/stores/useStoreLaunch.ts)
   keeps that under the store's `launch.v1` key. Restore and Delete store forget it.

The seeded demo stores are not "made here": they never show the setup steps, and keep "Finish setup".
The account's own **Get started** guide ([GetStarted.vue](../../src/views/GetStarted.vue),
`useOnboarding.ts`) is a different thing: it is per account, and was left as it is.

## Delete store

Only a store made with Create sales channel can be deleted (`isCreated`). The store's Settings tab
offers **Delete store** next to Restore. `useDemoStores().remove(channelId)`:

1. empties every part, as if the store had started blank (`empty`: the record's `original` becomes
   `null`, then a reseed and `restoreHistory`), and empties its cart and vehicle;
2. removes every key under `mp.demo-store.<channelId>.` (`storeKeys`);
3. takes the store out of the list and moves it to the record's `retired` list
   (`deleteCreatedStore`): its id and slot are never given to another store in this browser, so a
   new store with the same name gets `<name>-2`.

Orders placed on it stay in Commerce. Another tab empties the store and drops it when it sees the
created-stores key change.

## Thumbnails

The library cards show `public/storefront/<slug>/theme.jpg`: the first screen of each showcase
store's home page at 1280 x 800 (16:10), JPEG quality 80. To capture them again after a theme
change:

```sh
npm run build
npm run themes:thumbnails                  # every demo store, from dist/
npm run themes:thumbnails -- --only=torqline
npm run themes:thumbnails -- --dist=<dir>  # another build
```

The script serves the build on a free port, opens each storefront in a fresh Chrome context (so
it shows the seeded store), waits for the photos and fonts, hides the chat launcher and any toast,
and saves the picture. Open every JPG afterwards and check: photos fully loaded, the right fonts,
no chat panel, drawer or toast, the header and hero in view. Each store's `CREDITS.md` says that
`theme.jpg` is a screenshot, not a photo. Tests in
[demoStores.test.ts](../../tests/storefront/demoStores.test.ts) check that every card names its
thumbnail and that the file exists.

## Tests

`npm run test:storefront` runs these with the rest of the storefront rules:

| File | What it checks |
|---|---|
| [demoStores.test.ts](../../tests/storefront/demoStores.test.ts) | Every blueprint: ids, SKUs, options and swatches, links on every install, photos and credits, the thumbnail, fonts, no real brand names, no subscription data on a store without subscriptions. |
| [demoStoresInstall.test.ts](../../tests/storefront/demoStoresInstall.test.ts) | The registry, slots, `canApplyTheme`, the id blocks and the `installed` record. |
| [demoStoresVitaheal.test.ts](../../tests/storefront/demoStoresVitaheal.test.ts) | Vitaheal's home build deep-equals its seed from before the registry (recaptured on 2026-11-24, then three times on 2026-11-25: the look, the sixteen products, then US dollars). |
| [vitahealDemo.test.ts](../../tests/storefront/vitahealDemo.test.ts), [vitahealRange.test.ts](../../tests/storefront/vitahealRange.test.ts), [vitahealReseed.test.ts](../../tests/storefront/vitahealReseed.test.ts) | Vitaheal's reference tables and look; the eight products added on 2026-11-25, the Immunity goal and Our range; seed 2: who is seeded again, and what that keeps and drops. |
| [scroll.test.ts](../../tests/storefront/scroll.test.ts) | Where a page scrolls after a navigation: storefront pages at their top, Back to the saved place, admin pages as before. |
| [demoStoresApp.test.ts](../../tests/storefront/demoStoresApp.test.ts) | The Pinia stores together: seeding, browser keys, Restore, the stores that must not change. |
| [themeSwap.test.ts](../../tests/storefront/themeSwap.test.ts) | Apply, Restore, created stores, Delete store, theme copies, plans and the cart, across tabs and reloads. |
| [themeSummary.test.ts](../../tests/storefront/themeSummary.test.ts) | The words of the Apply and Restore dialogs and the Review step. |
| [createdStores.test.ts](../../tests/storefront/createdStores.test.ts) | The created-stores key, slots and `storeKeys`. |
| [storeDrafts.test.ts](../../tests/storefront/storeDrafts.test.ts) | What shoppers get and when: theme drafts private until Publish on every store, themes saved before that, pages and menus kept and shown by the shop, an order's sales channel and location, and what Apply and Restore say. |
| [storeLaunch.test.ts](../../tests/storefront/storeLaunch.test.ts), [storeLaunchApp.test.ts](../../tests/storefront/storeLaunchApp.test.ts) | A new store's setup steps and launch checklist; marked steps kept, and forgotten on restore and delete. |
| [northfoldDemo.test.ts](../../tests/storefront/northfoldDemo.test.ts), [torqlineDemo.test.ts](../../tests/storefront/torqlineDemo.test.ts), [lumosDemo.test.ts](../../tests/storefront/lumosDemo.test.ts), [auroraDemo.test.ts](../../tests/storefront/auroraDemo.test.ts), [daybloomDemo.test.ts](../../tests/storefront/daybloomDemo.test.ts), [hallonvikDemo.test.ts](../../tests/storefront/hallonvikDemo.test.ts) | Each store's reference tables: prices, sold-out sizes, size charts, fitment; Daybloom's plan with delivery options, supplement facts and mega menu; for Hallonvik its GTINs and their check digits, case packs, and the same allergen facts in every row, description and chat. |

Business accounts have their own suite, `npm run test:b2b`:
[tradeAccountsApp.test.ts](../../tests/b2b/tradeAccountsApp.test.ts) checks the three keys above
across tabs, Apply and Restore, [vitahealTrade.test.ts](../../tests/b2b/vitahealTrade.test.ts)
and [hallonvikTrade.test.ts](../../tests/b2b/hallonvikTrade.test.ts) check Vitaheal's and
Hallonvik's trade seeds at home and in a copy, [access.test.ts](../../tests/b2b/access.test.ts) who
sees prices, and
[tradeStorefrontApp.test.ts](../../tests/b2b/tradeStorefrontApp.test.ts) checks the shopper's side:
who is shown trade prices, the cart following them, and the Wholesale tag and PO number on an
order, in the tab that placed it and after a reload.

## Add another store in six steps

1. **Write its data and blueprint.** Copy [northfoldDemo.ts](../../src/storefront/northfoldDemo.ts)
   and [demoStores/northfold.ts](../../src/storefront/demoStores/northfold.ts). Build every id from
   `ctx.ids`, every string id from `ctx.prefix` and every link from the products the blueprint
   creates, so it installs cleanly on any store. Give it the next free slot (9; blueprint slots
   run 2-9, 5 is the stand-in store the tests install into, and created stores start at 10, so
   they never clash) and a `seedVersion` of 1. A store with subscribers numbers them clear of the
   others (Vitaheal S-1001..., Daybloom S-1101...): subscriptions of every store share one list.
2. **Add photos and credits.** Put them in `public/storefront/<slug>/` with a `CREDITS.md` that
   names every file (File | Used for | Photographer | Source). Free licenses only, no real brand
   names or logos in shot.
3. **Register it.** Add its id to `DemoStoreId` in [types.ts](../../src/storefront/demoStores/types.ts)
   and append the blueprint to `DEMO_STORES` in [index.ts](../../src/storefront/demoStores/index.ts)
   (append, never insert: the order is the library's). If its chatbot needs other answers, add a
   profile to `AssistantProfileId`, [assistantProfiles.ts](../../src/chatbot/assistantProfiles.ts)
   and `ASSISTANT_KINDS` in [summary.ts](../../src/storefront/demoStores/summary.ts). For "Announce
   by email", add its customer list in [useCdpEntities.ts](../../src/stores/useCdpEntities.ts) and its
   email in [useContent.ts](../../src/stores/useContent.ts), and name both in `admin`. Its chatbot's
   listing goes in `SEEDED_LISTING` in [useChatbot.ts](../../src/stores/useChatbot.ts).
4. **Load its fonts.** Add each to `themeFonts` in
   [themeSections.ts](../../src/storefront/themeSections.ts) and to the Google Fonts import in
   [global.scss](../../src/styles/global.scss).
5. **Test it and capture its thumbnail.** The shared suites pick the new blueprint up from
   `DEMO_STORES`. Add a `<slug>Demo.test.ts` for its own reference tables. Some tests name the
   stores one by one, so update them too: take the new store's slot out of the store slots in
   "ids never repeat" in [demoStoresInstall.test.ts](../../tests/storefront/demoStoresInstall.test.ts),
   add a new chatbot profile's id to the list in
   [assistantProfiles.test.ts](../../tests/chatbot/assistantProfiles.test.ts), add the home channel
   to `STORES` in [themeSwap.test.ts](../../tests/storefront/themeSwap.test.ts), and its industry to
   the list in [demoStores.test.ts](../../tests/storefront/demoStores.test.ts). A store with business
   accounts also changes the counts in [tradeAccountsApp.test.ts](../../tests/b2b/tradeAccountsApp.test.ts).
   Add the store to `STORES` in [theme-thumbnails.mjs](../../scripts/theme-thumbnails.mjs), then `npm run build` and
   `npm run themes:thumbnails -- --only=<slug>`, and look at the picture.
6. **Write its script.** Add `docs/store-builder/<slug>-demo-script.md` in the Steps-table format of
   the others, with a theme-swap step, then add the store to the tables in this guide, a
   section to [demo-stores-qa.md](demo-stores-qa.md) and a changelog entry to `DESIGN_AUDIT.md`.

## Lumos: what it added to the sections drawing

Lumos is the first store rebuilt from a live UAT theme (Lumos v1.1.9, UAT account 1400, store #34) with the look of a
Figma style guide (Lumos-Design-Style-Guide). The look follows Figma; the sections, their order and settings follow UAT.
Everything it added is optional and only the sections drawing reads it, so the stores before it draw as they did:

- **Theme styles** ([themeSections.ts](../../src/storefront/themeSections.ts) `ThemeStyles`): `headingWeight`,
  `cardColor`, `cardRadius`, `cardShadow`, `buttonBorderColor`, `buttonHoverColor`, `buttonCase`, `tintColor`,
  `measure`, `gutter`, `heroTitleSize`, `sectionTitleSize`, each emitted as an `--sf-*` variable only when set. The
  builder's Styles panel does not edit them yet; a theme seeds them.
- **Sections:** the image banner's `badge`, `accentWords`, `contentPosition` and `stat` blocks; the collection grid's
  `Carousel` layout (looping, dots), `Label over photo` tiles, `Tint` background and per-tile `accent`; a new
  `logo-strip` kind with `logo` blocks; `eyebrow` and `accentWords` on featured products (with arrows on its carousel);
  `eyebrow`, `subtitle`, `alignment` and `Card` tiles on the icon row; specifications and warranty rows for any store
  whose products carry them.
- **Chrome** ([useStorefront.ts](../../src/stores/useStorefront.ts) `StorefrontChrome`): `headerSearch: 'field'`,
  `tagline`, `newsletterColumn`, `bottomLinks`.
- **Cards:** the `Boxed` card style ([listing.ts](../../src/storefront/listing.ts)), the Figma product card with a badge,
  a wishlist heart and a full-width Add to cart.
- **Wishlist:** rules in [wishlist.ts](../../src/storefront/wishlist.ts), the shopper's list in
  [useStorefrontWishlist.ts](../../src/stores/useStorefrontWishlist.ts) (`mp.storefront.wishlist.v1`, per store; cleared
  by Apply, Restore and Delete like the cart), the page `/wishlist`. Only a sections-drawing store whose header lists the
  `wishlist` tool has it.
- **Chat:** the `home` profile ([homeAnswers.ts](../../src/chatbot/homeAnswers.ts)) reads the product's specification
  rows Width, Depth, Height, Seat height, Weight, Materials, Care and Assembly, and its warranty.
- **Admin:** the product editor's Specifications card shows for any product with specifications (suggested labels as
  chips), and a store without photos draws a sofa (`packShot` shape `furniture`).

## Aurora: what it added

Aurora is rebuilt from the live UAT theme Aurora v1.8.9 (UAT account 1400, store #34). Decided with the user: its own
header and footer on every page (UAT draws a second, generic set on most pages), a real web serif for headings (Source
Serif 4; UAT's serif is the browser's Times, shown only because its font setting breaks), outdoor clothing and footwear
with sizes, colours and size charts, and UAT's two home sections plus a few more. What it added, all optional and read only
by the sections drawing:

- **Header** `menuStyle: 'Stacked'` with `social`: social icons left, wordmark centred, a pill search
  (`chrome.headerSearch: 'pill'`) and filled account, wishlist and cart icons right, the menu centred on a second row.
- **Footer** `layout: 'Menus and newsletter'`: menu columns with small uppercase heads, the "Stay in touch" newsletter with
  a consent checkbox, and a copyright bar; the columns fold into accordions on a phone.
- **Image banner** `contentPosition: 'Middle left'`: white words on a dark shade over a full-bleed photo.
- **Card** `Framed` ([listing.ts](../../src/storefront/listing.ts)): Aurora's product card scheme, a thick light border,
  large corners and an inset photo, with a full-width Add to cart.
- **Size charts:** a column whose name says it is a size (a sock chart's "Women's shoe size") is never converted between
  inches and centimeters, in the size guide, the chat or the admin's Unit switch; a chart with no measurement column hides
  the size guide's in/cm switch, and the admin drawer disables its Unit ("This chart has sizes only")
  ([sizeCharts.ts](../../src/storefront/sizeCharts.ts) `isMeasurementColumn`, `hasMeasurements`; the admin's
  [sizeChartForm.ts](../../src/storefront/sizeChartForm.ts) `convertRows`, `hasValuesToConvert`). A foot length converts to
  the nearest half centimeter (half a shoe size is about 0.4 cm); other lengths to the whole one, as before. A dash (—) in a
  cell marks a size a column doesn't have (the women's Boots column has no 11 or 12): the admin accepts and saves it, and a
  piece's size guide leaves out a size that is blank in every column it shows ([audience.ts](../../src/storefront/audience.ts)
  `chartForAudience`).
- **Chat:** the apparel profile answers outdoor wear too: waterproofing, warmth for a temperature, layering, and boot, sock
  and hat sizes, from the product's own rows and charts.


## Hallonvik: what it added

Hallonvik is a made-up Swedish candy maker selling to retailers in the US and Canada from a US office,
in US dollars. Its structure follows how a candy wholesaler's trade catalogue is organised (pick and
mix tubs and bagged candy, filtered by candy type, flavor and dietary need, spec sheets, no consumer
ordering, an export team for every other country), never a real company's names, pictures or text.
The working name Sockerlund was dropped before use: Sockerbit is a Swedish candy brand sold in the
US, and the two names are too close.

- **Trade only:** its trade settings say `access: 'approved'`, so the catalogue and spec sheets are
  public and prices, Add to cart and checkout are for its approved trade buyers alone. The catalogue
  prices are the trade prices, so `trade.priceLists` is empty, no discount applies and no card or page
  says "Trade price". Minimum order $500, bank transfer, a phone number and tax ID asked for, and
  a turned-down business can apply again right away. Five applications: a grocery chain's central
  warehouse, a convenience store group and a cinema chain waiting, a pick and mix
  shop approved (`clara.holm@example.com`) and an importer sent to the export team.
- **Products:** 18, each one pack with one variant: nine pick and mix tubs (2 to 3 kg, sold loose by
  weight) and nine cases of bags (16 to 24 bags of 80 to 120 g). Each has `detail.specs` rows for
  article number, GTIN, case pack, net weight, flavor, dietary, allergens, may contain, ingredients
  (a major allergen in capitals), nutrition per 100 g, shelf life, storage, cases per pallet and where
  it is made; its description ends with the same allergen sentence. The GTIN-13s are in the GS1
  restricted-circulation range (prefix 27), so none can be a real product's barcode. The product page
  shows them in two open rows under the description: **Allergens and ingredients** (allergens, may
  contain, ingredients, dietary) and **Specifications** (the rest).
- **Filters:** `facets: 'category,flavor,dietary,price'`. Candy type is `detail.tag`, so the Category
  filter offers Gummies, Licorice, Foam, Sour, Chocolate and Sugar-free; Flavor and Dietary read the
  Flavor and Dietary spec rows. The price filter and the sorts by price go while prices are hidden and
  come back for an approved buyer. Pick and mix and Bags are collections, in the menu and footer, and
  so are Vegan, Gelatin-free and Palm-oil-free, which hold exactly what the Dietary filter finds.
- **Sections drawing:** two additions, both driven by data, so the other stores look as before.
  [facets.ts](../../src/storefront/facets.ts) has two more filter groups, `flavor` (a product's Flavor
  or Flavour spec row, its values A to Z) and `dietary` (its Dietary spec row, a list such as "Vegan,
  gelatin-free and palm-oil-free", one value each); a product without those rows is in neither. A
  `collapsible-row` with source `specs` can take a `labels` setting, set in the theme only
  ("Allergens, May contain, Ingredients, Dietary"): that row shows those spec rows in that order, and
  a specifications row without `labels` shows the rest (`productRows` in
  [productPage.ts](../../src/storefront/productPage.ts)).
- **Ids and keys:** channel `hallonvik-demo`, store #18 (domain `2000290-18.uat.maropost.store`),
  blueprint `hallonvik` in slot 8 (it was slot 7, store #17, list 907 and content 9006 on the fast-track
  branch; Daybloom took those on master). On its home channel the products are 8001-8018 (variants
  `productId * 100 + 1`), the collections 8901-8911 and the business applications `ta-8001` to
  `ta-8005`; its CDP list is 908 and its campaign email content 9007. The browser keeps its parts under `mp.demo-store.hallonvik-demo.` (the table above), its trade
  settings and applications included.
- **Pictures:** the products are drawn pack shots, made from their names in the store's colours: a
  new `tub` shape in [packShot.ts](../../src/storefront/packShot.ts) for pick and mix, the `bag` for a
  case of bags. The home banner and three collection tiles are flat SVG drawings made for this
  prototype (`public/storefront/hallonvik/`). `theme.jpg` was captured with
  `npm run themes:thumbnails -- --only=hallonvik`.
- **Chat:** the `confectionery` profile ([candyAnswers.ts](../../src/chatbot/candyAnswers.ts)) reads a
  product's rows for its allergens, ingredients, dietary facts, nutrition, case pack, shelf life and
  article number, and the store's trade settings (handed in as `AssistantContext.trade`) for the
  minimum order and how to open a business account. Every allergen answer ends with "Always check the
  label on the case". A visitor who cannot see prices is told that prices are for approved trade
  buyers, never a price.
