# Demo stores: QA checklist

A check per line, with the result to expect. It covers the groundwork (Vitaheal unchanged), each
demo store, and the theme library with Apply, Restore, Start from a theme and Delete store: Northfold,
Torqline, Lumos (Part 5), Aurora (Part 6) and Hallonvik (Part 7); Daybloom, added in the feedback
round, with Vitaheal's move to the Lumos look (D.22 to D.37), and Rubbecca's second review:
Vitaheal's sixteen products and pages that open at their top (D.38 to D.65); Akhilesh's ask for
Vitaheal in US dollars (D.66, with the rows above that expect dollars); and what changed when the
commerce fast track was merged with master (M.1 to M.9). The click-by-click flows are in the demo
scripts: [Vitaheal](vitaheal-demo-script.md), [Northfold](northfold-demo-script.md),
[Torqline](torqline-demo-script.md), [Lumos](lumos-demo-script.md), [Aurora](aurora-demo-script.md),
[Daybloom](daybloom-demo-script.md) and [Hallonvik](hallonvik-demo-script.md). How it works is in
[demo-stores.md](demo-stores.md).

## Before you start

- Use a fresh browser profile, or clear the demo keys: in DevTools › Application › Local Storage,
  remove every key that starts with `mp.vitaheal-demo.`, `mp.demo-store.` or `mp.store-builder.`.
  Session storage keys start with `mp.storefront.`.
- Keep the admin in one tab and the storefront in another. Most checks need both.
- Run each part at 1280 px wide and again at 375 px. Watch the console: it should stay clean.
- To list the keys a store holds, paste this in the console:
  `Object.keys(localStorage).filter((k) => /^mp\.(vitaheal-demo|demo-store|store-builder)\./.test(k)).sort()`

## Part 1: groundwork (Vitaheal works exactly as before)

| # | Check | Expected |
|---|---|---|
| 1.1 | Open the app in a fresh browser and list the keys. | One key only: `mp.vitaheal-demo.installed.v1`, holding `"blueprintId":"vitaheal"` and `"seedVersion":4` (since 2026-11-25 it records the seed Vitaheal holds; 4 since the merge on 2026-12-08). No other `mp.vitaheal-demo.`, `mp.demo-store.` or `mp.store-builder.` key exists until something is changed. Reload: nothing more is written. |
| 1.2 | Walk the Vitaheal script, steps 1 to 14. | Every step behaves as the script says: stars and claim badges under Unwind's title, **Can** and **Bag** moving the price and every plan, **Supplement facts** and the three reviews, US-dollar prices, `WINTER15` takes 15% off the first order, Skip on the first of the next deliveries works, the assistant answers, the order and Ava Brown show in Commerce, the plan with delivery options is created and Balance offers its three frequencies, the fulfilment ships by UPS, Connect Merchandising syncs seventeen products (the two refills hidden from the storefront are not sent), `tired` finds Magnesium and, through a synonym, energy and focus, `knackered` works after the synonym is added, and Aurora applies and is restored. |
| 1.3 | Compare the Vitaheal storefront home with `public/storefront/vitaheal/theme.jpg`. | Same look: the Lumos look in navy on white (Inter, uppercase headings), the menu with **Shop**, **Subscription** and **About**, the hero with its badge and three figures, the announcement bar with `WINTER15`. The picture is made by `npm run themes:thumbnails` after a build. It shows the first screen. Since 2026-12-08 the hero's shipping figure reads "Free / Shipping on every order"; a picture that still shows $50 was taken before and needs taking again. |
| 1.4 | Look at a charged amount (checkout total, receipt), then at the checkout's fields. | US dollars with cents, such as "$58.77" for Electrolytes on the 3-month supply. Product pages and the cart show cents too: nothing is rounded. The checkout is filled in with Ava Brown, 200 Market Street, San Francisco, CA 94105, with a State field; its countries are United States, Canada, Australia, New Zealand and United Kingdom. The order in Commerce has the address typed. |
| 1.5 | Products: open a Vitaheal product. | Product ids 2001 to 2016: the first eight as before, then the eight added on 2026-11-25. Then 2017 (Unwind Starter Kit), 2018 (Unwind Refill) and 2019 (Clear Focus Refill). The two refills are listed in the admin but never on the storefront. |
| 1.6 | Change a Vitaheal product's price, then reload. | The change stays. The key `mp.vitaheal-demo.products.v4` exists. |
| 1.7 | In a browser that used Vitaheal before this work, open the store. | Since Vitaheal's seed 2 (3 since it moved to US dollars, 4 since the merge on 2026-12-08) such a browser is seeded again on its next start: see D.60 and D.66. Products saved before `products.v4`, plans before `plans.v2` and subscriptions before `subscriptions.v3` are not read either, so every store's products, plans and subscriptions show as seeded once. A store's self-service settings are kept under `subscription-settings.v1` once changed. |
| 1.8 | Store › Settings › Store data › **Restore original store**, then **Restore store**. | Toast "Vitaheal (demo) is back to how it started". The product change is gone. The only `mp.vitaheal-demo.*` keys left are `mp.vitaheal-demo.installed.v1` (seed 4, written again at once) and `mp.vitaheal-demo.emails.v1` if another store has an announcement email. |
| 1.9 | Account page on the Vitaheal storefront, after an order. | It lists the shopper's subscriptions and their orders. |

### Vitaheal: the health and supplements theme (2026-12-07)

What the script's steps do not already show.

| # | Check | Expected |
|---|---|---|
| 1.10 | Vitaheal Electrolytes: pick **Starter Pack (both flavours)**. | $49.99 with $55.98 struck through. The plans follow the choice: 3-month supply $104.97, Monthly subscription $39.99, One-time purchase $49.99. Both plans show **Free shipping**. Lemon & Ginger shows $27.99 with nothing struck through. |
| 1.11 | **Shop** › **Sleep** › **Unwind**. | Stars with a count and up to two badges under its title, and three reviews under the product. |
| 1.12 | Press **Vegan** under a product's title. | `/page/quality` opens at its Vegan section. |
| 1.13 | The footer, then a product page. | The footer's Help column has **FAQ** and **Quality and testing**, and the FDA statement sits above the copyright. On a supplement's page it also sits under the label's rows. Product cards show stars with a count under the name. |
| 1.14 | Menu › **Subscription** (`/collections/subscription`). | "Subscribe and save" above the grid: what each plan saves, three steps and when a shopper can skip, pause or cancel. |
| 1.15 | Electrolytes in **Wild Berries**: subscribe on the 3-month supply, pay, then open the account. | The subscription card reads "Wild Berries · 3-month supply · …". Commerce › Subscriptions › Subscribers › the new subscriber shows "Wild Berries" beside the SKU. |
| 1.16 | On Unwind's page, open **Need help?** and ask "What are the ingredients?", then "Which of your products contain magnesium?". Then ask "something for hydration". | The first answer reads Unwind's supplement facts and other ingredients, with a link to Unwind. The second is not Unwind's label (the assistant does not search the range by ingredient yet). The Electrolytes card offers **Choose options**, which opens its page, not Add to cart. |

### Vitaheal: subscriptions for BKM (2026-12-07)

The walkthrough is "Subscriptions for BKM" in the [Vitaheal script](vitaheal-demo-script.md). Restore
Vitaheal first.

