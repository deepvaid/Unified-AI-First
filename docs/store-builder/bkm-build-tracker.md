# BKM build tracker

<!-- STATE FILE for docs/store-builder/bkm-build-prompt.md. The only memory between slice sessions. -->
<!-- Update it at the start (slice → in progress) and at the end of every slice. Keep the table formats intact. -->
<!-- Slice status: pending | in progress | done. Requirement status: not started | partial | done | out of scope. -->
<!-- Statuses here describe THIS PROTOTYPE. The requirements report describes the real MCC and is never edited. -->

Requirement IDs and titles come from [bkm-health-requirements.md](bkm-health-requirements.md).
The slices and their rules are in [bkm-build-prompt.md](bkm-build-prompt.md).

## Slices

| Slice | Name | Status | Branch | Commit | Date | Notes |
|---|---|---|---|---|---|---|
| S0 | Tracker and demo store seed | done | `feature/bkm-s0-demo-seed` | `9257609f` | 2026-11-16 | See "S0 notes" below |
| S1 | Section engine and named templates | pending | | | | |
| S2 | Global chrome | pending | | | | |
| S3 | Content sections | pending | | | | |
| S4 | Product content fields and bindings | pending | | | | |
| S5 | Product buy box and product card | pending | | | | The variant picker is built for Northfold (demo); see "S5 notes" below |
| S6 | Product storytelling sections | pending | | | | |
| S7 | Subscriptions I: plans, purchase options, checkout | pending | | | | |
| S8 | Subscriptions II: contracts, renewals, portal, messages | pending | | | | |
| S9 | Markets, VAT, payments, checkout | pending | | | | |
| S10 | Shipping, delivery estimate, cart drawer | pending | | | | |
| S11 | Reviews | pending | | | | |
| S12 | Consent, pixels, app embeds, custom code | pending | | | | |
| S13 | Search, blog, pages, landing pages, contact, SEO | pending | | | | |
| S14 | Retention and service | pending | | | | |
| S15 | Import from Shopify | pending | | | | |
| S16 | Assemble the BKM demo and walkthrough | pending | | | | |

### S0 notes

**Plan (as built).**

1. One typed seed module, `src/storefront/vitahealDemo.ts`, holds everything for the `vitaheal-demo` channel; each Pinia store spreads its part into its own seed. No new store.
2. Pure rules under `src/storefront/` with tests (`npm run test:storefront`): which products a store sells (`catalog.ts`), how a store formats a price (`price.ts`), the generated pack shots (`packShot.ts`). The test also checks the seed against the reference tables in the prompt and that every seeded link leads somewhere.
3. Products can be assigned to stores (`Product.channelIds`). A store with assigned products sells only those; the others keep the shared catalogue exactly as before.
4. A web store can have its own currency and locale (`webStore.currency`, `webStore.locale`). Vitaheal (demo) is SEK / `sv-SE`, so prices read "399 kr".
5. `ThemeStyles` gains the three badge colours; Figtree and Inconsolata join the theme fonts and load through the existing Google Fonts import.
6. The storefront card and product page show a product's picture, subtitle and a "From" price when it has them. Products without them look as they did.
7. The "Vitaheal" theme is seeded from the section kinds that exist today.

**Where the prompt and the code disagreed** (the code won, as the prompt says):

- ~~**No store persists anything.** Every store re-seeds on page load, so there was no storage key to bump. Only the storefront cart (`sessionStorage`, already per store) and Maropay state persist.~~ No longer true since the demo pass, part 2: a demo store's products, plans, subscribers, campaigns, chatbot and merchandising are kept in this browser (`mp.vitaheal-demo.*`; another demo store uses `mp.demo-store.<channelId>.*`), and Restore original store puts the seed back.
- **Section 6 lists no menu items.** The header and footer links were read from the live site's structure on 2026-11-16 and mapped onto the collections in section 6. The live "Shop by Category" dropdown has seven links (Sleep & Recovery, Performance, Woman, Repair, Longevity, Accessories, Hydrate); the seed uses the prompt's five collections. Worth reconciling before S2.
- **The storefront header and footer do not read the Navigation menus.** They come from `CHROME_BY_CHANNEL` in `useStorefront.ts`. The seeded menus (store editor › Navigation) mirror that chrome; S2 should make the storefront read the menus and delete the duplicate.
- **There is no blog container or storefront blog route.** A "blog with three articles" is three `kind: 'blog'` entries plus the blog SEO settings. They show in the store editor; the storefront gets them in S13.
- **There is no admin Policies page.** Policies are served at `/policies/:handle` and linked from the footer, but a merchant cannot edit them yet.
- **The build prompt is not on `master`.** It lives on `docs/bkm-build-prompt`; this slice branched from there.

**Done ahead of its slice** (small, and needed for a believable store now):

- Product card subtitle and "From" price (S5 owns the rest of the card: hover image, rating, badges).
- One currency and price format per store (S9 owns markets, per-market prices and the checkout).
- Links written inside a page or policy body stay inside the storefront.

**Left for later slices, on purpose:**

- ~~The pay button, payment sheets and receipt still format money the Maropay way ("Pay SEK 399.00"); checkout countries do not include Sweden.~~ Fixed in the demo pass, part 4: the checkout follows the store's currency. Markets and VAT are still S9.
- ~~The product editor's variant grid shows "$" prices; the Products list shows the store's currency. S9.~~ The variant grid shows the store's currency ("419 kr") since store themes, part 2.
- The sale and custom badge colours are theme settings but nothing draws those badges yet (S5). The sold-out tag uses its setting.
- ~~The storefront still shows a search box (the reference site has none) and a single product image without a gallery (S2, S5).~~ The search box shows only once Merchandise Cloud is connected, and the product page has a gallery (demo pass, part 1).

**Demo pass (2026-11-17, asked for by the human; branch `feature/vitaheal-demo-pass`).** Not a
slice: the human asked for four things so sales people can show the store now, delivered in parts
with a review after each. Each part pulls small pieces forward from later slices; what is listed
here already exists when those slices start.

