# Vitaheal demo: the walkthrough script

For a sales person showing the Vitaheal (demo) store to a prospect. It follows the film
(`npm run demo:video` makes `output/demo-video/vitaheal-demo.mp4`), so you can play the film or
do the same steps live. About 8 minutes live, three and a half minutes as a film. Step 12, the
theme library, is live only: the film does not show it. In step 2 the film does not change the
format or open Supplement facts; do those live.

Shorter films show one feature each. Run `npm run build`, then
`npm run demo:film -- --film=<name>` to make `output/demo-video/<name>.mp4`:

- `health`: the supplement store, steps 1, 2 and 6 in more detail (variants, facts, reviews,
  badges, the chat's label answers).
- `trade`: the trade accounts story below, T1 to T7.
- `subscriptions`: the subscriptions story below, S1 to S6.
- `themes`: the theme library by industry, and **What's new**.
- `hallonvik`: the candy wholesale store, in its own script (`hallonvik-demo-script.md`).

Vitaheal is a made-up Swedish supplements brand. Nothing is charged and nothing leaves your
browser.

## Before you start

1. Open the store's page: **Sales channels › Vitaheal (demo)**.
2. In its **Settings** tab, press **Restore original store**, then **Restore store**. This puts
   back the theme (its drafts and copies are removed), products, plans, subscribers, campaigns,
   chatbot and merchandising, and disconnects Merchandise Cloud, so the demo starts the same way
   every time. Orders you placed before stay in Commerce.
3. Press **View store**. Keep the store in one tab and the admin in another.
4. If the page was open while a new version went out, reload it once.

## The story in one line

A brand sells on subscription. The shopper buys, manages the subscription and gets help on the
store; the merchant sees it all, runs a campaign, and switches on search and recommendations.

## Steps

| # | Where | Do | Say |
|---|---|---|---|
| 1 | Store, home | Scroll the home page; point at the badges under the banner. Open **Sleep**, then **Unwind**. | "This is the brand's own store: its photos, its type. A Swedish brand selling in the US, so prices are in US dollars. Each badge leads to how they make and test their products." |
| 2 | Store, product | Point at the stars and the badges under the title. Press **Can**, then **Bag** again: the price and every plan follow. Open **Supplement facts**, and scroll to the three reviews under the product. Back at the top, point at the three purchase options. Keep **3-month supply**. Press **Add subscription to cart**, then **View cart**. | "A supplement page has to say what is in it and how to take it: the facts panel, the other ingredients, how to use it, the warnings and a few questions, with the FDA statement under them. Most of their orders are subscriptions, so the plan is the first choice, with what the shopper saves." |
| 3 | Store, cart | Type `WINTER15` in **Discount code**, press **Apply**. | "The code is from the campaign in the bar at the top. It lowers the first order; later deliveries stay at the plan's price, and the cart says so." |
| 4 | Store, checkout | Press **Checkout**. Tick the agreement. Press **Pay**. | "Checkout is in US dollars, with card, Apple Pay and Google Pay. The details are filled in for the demo." |
| 5 | Store, account | On the confirmation press **Manage your subscription**. Under **Next deliveries** press **Skip** beside the first date, then **Skip this delivery**. | "Shoppers skip, pause or change plan on their own. On the 3-month supply they can cancel after the third delivery, and the card says when. No support ticket." |
| 6 | Store, chat | Open **Need help?**. Press **Where is my order?**. Then type "I am always tired in the afternoon". | "The assistant knows this shopper's order, and suggests products for a need. It does not give medical advice." |
| 7 | Admin, Commerce | **Orders**: open the newest order. Then **Subscriptions › Subscribers**: open Ava Brown. | "The order has the code and the discount on its line. The subscriber page has the same actions the shopper has, plus charge now." |
| 8 | Admin, store › Campaigns | Show **Winter wellness week**: its code, orders and revenue. Open its menu, **Announce by email**. | "A campaign is a message on the store, a code, and its results. One click writes the email to this store's customers." |
| 9 | Admin, Merchandising | Open **Merchandising** for the store. Press **Connect Merchandising**. | "Nine products sync, and search and recommendations are on. The two refills only renewals send stay off the store." |
| 10 | Store | Search **sleep**, then **tired**. Open Unwind and scroll to **Goes well with Unwind**. | "Unwind is pinned first for sleep. 'Tired' has no product, but a synonym leads to energy and focus. The row is chosen by the store's recommendation engine." |
| 11 | Admin, then store | **Merchandising › Synonyms › Add new**: `knackered` leads to `energy`. Search **knackered** on the store. | "Change a rule, and the store follows at once." |
| 12 | Admin, store › Themes | Open **Themes**. In **Theme library** press **Apply** on **Northfold**, read the list, press **Apply theme**. Press **Show store** in the message. Back on **Themes**, press **Restore original store**, then **Restore store**. | "A theme here is a whole store: its look, products, pages and campaigns. One click makes Vitaheal a copy of Northfold, in dollars. Its plans are paused, its subscribers keep their subscriptions, and orders stay. Restore puts Vitaheal back, theme included. It is in the Settings tab too." |

## Trade accounts

A second story, about five minutes, for a product manager or a prospect who sells to other
businesses: a business applies, the team approves it, and the buyer orders at trade prices. It is
not in the sales film; the `trade` film shows it. Start from a restored store, with the store in
one tab and the admin in another.

Applying, the review queue, approval and trade prices are in the product requirements. Quick
order, order again, the PO number, the minimum order and bank transfer go beyond them and are
shown as a proposal. No emails are sent: the applicant reads every answer on their account page.

| # | Where | Do | Say |
|---|---|---|---|
| T1 | Store, footer | If the store tab is signed in (after the checkout in step 4), sign out on the account page first. Press **Trade accounts**. Fill in the form as a new business, with an email you have not used here. Phone and tax ID are required. Tick the trade terms and press **Send application**. | "A gym, a clinic or a shop applies on the store. No password: they sign in with a code." |
| T2 | Admin | The bell has the new application, and **CDP › Wholesale Applications** shows how many are waiting. Open the page: it is first under **Pending**. Open it. | "The team sees who applied and for which business, and is warned if the same business applied before." |
| T3 | Admin, the application | Press **Approve**. Keep **Wholesale** as the customer group and press **Approve**. | "Approving puts the buyer in a customer group. The store's price list for that group gives 30% off." |
| T4 | Store, account | Open the account page: it says **Trade prices are on**. Open any product. | "The same store, now at their prices, with the usual price beside it." |
| T5 | Store, Quick order | Press **Quick order**. Type 5 beside an Electrolytes flavour: the page says how much is missing to reach $250. Make it 15 and press **Add to cart**, then **Checkout**. | "One page for the whole order. The store's minimum for trade orders is checked here and at checkout." |
| T6 | Store, checkout | Type a **PO number**. Choose **Bank transfer** and press **Place order**. | "Their own purchase order number goes on the order. Bank transfer is offered to approved buyers only, and the order ships once the money has arrived." |
| T7 | Store, then admin | On the confirmation press **the order in Commerce**: it opens in a new tab. (An admin tab that was already open lists it under **Commerce › Orders › Sales Orders** too.) | "It is tagged Wholesale, has the PO number in its details, and waits for the transfer." |

- **A shorter path:** skip T1 to T3 and sign in on the store as `hannah.whitfield@example.com`
  (any six digits as the code). She is already approved.
- **Order again:** on the buyer's account page open a past order and press **Order again**.
- **A question first:** on an application press **Request info** instead. The applicant answers on
  their account page, and the application comes back to **Pending**.
- **Taking it back:** on an approved application, the menu has **Revoke trade access**. The buyer
  sees the usual prices again.
- **An order they emailed in:** Commerce › Orders › Draft Orders › **New Draft Order**, choose
  **Vitaheal (demo)** as the sales channel, press **Create New Contact** and type the buyer's
  email, add the lines at their trade price, press **Mark as Paid**. The order is the store's and
  is tagged Wholesale. It shows in the admin only, not on the buyer's account page.
- **The store's rules:** the store's **Trade accounts** page (in the store editor, under
  **Selling**) has the switch, the required fields,
  the terms, the minimum order and bank transfer.

## Subscriptions for BKM

A third story, about six minutes, for BKM or a product manager: a starter kit that renews as
refills, three deliveries before a shopper can cancel, the merchant's fixes and the store's own
rules. It is not in the sales film; the `subscriptions` film shows it. Start from a restored store,
with the store in one tab and the admin in another. Sign out of a trade account first: a trade buyer buys once, so the kit's page tells
them it can't be bought with a trade account.

Renewals are charged by hand here, with **Charge now**: nothing runs on its own, and no emails are
sent.

| # | Where | Do | Say |
|---|---|---|---|
| S1 | Store, product | Menu › **Sleep**, open **Unwind Starter Kit**. Point at **In this kit** and what it saves. Then at its one purchase option, **3-month supply**: $69.99 for the first delivery, "Renews as 3 × Unwind Refill, $83.97 per delivery" and "3 deliveries minimum, then cancel any time". Press **Add subscription to cart**, then **View cart**. | "BKM sells a starter kit once, then refills. The kit is only sold on a plan, so there is no one-time price. Before paying, the shopper sees what later deliveries send and cost, and the commitment." |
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
- **Quality and testing:** press a badge (**Vegan**) under a product or the home banner: the
  Quality and testing page opens at that badge's section. The footer's **Help** column has it and
  the **FAQ** page.
- **Subscribe and save:** the menu's **Subscription** opens the products sold on a plan, with what
  each plan saves, how it works in three steps, and when a shopper can cancel.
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
- **Phone:** make the store's tab narrow. Search is in the menu.

## What not to promise

These work in the admin but do not change the store yet, or are not built at all (the last
five). If asked, say they are not part of this demo.

- Search rules (boost and bury), promo cards and banners.
- Smart collections and collection merchandising.
- Recommendation engines on pages other than the product page, and an engine's filters.
- Search filters, suggestions while typing, and spelling correction.
- Email opens and clicks: a sent campaign reads "Sending".
- A second discount code on one order, or a discount on later deliveries.
- A cart drawer, a free-shipping progress bar, a "Subscribe and save" switch on a cart line, and
  an add-to-cart bar that stays on screen on a phone. Shipping is free on every order: the store has
  no shipping rates yet.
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

- **No search box on the store:** Merchandise Cloud is not connected yet (step 9).
- **No discount code field in the cart:** no campaign with a code is running. Restore the store.
- **Numbers differ from the film:** someone used the demo before you. Restore the store.
- **The store looks like Northfold or Torqline:** another theme is applied. Restore the store.