| # | Check | Expected |
|---|---|---|
| 1.17 | **Shop** › **Sleep** › **Unwind Starter Kit**. | "In this kit": Unwind Can, 2 × Unwind Refill, "You save $21.98 compared with buying each one on its own." One purchase option, **3-month supply**, chosen: $69.99 "first delivery" with $99.99 struck through, "1 unit every 3 months", "Renews as 3 × Unwind Refill, $83.97 per delivery", "3 deliveries minimum, then cancel any time". No One-time card and no express buttons. |
| 1.18 | Open **All products** and **Subscription**; then the address `/products/unwind-refill-2018`. | Neither refill is listed. The address shows "We can’t find that page". |
| 1.19 | Add the kit, open the cart, then Checkout. | The line says "Renews as 3 × Unwind Refill, $83.97 per delivery" and "$69.99 first delivery"; **Then every 3 months** is $83.97. At checkout the same line is under the kit, and the agreement reads "… charges my payment method $83.97 every 3 months until I cancel. I can cancel the 3-month supply after my third delivery. …". |
| 1.20 | Pay. Read the confirmation, then open the order from **Your account**. | "Unwind Starter Kit renews as 3 × Unwind Refill, $83.97 per delivery." The order page's kit line says the same. |
| 1.21 | The account's subscription card. | Facts: Next delivery, Per delivery $83.97, **Renews as** 3 × Unwind Refill. **Next deliveries** lists three dates, each with **Skip**. "You can cancel once your third delivery is charged, on …". No Cancel button. Buttons: Order now, Pause, Change quantity, Change address. No Change plan (the kit is on one plan only). |
| 1.22 | **Skip** beside the second date, then **Skip this delivery**. | Message "Skipped the delivery of … Your next Unwind Starter Kit delivery is still …". The list now shows the first, third and fourth dates. |
| 1.23 | **Change quantity**: type 2. Then **Change quantity**. | Before saving: "Each delivery then sends 6 × Unwind Refill for $167.94, from …". After: Per delivery $167.94. Typing 0 says "Enter a whole number from 1 to 99." and saves nothing. |
| 1.24 | **Change address**: empty the city, **Save address**; then fill it in and save. | First: "Fill in the street address, city, ZIP code and country." Then "Your Unwind Starter Kit deliveries now go to …". The admin's subscriber shows the new address. |
| 1.25 | **Order now**, then **Order now** in the question. | "Thank you. We took $83.97 …" (or $167.94 after 1.23) with the order number. Commerce › Orders › Sales Orders: the newest order is **Subscription · renewal**, and its line is Unwind Refill. |
| 1.26 | Sign in on the store as `henry.walsh@example.com`, then `emma.collins@example.com`, then `maya.reyes@example.com`, then `noah.patel@example.com` (any six digits). | Henry: kit card, no Cancel, cancelling opens on a date about three months after his next delivery. Emma: **Cancel subscription** offered. Maya: status **On hold**, "Clear Focus Refill is out of stock, so your delivery is on hold and nothing was charged…", only **Cancel subscription**. Noah: **Payment failed**, "We couldn’t take your last payment…", **Try the payment again** and no Cancel. |
| 1.27 | As Maya, open **Need help?** and ask "when does my subscription renew?". | "Your Clear Focus delivery is on hold because Clear Focus Refill is out of stock, so nothing was charged…". The card's status reads On hold. |
| 1.28 | Admin › Commerce › Subscriptions › Settings, Vitaheal (demo): switch off **Skip a delivery**, set **Changes close before a charge** to 30, **Save changes**. Back on the store as `jacob.turner@example.com` (monthly, next delivery within 30 days), and in the chat ask "I want to skip my next delivery". | No **Skip** beside any date, and no Pause, Change plan, Change quantity or Change address while the next delivery is within 30 days ("It’s too late to change your … delivery: changes close 30 days before each one."). The chat says it "can’t be skipped from here or your account page" and its card has no Skip button. Set the settings back. |
| 1.29 | Settings: set **Longest pause** to 2. On the store as Emma press **Pause**. | A **Pause for** list with 1 and 2 deliveries, and the day deliveries start again. **Pause subscription** keeps the status Active and moves the next delivery past the paused ones. |
| 1.30 | Sign in as an approved trade buyer (`hannah.whitfield@example.com`) and open the kit. | "Unwind Starter Kit is sold on a subscription only, so it can’t be bought with a business account." No purchase options, quantity or Add to cart. **Quick order** has no kit row. |

## Part 2: Northfold

| # | Check | Expected |
|---|---|---|
| 2.1 | Sales channels list. | **Northfold (demo)**, store #13, after the other stores. |
| 2.2 | Storefront home. | Matches `public/storefront/northfold/theme.jpg`: off-white page, Instrument Serif headings, square corners, black buttons, the `LAYERS20` bar. |
| 2.3 | Women: filter **Size M** and **Color Black**. | 5 of 12 styles. The filters are in the address; Back and a shared link keep them. On a phone they open as a sheet. |
| 2.4 | Linen Overshirt: pick **Sand**, press **Add to cart** without a size. | The photos follow the color. A message asks for a size; the button is not greyed out. |
| 2.5 | Linen Overshirt in Sand: look at **L**. | Struck through, still visible. Picking it says L is sold out. |
| 2.6 | **Size guide**, switch to **cm**. | The chart from the admin, in centimeters, with how to measure. Esc closes it. |
| 2.7 | Add M / Sand, apply `LAYERS20` in the cart. | The line reads "Size M · Sand" with the Sand photo. $98.00 becomes $78.40. |
| 2.8 | Checkout, Pay, **Track your order**. | Checkout in dollars, delivery only. The order page shows the line, the discount and the address. The account lists the order. |
| 2.9 | Knitwear: **+** on Merino Crewneck Sweater, pick **M**. | A sheet with size and color; Add to cart adds it without leaving the page. |
| 2.10 | Search `jumper`, then `returns`. | `jumper` finds the three sweaters. `returns` opens the refund policy. |
| 2.11 | Chat: "What size merino sweater for a 38 inch chest?", then "I'm allergic to wool". | A size from the piece's chart and fit note. Pieces without wool, with no medical advice. |
| 2.12 | Admin › Orders: the newest order. | The line says "M · Sand" with the right photo, and the code and discount. |
| 2.13 | Admin › Products › Linen Overshirt. | A variant grid grouped by color: 15 variants with swatch, SKU, price, stock. |
| 2.14 | Change the Sand swatch and publish, with the storefront open in the other tab. | The open storefront shows the new swatch without a reload. |
| 2.15 | Products › Size charts › Women's tops: change **Bust** for **M**, save. | The size guide on every women's top shows the new value. |
| 2.16 | Store › Campaigns › Fall layers › **Announce by email**. | An email to "Northfold customers" is written. |
| 2.17 | Restore the store from the Settings tab. | Toast "Northfold (demo) is back to how it started". The swatch and chart changes are gone. Merchandise Cloud is connected. Vitaheal is unchanged. |

## Part 3: Torqline

| # | Check | Expected |
|---|---|---|
| 3.1 | Sales channels list. | **Torqline Auto Parts (demo)**, store #14, after Northfold. |
| 3.2 | Storefront home. | Matches `public/storefront/torqline/theme.jpg`: charcoal header, safety-yellow buttons, Barlow Condensed headings, the vehicle finder, the `BRAKES15` bar. |
| 3.3 | **Select vehicle**: 2019, Ford, F-150, **Save vehicle**. | The header says "2019 Ford F-150". Home shows "Popular parts for your 2019 Ford F-150". |
| 3.4 | Brakes. | "Showing parts for 2019 Ford F-150", **Only show parts that fit** on: 2 of 4 brake parts. Every card has a part number, a fit badge, stock and Add to cart. |
| 3.5 | Turn **Only show parts that fit** off. | The car parts show, badged "Doesn't fit your 2019 Ford F-150": an icon and words, never color alone. |
| 3.6 | Ceramic Brake Pads, Truck & SUV: pick **Front**. | A green fit banner. The part number follows the position. **Vehicle fit** highlights your vehicle. |
| 3.7 | Search `tqbrk4472`. | Goes straight to the part with the rear pads chosen. |
| 3.8 | Add Front pads, apply `BRAKES15`. | The line reads "Front · Part # TQ-BRK-4471 · Fits 2019 Ford F-150". $64.99 becomes $55.24. |
| 3.9 | Checkout, Pay, **Track your order**. | The order page keeps the part number and the vehicle. |
| 3.10 | Change the vehicle to 2015 Honda Civic, open Brakes. | "No parts fit your 2015 Honda Civic in Brakes", with **Show all brake parts** and **Change vehicle**. |
| 3.11 | **Clear vehicle** in the vehicle drawer. | Cards drop their fit badges (universal parts keep "Universal fit"). A product page says **Check fit**. |
| 3.12 | Chat: "Will the front brake pads fit my 2019 F-150?", then "Can I fit brake pads myself?". | A fit answer from the same table. Brake work is sent to a qualified mechanic. |
| 3.13 | Admin › Products › Standard Battery › Vehicle fitment › **Add vehicle**: Ford F-150 2015-2020, Save. | The open storefront says "Fits your 2019 Ford F-150" on the battery. Adding the same vehicle again is refused. |
| 3.14 | Reload the storefront tab, then paste its address into a new tab. | After the reload the vehicle is still chosen. The new tab has no vehicle: it lives for the tab. |
| 3.15 | Restore the store from the Settings tab. | Toast "Torqline Auto Parts (demo) is back to how it started". The battery's added fitment is gone and the vehicle is forgotten. |

## Part 4: theme library, Apply, Restore, Start from a theme, Delete store

### The Themes page