- **Part 1, the look with photos (done).** The human chose free stock photos over drawn or
  AI-made pictures.
  - 23 Unsplash photos in `public/storefront/vitaheal/` (2 MB), credited in its `CREDITS.md`;
    `VITAHEAL_PHOTOS` and each product's two pictures name them, and a test checks every file exists.
  - From S2: the announcement bar sits above the header on every page of a store that asks for it
    (`announcementAboveHeader` on the store's chrome); the logo is centred and the cart at the end
    for a store with no social links; a product card shows its second photo on hover and focus.
  - From S3: `image-banner` and `hero` draw a photo from an `image` setting, and `image-banner`
    has a subheadline; the `collection` block draws a photo; new section kind `image-with-text`
    (storefront, plus a placeholder in the builder canvas). There is no image picker in the
    builder yet: the `image` setting is seeded. S3 adds the picker, and S1 still has to move these
    into the section registry.
  - From S5: the product page has a gallery with thumbnails (no zoom yet).
  - Cart and checkout summary lines show the product photo.
  - Other stores: Neelam-Store's home and "All" collection measured identical before and after
    (position, size, colour and font size of every element).
- **Part 2, add a product and keep changes with a restore (done).**
  - **Kept in the browser.** The demo store's products are saved in this browser's `localStorage`
    (key `mp.vitaheal-demo.products.v1`, `src/storefront/demoStorage.ts`), so an added or edited
    product is still there after a reload and in the storefront tab that "View store" opens. Other
    open tabs follow a change at once. Only a real change is saved: a store nobody has touched
    keeps following the seed. If the browser runs out of room, a warning says changes will not be
    kept. No other store's data is kept.
  - **Restore.** The store's Settings tab has a "Store data" card with "Restore original store":
    it removes added products, undoes edits and empties the cart. Orders already placed stay.
    Part 3 adds the subscription plans to what is kept and restored.
  - **A product goes to a store.** On the product forms, Sales channels also offers each store
    that has products of its own (today: Vitaheal). Picking one assigns the product to it
    (`channelIds`), shows prices in the store's currency ("kr"), and offers that store's
    collections. "Add product" on the store's overview opens the form with the store picked.
    From the Products page the default stays "Online Store" (the shared catalogue).
  - **Pictures.** `ProductMediaField` replaces the two upload mock-ups: up to four PNG, JPG or
    WEBP pictures, shrunk in the browser to 720px. Nothing is uploaded. A store product saved
    without a picture gets a drawn pack shot in the store's colours (`packShot.ts`).
  - **Collections.** The single "Collection" field is now "Collections" (several), so a product
    can be in "Sleep" and "Subscription", and an edit no longer drops the others.
  - **After saving.** The message says where shoppers find the product, with "View in store"; the
    Products list's row menu and the product editor's header have the same link.
  - **Product form bugs fixed for every store:** an edit no longer zeroes the stock (the form used
    different location names from the rest of the admin); a variant keeps its compare-at price
    and weight; the product's price is its lowest variant's; the last step warns when there is no
    price or no stock. On the storefront, a product with no brand shows no brand line and no
    made-up description, and a variant sold without stock tracking or on backorder counts as
    in stock.
  - **Known limits.** If every product of the demo store is deleted, the store has none of its
    own and falls back to the shared catalogue until it is restored. A new product without a
    category has no "You may also like" row. The wizard's footer is cramped at phone width
    (as before this pass). The ProductMediaField story was type-checked, not opened in Storybook.
- **Part 3, subscription plans (done).** This is the plans half of S7, pulled forward. Contracts,
  renewals, skip and cancel, and the subscriber's own page stay with S8.
  - **Rules** in `src/subscriptions/plans.ts`, tested by `npm run test:subscriptions` (17 tests,
    including the build prompt's cases: Electrolytes at 279 kr is 223,20 kr monthly and
    3 × 195,30 = 585,90 kr as a 3-month supply, shown as "223 kr" and "586 kr").
  - **Seed:** "3-month supply" (3 units every 3 months, 30% off, free shipping, preselected) and
    "Monthly subscription" (20% off; free shipping since 2026-12-07, when the store's copy began
    saying every order ships free), on the five products of the Subscription collection.
  - **Admin:** Commerce › Subscriptions › Plans (`/commerce/:accountId/subscriptions/plans`):
    list, create and edit in a drawer with a live example price, pause, delete. The product editor
    has a read-only "Purchase options" card with a link to the plans. Plans are attached to
    products in the plan's drawer, not per variant.
  - **Storefront:** the product page offers each plan and "One-time purchase" as cards with
    "Save 30%" and "Free shipping" badges in the theme's badge colours, the price per delivery and
    the benefits. Cart lines carry their plan; the same product bought once and on a plan are two
    lines. Checkout shows the plan, a "Then every 3 months" row, and a consent box the shopper
    must tick. Express pay buttons are hidden for a subscription, because they skip that box.
    The confirmation says when the next charge is.
  - **Order:** tagged `Subscription`; the line names the plan and the timeline records that the
    payment method was saved and when the next charge is due.
  - **Kept and restored** with the store's products (`mp.vitaheal-demo.plans.v1`).
  - **Display rule:** a store in kronor shows whole kronor everywhere on its storefront
    ("586 kr"). The order and the payment keep the exact amount (585,90).
  - **Known limits.** Shipping is free on every order until rates exist (S10), so a plan's free
    shipping is a badge only. There is no variant picker yet (S5), so plan prices are based on the
    lowest-priced variant. Nothing renews: the next charge is a date in the order's timeline.
    "Skip or cancel anytime" is a seeded benefit line; the place to do it comes with S8. A total
    of rounded lines can differ from the rounded total by one krona.
- **Part 4, the shopper journey end to end (done, 2026-11-18).** Small pieces of S9 (the
  checkout's countries and money format), pulled forward. Markets, VAT and per-market prices stay
  with S9.
  - **The walk** (account 2000290, "Main App" preview; desktop 1280px, then phone 375px; no page
    scrolled sideways, the console was clean on the last pass, and no shopper page showed "prototype", "Maropost",
    "Maropay", "SEK" or a dollar price):
    1. Admin `/accounts/2000290/sales_channels/vitaheal-demo`: revenue "1.9M kr", the company is
       Vitaheal AB in Stockholm, 4 of 5 setup items done. "View store" opens the storefront in a
       new tab.
    2. Home `…/storefront`: the tab reads "Vitaheal". "Shop all products" opens the "All" collection.
    3. Collection `…/collections/all`: eight products with photos. On the phone the menu button
       opens the same links, and "Sleep" opens `…/collections/sleep`.
    4. Product `…/products/vitaheal-electrolytes-2005`: "3-month supply" is preselected; "Add
       subscription to cart" answers "Added to your cart" with a "View cart (1)" link.
    5. Cart `…/cart-page`: the plan under the line, "586 kr", "Then every 3 months".
    6. Checkout `…/checkout`: Linnea Berg, Storgatan 12, Stockholm, Sweden first of 15 countries,
       no State field. Total, repeat charge, consent text and pay button all read "585,90 kr".
       Paying without the consent box is stopped with a message and focus on the box.
    7. Bank check (sample card ending 3155): "This is a demo store, so any 6 digits work."
    8. Confirmation: "585,90 kr", order number, "18 Nov 2026", the next charge date, and
       "What the merchant sees: the order in Commerce". The page stays until the presenter leaves it.
    9. Admin order `/commerce/2000290/orders/900003`: channel "Vitaheal (demo)", the Stockholm
       address, the product photo on the line, "SEK 585.90", the Subscription tag and the timeline.
       The orders list shows "SEK 585.90" too.
    10. Phone, one-time purchase: Unwind at "399 kr" → Apple Pay from the cart → "Deliver to
        Storgatan 12, Stockholm" → confirmation "399 kr" → order #20004.
    11. Click & collect: the address fields go, and the order's address reads "Collect in store".
  - **Checkout follows the store** (`src/storefront/checkoutProfile.ts`, 4 tests): a store that
    sells in kronor delivers to Sweden, the Nordics and ten EU countries, has no State field, and
    is filled in with a Swedish sample shopper. Other stores keep the checkout they had.
  - **What is charged is never rounded.** Product pages and the cart show whole kronor
    ("586 kr"). The checkout, pay button, payment sheets and confirmation show the exact amount
    the store's way ("585,90 kr"), so the shopper agrees to the amount that is taken. This
    replaces part 3's "whole kronor everywhere on the storefront".
  - **A store flag, `webStore.demo`,** set on Vitaheal only. With it: "Sample cards" instead of
    "Test cards for this prototype"; the bank and provider sheets say "demo store"; the
    confirmation says "What the merchant sees" and links to Maropay only for a payment Maropay
    took; the confirmation does not count down and leave; the browser tab reads "Vitaheal"; and
    the store's Settings tab has no "Edit" or "Upload" button that only answers "not built yet".
  - **The order matches the checkout.** An order from a store with its own checkout profile
    keeps the address the shopper typed (a pickup shows "Collect in store"). An order from a
    store with products of its own names that store as its sales channel.
  - **Admin money.** The order page's subtotal and shipping, and every amount on the orders list,
    are in the order's currency (they had a fixed "$"). A currency shown as its code keeps its
    space ("SEK 585.90", was "SEK585.90") on Commerce and Maropay pages.
  - **Store page.** Vitaheal's own company details, revenue in kronor and recent activity
    (`VITAHEAL_ADMIN` in the seed). Its "Legal pages" setup item is done and opens Pages.
  - **The admin's drawing of the store shows the store** (added after review, 2026-11-18: the
    human looked at the grey drawing and saw none of the changes). `StorefrontPreview` on the
    store's overview, its Preview dialog, the Themes page and the theme builder's canvas now
    draws the photo named in a banner's, hero's, image-with-text section's or collection
    block's `image` setting, the banner's subheadline, and the store's own products (photo,
    name, price) in a featured-products section. A store on the shared catalogue keeps the
    drawn stand-ins: Neelam-Store's drawing is unchanged. This supersedes "the theme builder's
    own preview stays as it is" from the plan.
  - **Other stores, checked:** Neelam-Store's checkout still offers the five original countries,
    Ava Brown in San Francisco, "Pay $119.33", "Total USD $119.33", its prototype notes and the
    countdown; its order still reads "Online Store" with a made-up US address.
  - **Known limits.** The cart says "586 kr" and the checkout "585,90 kr" for the same line.
    "Click & collect" is offered though the store has no shop. Shipping is free on every order,
    so "Free shipping over 549 kr" is not enforced (S10). The order is "Fulfilled from" a US
    location, because locations belong to the account. The Maropay pages still show the
    account's own name ("Atlas Outfitters LLC") and a "Demo controls" panel; the order page's
    "View in Maropay" leads there. The walk's test orders (#20001 to #20006, one of them Neelam-Store's) stay in this browser's Maropay data.

