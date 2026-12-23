# Vitaheal demo: the walkthrough script

For a sales person showing the Vitaheal (demo) store to a prospect. It follows the film
(`npm run demo:video` makes `output/demo-video/vitaheal-demo.mp4`), so you can play the film or
do the same steps live. About 10 minutes live, four and a half minutes as a film. The film
(`scripts/demo-video/films/vitaheal-demo.mjs`, re-recorded on 2026-12-11) shows steps 1 to 7 and 10
to 13: the home page with the campaign countdown, Unwind's rows under the buy box (How to use as
steps, the plans as cards) and its storytelling sections, and the plan added from the bar at the foot
of the window. Steps 8 (the plan with delivery options), 9 (fulfilment) and
14 (the theme library) are live only: those scenes were in master's earlier recorder (`record.mjs`,
now deleted) and have not been added to this film. In step 2 the film does not change the format or
open Supplement facts; do those live.

Shorter films show one feature each. Run `npm run build`, then
`npm run demo:film -- --film=<name>` to make `output/demo-video/<name>.mp4`:

- `health`: the supplement store, steps 1, 2 and 6 in more detail (variants, facts, reviews,
  badges, the chat's label answers).
- `trade`: the business accounts story below, T1 to T7.
- `subscriptions`: the subscriptions story below, S1 to S6.
- `themes`: the theme library by industry, and **What's new**.
- `hallonvik`: the candy wholesale store, in its own script (`hallonvik-demo-script.md`).

The films were not recorded again after the fast-track work was merged with master (8 December).
They show Vitaheal's earlier look, on the classic drawing (Figtree, the menu centred under the
logo, eleven products). The store you show live has the look and the products below.

Vitaheal is a made-up Swedish supplements brand that sells in the US, in US dollars. Nothing is
charged and nothing leaves your browser.

## New since 25 November

Rubbecca asked for more products, and for pages that open at their top. Akhilesh asked for the
demo in US dollars. All are in.

- **US dollars.** Vitaheal is now a Swedish brand's US store. Prices read "$39.99", and a plan's
  price is exact: Electrolytes is $58.77 per 3-month delivery, $22.39 monthly. The checkout is
  filled in with an American shopper, Ava Brown in San Francisco, and orders go by UPS. The seeded
  subscribers live in the US. **Made in Sweden** stays.
- **Sixteen products, not eight.** The eight new ones come after Balance:

  | Product | Formats | Price | Goals | On the plans |
  |---|---|---|---|---|
  | Plant Protein | Can or Refill bag | $39.99 / $36.99 | Sport | Yes |
  | Daily Greens | Can or Refill bag | $44.99 / $42.99 | Longevity | Yes |
  | Vitamin D3 + K2 | one | $19.99 | Immunity | No |
  | Omega-3 | one | $32.99 | Longevity | No |
  | Magnesium | one | $22.99 | Sleep, Sport | No |
  | Creatine | Can or Refill bag | $29.99 / $27.99 | Sport | Yes |
  | Vitamin C + Zinc | one | $17.99 | Immunity | No |
  | Daily Multi | one | $24.99 | Immunity | No |

- **A sixth goal, Immunity**, in the **Shop** menu, the footer and the home page's **Shop by goal**.
- **Our range** on the home page shows twelve products.
- **The two plans take eight products**: the five they had and the three powders. The powders'
  pages open on the cheaper **Refill bag**.
- **A page opens at its top.** A product or collection opened from the home page used to open
  scrolled to the bottom. **Back** still returns to where you were.
- **A browser that opened the demo before** gets the sixteen products, in dollars, on its next
  visit: the store is set up again. Changes made to its products, plans, campaigns, search rules,
  chatbot settings and theme are gone. So that nothing is left in kronor, the subscribers are the
  seeded ones again, chats and campaign emails are removed, and the cart is emptied. Orders
  stay as they were placed. **Restore original store** (below) brings the sixteen products too.

## New since 8 December

The fast-track work (labels, subscriptions for BKM, business accounts) was merged with the look
above. The store keeps the Lumos look and the sixteen products, and adds:

- **A supplement's label** on each product that has one: a **Supplement facts** panel (a product
  without a panel, such as Nasal Strips or Magnesium, shows a **Product facts** table), other
  ingredients, how to use it, warnings and a few questions, with the FDA statement under them.
  Stars and claim badges under the title, and three reviews under the product. Each badge opens the
  **Quality and testing** page; the footer also has an **FAQ** page.