| # | Check | Expected |
|---|---|---|
| 4.1 | Vitaheal (demo) › **Themes**. | Current theme Vitaheal, then **Theme library**, then **Themes installed**. |
| 4.2 | The library cards. | Seven cards in this order: Vitaheal, Northfold, Torqline, Lumos, Aurora, Daybloom, Hallonvik. Each has its thumbnail (16:10, alt "Storefront of the {name} theme"), "v1.0", its kind, a description, "Showcase: {store}", and its actions. |
| 4.3 | The Vitaheal card on Vitaheal's page. | A "Current theme" chip, no Apply. Preview opens the store. |
| 4.4 | **Preview** on the Northfold card. | Northfold's storefront opens in a new tab. The link's name says it opens a new tab. |
| 4.5 | Make the window 375 px, then 768 px, then 1280 px. | One column, then two, then three. |
| 4.6 | Neelam-Store › Themes. | One info alert says library themes can be applied only to the demo stores and stores made with Create sales channel. Every card offers Preview only. The current theme is still Aurora, with the Lumos draft. |
| 4.7 | Themes installed: the row menu on a published theme. | "Actions for {name}": Edit theme and Duplicate, no Delete. |
| 4.8 | **Duplicate**. | Toast "Copy of Vitaheal added as a draft". The copy is a Draft, right after the original. |
| 4.9 | Reload. | The copy is still there (`mp.vitaheal-demo.themes.v2`). |
| 4.10 | The copy's menu › **Delete draft**, confirm. | Dialog "Delete Copy of Vitaheal?", "The draft is removed from this store. The published theme stays." The copy is gone, with a toast. |

### Apply

| # | Check | Expected |
|---|---|---|
| 4.11 | Restore Vitaheal first. Put Unwind in the cart on the Vitaheal storefront tab. Then, in the admin, **Apply** on the Northfold card. | Dialog "Apply Northfold to Vitaheal (demo)?", "Vitaheal (demo) becomes a copy of the Northfold store.", danger button **Apply theme**, and these lines: 20 products replace the 19 in this store; Northfold’s look, 6 collections, 5 pages and menus replace this store’s; 3 campaigns, 9 search rules and 5 size charts replace this store’s; The chatbot answers as a clothing store; Business accounts are switched off, with their minimum order and bank transfer. Applications and approved buyers stay; This store’s price list is removed, so approved buyers pay the usual prices; Search works once this store connects to Merchandise Cloud; This store’s two subscription plans are paused, so no one new can subscribe; its nine subscribers keep their subscriptions; Changes you made to this store’s theme, products, pages, menus and campaigns are not kept: a restore brings back the original store, not your changes; Orders already placed stay. The cart is emptied; Restore original store puts this store back as it started. No "Prices change" line: both stores sell in US dollars. |
| 4.12 | Press **Apply theme**. | Toast "Vitaheal (demo) is now a copy of Northfold" with **Show store**, which opens the storefront in a new tab. |
| 4.13 | The storefront tab that was already open. | It shows Northfold's look, products and dollar prices without a reload. The cart says "This store changed while you were shopping, so your cart was emptied: Unwind." with **Got it**. |
| 4.14 | The Themes page now. | Current theme Northfold, "Copied from Northfold on {today}", **Restore original store**. The Northfold card says Current theme. The Vitaheal card offers **Restore original store** and says its showcase store runs Northfold right now, so it can't be previewed. |
| 4.15 | Northfold (demo) › Themes. | Its Vitaheal card's Preview is unavailable, with the same line. |
| 4.16 | Commerce › Subscriptions. | Vitaheal's two plans are listed as Paused. The nine subscribers are still listed. |
| 4.17 | Place an order on the Vitaheal storefront (now Northfold). | It shows in Commerce › Orders, in dollars. |
| 4.18 | Reload both tabs. | Still Northfold, still dollars. |
| 4.19 | In Themes installed, **Duplicate** Northfold. Then apply **Torqline** to the same store. | No "Prices change" line (dollars to dollars). The store runs Torqline. Copy of Northfold is still listed, as a Draft. |
| 4.20 | Apply **Vitaheal** to Northfold (demo). | The dialog says "Vitaheal’s two subscription plans are added", and has no "Prices change" line: both stores sell in US dollars, so the currency does not change. The storefront sells on plans, in dollars, with Vitaheal's look. |
| 4.21 | Fill storage first (or block it), then Apply. | Error toast "The theme could not be applied. This browser has no room left to keep it." Nothing changes. |

### Restore

| # | Check | Expected |
|---|---|---|
| 4.22 | On Vitaheal (running Torqline), **Restore original store** on the Current theme card. | Dialog "Restore the original store?", "Vitaheal (demo) goes back to the products it started with.", danger button **Restore store**. Its first line says the theme goes back to Vitaheal; there is no line about prices, because Torqline and Vitaheal both sell in US dollars. It also says theme drafts and copies are removed. |
| 4.23 | Press **Restore store**. | Toast "Vitaheal (demo) is back to how it started". Vitaheal's look, its nineteen products (seventeen on the storefront), US dollars, two active plans, nine subscribers. Theme copies are gone. |
| 4.24 | The order placed in 4.17. | Still in Commerce › Orders. |
| 4.25 | **Restore original store** on the Vitaheal card in the library, and in the Settings tab. | Both open the same dialog and do the same thing. |
| 4.26 | Apply a theme, then restore Northfold and Torqline the same way. | Each comes back as seeded, connected to Merchandise Cloud. |

### Start from a theme

| # | Check | Expected |
|---|---|---|
| 4.27 | Sales channels › Create sales channel › Web Store, **Enable Store Builder** on. | Four steps: Choose type, Configure, Theme, Review. |
| 4.28 | The Theme step. | "Start from a theme". **Blank** is selected. One card per theme with its thumbnail, kind and "Prices in …". Tab reaches each card and Space selects it. |
| 4.29 | Name it "Test Garage", pick **Torqline**, go to Review. | "Starts with": "A copy of Torqline: 21 products, 9 collections, 4 pages and 3 campaigns, priced in US dollars". |
| 4.30 | **Create sales channel**. | The store page opens on "Setting up Test Garage": four steps (five with Merchandise Cloud on), one running at a time, each saying Done, In progress or Waiting. The chip beside the name reads "Setting up", and there are no tabs, Preview or Edit theme yet. |
| 4.30a | Reload while it is setting up. | The same step is running: setup did not start again. |
| 4.30b | Wait a few seconds. | Toast "Test Garage is ready" with **Show store**. The overview appears with **Launch your store**, "5 of 8 steps done": a location, the first product, the theme, payments and the address are done. |
| 4.30c | Press **Mark as done** on **Check your shipping**. Reload. | Toast "Marked as done: check your shipping". "6 of 8 steps done", also after the reload. **Mark as not done** takes it back. |
| 4.30d | **Open tax categories**, then Back. **Manage** on payments, then Back. | Each opens its page; nothing is a dead end. |
| 4.30e | Mark the last two steps done. | "Every step is done" and a green "Your store is ready to launch" with **View store**, which opens the storefront in a new tab. |
| 4.30f | At 375 px. | The checklist is one column, each step's buttons under its words. No sideways scroll. |
| 4.31 | **Show store**. | Torqline's storefront at `/accounts/2000290/sales_channels/test-garage/storefront`, with the vehicle finder. |
| 4.32 | Sales channels list. | Test Garage is last. Atlas Outfitters is still first among web stores. |
| 4.33 | Reload, and open the store in a new tab. | Test Garage is still there (`mp.store-builder.created-stores.v1`). |
| 4.34 | Apply Northfold to Test Garage, then Restore. | It runs Northfold, then Torqline again. |
| 4.35 | Create another store, **Blank**. | Review says "A blank store: no products, pages or campaigns yet". The store needs setup, has no products and no current theme. Any theme can be applied; a restore makes it blank again, in its own currency. |
| 4.35a | The blank store's **Launch your store**. | "3 of 8 steps done". **Add your first product** has **Add product**; **Choose a theme** has **Choose theme**, which opens the theme library. The "ready" toast has no Show store. |
| 4.36 | Create a web store with Store Builder off. | Three steps, no Theme step. Its Themes page shows the info alert and Preview only. It cannot be deleted. |

### Restore and the launch checklist

| # | Check | Expected |
|---|---|---|
| 4.36a | On Test Garage with steps marked done: Settings › **Restore original store**. | The checklist is back to "5 of 8 steps done": nothing is marked by hand. No `…test-garage.launch.v1` key is left. |
| 4.36b | Open Vitaheal, Northfold, Torqline or Daybloom (demo). | No setup steps. The overview still says **Finish setup**, as before. |

### Delete store