- **Part 5, managing a subscription (done, 2026-11-18).** Asked for by the human after part 4
  ("where user will manage subscription", then "also for merchant"). A demo-sized piece of S8.
  - **Rules** in `src/subscriptions/contracts.ts` (15 tests in `tests/subscriptions/`, with S8's
    acceptance cases: skipping moves the next charge one interval; cancelling gives Cancelled and
    no next charge; a renewal records its order). A checkout line bought on a plan starts one
    subscription ("S-1009"). Each action returns a changed copy with a dated history line that
    says who did it, so the shopper's page and the admin tell the same story.
  - **Shopper:** `/account` on the storefront (`StorefrontAccount.vue`). Their subscriptions, each
    with photo, plan, next delivery, price per delivery, payment method and status, and the
    actions: skip next delivery, pause, resume, change plan, cancel with a reason, and pay again
    after a failed payment. Every action asks first and answers in a status line. Linked from the
    confirmation ("Manage your subscription"), the header's account icon, the phone menu and the
    footer ("My subscription").
  - **Sign-in is mocked:** an email, then a code, and any six digits work. A checkout that buys a
    subscription signs its shopper in, so the confirmation's link goes straight in.
  - **Merchant:** Commerce › Subscriptions › Subscribers
    (`/commerce/:accountId/subscriptions/subscribers`): a list with tabs All, Active, Paused,
    Cancelled, Payment failed, search, and quick row actions. Each subscription has its own page
    with the customer and address, the payment method, the plan and item, the next charge and
    the history with links to its orders. Actions: skip next delivery, pause, resume, change the
    next charge date, change plan, cancel with a reason, and "Charge now" or "Retry payment".
  - **Renewals:** "Charge now" runs a payment through the store's provider like a checkout and
    places a renewal order: tagged `Subscription` and `Renewal`, with "Renewal of subscription
    S-1009" in its timeline and a link back to the subscription. The first order links to it too.
  - **Seeded subscribers:** eight made-up Swedish subscribers (five Active, one Paused, one
    Cancelled, one Payment failed), with dates that count back from the day the store is opened.
    Kept in the browser (`mp.vitaheal-demo.subscriptions.v1`) and put back by "Restore original
    store" with the products and plans.
  - **The walk** (desktop 1280px, then phone 375px; no page scrolled sideways, console clean):
    1. Bought Electrolytes on the 3-month supply → confirmation → "Manage your subscription" →
       `/account`, signed in, subscription S-1009, next delivery 18 Feb 2027.
    2. Skip next delivery → "Your next … delivery is now 18 May 2027."
    3. Admin › Subscribers: Linnea Berg first, 18 May 2027; her page's history shows the skip
       "By the customer".
    4. Paused in the admin → the shopper's page shows Paused → resumed there.
    5. Charge now → order #20008, tagged Subscription and Renewal, paid with Visa •••• 4242;
       next charge 18 Aug 2027; still there after a reload.
    6. Admin: next charge moved to 1 Sept 2027 (a past date is refused with a message), plan
       changed to Monthly subscription (223,20 kr).
    7. Cancelled on the shopper's page with "I have too much left" → Cancelled in the admin with
       the reason.
    8. Lucas Andersson (Payment failed) → Retry payment → Active, order #20009.
    9. Phone: account icon → email (a wrong one is refused) → code (too short is refused) →
       Erik Johansson's subscription; an unknown email gets an empty page with a link to the
       Subscription collection.
    10. Restore original store → eight subscribers again.
    11. Neelam-Store: its account icon still leads to its own sign-in path, no "My subscription".
  - **Known limits.** Nothing renews by itself: there is no scheduler, no "Run renewals due
    today" and no retry schedule; a failed payment exists only on the seeded subscriber. The
    shopper cannot move the date, swap flavour or change the payment method. The account has no
    orders or addresses page. No messages are sent (P05). Step 4 was checked by reloading one
    tab, not with two tabs side by side. A restore leaves an order's "View subscription" link out
    for subscriptions it removed.