- **The Unwind Starter Kit and two refills.** The kit is sold only on the 3-month supply and
  renews as three Unwind Refill bags. The two refills are not on the store: only renewals send
  them. The 3-month supply asks for three deliveries before a shopper can cancel.
- **Two more stories:** business accounts and subscriptions for BKM (below).
- **Shipping is free on every order.** The checkout charges none, and the store's copy says so.
- **A browser that opened the demo before 8 December** is set up again on its next visit: changes
  made to its products, plans, campaigns, search rules, chatbot settings and theme are gone. Orders
  stay.

## Before you start

1. Open the store's page: **Sales channels › Vitaheal (demo)**.
2. In its **Settings** tab, press **Restore original store**, then **Restore store**. This puts
   back the theme (its drafts and copies are removed), products, plans, subscribers, campaigns,
   chatbot and merchandising, removes plans you made in it, and disconnects Merchandise Cloud, so
   the demo starts the same way every time. Orders you placed before stay in Commerce.
3. Press **View store**. Keep the store in one tab and the admin in another. An order placed on
   the store is in the admin at once, and what you do to it in the admin shows on the store.
4. If the demo was open in any tab while a new version went out, close every tab of the demo
   first, then do steps 1-3 in a new tab.

## The story in one line

A brand sells on subscription. The shopper buys, manages the subscription and gets help on the
store; the merchant sees it all, sends the order, runs a campaign, and switches on search and
recommendations.

## Steps