| # | Check | Expected |
|---|---|---|
| 4.37 | Settings tab of Vitaheal, Northfold, Torqline and Neelam-Store. | No **Delete store** button. |
| 4.38 | Place an order on Test Garage. Then its Settings tab › **Delete store**. | Dialog "Delete Test Garage?", "The store is deleted from this browser.", saying its products, theme, pages, campaigns, search rules and chatbot are deleted, orders stay, and it can't be undone. |
| 4.39 | Confirm. | Back on the sales channels list, toast "Test Garage deleted". The store is gone from the list. |
| 4.40 | List the keys. | No `mp.demo-store.test-garage.*` key. `mp.store-builder.created-stores.v1` lists it only under `retired`. A new store named Test Garage becomes `test-garage-2`. |
| 4.41 | Commerce › Orders. | The order placed on Test Garage is still there. |
| 4.42 | Open Test Garage's old storefront address. | "Storefront not found". |

### The industry tabs

| # | Check | Expected |
|---|---|---|
| 4.43 | Vitaheal (demo) › **Themes**, the Theme library card. | Tabs under its heading, named "Filter themes by industry": **All 7** first and chosen, then Health and wellness 2, Clothing 1, Auto parts 1, Home and furniture 1, Outdoor 1, Food and drink 1. |
| 4.44 | Press each tab, then do the same with the keyboard. | Each shows its own cards only (Health and wellness: Vitaheal and Daybloom; Food and drink: Hallonvik); **All** shows the seven. The tabs are reached with Tab and chosen with Enter or Space, and a screen reader hears which is selected. |
| 4.45 | Apply Northfold to Vitaheal, then choose **Food and drink**. | Hallonvik and the Vitaheal card, which offers **Restore original store**: a filter never hides Restore. The Current theme card above offers it too. Restore Vitaheal afterwards. |
| 4.46 | Make the window 375 px. | The tabs scroll inside the card, with arrows; the page does not scroll sideways. |

## Part 5: Lumos

| # | Check | Expected |
|---|---|---|
| 5.1 | Sales channels list. | **Lumos Home (demo)**, store #15, after Torqline. |
| 5.2 | Storefront home at 1280. | Matches `public/storefront/lumos/theme.jpg`: indigo bar, LUMOS wordmark, a search field in the header, the uppercase Inter hero with "PERFECT PLACE" in indigo, a New arrivals badge, two buttons and a stats strip. |
| 5.3 | Scroll the home page. | "Shop by room" carousel on a pale tint (labels over photos, one dot per room, it loops); "Brands we carry" with six made-up logos; "Featured products" with Boxed cards and Previous/Next arrows; "The Lumos difference" with four cards. |
| 5.4 | The same at 375. | Hero 48px headline, buttons stacked, stats in one row; one room at a time; logos three to a row; the header search sits in its own row; nothing scrolls sideways. |
| 5.5 | Living Room. | Boxed cards (badge, heart, bold name, price, full-width ADD TO CART). Filters are Category, Color, Brand and Price (no Size). Stone Side Table shows $219 and the struck $269. |
| 5.6 | Arlo 3-Seat Sofa: pick Slate. | The gallery keeps the Oat photos and says "Shown in Oat". The rows include "Dimensions and materials" and "Warranty". |
| 5.7 | Hearts on two cards and on a product page; open the header heart. | Each heart is pressed (filled indigo); the header says "Wishlist, 3 items"; `/wishlist` lists the three, newest first. Removing one moves focus to the next heart. |
| 5.8 | Add the sofa (Oat), apply COZY20, pay. | 20% off the living room at checkout; the order page and Commerce › Orders show "Fabric: Oat". |
| 5.9 | Chat: "How wide is the Arlo sofa?", "Will the Ledger desk fit a 60 inch wall?", "Do you assemble it?". | Answers from the product's own Width, from comparing 60 in with the desk, and from the Assembly row and the delivery page (no promise the pages don't make). |
| 5.10 | Admin › the Arlo sofa's product page. | The Specifications card lists its rows; unused suggested labels show as chips. Northfold's products show no Specifications card. |
| 5.11 | Themes page of Vitaheal: apply Lumos, then restore. | Four library cards. The dialog names Lumos's look and its 20 products; Vitaheal becomes the furniture store in dollars, then comes back as it was, and the wishlist is empty again. |

## Part 6: Aurora