- **Part 6, a chatbot on the store (done, 2026-11-18).** Asked for by the human: a chatbot demo
  on the Vitaheal store that answers order and subscription questions and suggests products for
  a wellness need. Not a slice of the build prompt.
  - **Scripted, by the human's choice.** `src/chatbot/storeAssistant.ts` recognises a question
    by its wording and answers from the store's real orders, subscriptions, products and pages.
    No language model, nothing leaves the browser, the same question always gets the same
    answer. 26 tests in `tests/chatbot/storeAssistant.test.ts`, against the demo store's seed.
  - **What it answers:** an order (number, date, items, total, whether it has shipped); a
    subscription (next delivery, price, plan; paused, failed and cancelled each say so); a
    wellness need (sleep, calm, focus, energy, hydration and training, skin, healthy ageing,
    breathing, women's balance) with product cards; store questions from its knowledge base
    (delivery, countries, returns, guarantee, how subscriptions work, contact), with the page
    they come from. A greeting or an unknown question says what it can do.
  - **Wellness matching reads the products.** The shopper's words are widened by a small
    vocabulary and scored against each product's name, subtitle, description and collections,
    so a product added in the admin can be suggested. A question about pregnancy, medication,
    illness or a child gets "ask your doctor or pharmacist", never a product.
  - **Who is asking:** the shopper signed in on the store (the account page, or any checkout
    there). Otherwise an email, then a code (mocked: any six digits). An order number with its
    email needs no code.
  - **It acts:** "Add to cart" on a suggestion, and "Skip next delivery" on a subscription, in
    the chat. Pause, change plan and cancel link to the account page.
  - **Widget:** `StorefrontChat.vue`, mounted by the layout for a demo store with an Active
    linked chatbot. Launcher, panel (full screen on a phone), quick prompts, typing pause. It
    takes its name, colour, corner, welcome message and prompts from the chatbot's settings.
    Hidden, not removed, on the checkout, so the conversation is still there afterwards.
  - **Admin:** a seeded chatbot "Vitaheal (demo)" (id 101) under Service › Chatbots, linked to
    the store, so the store's Chatbot page shows it connected. Its settings and the chats
    shoppers have on the store are kept in the browser (`mp.vitaheal-demo.chatbot.v1`,
    `mp.vitaheal-demo.conversations.v1`): a change in the builder reaches the store's tab, a
    chat shows under Conversations, and "Restore original store" puts both back.
  - **The walk** (desktop 1280px, then phone 375px; no page scrolled sideways, console clean):
    1. Store home: navy launcher "Need help?"; the panel opens on the welcome message and five
       prompts, with focus in the message field.
    2. "I can't sleep" → Unwind, "Add to cart" → the cart shows 1.
    3. "I need more focus at work", "I get cramps when I train", "something for my skin" →
       Clear Focus, Vitaheal Electrolytes, Collagen+.
    4. "Can I take this while pregnant?" → the doctor answer.
    5. "Where is my order?" → asks for an email → a code → "I can't find an order for
       nobody@example.com", with a link to the contact page.
    6. Bought Electrolytes on the 3-month supply → "Where is my order?" → order #20010 with
       its items and total.
    7. "When is my next delivery?" → the subscription card, 18 Feb 2027 → "Skip next delivery"
       → 18 May 2027 on the card and in the admin's Subscribers.
    8. "What is your return policy?", "Do you ship to Norway?", "How do subscriptions work?" →
       the store's own answers, each with its page.
    9. "asdf" → what it can help with, and the prompts again.
    10. Admin: Store › Chatbot shows it Active; Conversations lists the two chats just had,
        above four earlier ones. A new welcome message typed in the builder showed on the store
        after a reload.
    11. Phone: the panel fills the screen; a link out of the chat closes it; Esc closes it and
        focus returns to the launcher.
    12. Restore original store → the welcome message and the chats are back as seeded.
    13. Neelam-Store: no widget on its storefront; its Chatbot page and chatbot id unchanged.
  - **Fixed on the way (a part 4 mistake):** "Continue shopping" on the confirmation led to the
    store's not-found page. Part 4 turned the countdown off on the demo store, which made that
    link always show, and its address was resolved twice. It now opens the store's home.
  - **Changed from part 5:** any checkout on a store with an account page signs its shopper in,
    not only a subscription checkout, so the chat can find the order just placed.
  - **Known limits.** It understands the wordings it was written for, not every phrasing. A
    typed email with a typo is not caught. The chat is lost on a page reload (the saved copy in
    the admin stays). The builder's own preview still uses its older stand-in answers. The
    pre-chat form and business hours from the builder are not applied on the store. Only
    Vitaheal's storefront has the widget.

- **Part 7, a campaign for one store (done, 2026-11-18).** Asked for by the human ("how run
  storewise campaign"), who chose both kinds: a promotion on the store and an email to that
  store's customers, working in the demo.
  - **Rules** in `src/storefront/campaigns.ts` (9 tests in `tests/storefront/campaigns.test.ts`).
    A store campaign may carry an **offer**: a message for the store, a code and a percentage
    off. With no targets the code covers the whole order; with collections, only products in
    them. Each covered line loses its own percentage, rounded, so the lines add up.
  - **Store editor › Campaigns** (`StoreCampaigns.vue`): the drawer gains an Offer section
    (message, code, percent off) with its checks; the table gains Offer, Orders (count and
    revenue) and Email; the table picks and folds its columns by its own width. A store with
    products of its own targets its own collections by name.
  - **On the store:** a running campaign's message takes the announcement bar. The cart and the
    checkout ask for a discount code only while the store has one running. A wrong, ended or
    not-yet-active code says why. The discount shows as its own line; the total, the pay button
    and what is charged follow.
  - **Subscriptions:** the code lowers the first order only. Later deliveries stay at the plan's
    price, and the cart and checkout say so.
  - **Order:** each covered line carries the code and percentage (the order page already had the
    columns), with a timeline line. The campaign counts the order and its revenue.
  - **Email:** "Announce by email" writes a draft in Marketing (subject, preheader, the list
    "Vitaheal customers", sender Vitaheal, an email content written for it) and opens the
    existing email wizard on it. After sending, the campaign row shows the email's status with a
    link to its report. Two contact lists and one email content are seeded for the store.
  - **Chatbot:** "Do you have a discount code?" answers with the running campaign.
  - **Seeded and kept:** three Vitaheal campaigns (running, scheduled, ended), with dates
    counted from today, kept in the browser (`mp.vitaheal-demo.campaigns.v1`), and the
    announcement emails (`mp.vitaheal-demo.emails.v1`). "Restore original store" puts the
    campaigns back and removes the emails.
  - **The walk** (desktop 1280px and phone 375px, console clean):
    1. Store: the bar reads "Winter wellness week: 15% off everything with code WINTER15".
    2. Cart with Unwind and Electrolytes on the 3-month supply: an empty code, NOPE, SLEEP20
       (not active yet) and BLACK25 (ended) each get their own message; winter15 applies:
       "Discount · 15% off −148 kr", total 837 kr, "Then every 3 months 586 kr".
    3. Checkout: "Discount · WINTER15, 15% off −147,74 kr", "Pay 837,16 kr".
    4. Order: both lines show WINTER15 and 15%, 339.15 + 498.01 = 837.16, with "Discount code
       WINTER15 applied" in the timeline. The subscription it started stays 585,90 kr.
    5. Campaigns page: Winter wellness week went from 37 to 38 orders.
    6. New campaign: an end before the start, and a code another campaign uses, are refused.
       "Spring reset" saves as Scheduled and the store does not change.
    7. Announce by email → the wizard opens filled in → Send now (4,812 contacts) → the row
       reads "Sending" and links to the report; still there after a reload.
    8. Deleting the running campaign: the bar goes back to the theme's text and the code field
       leaves the cart.
    9. Restore: the bar and the three campaigns are back, the emails are gone.
    10. Neelam-Store: no code field in cart or checkout, no announcement change. Atlas
        Outfitters' Campaigns page still lists its three campaigns with their targets.
  - **Known limits.** One code per order, percentage only. No automatic discounts, no fixed
    amounts, no usage limits. A sent email reads "Sending" with no opens or clicks, as any new
    Marketing campaign does. Opening the email wizard's first step is the merchant's review:
    nothing is sent until they press Send. Campaign targets on stores without their own
    products still come from the shared link catalogue.

- **Part 8, Merchandise Cloud on the store (done, 2026-11-18).** Asked for by the human
  ("integrate merchandise cloud"), working in the demo. Before this, the Connect button led back
  to its own card, nothing marked a store as connected, Vitaheal's lists would have shown another
  store's rules, and no storefront used any of it.
  - **Connecting:** `useSalesChannels.connectMerchandising` / `disconnectMerchandising` set the
    three fields the admin reads together, so the store page's checklist, quick action and cloud
    card agree. The connect card (`MerchandisingLayout.vue`) syncs the store's published products
    with a short progress line, then opens the workspace. Connection & sync has "Check product
    sync" and "Disconnect" (with a confirm that says what shoppers lose).
  - **The store's own data** (`useMerchandising.ts`): a store with products of its own has its own
    rows and never borrows another store's, so an empty list shows its empty state. Its
    merchandising products are its Commerce products, with photos and prices in kronor. Product
    sync shows its real count and sync time. Analytics says "Nothing to report yet" rather than
    another store's numbers.
  - **Rules** in `src/storefront/search.ts` (10 tests in `tests/storefront/search.test.ts`):
    a redirect sends the whole query to a page; synonyms widen it; results are scored on name,
    collections, subtitle and description; pinned products lead; a blacklisted product is never
    found; sort by relevance or price. `recommendFor` picks the row under a product by the
    engine's strategy.
  - **On the store:** a search box in the header (a Search link in the phone menu) and a search
    page at `/search`, only once the store is connected. The row under a product is chosen and
    named by the store's active product-page engine ("Goes well with Unwind").
  - **Admin:** Merchandising › Search › Preview runs the same search as the store. "Add new" on
    Synonyms works (it said "coming soon"). A redirect's link opens the page in the demo store.
  - **Seeded and kept:** four synonyms, two redirects, two search pins, two engines (one on, one
    off). Everything made for Vitaheal in the workspace is kept in the browser
    (`mp.vitaheal-demo.merchandising.v1`), and so is the connection
    (`mp.vitaheal-demo.merchandise.v1`). "Restore original store" disconnects the store and puts
    the seeded rules back.
  - **The walk** (desktop 1280px and phone 375px, store and admin in two tabs, console clean):
    1. Before connecting: the store has no search box and `/search` is its not-found page.
    2. Merchandising › Connect: "Syncing products: 3 of 8", then the workspace opens with
       "8 products are synced". Overview: 1 active engine, 4 synonyms, 2 redirects, 0 collections.
    3. Store: "sleep" lists Unwind (pinned) then Nasal Strips; "tired" lists Clear Focus first,
       "including results for energy and focus"; "returns" opens the refund policy; "blorp" gets
       "Nothing matches" with links to the five collections and all products.
    4. Unwind's page: "Goes well with Unwind", led by Nasal Strips. Switching the engines in the
       admin changes the row to "New in"; with none on it is "You may also like" again.
    5. Search preview in the admin gives the same lists, with prices in kronor, and says when a
       query is redirected.
    6. Adding the synonym knackered → energy in the admin: the open store tab's search for
       "knackered" fills in without a reload.
    7. Disconnect: the store tab loses the search box and `/search` is the not-found page again.
    8. Restore: disconnected, four synonyms again, nothing left in the browser.
    9. Neelam-Store: its header search still leads to its not-found page. Atlas Outfitters still
       lists its 16 synonyms, its pins, its analytics and the "coming soon" Search preview.
  - **Known limits.** Search has no filters, no suggestions while typing and no typo tolerance.
    Search rules (boost, bury), promo cards, banners, smart collections and field
    transformations are not applied on the store. Only product-page engines show on the store,
    and an engine's include and exclude filters are not applied. Recommendations use what the
    store knows (shared collections, newest, the store's own order), not shopper behaviour. A
    store on the shared catalogue can now be connected, but its storefront gets no search.

- **Part 9, full review, fixes and the sales film (done, 2026-11-19).** Asked for by the human:
  review every flow as QA and as product design manager, fix what is wrong, and make a video of
  the working demo for sales. Their choices: the Vitaheal demo end to end; issues on shared pages
  fixed for the demo store only; one film of about four minutes with captions and no voice.
  - **Covered:** all 28 store pages at 1280px and 375px (no broken picture, wrong word or
    sideways scroll); the 23 Merchandising pages and the 10 store editor pages of the demo store;
    campaign codes (whole store, one collection, a code that stops applying, a deleted campaign);
    13 odd searches (markup, one letter, a very long query, sentences); the pin and engine
    editors; orders and subscribers; restore; Neelam-Store and Atlas Outfitters before and after.
  - **Findings**

    | # | What | Where | Severity | Result |
    |---|---|---|---|---|
    | 1 | A sentence ("something for sleep") found nothing | Store search | Medium | Fixed: filler words are ignored, and the pin still applies |
    | 2 | A code for one collection did not say what it covers | Cart, checkout | Medium | Fixed: "20% off Sleep" |
    | 3 | A code that stopped applying vanished without a word | Cart, checkout | Medium | Fixed: "Code X doesn't apply to anything in your cart now" |
    | 4 | The pin editor's "Results" listed products the query does not find | Merchandising › Pinning | Medium | Fixed: the store's real results; the filter box reaches every product |
    | 5 | Engines for other pages show nothing on the store, with no hint | Merchandising › Recommendations | Medium | Fixed: a note says which engine the store uses |
    | 6 | Pages whose only button said "coming soon" or "prototype only" | Merchandising rail | Medium | Fixed: Content, Integrations and Field transformations are not listed for the demo store |
    | 7 | "Upload" (coming soon) on Synonyms; a "coming soon" tab and menu item | Synonyms, Default merchandising | Medium | Fixed: not offered on the demo store |
    | 8 | The header search box showed no keyboard focus | Store header | Medium | Fixed for a store with search |
    | 9 | A page left open across a new release did nothing on the next click | Whole app | Medium | Fixed: it reloads the wanted page once |
    | 10 | "Channel-scoped workspace" | Merchandising overview | Low | Fixed for the demo store |
    | 11 | "in this prototype" wording | Product sync, promo card and banner forms | Low | Fixed for the demo store |
    | 12 | "Sorry, This Page Not Found!" / "GO TO HOMEPAGE" | Store not-found page | Low | Fixed for the demo store |
    | 13 | A Swedish order "Fulfilled from Main Warehouse - FL" | Order page | Low | Fixed: where the product is stocked |
    | 14 | The header search box kept the old query after a search | Store header | Low | Fixed for a store with search |
    | 15 | An engine's filter values come from another store's sample list, and filters do not reach the store | Engine editor, step 4 | Low | Left: needs its own piece of work |
    | 16 | The store's address reads `…uat.maropost.store` | Admin, several pages | Low | Left: every store's address has this form |
    | 17 | Search rules, promo cards, banners and smart collections work in the admin but do not change the store | Merchandising | Limit | Left, and listed in the sales script under "What not to promise" |

  - **The film:** `npm run demo:video` builds the app, drives the real demo in Chrome from a
    browser with nothing stored, and writes `output/demo-video/vitaheal-demo.mp4` (1080p,
    3 min 34 s, about 12 MB, captions drawn in the page, not committed). `scripts/demo-video/record.mjs`
    holds the twelve scenes in order; `--fast` and `--only=3,4` are for checking a change. It
    films the browser's own frames and assembles them with the installed ffmpeg, so it needs no
    download.
  - **The live script:** `docs/store-builder/vitaheal-demo-script.md` (what to do and say, what
    else to show, what not to promise).

- **Preview test pass (2026-11-18).** Asked for by the human: test every flow on the deployed
  Vercel preview, as a shopper and as a merchant, and fix what breaks. Run on the branch's
  preview (commit `0ab0631c`) in a browser with nothing stored, at 1280px and 375px, with the
  store and the admin open in two tabs. Console clean throughout.
  - **Shopper, all passed:** all 25 store pages (home, six collections, eight products, pages,
    policies, account, cart) with no dead link, broken picture or sideways scroll; gallery,
    purchase options and quantity; the not-found page; the newsletter form; a cart with a
    subscription line and a one-time line of the same product; every checkout error message;
    the three sample cards (paid, bank check, declined); cancelling the bank check; a reload in
    the middle of a payment; Apple Pay and Google Pay; Click & collect; every link on the
    confirmation; the account page (wrong and right sign-in, skip, pause, resume, change plan,
    cancel, pay again after a failed payment); the chatbot (five suggested questions, seven
    wellness needs, the health caution, order by number, an unknown order, a person, nonsense);
    and the keyboard alone on the purchase options and the chat.
  - **Merchant, all passed:** every button on the store's page; add a product from the store
    page, see it in the store, delete it; a plan's discount edited and a plan paused; the
    Subscribers tabs, search and empty result; skip, pause, resume and "Charge now" on a seeded
    subscriber; the orders list and four order pages (first order, renewal, Google Pay, Click &
    collect); the store's Chatbot page, Conversations, and order tracking switched off in the
    builder; photos on the Themes page and the theme builder; "Restore original store".
  - **Across tabs, all passed without a reload:** a new product, a deleted product (its open
    page became the store's not-found page), a plan's discount, a paused plan, order tracking
    switched off, and the restore.
  - **Neelam-Store, unchanged:** no widget, its own account link, dollars, five countries, its
    prototype notes and countdown.
  - **Bugs found and fixed:**
    1. Card number, expiry and security code filled in the same instant, as a browser does with
       a saved card, kept only the last of the three. (`StorefrontCardFields.vue`; all stores.)
    2. Two cart lines of one product (once, and on a plan) had the same button names for a
       screen reader. They now name the plan. (`StorefrontCart.vue`.)
    3. The admin's drawing of the store showed a "Shop sale" link in the announcement that the
       store does not have.
    4. The store page's checklist said "Merchandising connected. Search and recommendations are
       active" for a store where it is still to do. It now says "Connect merchandising". (All
       web stores that have not connected it.)
  - **Seen and left alone** (shared with other stores, or outside this work): page titles are
    capitalised word by word ("Terms Of Service") and the not-found page reads "Sorry, This Page
    Not Found!", both from the shared storefront theme; an order is "Fulfilled from" a US
    location; the Maropay pages show the account's own name; Vercel's own toolbar button floats
    on the preview's pages (a setting in the Vercel project, not in this code).
  - **Not covered:** Safari and Firefox; a screen reader; a real uploaded product picture (the
    test product used the drawn pack shot); creating a new plan through the drawer (checked up
    to its error messages).
- **Part 10, US dollars (done, 2026-11-26).** Asked for by sales (Akhilesh): the demo in USD.
  The human chose a Swedish brand with a US store, at US price points, as on
  `feature/demo-feedback-round`.
  - Prices: 399 kr became $39.99 (n9 kr is $n.99); the Starter Pack is $49.99, was $55.98;
    free shipping starts at $50. `webStore` is USD with no locale, so prices read "$39.99".
  - The checkout is the US one (Ava Brown, San Francisco); a demo store keeps the typed address
    on its order whatever its currency (`StorefrontLayout.vue`).
  - Eight US subscribers (Emma Collins and others, with states); the subscriber page writes a US
    address as "Minneapolis, MN 55401".
  - Delivery, shipping, payment and contact copy in the policies, pages and chatbot is a US
    store's (ET hours, business days, ships to the US, Canada, the UK, Australia, New Zealand).
  - Saved browser data from the kronor store is not read again: the products, subscriptions,
    chatbot, conversations and campaigns slots moved to v2. Orders placed before stay as placed.
  - The film was recorded again in dollars. The kronor rules (whole kronor, the Swedish
    checkout) stay and are still tested; no store uses them now.

**Sales-demo pass (added 2026-11-16, after the audience was confirmed as sales people showing prospects):**

- The header's search, account and wishlist are hidden on Vitaheal (demo) until their pages exist (`headerTools` on the store's chrome). S13 turns search on, S8 the account.
- The footer signup now confirms ("Thank you. You are on the list.").
- The store's description in Sales channels no longer uses internal wording.
- Still visible to a prospect, and owned by later slices: the eight preset swatches in the Styles tab, none of which is BKM's navy (see decisions).

**Fictional brand (2026-11-17, decided by the human: "Use a fictional brand").**

- The store is now **Vitaheal (demo)**, channel `vitaheal-demo`, theme "Vitaheal", seeded from
  `src/storefront/vitahealDemo.ts`. BKM's name, product names and flavour names no longer appear on
  screen, in a URL, in a SKU or in the seed. The mapping from BKM's names to the demo names is in
  section 6 of the build prompt.
- Kept, because the requirements test them: the shape of the catalogue, the SEK prices, the five
  collections, and the theme's fonts and colours.
- `npm run test:storefront` fails if a real name comes back into the seed.
- **Branches.** The rename is on `feature/bkm-s0-vitaheal-brand`, on top of S0.
  `feature/bkm-s0-demo-seed` keeps the BKM-named store. **Decided by the human (2026-11-17): later
  slices build on the Vitaheal store.** Until that branch is on `master`, S1 branches from
  `feature/bkm-s0-vitaheal-brand`, not from `master` as the build prompt says.
- The name "Vitaheal" was chosen by the human (2026-11-17; the first pick, "Tallvik", was replaced).
  A web search found real supplement sellers with this name or one close to it: "VitaHeal"
  (vitaheals.com) and "VitaHealth" (Vita Life Sciences, sold across Southeast Asia). So the name is
  not clearly fictional. **Decided by the human (2026-11-17): keep Vitaheal**, knowing this. No
  trademark check has been done.

**Decisions for the human:**

- **Custom colours.** The Styles tab only offers eight preset swatches, so a merchant cannot pick BKM's navy or badge colours by hand; the seed sets them. A hex field is needed before S16 can "rebuild the theme through the builder UI". Which slice should own it?
- **Border colour and accent font.** BKM's `#d3d3d3` border and Inconsolata accent face are not in `ThemeStyles`. S2 (chrome) is the natural place to add them.
- **Collections.** Keep the prompt's five, or switch to the live site's seven categories?

### S5 notes

S5 has not started for the Vitaheal store. Its variant picker was built ahead of the slice for the
Northfold (demo) clothing store (store themes, part 2, branch `feature/demo-stores-themes`, 2026-11-20).
It draws only on themes with `drawing: 'sections'`, so Vitaheal's product page is unchanged.

- **Already there when S5 starts:** `StorefrontVariantPicker` (one fieldset per option, real
  radios, colour swatches with the chosen name in the legend, size buttons, sold-out values struck
  through but selectable with "Sorry, L is sold out", "Only 2 left in M", `validate()` for
  "Select a size"); the choice in the URL (`?color=sand&size=m`); a gallery that follows the colour
  (`detail.imagesByColor`); "Size M · Sand" on cart, checkout and order lines; product cards with
  colour dots, the sale price and quick add; Buy now.
- **Still open for Vitaheal (T37):** its product page still sells the lowest-priced variant, and its
  plans price from it. *Done on 2026-12-07: see "Health and supplements theme notes" below.*

### B2B portal notes (2026-12-06)

A B2B ordering portal prototype exists on the Vitaheal store (branch `feature/commerce-fast-track`).
It is not one of the slices above and adds no requirement row: the requirements report lists B2B as
not needed for BKM, while sales say BKM takes trade orders by email and spreadsheet today. That
question is open with Product.

- **What it covers:** a business applies on the storefront (`/trade/apply`, terms accepted, no
  password); the team reviews it in CDP › Wholesale Applications (approve with a customer group,
  reject with a reason that can be shared or not, request info, assign, internal notes, reopen,
  revoke); the store's own rules are on its Trade accounts page; an approved buyer sees the trade
  prices of the price list for their group, and is offered no subscription plan (a subscription
  already in their cart is bought once instead, at their price; the starter kit, sold on a plan
  only, is taken out, and the cart says why).
- **Beyond the registration requirements, shown as a proposal:** quick order, order again, a PO
  number, a minimum order, and bank transfer for approved buyers. A draft order raised on the store
  for an approved buyer is tagged Wholesale.
- **Not built:** emails to the applicant and the team, a business-buyer switch on a registration
  form (the storefront has none), document upload, automatic approval, company accounts with several
  buyers, and permission checks on the new pages. Not built either: a per-product trade-only flag
  (Slice D uses store-wide trade-only access instead).
- **Walkthrough:** "Trade accounts" in [vitaheal-demo-script.md](vitaheal-demo-script.md).

### Health and supplements theme notes (2026-12-07)

The theme page's must-haves on the Vitaheal store (branch `feature/commerce-fast-track`, slice T of
the fast track). It is not one of the slices above: it takes parts of S4, S5, S6, S11 and S13 for
Vitaheal on its classic drawing, so those slices stay pending. The rows below say what it changed.

- **Product page (classic drawing):** the variant picker (format, flavour, Starter Pack, with the
  was price struck through), opening on the lowest-priced variant that can be bought; every plan
  priced from the chosen variant, and the variant carried into the subscription. Under the buy box,
  rows for the description, supplement facts (a real table), other ingredients, how to use,
  warnings and FAQ, with the store's FDA statement under them. Stars and claim badges under the
  title; three reviews under the product.
- **Product content:** optional fields on a product (facts, other ingredients, directions,
  warnings, FAQ, claim badges, rating, reviews), seeded for the eight products. There is no admin
  form for them yet: they come from the seed only.
- **Store:** four generic claim badges (Vegan, Third-party tested, Made in Sweden, No added sugar),
  shown on cards, the product page and as a strip under the home banner, each linking to its
  section of a new Quality and testing page; a FAQ page; both in the footer's Help column, with the
  FDA statement above the copyright.
- **Subscribe and save:** the Subscription collection explains subscribing above its grid: what
  each active plan saves, three steps, and the cancel terms (`cancelTermsText`, one function, so the
  minimum-orders rule changes it once).
- **Kits:** a product with components shows what is in it and what it saves on its page and card.
  No Vitaheal product is a kit yet. *Since subscriptions for BKM (below), the Unwind Starter Kit is one.*
- **Shipping copy:** the store said "Free shipping over $50" in its announcement, chatbot and FAQ,
  but the checkout charges no shipping at all (P09). The copy now says shipping is free on every
  order, both plans carry the "Free shipping" badge, and no review says otherwise. Rates and a
  free-shipping threshold wait for S10.
- **Not built:** the cart drawer (T04), a free-shipping progress bar, a subscribe switch on cart
  lines, the sticky add-to-cart bar (T45), review requests, moderation, photos and filters (P17),
  a searchable FAQ, lab reports or certificates to download, per-serving and EU prior prices, and
  the NEW and trial badges (T36).

### Subscriptions for BKM notes (2026-12-07)

What BKM needs from subscriptions on day one, on the Vitaheal store (branch
`feature/commerce-fast-track`, slice B of the fast track). Like the theme notes above, it takes
parts of S7 and S8 without finishing either, so both stay pending; the rows below say what changed.

- **Plans:** a shared plan can renew a product as another one (the Unwind Starter Kit, then three
  Unwind refill bags; Clear Focus, then three refill pouches) and ask for a number of orders before
  a shopper can cancel (three on the 3-month supply). The renewal is priced from the product it
  sends, less the plan's discount, and saved on the cart line, the order line and the subscription,
  so a later edit of the plan does not change an existing subscriber.
- **Products:** "Subscription only" (the kit has no one-time price) and "Hide from the storefront"
  (the refills, which only renewals send) in the product editor.
- **Merchant:** swap product, change quantity and delivery address on a subscriber; Charge now
  checks the product and its stock first; a Failed renewals tab with the reason, tries and next
  retry; an export of the next 30 days of renewal orders by product; a subscription card on the
  order page; an order type on Sales Orders; Commerce › Subscriptions › Settings for what
  shoppers change themselves.
- **Shopper:** the product page, cart, checkout, confirmation, order page and account say what each
  later delivery sends and costs; the account's subscription card has the next three deliveries
  with Skip, Order now, quantity and address, and holds Cancel back until the minimum; the chat's
  Skip follows the store's settings and a held renewal is worded by its reason.
- **Seed:** the kit and two refills (one out of stock), nine subscribers including one on the kit,
  one past the 3-month supply's third order, a declined card and a renewal held for stock, and four
  orders behind two of them.
- **Not built:** a scheduler (renewals are charged by Charge now), retries that run by themselves,
  emails and texts (P05), the shopper changing the product or the payment method, rule versions.
- **Walkthrough:** "Subscriptions for BKM" in [vitaheal-demo-script.md](vitaheal-demo-script.md).

## Requirements

| ID | Requirement | Slice | Prototype status | Note |
|---|---|---|---|---|
| T01 | Announcement bar | S2 | partial | Single-message bar, above the header on every page of the Vitaheal store (demo pass). Open: rotating messages, link, dismiss |
| T02 | Header over hero | S2 | not started | |
| T03 | Dropdown navigation | S2 | not started | Menus seeded flat |
| T04 | Cart drawer | S10 | not started | |
| T05 | Footer | S2 | not started | Three link columns and a newsletter block seeded in the existing footer |
| T06 | Country and currency selector | S9 | not started | |
| T07 | Cookie consent banner | S12 | not started | Cookies page seeded |
| T08 | Chat bubble and help centre | S14 | not started | |
| T09 | Motion | S2 | partial | Second photo on card hover and focus, off for reduced motion (demo pass). Open: scroll reveal, the motion setting |
| T10 | Search | S13 | not started | |
| T11 | Template per product | S1 | not started | |
| T12 | Custom sections in code | S12 | not started | |
| T13 | Script and embed surface | S12 | not started | |
| T14 | Landing pages with commerce | S13 | not started | |
| T15 | Embedded tool pages | S12 | not started | |
| T16 | Blog | S13 | not started | Three posts seeded; no storefront route yet |
| T17 | Contact page | S13 | not started | Contact page seeded as plain content |
| T18 | Policy pages | S0 | partial | Refund, privacy and terms served at `/policies/:handle` and linked in the footer. No admin page to edit them, and no `policy` template (S1) |
| T19 | Collection page | S1 | not started | |
| T20 | Account pages | S8 | partial | The subscriptions page (demo pass, part 5); on the demo stores the account also lists the shopper's orders, each with its own page. 2026-12-07: each subscription is a card with Renews as, the next three deliveries with Skip on each, Order now, quantity, delivery address, pause, change plan, and Cancel held back until the plan's minimum with the day it opens; what a shopper may do follows the store's self-service settings. Open: saved addresses, payment methods, profile |
| T21 | Theme settings | S0 | partial | Figtree and Inconsolata, navy scheme, 8px buttons and the three badge colours are theme settings, with a Badges group in the Styles tab. Open: custom hex colours, border colour, accent font |
| T22 | Video hero | S3 | partial | A photo hero with headline, subheadline and button (demo pass). Open: video, poster, overlay setting |
| T23 | Image with text | S3 | partial | Section drawn on the storefront with a seeded photo, placeholder in the builder (demo pass). Open: image picker, registry (S1) |
| T24 | Tabbed collections | S3 | not started | |
| T25 | Logo slider | S3 | not started | |
| T26 | Overlapping images story | S3 | not started | |
| T27 | Page hero banner | S1 | not started | |
| T28 | Text and divider | S3 | not started | |
| T29 | Icons row | S3 | not started | |
| T30 | FAQ accordion | S3 | partial | 2026-12-07: a FAQ row on every Vitaheal product page (questions and answers in a list, in a native disclosure row). Open: an accordion section a merchant can place, and the store's FAQ page as an accordion (it is a plain page) |
| T31 | Mosaic and quote grid | S3 | not started | |
| T32 | Instagram feed | S3 | not started | |
| T33 | Newsletter signup | S1 | not started | Section seeded on the Vitaheal home; the storefront does not draw it yet |
| T34 | Media gallery | S5 | partial | Large photo with a thumbnail strip, two photos per product (demo pass). Open: zoom lightbox, badge over the image, video |
| T35 | Rating stars | S5 | done | 2026-12-07: stars with the average and count on Vitaheal's cards and under the product title, from a seeded rating; the template's Show reviews setting hides them on the page. The reviews behind a rating are P17 |
| T36 | Subtitle, badges, chips | S5 | partial | Subtitle shows on the card and the product page (S0). 2026-12-07: claim chips (Vegan, Third-party tested, Made in Sweden, No added sugar) under the title and the first two under each card, linking to the Quality and testing page. Open: NEW and trial badges, a badge over the photo |
| T37 | Button variant picker | S5 | done | Built for Northfold (demo) on the sections drawing (store themes, part 2): colour swatches and size buttons as real radios, sold-out sizes struck through, "Only 2 left in M", the choice in the URL. 2026-12-07: on Vitaheal's classic page too (Can / Bag, flavours, Starter Pack), with the price, stock line and plans following the choice |
| T38 | Purchase options | S7 | done | Plan and one-time cards with savings and free-shipping badges, price per delivery, benefits, a preselected plan (demo pass, part 3). 2026-12-07: priced from the chosen variant, and a plan tied to one variant hides the picker. Later the same day (subscriptions for BKM): a product sold only on a plan (the Unwind Starter Kit) has no one-time card and opens on its plan; a plan that renews the product as another says what each later delivery sends and costs; a plan with a minimum says "3 deliveries minimum, then cancel any time"; an approved trade buyer reads that the kit can't be bought with a trade account |
| T39 | Add to cart and express pay | S5 | not started | Existing add to cart and express buttons work for the demo store |
| T40 | Payment icons | S5 | not started | |
| T41 | Delivery estimator | S10 | not started | |
| T42 | Guarantee callout | S5 | not started | |
| T43 | Buy-box accordions | S5 | partial | 2026-12-07: rows under the buy box on Vitaheal: description, Supplement facts, Other ingredients, How to use, Warnings, FAQ, from the product's own fields, with the FDA statement under them. Open: a "Why subscribe" row, rows a merchant arranges in the classic builder |
| T44 | Add-on offer | S5 | not started | |
| T45 | Sticky add-to-cart bar | S6 | not started | |
| T46 | USP marquee | S3 | not started | |
| T47 | Benefit pillars | S6 | not started | |
| T48 | Comparison table | S6 | not started | |
| T49 | Ingredient cards | S6 | not started | |
| T50 | Steps and persona stats | S6 | not started | |
| T51 | Athlete grid | S6 | not started | |
| T52 | Curated reviews grid | S6 | partial | 2026-12-07: three seeded reviews in a row under each Vitaheal product, with its average. Open: a section a merchant places and picks quotes for |
| T53 | Related products | S6 | not started | |
| T54 | Product card | S5 | done | Photo, second photo on hover, subtitle and "From" price. 2026-12-07: stars with the count, and the first two claim badges under the card |
| P01 | Subscription plans | S7 | partial | Plans with interval, units per delivery and discount, edited in Commerce › Subscriptions › Plans; bought through checkout with consent; order tagged (demo pass, part 3). 2026-12-07: renewal rules per product on a shared plan (the Unwind Starter Kit renews as three refill bags, Clear Focus as three refill pouches), the units in the first delivery, and a minimum number of orders before a shopper can cancel, edited in the plan drawer; per product, "Subscription only" and "Hide from the storefront" in the product editor; the checkout consent names the minimum. Open: per-variant attachment in the plan editor, rule versions |
| P02 | Recurring billing | S8 | partial | A subscription per plan line, charged by hand ("Charge now") into a renewal order (demo pass, part 5). 2026-12-07: a renewal ships the step the subscription saved (three refill bags after the kit) at its saved price, after checking the product and its stock; one it cannot send takes no money and is recorded as a failed renewal with its reason (card declined, out of stock, no longer sold), its tries and the next retry date on the 1, 3, 7 day schedule, listed under Failed renewals, where the merchant retries or swaps the product; an export of the next 30 days of renewal orders by product. Open: a scheduler, "Run renewals due today", retries that run by themselves |
| P03 | Subscriber portal | S8 | partial | `/account`: skip, pause, resume, change plan, cancel with a reason, pay again (demo pass, part 5). 2026-12-07: order now, skip any of the next three deliveries, change quantity and delivery address, a pause for a number of deliveries where the store limits it, and Cancel held back until the plan's minimum; each as the store's self-service settings (Commerce › Subscriptions › Settings) and its cutoff before a charge allow; a held renewal worded by its reason, with "Try the payment again" only after a declined card; the chat's Skip follows the same settings. Open: reschedule by the shopper, swap flavour or product, update payment method |
| P04 | Subscription pricing rules | S7 | partial | Percentage discount per plan and a free-shipping flag shown as a badge (demo pass, part 3). 2026-12-07: a renewal that sends another product is priced from that product less the plan's discount ($83.97 for three refill bags), worked out when the line is bought and kept on the subscription, and stated on the product page, cart, checkout, order and account. Open: the flag changing a shipping charge (needs rates, S10), a set renewal price |
| P05 | Subscription messages | S8 | not started | 2026-12-07: still no emails or texts; the account page and the chat say what happened, and the walkthrough says so |
| P06 | Market currencies and prices | S9 | not started | Groundwork in S0: one currency and locale per store |
| P07 | Market URLs | S9 | not started | |
| P08 | Languages | S9 | not started | |
| P09 | Shipping zones and rates | S10 | not started | |
| P10 | VAT per country | S9 | not started | |
| P11 | Payment methods | S9 | not started | |
| P12 | Checkout | S9 | not started | Groundwork in the demo pass, part 4: countries, sample shopper and money format follow the store's currency (`checkoutProfile.ts`) |
| P13 | Structured product content | S4 | partial | 2026-12-07: optional product fields for supplement facts, other ingredients, directions, warnings, FAQ and claim badges, seeded for Vitaheal's eight products and drawn on its product page. Open: editing them in the admin, comparison rows, per-market content |
| P14 | Catalog basics | S0 | done | A product can be added to the store from the admin, with pictures, and is kept across reloads (demo pass, part 2). Eight products, 14 variants with SKU, weight and one compare-at price, five collections, all in the admin and on the Vitaheal storefront only. 2026-12-07: eleven products and 17 variants: the eight, the Unwind Starter Kit and two refills that are listed in the admin but hidden from the storefront |
| P15 | Add-on discount | S5 | not started | |
| P16 | Returns and guarantee | S14 | not started | Guarantee terms page seeded |
| P17 | Reviews | S11 | partial | 2026-12-07: a seeded rating and three reviews per Vitaheal product, display-only. Open: review requests, moderation, photos, filters, import |
| P18 | Customer accounts | S8 | partial | Mocked passwordless sign-in (email, then any 6-digit code) and a subscriptions page (demo pass, part 5). On the demo stores the account also lists orders, each with its own page. 2026-12-07: a subscription's delivery address can be changed from the account. Open: saved addresses, payment methods |
| P19 | Back-in-stock alerts | S14 | not started | |
| P20 | Email, SMS and signup forms | S14 | not started | |
| P21 | Pixels and attribution | S12 | not started | |
| P22 | Consent management | S12 | not started | |
| P23 | Helpdesk | S14 | not started | |
| P24 | SEO and structured data | S13 | not started | SEO title and description seeded on products, pages and posts |
| P25 | Order tracking and dispatch | S10 | not started | |
| P26 | Agentic commerce endpoints | S16 | not started | To be recorded as out of scope in S16 |
| P27 | Migration | S15 | not started | |
| P28 | Pre-orders | S14 | not started | |