| # | Where | Do | Say |
|---|---|---|---|
| 1 | Store, home | Scroll the home page: the hero with its **Made in Sweden** badge and three figures, the promises scrolling under it, the **Shop by goal** carousel (five goals), the range (twelve products), **The Vitaheal promise**, the **Winter wellness week** band counting down (press **Copy** beside the code), the figures and three customers' words. Press **Shop** in the menu, then **Sleep**, then **Unwind**. | "This is the brand's own store: its colours, its photos, prices in US dollars. A Swedish brand selling in the US, so the badge says Made in Sweden. The hero gives three facts a shopper cares about: what a plan saves, free shipping on every order, and 30 days to try Unwind. The running campaign has its own band with the time left, taken from the campaign's dates, so it goes when the campaign ends. The menu opens by goal." |
| 2 | Store, product | Point at the stars and the badges under the title. Press **Can**, then **Bag** again: the price and every plan follow. Point at the three purchase options and the line under them (**Subscription terms**, **My subscriptions**). Scroll down: each row under the buy box says what it holds before it opens. Open **Supplement facts**, **How to use** (steps beside the photo) and **How subscriptions work** (the plans as cards), then keep scrolling: **Unwind, explained**, **Why Unwind**, **What's in Unwind** (a card per ingredient), **How Vitaheal compares**, the figures, the reviews and the questions. The bar at the foot of the window keeps the price and **Add subscription to cart**: press it, then **View cart** at the top. | "A supplement page has to say what is in it and how to take it: the facts panel, the other ingredients, how to use it, the warnings and a few questions, with the FDA statement under them. Under the buy box the page tells the product's story the way a supplement brand does: what it is, why it, what is in a serving, how the store compares and what customers say. Each part is a section the merchant moves, hides or adds in the theme builder, and each reads the product, so every product's page differs." |
| 3 | Store, cart | Type `WINTER15` in **Discount code**, press **Apply**. | "The code is from the campaign in the bar at the top. It lowers the first order; later deliveries stay at the plan's price, and the cart says so." |
| 4 | Store, checkout | Press **Checkout**. Tick the agreement, which has the **Subscription terms** under it. Press **Pay**. | "Checkout is in US dollars, with card, Apple Pay and Google Pay. The details are filled in for the demo: Ava Brown in San Francisco." |
| 5 | Store, account | On the confirmation press **Manage your subscription**. Under **Next deliveries** press **Skip** beside the first date, then **Skip this delivery**. | "Shoppers skip, pause or change plan on their own. On the 3-month supply they can cancel after the third delivery, and the card says when. No support ticket." |
| 6 | Store, chat | Open **Need help?**. Press **Where is my order?**. Then type "I am always tired in the afternoon". | "The assistant knows this shopper's order, and suggests products for a need. It does not give medical advice." |
| 7 | Admin, Commerce | **Orders**: open the newest order. Then **Subscriptions › Subscribers**: open Ava Brown. | "The order has the code and the discount on its line. The subscriber page has the same actions the shopper has, plus charge now." |
| 8 | Admin, then store | **Commerce › Subscriptions › Plans**: press **New plan**, then **Plan with delivery options**. Plan name `Balance subscribe and save`, shopper label `Subscribe and save`. Type `20` in the first row's **Discount**, press **Add plan option** twice and type `15` and `10`: every 1, 2 and 3 months. Tick **Sell Balance on this plan**, point at the **Shopper preview**, press **Create plan**. On the store open **Balance** and pick **Deliver every 2 months**. | "This is an early version of where subscriptions are heading: one plan, and the shopper chooses how often, each with its own discount. The product page offers the three at once, and the button reads Add subscription to cart." |
| 9 | Admin, then store | **Commerce › Fulfillment**: open the newest one. Press **Pack**, then **Pick carrier** (UPS is offered first) and **Create label**, then **Mark shipped**. On the store, open **Account**, then the order. | "The order is packed, labelled and handed to UPS in a few clicks. The shopper sees it is on its way, with the tracking number, without asking." |
| 10 | Admin, store › Campaigns | Show **Winter wellness week**: its code, orders and revenue. Open its menu, **Announce by email**. | "A campaign is a message on the store, a code, and its results. One click writes the email to this store's customers." |
| 11 | Admin, Merchandising | Open **Merchandising** for the store. Press **Connect Merchandising**. | "Seventeen products sync, and search and recommendations are on. The two refills only renewals send stay off the store." |
| 12 | Store | Type **sleep** in the search field in the header, then **tired** on the results page. Open Unwind and scroll to **Goes well with Unwind**. | "Unwind is pinned first for sleep. 'Tired' finds Magnesium, whose page talks about tiredness, and a synonym adds energy and focus. The row is chosen by the store's recommendation engine." |
| 13 | Admin, then store | **Merchandising › Synonyms › Add new**: `knackered` leads to `energy`. Search **knackered** on the store. | "Change a rule, and the store follows at once." |
| 14 | Admin, store › Themes | Open **Themes**. In **Theme library** press **Apply** on **Aurora**, read the list, press **Apply theme**. Press **Show store** in the message. Scroll the home page, open **Women’s Summit Down Jacket**, choose **Black** and **M**, open **Size guide**. Back on **Themes**, press **Restore original store**, then **Restore store**. | "A theme here is a whole store: its look, products, pages and campaigns. One click makes Vitaheal a copy of Aurora, an outdoor store in dollars; each colour has its own photos. Its plans are paused, its subscribers keep their subscriptions, and orders stay. Restore puts Vitaheal back, theme included. It is in the Settings tab too." |

## Business accounts

A second story, about five minutes, for a product manager or a prospect who sells to other
businesses: a business applies, the team approves it, and the buyer orders at trade prices. It is
not in the sales film; the `trade` film shows it. Start from a restored store, with the store in
one tab and the admin in another.

Applying, the review queue, approval and trade prices are in the product requirements. Quick
order, order again, the PO number, the minimum order and bank transfer go beyond them and are
shown as a proposal. In the product the applicant gets an email with the decision; the demo sends
none, and their account page shows it.