| # | Check | Expected |
|---|---|---|
| 6.1 | Sales channels list. | **Aurora Outdoor (demo)**, store #16, after Lumos Home. |
| 6.2 | Storefront home at 1280. | Matches `public/storefront/aurora/theme.jpg`: the TRAIL20 bar, social icons left, the Aurora wordmark centred, a pill search and filled icons right, the menu centred below; a full-bleed trail photo with "Keep the world adventurous forever" in a serif, white, on the left. |
| 6.3 | Scroll the home page. | "Featured Collections" slider (three tiles, labels over photos, dots); New arrivals (the two fleeces, the headlamp and the beanie) and Best sellers (the trail bottle at $32 with $40 struck through) in Framed cards, with no "New" badge in the New arrivals row; a "Made for the trail" story; the footer with three menu columns and "Stay in touch". |
| 6.4 | The same at 375. | Burger, wordmark and icons in one row, a full-width search under it, one collection tile at a time, the footer columns as accordions; nothing scrolls sideways. |
| 6.5 | Women › Women’s Ridgeline Rain Shell: pick Slate and a size; open the size guide. | "Shown in Moss" under the photos; swatches and sizes as on Northfold; the guide shows the women's chart in inches and centimeters. |
| 6.6 | Trail Merino Socks: open the size guide. | Shoe sizes as written, with no in/cm switch. |
| 6.7 | Chat: "Is the rain shell waterproof?", "Is the down jacket warm enough for 20°F?", "I'm between sizes in boots". | Answers from the product's own rows and the boots chart; "I can't promise" where the store says nothing. |
| 6.8 | Buy a jacket with TRAIL20 and pay; Track your order. | 20% off the jacket; the order page names the size and colour. |
| 6.9 | Jackets, Footwear, Products in the admin, the cart and an order. | Each women's and men's piece says whose it is in its name (Women’s Summit Down Jacket, Men’s Summit Down Jacket); no two cards, admin rows, cart lines or order lines read the same. |
| 6.10 | Men’s Canyon Hiking Boot › Size guide, then cm. | Sizes 8 to 12 only (the women's boot 6 to 10), no "—" rows; foot lengths in cm to the half centimeter. |
| 6.11 | Admin › Aurora's chatbot › preview: press each quick prompt. | Each answers from the knowledge base or says it needs the live store; "How warm is the down jacket?" gives 14°F (−10°C); no sample product cards. |
| 6.12 | Admin › the store › Campaigns. | Trail season Active, started four days ago, 18 orders; Layer up Ended; Boot week Scheduled. |
| 6.13 | Themes page of Northfold: apply Aurora, then restore. | Seven library cards; Northfold becomes Aurora with its header and footer, then comes back as it was. |

## Part 7: Hallonvik

A candy wholesaler that sells to the trade only: anyone sees the catalogue, only its approved trade
buyer, signed in, sees prices and can order. Its approved buyer is `clara.holm@example.com` (any six
digits sign in on a demo store).

| # | Check | Expected |
|---|---|---|
| 7.1 | Sales channels list. | **Hallonvik Candy (demo)**, store #18, after Daybloom (demo). |
| 7.2 | Storefront home at 1280, signed out. | "For retailers only. Prices show once your business account is approved." above a light header (Pick and mix, Bags, Vegan, Export, FAQ); a drawn banner of candy spilling from a tub with "Apply for a business account" and "Browse the catalogue"; three drawn tiles; Pick and mix tubs and Bagged candy without a price or Add to cart; "How trade works"; a dark footer whose bar has "Business accounts" and no payment marks. Nothing says shop now or buy now. |
| 7.3 | Pick and mix, signed out: the filters and sort. | Category (Sour 2, Foam 1, Licorice 2, Gummies 2, Chocolate 1, Sugar-free 1), Flavor (seven flavors, A to Z; on **All candy**, twelve, the first six shown with "Show all") and Dietary (Vegan 5, Gelatin-free 6, Palm-oil-free 8). No Price group; the sort offers Featured, Newest and Name, A to Z only. |
| 7.3a | Choose Sour, then Vegan under Dietary. Then add `&price=0-30&sort=price-asc` to the address. | Sour leaves 2 tubs, Sour and Vegan 1 (Sour Raspberry Hearts, 2.5 kg tub), each chip removable. The price and sort in the address are ignored: same list, same order. The Vegan collection lists the same 10 products as **All candy** with Vegan chosen. |
| 7.4 | Milk Chocolate Toffee Bites, 2 kg tub. | A drawn tub with the name on it. Under the description, **Allergens and ingredients** is open: Allergens Milk and soy, May contain Hazelnuts, the ingredients with MILK and SOY in capitals, Dietary Gelatin-free. Then **Specifications**, open: article number HV-31108, GTIN 2736400031181, "1 tub of 2 kg, sold loose by weight", net weight, flavor, nutrition per 100 g, 9 months' shelf life, storage, 48 tubs per pallet, made in Sweden. No line is in both tables. No price, no Add to cart: "Sign in to see prices" and "Apply for a business account". |
| 7.4a | The same page with a screen reader, and with the keyboard. | Each row is a disclosure that says whether it is open; each table is named by its row ("Allergens and ingredients", "Specifications") and reads label then value. |
| 7.4b | Sugar-Free Licorice Coins, case of 24 × 80 g, signed out. | Its card says Sold out, and so does its product page, above "Prices and ordering are for approved trade buyers". |
| 7.5 | A case of bags (Sour Raspberry Hearts, case of 18 × 100 g). | A drawn bag; "18 bags of 100 g" under Specifications; "Vegan, gelatin-free and palm-oil-free" under Allergens and ingredients; its description ends "Contains none of the major food allergens. May contain wheat." |
| 7.6 | Chat, signed out: "Do the milk chocolate toffee bites have nuts in them?", "What is the minimum order?", "How do I open a business account?", "How much is a case of sour mix?". | The toffee's allergens and "Always check the label on the case"; "Trade orders start at $500.00"; the apply page; prices are for approved trade buyers. Cards say View only; no answer names a price. |
| 7.7 | Account › sign in as `clara.holm@example.com`. | Prices and Add to cart appear on every card and product page; no "Trade price" label (the catalogue prices are the trade prices). The account shows the business account approved, "Trade orders start at $500.00." and **Quick order**; the footer has Quick order too. Pick and mix now has the Price filter, and the sort the two price orders. |
| 7.8 | Quick order. | 18 rows, nine tubs then nine cases, each name ending in its pack ("2.5 kg tub", "case of 20 × 100 g"), its article number as the SKU and its price; Sugar-Free Licorice Coins out of stock. |
| 7.8a | Type 10 beside Sour Raspberry Hearts, 2.5 kg tub, then 6 beside Fruit Gummy Mix, case of 20 × 100 g. | First "Trade orders start at $500.00. Add $185.00 more to check out.", then an order total of $513.00 and no note. **Add to cart** goes to the cart with both lines. |
| 7.8b | Checkout: type a PO number, choose Bank transfer, Place order. | Card and Bank transfer offered; delivery to the United States or Canada only. The order in Commerce is tagged Wholesale, has the PO number and waits for payment. A cart under $500 can't be checked out: it says how much more is needed. |
| 7.9 | Admin › Commerce › B2B › Business Applications. | Hallonvik's five: Northway Markets, Corner Pantry and Bijou Row Cinemas pending, Saltwater Sweets approved, Bayfront Imports rejected with the reason shared (sent to the export team). |
| 7.10 | Store › Business accounts. | "Approved trade buyers only" chosen; minimum order 500; bank transfer on; phone and tax ID required. |
| 7.11 | Themes page of Torqline: apply Hallonvik, then restore. | The Apply list says only approved trade buyers who are signed in will see prices and can order, and that the store has no approved trade buyer yet. Torqline becomes the candy catalogue with its prices hidden. The Restore list says every shopper sees prices and can order again, and Torqline comes back as it was, showing prices to everyone. |
| 7.12 | Themes page: the industry tabs. | A **Food and drink** tab with a count of 1, showing the Hallonvik card (and the store's own theme card while it can be restored). |
| 7.13 | Revoke Saltwater Sweets' trade access in the admin, then open the store's account page signed in as Clara. | "Your business account was closed on {today}, so this store no longer shows you its prices." No prices anywhere; the buy box says she has no approved business account here. Restore the store afterwards. |
| 7.13a | A Torqline part and a Lumos piece, and their collection pages. | As before: one Specifications (Torqline) or Dimensions and materials (Lumos) row with every spec, and no Flavor or Dietary filter. |

### Trade-only mode on another store

| # | Check | Expected |
|---|---|---|
| 7.13a | Vitaheal storefront, signed out: **Business accounts** in the footer. Fill the form without a file and send it. | "Attach your resale or tax-exemption certificate." under **Documents**. Choose a `.zip`: "Choose a PDF, JPG or PNG file." straight away. Choose a PDF: its name and size with Remove. Select **Send application**. Check that the queue is unchanged and **Edit application** keeps the document. Send again, enter six digits and select **Verify and submit**. Expect "Application sent", its number (TA-1007 on a fresh store), "within 2 working days" and a link to the application's page. |
| 7.13b | Open the application's page link, then open it again in a private window. | Signed in: the status card with Withdraw. Private window: the number, "In review" and the dates only, with a line asking to sign in. A made-up id: "We can’t find that application". |
| 7.13c | Admin › Commerce › B2B › Business Applications › TA-1006 (Graham Ellery). | The row says "Matches Front Range Sports Medicine" and its menu has no quick Approve. The page has an info alert naming the company, and **Documents** with the certificate and a View link. **Approve**: "Add Graham as a buyer of Front Range Sports Medicine" is chosen and the customer group is fixed to Wholesale. Approve. |
| 7.13d | Commerce › B2B › Companies › Front Range Sports Medicine. | Active, 2 buyers (Hannah Whitfield, Graham Ellery), each with their application and contact; both certificates under Documents; History has both applications. The Companies list shows 3 companies, one per store. Graham's contact shows the company as a link. |
| 7.13e | Admin › TA-1003 (Green Pantry): **Reject**, reason Incomplete application, an internal note, **Share the reason with the applicant** ticked. Then sign in on the storefront as `daniel.okafor@example.com`. | The dialog says Daniel gets an email with the decision. The note is under **Internal notes**, and nowhere on the store. The store says "We couldn’t approve this application", the reason, and **Apply again**, which opens the form the same day. Restore the store afterwards. |
| 7.14 | Restore Vitaheal. Its **Business accounts** page (store editor, under Selling): **Who can see prices and order**. | **Everyone** is chosen, with the hint "Every shopper sees prices and can order. Approved trade buyers who are signed in see their trade prices." |
| 7.15 | Choose **Approved trade buyers only** (the hint changes to say what shoppers see) and press **Save changes**, then open the Vitaheal storefront signed out. | No price, sale mark, kit saving or Add to cart on any card or product page; no express buttons, payment marks or instalment line; the Subscription collection has no subscribe-and-save explainer. The cart and checkout show "Prices and ordering are for approved trade buyers." |
| 7.16 | Sign in as `ava.brown@example.com`, then as `hannah.whitfield@example.com`. | Ava: still no prices, and "no approved business account with this store". Hannah: her trade prices, as before. |
| 7.17 | Choose **Everyone** again and press **Save changes**. | Prices are back for everyone, signed in or not. Restore Vitaheal. |

## Feedback round: Daybloom

| # | Check | Expected |
|---|---|---|
| D.1 | Sales channels list. | **Daybloom (demo)**, store #17, after Aurora Outdoor. |
| D.2 | Storefront home. | Matches `public/storefront/daybloom/theme.jpg`: the Aurora look (white page, dark grey bar and buttons, system font), the `SLEEP15` bar, four promises in a row, **Shop by goal**, four **Bestsellers** with a "Subscribe available" badge. |
| D.3 | Press **Shop** in the header. | A panel opens under the header: **Shop by goal** (5 links), **Shop by format** (3), **More ways to shop** (4) and a picture tile "Subscribe and save up to 20%". The button says it is expanded. |
| D.4 | With the panel open: press **Escape**; open it again and press outside it; open it and Tab through it and on. | Escape closes it and focus is back on **Shop**. A press outside closes it. Tab walks the panel's links, and it closes when focus leaves it. |
| D.5 | Hover **Learn** with a mouse, then move away. | The panel opens on hover and closes when the pointer leaves the link and the panel. |
| D.6 | At 375 px: open the menu, press **Shop**. | The three columns open in place under **Shop**, headings and links. No sideways scroll. |
| D.7 | Open **Sleep**. | "Wind down in the evening and wake up rested." under the title. Three products. |
| D.8 | Magnesium Glycinate. | **Subscribe and save** is chosen first, on **Deliver every month**: $23.20, was $29.00, "Save 20%". Every 2 months $24.65 (15%), every 3 months $26.10 (10%), one-time $29.00. Under them: "Pause, skip or cancel any time. · Subscription terms · My subscriptions". |
| D.9 | Open **Supplement facts**, then **Warnings**. | A table: Size, Serving size, Servings per bottle, Magnesium 200 mg (48% DV), Other ingredients, Suggested use, Free from. The warnings name the suggested use, a varied diet, children and a doctor. |
| D.10 | Sleep Well Bundle. | $47.00, no purchase options (sold once only). Its facts say what is in the bundle. |
| D.11 | Add the monthly subscription, apply `SLEEP15` in the cart. | "Subscribe and save · every month". Discount −$3.48, total $19.72, "Then every month $23.20", and a line that the code lowers this order only. |
| D.12 | Checkout. | Countries: United States, Canada, Australia, New Zealand, United Kingdom. No Click & collect. The consent names $23.20 every month; under it "Pause, skip or cancel any time." and **Subscription terms**, which opens in a new tab. Pay is refused until the box is ticked. |
| D.13 | Pay, then **Manage your subscription**. | The confirmation says the next charge the US way ("December 24, 2026"). The account lists the subscription with "Next delivery Dec 24, 2026" and the order. |
| D.14 | Account: **Change plan** to every 2 months. | "Per delivery" becomes $24.65. The admin's subscriber shows "Delivery changed from every month to every 2 months". |
| D.15 | Chat: "When is my next delivery?" with the shopper's email; "Are your products vegan?"; "Is it safe with my medication?". | The next delivery with its price and "your Subscribe and save plan"; the store's own answer on vegan products; "I can't give medical advice". |
| D.16 | Search **tired**, then **refund**. | Daily Greens, Electrolyte Mix and the Daily Essentials Bundle; then the refund policy page. |
| D.17 | Admin › Commerce › Subscriptions › Plans. | **Subscribe and save**, "Every 1, 2 or 3 months", 10–20%, 8 products, Daybloom (demo). Subscribers lists six seeded ones, S-1101 to S-1106: one paused, one failed payment, one cancelled. |
| D.18 | Admin › Products › Magnesium Glycinate. | A **Product facts** card with seven rows. Change **Serving size** and save: the open storefront's Supplement facts row shows it. A Vitaheal product has the card too; a Northfold product has none. |
| D.19 | Edit theme › Product › Product detail. | Blocks: Purchase options, Supplement facts, How Subscribe and save works, Shipping and returns, Warnings. **Supplement facts** has Content "Product facts table" and no text field. Home has an **Icon row** with four features, drawn side by side. |
| D.20 | Footer. | Ends with the statement that the products are not intended to diagnose, treat, cure or prevent any disease. Every footer link opens a page. |
| D.21 | Restore the store from the Settings tab. | Toast "Daybloom (demo) is back to how it started". The changed fact and plan are as seeded. Orders and subscriptions made in the demo stay in Commerce. |
| D.22 | Vitaheal storefront, after a restore: header, home, a product page, a collection, the checkout. Since 2026-11-25 it is on the Lumos look (the sections drawing). | The VITAHEAL wordmark and uppercase Inter headings in navy on white. **Shop** and **About** open a panel (goals, more ways to shop, a picture tile); **Subscription** is a plain link. No search field until Merchandise Cloud is connected. The hero has a **Made in Sweden** badge, the headline in navy on the left over a white wash, **one job well** in the brand colour, the runner on the right of the photo, **Shop all products** and **Subscribe and save**, and three figures: 20–30% saved on a plan, "Free" shipping on every order (since 2026-12-08; it read $50 before), 30 days money back on Unwind. Then **Shop by goal** as a carousel on a pale tint, **Our range** as a carousel, the two stories and four promise cards. Unwind opens on **Bag** (the lower price) with a quantity and "In stock, ready to ship", and on **3-month supply**, with "Skip or pause anytime. · Subscription terms · My subscriptions" under the options; the button reads **Add subscription to cart** and there is no Buy now while a plan is chosen. Under the buy box **Description** is open, then the label's rows (M.1). **Sleep** has a line under its title. The checkout's consent has **Subscription terms** under it. The footer has the tagline, three link columns, a newsletter column, and Privacy policy, Terms of service and Cookies beside the copyright. |
| D.23 | Vitaheal's plans and prices. | Two plans as before (3-month supply 30%, Monthly subscription 20%). Electrolytes opens on Lemon & Ginger ($27.99); on the 3-month supply it is $58.77 per delivery on its page, in the cart and at checkout, and $22.39 on the Monthly subscription. Nothing is rounded. `WINTER15` still takes 15% off the first order. |
| D.24 | Atlas Outfitters and Neelam-Store storefronts. | No panel in the header, no promises strip, no rows, no Lumos look: these themes do not ask for them. |
| D.25 | Vitaheal at 1280: hover **Shop**, move away; press **Shop**, then **Escape**; press **About** and press outside it. Then at 375 open the menu. | The panel hangs right under the menu row and opens on hover; a press keeps it open and the button says it is expanded; Escape closes it with focus back on **Shop**; a press outside closes it. At 375 **Shop** and **About** are rows in the menu that open in place, with their headings and links and no picture tile. Nothing scrolls sideways. |
| D.26 | Vitaheal › **Shop** › **All products**. | Sixteen boxed cards, four to a row, with sort and a Price filter. The eight products on a plan say **Subscribe available** on the lime badge, in dark text: Unwind, Clear Focus, Daily NAD+, Vitaheal Electrolytes, Collagen+, Plant Protein, Daily Greens and Creatine. The other eight have none: Nasal Strips, Balance Refill, Balance, Vitamin D3 + K2, Omega-3, Magnesium, Vitamin C + Zinc and Daily Multi. A sale or sold-out badge would take its place. Since 2026-12-08 the Unwind Starter Kit is a seventeenth card; the two refills are not listed. |
| D.27 | Quick add on Unwind's card. | The drawer has **Format** and the purchase options, on the 3-month supply; its button reads **Add subscription to cart**, and the cart line names the plan. With **One-time purchase** chosen it adds the product without a plan. |
| D.28 | Balance, after step 8 of the Vitaheal script (the plan with delivery options). | **One-time purchase** $41.99 is chosen first. A **Subscribe and save** group, "Save up to 20%": every month $33.59, every 2 months $35.69, every 3 months $37.79, each with $41.99 struck. Pick every 2 months: the button reads **Add subscription to cart**. Restoring the store removes the plan. |
| D.29 | Daybloom storefront: home, **Shop**, Magnesium Glycinate, a card, the checkout. | Exactly as D.2 to D.12: the classic drawing in the Aurora look, the same panel, Purchase options, facts, promises and card badges. Vitaheal's move changed nothing here. |
| D.30 | Vitaheal › Themes. | The library card reads **Vitaheal 2.0** with "A supplements store on subscription, in US dollars: Inter, uppercase headings, boxed product cards and a mega menu by goal." The store's page names the theme **Vitaheal 2.0**. |
| D.31 | A browser that saved an edited Vitaheal theme before 2026-11-25. | Since Vitaheal's seed 2 (3 since it moved to US dollars) the store is seeded again on the next start: it shows D.22, with sixteen products in dollars, and the Themes page and Settings › Store data show no note about an older look. `mp.vitaheal-demo.installed.v1` records seed 4. What else the reseed drops and keeps is D.60 and D.66. |
| D.32 | Vitaheal: buy Electrolytes **Starter Pack** on the 3-month supply, pay, then **Manage your subscription** › **Change plan** › Monthly. | The 3-month supply is $104.97 per delivery (3 × $34.99). The form and the result say $39.99 per delivery (the Starter Pack's $49.99 at 20% off), not the cheapest flavour's $22.39. The card's line starts "Starter Pack (both flavours) ·"; the admin subscriber names it too. |
| D.33 | Vitaheal store page and **Themes**, before Merchandise Cloud is connected; then connect it. | The previews show no header search field, as the storefront; after connecting, both show **Search supplements**. The builder canvas always shows the field. |
| D.34 | Plans › New plan › Plan with delivery options, store Vitaheal. | The shopper preview opens on **One-time purchase**, as Vitaheal's product pages do (Daybloom's preview opens on the subscription). The fields read "Discount, every month", "Discount, every 2 months" and so on. |
| D.35 | Nasal Strips, then Balance after D.28. | No "How subscriptions work" row on Nasal Strips; Balance shows it once a plan offers it. In the builder the row's **Only on products sold on a plan** is on. |
| D.36 | Commerce › Fulfillment after a Vitaheal checkout. | The fulfilment and the order say **Oxford Warehouse**, the US warehouse where the store's products are stocked (no longer Stockholm warehouse). **Pick carrier** offers UPS first, with a tracking number filled in. The order's fulfilment chip matches the fulfilment's status. |
| D.37 | Vitaheal at 320 and 360: home, a quick add on Daily NAD+, **Manage your subscription**. | The headline fits the screen; the figures stay on one line; quick add's button stays inside the drawer with the price on its own line; the subscription's name sits clear of its status chip. |

## Second review: Vitaheal's sixteen products, and pages that open at their top

Rubbecca reviewed the Vitaheal demo again on 2026-11-25. She asked for more products, and found
that a product or collection opened scrolled to the bottom of its page. Restore Vitaheal first,
unless a check says otherwise.

### A page opens at its top

| # | Check | Expected |
|---|---|---|
| D.38 | Vitaheal home at 1280: scroll down to **Our range** and press a product's name. | The product page opens at its top: the header, the photos and the name are in view. It used to open scrolled to the bottom. |
| D.39 | Press the browser's **Back**, then **Forward**. | Back: the home page is where you left it, at **Our range**. Forward: the product is where you left it. |
| D.40 | Scroll to the bottom of the home page and press **Immunity** in the footer. Then scroll to the bottom of a product page and press a product in the row there. | Each page opens at its top. |
| D.41 | **Shop** › **All products**: scroll down, change the sort, then pick a range in the Price filter. Then press **Back**. | The page stays where it was each time, and the address follows. Back takes the filter off and keeps the place. |
| D.42 | **Plant Protein**: scroll down a little, then pick **Can**. | The page stays where it was. The choice goes in the address. |
| D.43 | Home › **Unwind**, Back, **Unwind** again. Scroll to **You may also like** and press a product there, then Back. Then: read Unwind to the bottom, Back, open Unwind again, press **Sleep** in its breadcrumb at the top, Back. | The first Back returns Unwind at **You may also like**; the second returns it at its top. Neither returns to where an earlier visit was left. |
| D.44 | Search **sleep**, scroll to the bottom of the results, then search **protein** from the header. | The new results open at their top. Sorting the results keeps the place. |
| D.45 | Fill the checkout from the bottom of the page and press **Pay**. Then try the declined card (4000 0000 0000 0002). | The receipt opens at its top. A declined card stays at **Pay**, with its message beside it. |
| D.46 | On Northfold and Lumos: open a product from low on the home page, press Back, then sort and filter a collection. On Daybloom (the classic drawing): open a product and a collection from low on a page. | The same as on Vitaheal: a new page opens at its top, Back returns to the place, a sort or filter keeps it. |
| D.47 | Admin › **Commerce** › **Orders**: scroll down the list, open an order, press **Back**. | The list is where it was. Admin pages are otherwise as before. |

### Sixteen products

| # | Check | Expected |
|---|---|---|
| D.48 | Vitaheal home. | **Shop by goal** has five tiles: Sleep, Sport, Immunity, Longevity and Hydrate. Immunity, new for winter, has its own photo and is in view at 1280 without paging the carousel. **Our range** has twelve cards: Unwind, Clear Focus, Daily NAD+, Nasal Strips, Vitaheal Electrolytes, Collagen+, Balance Refill, Balance, Plant Protein, Daily Greens, Vitamin D3 + K2 and Omega-3. |
| D.49 | Hover **Shop**. Look at the footer's Shop column. At 375 open the menu and press **Shop**. | **Shop by goal** lists Sleep, Sport, Longevity, Hydrate and Immunity, in the panel and in the menu. The footer's Shop column reads All products, Sleep, Sport, Longevity, Hydrate, Immunity, Subscription. |
| D.50 | **Shop** › **Immunity**. | "Vitamins C and D and zinc, for the dark winter months." under the title. Three products: Vitamin D3 + K2, Vitamin C + Zinc and Daily Multi. |
| D.51 | **Plant Protein**: its card, then its page. | The card reads "From $36.99" with **Subscribe available**. The page opens on **Refill bag** (the cheaper format; **Can** is $39.99) and on the 3-month supply, $77.67 per delivery ($29.59 monthly), and the button reads **Add subscription to cart**. **Product facts** starts with a serving of 1 scoop (30 g) and 21 g of protein. Daily Greens ($42.99 / $44.99) and Creatine ($27.99 / $29.99) work the same way. |
| D.52 | **Creatine**, then **Omega-3**. | Creatine has the **How subscriptions work** row. Omega-3 has no plans and no such row, and its button reads **Add to cart**. |
| D.53 | Quick add on Plant Protein's card, then on Vitamin D3 + K2's. | Plant Protein opens the drawer with **Format** and the purchase options. Vitamin D3 + K2 goes straight into the cart, with no drawer. |
| D.54 | Admin › **Products** › **Collections**: search **Vitaheal** and open **Immunity**. Then **Commerce** › **Subscriptions** › **Plans**. | The Store column says which store each collection belongs to (below 1280 it is under the title). Six Vitaheal collections: Subscription 8, Sport 6, Longevity 6, Sleep 3, Hydrate 1, Immunity 3 products; Daybloom's Immunity is its own row. Immunity lists Vitamin D3 + K2, Vitamin C + Zinc and Daily Multi in US dollars, says a product joins from its own page, and its title cannot be changed. Save keeps the count. Both Vitaheal plans say 8 products. |
| D.55 | Merchandising for Vitaheal, before connecting. Connect it, then on the store search **flu**, **cold**, **winter**, **protein**, **tired** and **sleep**. | The card says connecting syncs the store's published products; the toast says how many are synced: 17 since 2026-12-08 (the sixteen and the starter kit; the two hidden refills are not sent). Flu, cold and winter find the three Immunity products, through the synonym. Protein finds Plant Protein. Tired finds Clear Focus, Magnesium, Daily NAD+ and Balance. Sleep finds Unwind first, then Nasal Strips and Magnesium. |
| D.56 | Chat (**Need help?**): "Hi", then "Do you sell refills?", "Is there a refill bag for the protein?" and "Is there a refill for the electrolytes?". | The greeting offers a product "for sleep, focus, hydration, protein, immune support, skin or healthy ageing". Refills: "Yes. Creatine, Daily Greens, Plant Protein, Balance Refill, Collagen+, Daily NAD+, Clear Focus and Unwind come in a refill. Choose the refill on a product’s page:" with three cards, the newest first (Creatine, Daily Greens, Plant Protein). Protein: "Yes. Plant Protein comes in a refill bag as well as the can. Choose Refill bag on its page:" with its card. Electrolytes: "No, Vitaheal Electrolytes doesn’t come in a refill.", then the eight names, with no cards. "Are the refill bags recyclable?" gets the About page's answer, not a "Yes". |
| D.57 | Chat: "I keep catching colds", "Protein after the gym", "Something for my heart", "I need a multivitamin", "Greens powder", "I can't sleep". | Colds: "For immune support", Vitamin C + Zinc, Vitamin D3 + K2 and Daily Multi. Gym: "For muscle and strength", Plant Protein and Creatine, no Electrolytes. Heart: Omega-3. Multivitamin: Daily Multi first, then Vitamin D3 + K2 and Vitamin C + Zinc. Greens: Daily Greens. Sleep: Unwind and Magnesium. |
| D.58 | Chat: "Can I mix it with cold water?", "What strength is Magnesium?", "What should I buy?", "What would you recommend I buy?", "Something for women", "I'm looking for something vegan", "Can I return a refill?", "Do you ship over the winter holidays?". | No product cards for the first two. Both "buy" questions ask what you would like help with. Women: Balance, then Balance Refill. Vegan: Omega-3. Returning a refill: the refund policy's answer. Winter holidays: the delivery answer, no cards. |
| D.59 | Chat: "I take blood thinners, is omega-3 ok?", "I have a heart condition", "I'm on chemo, what helps my immune system?". Then "Do you have anything for a cold?" and "I am always tired in the afternoon". | The first three get "I can’t give medical advice…" with no product cards. A cold: the three Immunity products. Tired: Magnesium, Clear Focus and Daily NAD+. |

### A browser that used Vitaheal before

| # | Check | Expected |
|---|---|---|
| D.60 | Make a browser whose Vitaheal is out of date: change a product, a plan, a store campaign, a synonym (`knackered`), the chatbot's welcome and the theme; place an order and **Pack** it; subscribe on the store; chat; leave something in the cart. Then delete `mp.vitaheal-demo.installed.v1` and reload. Without the record the browser counts as seed 1, when the store sold in kronor, so this is the same reseed as D.66. | The store sells its products as seeded, in dollars. Gone: the changes to products, plans, campaigns, search rules, chatbot settings and the theme. As after a restore: the subscribers are the nine seeded ones (the new one is gone), the chat and any announcement email are gone, the chatbot and the Merchandise Cloud connection are as seeded, theme copies are removed, and the cart is empty with the "store changed" notice. Still there: the order and its packed step. `mp.vitaheal-demo.installed.v1` holds seed 4. |
| D.61 | Change a product again, then reload. | The change stays: a browser at seed 4 is not seeded again. |
| D.62 | Before D.60's reload, change a Northfold product too. | After the reload the Northfold change is still there: only Vitaheal's seed moved (it is at 4). |
| D.63 | Apply Vitaheal to Northfold and change a product there. In `mp.demo-store.northfold-demo.installed.v1` set `seedVersion` to 1, then reload. | Northfold, running Vitaheal, sells Vitaheal's products, and the change is gone. The record says seed 4. |
| D.64 | Create sales channel from the **Vitaheal** theme. Rename a product of the new store, then reload. | The new name stays. |
| D.65 | Vitaheal › Edit theme › Home › **Featured products** (its title is Our range; pressing Our range in the preview selects it too). | The **Products** slider sits at its right end; focused, it reads 12, and Home / End take it to 2 / 12. Northfold, Torqline, Lumos, Aurora and Daybloom show the same featured rows as before. |

## Vitaheal in US dollars

Akhilesh, from sales, asked on 2026-11-25 for the Vitaheal demo in US dollars. Vitaheal is now a
Swedish brand's US store. The rows above that name dollars, Ava Brown, UPS or seed 3 changed with
it (1.2, 1.4, 4.20, 4.23, D.22, D.23, D.28, D.32, D.36 and others).

| # | Check | Expected |
|---|---|---|
| D.66 | Make a browser that saved Vitaheal in kronor: on the same address, run a build from before the change (seed 2). Subscribe on the store, chat in **Need help?**, announce Winter wellness week by email, place an order, and leave something in the cart. Then, in the same tab, run this build and reload. | The store opens in US dollars: its products at their dollar prices, free shipping on every order. The subscribers are the nine seeded ones again, with US addresses (the one made in kronor is gone). No storefront chats are left, and Winter wellness week has no email. The cart is empty. The order placed in kronor is still in Commerce › Orders, in kronor. As after a restore, Merchandise Cloud is disconnected. `mp.vitaheal-demo.installed.v1` holds seed 4. Reload again: nothing more changes. |

## Merged with master (2026-12-08)

The commerce fast track (labels, subscriptions for BKM, business accounts, Hallonvik) was merged with
master (Vitaheal's Lumos look and sixteen products, Daybloom, fulfilment, plans with delivery
options). Restore Vitaheal first.

| # | Check | Expected |
|---|---|---|
| M.1 | Vitaheal › **Shop** › **Sleep** › **Unwind**. | The Lumos look. Stars with a count and claim badges under the title. Under the Purchase options block, in this order: **Description** (open), **Supplement facts**, **Other ingredients**, **How to use**, **How subscriptions work**, **Warnings**, **FAQ**, **Shipping and returns**; the FDA statement under them; three reviews under the product. |
| M.2 | **Nasal Strips**, then **Magnesium**. | Each has a **Product facts** table where Unwind has its Supplement facts panel. Neither has **How subscriptions work**: both are bought once. |
| M.3 | Press **Vegan** under Unwind's title. Then the footer's **FAQ**. | `/page/quality` opens at its Vegan section. The FAQ page opens. |
| M.4 | Admin › Products, Vitaheal (demo). | Products 2001-2019: the sixteen, then Unwind Starter Kit (2017), Unwind Refill (2018) and Clear Focus Refill (2019). The two refills are marked as hidden from the storefront. The kit is sold on the 3-month supply only. |
| M.5 | The announcement bar, the hero's figures, the promise cards, the FAQ page and the checkout. | Shipping is free on every order: "Free / Shipping on every order" in the hero, and no "over $50" anywhere. The checkout charges no shipping. Nothing says the 3-month supply can be cancelled at any time, and nothing promises an email. |
| M.6 | Admin › Commerce › Orders: Emma Collins's and Henry Walsh's orders. | Their ids start at 700001 and their numbers at #40001, clear of the generated web orders (ids under 100000, numbers from #10000). A storefront checkout takes 900001 and up (#20001 and up); a register sale 100000 and up. |
| M.7 | Draft Orders › **New Draft Order**, add a line, **Mark as Paid**. | The order takes the next web order's id and number, as on master. No number in a #30001 range. |
| M.8 | A browser that saved Vitaheal at seed 3 (on master's build). Reload on this build. | Vitaheal is seeded again: the kit, the refills and the labels are there. Orders stay. `mp.vitaheal-demo.installed.v1` holds seed 4. |
| M.9 | Hallonvik (demo) store page, then any demo store's **Themes**. | Store #18 at `2000290-18.uat.maropost.store`, products 8001-8018. The library has seven cards; **Health and wellness 2** (Vitaheal and Daybloom), **Food and drink 1** (Hallonvik). |

## Regression stores

These stores can never take a theme. They must look and work exactly as before, whatever is applied
or restored elsewhere.

| # | Check | Expected |
|---|---|---|
| R.1 | Neelam-Store storefront. | The "AUTO CAR" header and the Aurora theme, as crawled from UAT. |
| R.2 | Neelam-Store › Themes. | Aurora published, Lumos draft, the library with the info alert and Preview only. |
| R.3 | Atlas Outfitters storefront and Merchandising. | Atlas Fall 26 theme. Merchandising opens on Atlas by default. |
| R.4 | Maropay overview. | Atlas Outfitters is still the primary store. |
| R.5 | Fashion Boutique, Beta Sales Channel, Max Test Store store pages. | As before. Their Settings tab has no Store data card. |
| R.6 | POS. | Opens and sells as before. |
| R.7 | After applying and restoring every demo store. | None of the stores above has changed, and none has a key under `mp.demo-store.`. |

## Browser data

| # | Check | Expected |
|---|---|---|
| B.1 | Change a product, a size chart, a campaign, a search rule, the chatbot and a theme section on a demo store, then reload. | Every change stays. |
| B.2 | Edit the Main menu and a page, then reload, and open the storefront in a new tab. | Both edits stay, and the storefront shows them. Collections are not kept in the browser. |
| B.2b | With the storefront open in a second tab, change a section in the theme builder, then press **Publish**. | The second tab does not change with the edit, and follows the Publish without a reload. |
| B.3 | With the storefront open in a second tab, change a product in the admin. | The second tab follows without a reload. |
| B.4 | With the storefront open in a second tab, apply a theme, then restore. | The second tab switches theme and back without a reload. Its cart is emptied each time. |
| B.5 | With the sales channels list open in a second tab, create a store, then delete it. | The second tab's list gains it, then loses it. |
| B.6 | Restore Northfold while Vitaheal and Torqline have saved changes. | Only `mp.demo-store.northfold-demo.*` keys go. The other stores' keys stay. `mp.vitaheal-demo.emails.v1` loses only Northfold's announcement emails. |
| B.7 | Apply a theme, then look at the store's keys. | `<prefix>installed.v1` holds `{ blueprintId, seedVersion, appliedAt }`. Restore removes it. On Vitaheal, Restore writes it again at once, naming Vitaheal and seed 4. |
| B.8 | Choose a vehicle and fill a cart, then paste the store's address into a new tab. | The new tab has an empty cart and no vehicle (they live in sessionStorage, per tab). |
| B.9 | Fill the browser's storage, then change a product. | One warning toast, "Changes not kept". The app keeps working. |

## B2B company administration

| Check | Expected result |
| --- | --- |
| Open Northside, add a user and repeat the email in mixed case in another shop. | The duplicate names the original company. A buyer can have one active membership per store. |
| Add a shop. Approve a same-tax-ID application. | Choose a location explicitly. Shops inherit group and terms and have independent credit. No nested shops. |
| Revoke Nina on the application or company page. Choose Appoint later. | Admin required. Appoint a buyer from any Northside location. Reopen and approve Nina again. The replacement remains admin. |
| Follow the [Torqline walkthrough](torqline-demo-script.md#company-accounts-and-invoices) in three tabs. | The PO, date, location, order total, due date and payment agree. Search by PO, open an order and go back. Filters remain. |
| Try a colleague’s URL as a buyer, a former admin or signed out. | No other buyer’s order details appear. The current admin can still see a removed buyer’s trade order. |
| Pay once, reload and check both invoices and orders. | The same location regains the full invoice amount once. Changing terms leaves previous due dates intact. |
| Follow the [Hallonvik walkthrough](hallonvik-demo-script.md#company-credit-at-saltwater-sweets). | Trade-only prices and separate credit. Check keyboard operation and both storefront drawings. |
| Apply a different theme, then restore twice in Settings. | Apply preserves purchases. Restore resets this store’s B2B activity, including orders in a second open tab. Retail purchases by the same email and other stores stay. |