| # | Where | Do | Say |
|---|---|---|---|
| T1 | Store, footer | If the store tab is signed in (after the checkout in step 4), sign out on the account page first. Press **Business accounts**. Fill in the form as a new business, with an email you have not used here. Phone and tax ID are required, and so is a resale certificate: under **Documents** choose any PDF, JPG or PNG. Tick the trade terms and press **Send application**. Enter any six digits and select **Verify and submit**. The demo sends no email. The page gives the application's number and a link that always shows where it stands. | "A gym, a clinic or a shop applies on the store and attaches the certificate you ask for. No password: they sign in with a code." |
| T2 | Admin | The bell has the new application, and **Commerce › B2B › Business Applications** shows how many are waiting. Open the page: it is first under **Pending**. Open it. | "The team sees who applied and for which business, and is warned if the same business applied before." |
| T3 | Admin, the application | Point at **Documents**. Press **Approve**: the dialog says it creates the company. Keep **Wholesale** as the customer group and press **Approve**. Open **Commerce › B2B › Companies**: the business is there, with its first buyer. | "Approving puts the buyer in a customer group and makes the business a company. The store's price list for that group gives 30% off." |
| T4 | Store, account | Open the account page: it says **Trade prices are on**. Open any product. | "The same store, now at their prices, with the usual price beside it." |
| T5 | Store, Quick order | Press **Quick order**. Type 5 beside an Electrolytes flavour: the page says how much is missing to reach $250. Make it 15 and press **Add to cart**, then **Checkout**. | "One page for the whole order. The store's minimum for trade orders is checked here and at checkout." |
| T6 | Store, checkout | Type a **PO number**. Choose **Bank transfer** and press **Place order**. | "Their own purchase order number goes on the order. Bank transfer is offered to approved buyers only, and the order ships once the money has arrived." |
| T7 | Store, then admin | On the confirmation press **the order in Commerce**: it opens in a new tab. (An admin tab that was already open lists it under **Commerce › Orders › Sales Orders** too.) | "It is tagged Wholesale, has the PO number in its details, and waits for the transfer." |

- **A shorter path:** skip T1 to T3 and sign in on the store as `hannah.whitfield@example.com`
  (any six digits as the code). She is already approved.
- **Order again:** on the buyer's account page open a past order and press **Order again**.
- **Turning one down:** on an application press **Reject**, choose a reason and add an internal note
  for the team. The applicant is told the reason only if **Share the reason with the applicant** is
  ticked, and can apply again right away, with a new document if the last one was wrong.
- **A second buyer from the same business:** open application **TA-1006** (Graham Ellery). It says it
  matches Front Range Sports Medicine, which is already a company. Press **Approve** and keep "Add
  Graham as a buyer of Front Range Sports Medicine". The company's page now has two buyers, and no
  second company was made.
- **Taking it back:** on an approved application, the menu has **Revoke trade access**. The buyer
  sees the usual prices again.
- **An order they emailed in:** Commerce › Orders › Draft Orders › **New Draft Order**, choose
  **Vitaheal (demo)** as the sales channel, press **Create New Contact** and type the buyer's
  email, add the lines at their trade price, press **Mark as Paid**. The order is the store's and
  is tagged Wholesale. It shows in the admin only, not on the buyer's account page.
- **The store's rules:** the store's **Business accounts** page (in the store editor, under
  **Selling**) has the switch, the required fields,
  the documents to ask for, the usual review time, the terms, the minimum order and bank transfer.

## Subscriptions for BKM

A third story, about six minutes, for BKM or a product manager: a starter kit that renews as
refills, three deliveries before a shopper can cancel, the merchant's fixes and the store's own
rules. It is not in the sales film; the `subscriptions` film shows it. Start from a restored store,
with the store in one tab and the admin in another. Sign out of a business account first: a trade buyer buys once, so the kit's page tells
them it can't be bought with a business account.

Renewals are charged by hand here, with **Charge now**: nothing runs on its own, and no emails are
sent.

| # | Where | Do | Say |
|---|---|---|---|
| S1 | Store, product | Menu › **Shop** › **Sleep**, open **Unwind Starter Kit**. Point at **In this kit** and what it saves. Then at its one purchase option, **3-month supply**: $69.99 for the first delivery, "Renews as 3 × Unwind Refill, $83.97 per delivery" and "3 deliveries minimum, then cancel any time". Press **Add subscription to cart**, then **View cart**. | "BKM sells a starter kit once, then refills. The kit is only sold on a plan, so there is no one-time price. Before paying, the shopper sees what later deliveries send and cost, and the commitment." |
| S2 | Store, cart and checkout | Point at the Renews as line and **Then every 3 months**: $83.97, not the kit's price. Press **Checkout**. Read the agreement out: it says the 3-month supply can be cancelled after the third delivery. Tick it and press **Pay**. | "The repeat charge is the refills' price. The agreement names the minimum, so nobody is surprised later." |
| S3 | Store, account | Press **Manage your subscription**. Point at **Renews as**, the three **Next deliveries** and the line under them: cancelling opens with the third delivery, on its date. There is no Cancel yet. | "Shoppers skip any of the next three, order now, change the quantity or the address. They can't cancel before the third delivery, and the page says when they can." |
| S4 | Admin, Commerce | **Commerce › Subscriptions › Subscribers**: open the new subscriber. **Renews as** reads 3 × Unwind Refill and **Orders** reads 1 of 3 before cancelling. Press **Charge now**, then **Charge now** in the dialog. Then **Commerce › Orders › Sales Orders**: the newest order is **Subscription · renewal**. | "Charge now places the next order. It checks the refill is in stock first, then ships three refill bags at $83.97. The order type says which orders came from subscriptions." |
| S5 | Admin, Subscribers | Open the **Failed renewals** tab: the reason, the tries and the next retry. Open **Maya Reyes**. Press **Swap product**, choose **Clear Focus** and **Refill**, press **Swap product**. Then **Retry renewal**, and confirm. | "Her renewal was held because Clear Focus Refill is out of stock, so nothing was charged. Swapping the product fixes it, and Retry checks the product again before it charges. A declined card, like Noah Patel's, says so instead." |
| S6 | Admin, then store | **Commerce › Subscriptions › Settings**: switch off **Skip a delivery** and press **Save changes**. On the store's account page the **Skip** buttons are gone. In **Need help?** type "I want to skip my next delivery". Then switch **Skip a delivery** back on: the store's FAQ, home page and Subscribe and save text still say shoppers can skip (a restore switches it back on too). | "Each store decides what subscribers change themselves. The account page and the chat follow the same settings." |

- **The merchant can cancel at any time:** on the new subscriber, the menu's **Cancel
  subscription** works before the third delivery; the shopper's page does not offer it.
- **The other way round:** Henry Walsh is on the kit after his first order; Emma Collins is past
  her third, so her account card offers Cancel. Sign in on the store with either email (any six
  digits as the code).

## More to show if they ask

- **Flavours:** open **Vitaheal Electrolytes** and pick **Wild Berries**, then **Starter Pack
  (both flavours)**: $49.99, with $55.98 struck through. The plans follow the choice.
- **Quality and testing:** press a badge (**Vegan**) under a product: the Quality and testing page
  opens at that badge's section. The footer's **Help** column has it and the **FAQ** page.
- **Subscribe and save:** the menu's **Subscription** opens the products sold on a plan, with what
  each plan saves, how it works in three steps, and when a shopper can cancel.
- **How a store is made:** Sales channels › **Create sales channel**. The new store shows its setup
  steps, then a **Launch your store** checklist. The click-by-click is in
  [daybloom-demo-script.md](daybloom-demo-script.md), "To start from the very beginning".
- **Refills and general supplements:** open **Shop** › **Immunity**: Vitamin D3 + K2, Vitamin C +
  Zinc and Daily Multi. Open **Plant Protein**: it opens on **Refill bag** ($36.99), the cheaper
  format; **Can** is $39.99. Both are on the plans: the bag is $77.67 per 3-month delivery and
  $29.59 monthly. Daily Greens and Creatine work the same way.
- **The assistant on the range:** in **Need help?** type "Do you sell refills?" (it names
  the products that come in one, with the newest as cards), "Is there a refill bag for the protein?"
  (Plant Protein), "Do you have anything for a cold?" (the three Immunity products), "protein
  after the gym" (Plant Protein and Creatine) or "something for my heart" (Omega-3). Each answer
  has product cards.
- **Search for winter:** once Merchandise Cloud is connected, search **flu**, **cold** or
  **winter**. A synonym leads to the three Immunity products.
- **A wrong code:** type `NOPE`, or `BLACK25` (ended). Each says why.
- **A redirect:** search **returns** on the store: it opens the refund policy.
- **A search with no result:** it offers the collections instead of a dead end.
- **Search preview:** Merchandising › Search › Preview shows what shoppers get, before they do.
- **Pinning:** Merchandising › Search › Pinning: open **energy**. Electrolytes leads although it
  never says "energy".
- **Another engine:** in Recommendation engines switch **Goes well with** off and **New in** on.
  The row under a product changes.
- **Add a product:** Products › Create product, assign it to Vitaheal. It is in the store, and
  in its search, at once.
- **Charge now:** on a subscriber, to place a renewal order.
- **Upcoming orders:** Commerce › Subscriptions › Subscribers › **Export upcoming orders** downloads
  the next 30 days of renewal orders by product, for planning stock, held renewals' next tries
  included (so Clear Focus Refill, which is out of stock, is in it).
- **Delivered:** on a shipped fulfillment press **Mark delivered**. The order is complete and the
  shopper's order page says Delivered.
- **How the options look:** the store's **Themes** › edit the theme › **Product** › Product detail ›
  **Purchase options**. Choose radio buttons or a dropdown, change the line under the options,
  press **Publish**. Restore the store afterwards.
- **A product's facts:** Products › **Magnesium** › **Product facts**. Change a value, press
  **Save**: the store's Product facts row shows it. A product with a supplement label (Unwind, say)
  shows its **Supplement facts** panel instead.
- **A goal's own line:** open **Shop** › **Sleep**: the collection says what it is for under its
  title. The menu's **About** has the story, the guarantee and the help pages.
- **A bigger menu and a plan with delivery options, seeded:** the Daybloom (demo) store
  ([daybloom-demo-script.md](daybloom-demo-script.md)).
- **Phone:** make the store's tab narrow and press the menu button. **Shop** and **About** open in
  place inside the menu. Once Merchandise Cloud is connected, the search field has a row of its own
  under the header.

## What not to promise

These work in the admin but do not change the store yet, or are not built at all (the last
five). If asked, say they are not part of this demo.

- Search rules (boost and bury), promo cards and banners.
- Smart collections and collection merchandising.
- Recommendation engines on pages other than the product page, and an engine's filters.
- Search filters, suggestions while typing, and spelling correction.
- Email opens and clicks: a sent campaign reads "Sending".
- Printed pick lists and packing slips, carrier rates, and a parcel split over two locations.
- A second discount code on one order, or a discount on later deliveries.
- A cart drawer, a free-shipping progress bar and a "Subscribe and save" switch on a cart line.
  Shipping is free on every order: the store has no shipping rates yet.
- Reviews beyond the three on each product: they are written for the demo, with no review
  requests, moderation, photos or filters. Nor a searchable FAQ, or lab reports to download.
- Renewals that charge on their own: every renewal here is charged by **Charge now** (or the
  shopper's **Order now**). There is no scheduler, and a failed renewal's "next retry" date is not
  tried by itself. A shopper's early **Order now** on a product that is out of stock only says so;
  it does not put the subscription on hold.
- Emails or texts about a subscription: none are sent (the order confirmation, a reminder before a
  charge, a failed payment). The shopper reads everything on their account page.
- A shopper changing the product they get, or their payment method: the merchant swaps the
  product; payment methods can't be changed yet.

## If something looks wrong

- **No search field on the store:** Merchandise Cloud is not connected yet (step 11).
- **No discount code field in the cart:** no campaign with a code is running. Restore the store.
- **Numbers differ from the film:** someone used the demo before you. Restore the store.
- **The film looks different, or says nine products sync:** the films were recorded before the
  merge with master, on the classic drawing with eleven products. The store's look, and the
  seventeen products it syncs, are right.
- **The store looks like another store (Northfold, Torqline, Lumos, Aurora or Daybloom):** another theme is
  applied. Restore the store.
- **The store has eight products, or the older look (Figtree, the menu centred under the logo):**
  the page was open while the new version went out. Close every other tab of the demo, then
  reload. If it still has eight products, press **Restore original store** in the store's Settings
  tab: the store is set up again with all its products and the new look.
- **Changes made before the store moved to US dollars are gone:** the store was set up again for
  the sixteen products and US dollars. Orders are still there; the subscribers are the seeded
  ones.
- **Changes made before 8 December are gone:** the store was set up again for the merge (the kit,
  the labels and the new copy). Orders are still there.
- **Prices in kronor on the store:** the page was open while the new version went out. Close every
  other tab of the demo, then reload.
- **An order in kronor in Commerce:** it was placed before the store moved to US dollars. Orders
  stay as they were placed.
- **Kronor, Linnea Berg or PostNord in the film:** a film recorded before the store moved to US
  dollars shows them. The store's dollars, Ava Brown and UPS are right.
- **A product or collection opens scrolled down the page:** the page was open while the new
  version went out. Reload it once.
- **Create plan says the name is taken, or Balance cannot take another plan:** the plan from step 8
  is still there. Restore the store.
