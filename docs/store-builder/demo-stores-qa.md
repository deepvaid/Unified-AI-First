# Demo stores: QA checklist

A check per line, with the result to expect. It covers the groundwork (Vitaheal unchanged), each
demo store, and the theme library with Apply, Restore, Start from a theme and Delete store. The
click-by-click flows are in the demo scripts: [Vitaheal](vitaheal-demo-script.md),
[Northfold](northfold-demo-script.md), [Torqline](torqline-demo-script.md),
[Lumos](lumos-demo-script.md), [Aurora](aurora-demo-script.md) and [Hallonvik](hallonvik-demo-script.md). How it works is in [demo-stores.md](demo-stores.md).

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
| 1.1 | Open the app in a fresh browser and list the keys. | No `mp.vitaheal-demo.`, `mp.demo-store.` or `mp.store-builder.` key exists until something is changed. |
| 1.2 | Walk the Vitaheal script, steps 1 to 11. | Every step behaves as the script says: the claim badges under the banner and under Unwind's title, stars on Unwind, **Can** and **Bag** moving the price and every plan, **Supplement facts** and the three reviews, US dollar prices, `WINTER15` takes 15% off the first order, Skip on the first of the next deliveries works, the assistant answers, the order and Ava Brown show in Commerce, Connect Merchandising syncs nine products (the two refills hidden from the storefront are not sent), `tired` finds energy and focus, `knackered` works after the synonym is added. |
| 1.3 | Compare the Vitaheal storefront home with `public/storefront/vitaheal/theme.jpg`. | Same look: navy on white, Figtree, the hero, the announcement bar with `WINTER15`, plus the claim-badge strip under the hero (the picture was retaken with it on 2026-12-07). |
| 1.4 | Look at a charged amount (checkout total, receipt). | US dollars with cents, such as "$39.99", on product pages, the cart, the checkout and the receipt alike. |
| 1.5 | Products: open a Vitaheal product. | Product ids 2001 to 2008, as before, then 2009 (Unwind Starter Kit), 2010 (Unwind Refill) and 2011 (Clear Focus Refill). The two refills are listed in the admin but never on the storefront. |
| 1.6 | Change a Vitaheal product's price, then reload. | The change stays. The key `mp.vitaheal-demo.products.v4` exists. |
| 1.7 | In a browser that used Vitaheal before this work, open the store. | Its earlier changes are still there (same `mp.vitaheal-demo.*` keys), apart from product, plan and subscription edits: products saved before the health and supplements theme (2026-12-07, `products.v2`) or before subscriptions for BKM (2026-12-07, `products.v3`), and plans and subscriptions saved before subscriptions for BKM (`plans.v1` and `subscriptions.v2`), are not read, so every store's products, plans and subscriptions show as seeded once. The new keys are `products.v4`, `plans.v2` and `subscriptions.v3`; a store's self-service settings are kept under `subscription-settings.v1` once changed. |
| 1.8 | Store › Settings › Store data › **Restore original store**, then **Restore store**. | Toast "Vitaheal (demo) is back to how it started". The product change is gone. No `mp.vitaheal-demo.*` key is left (apart from `mp.vitaheal-demo.emails.v1` if another store has an announcement email). |
| 1.9 | Account page on the Vitaheal storefront, after an order. | It lists the shopper's subscriptions and their orders. |

### Vitaheal: the health and supplements theme (2026-12-07)

What script steps 1 to 11 do not already show.

| # | Check | Expected |
|---|---|---|
| 1.10 | Vitaheal Electrolytes: pick **Starter Pack (both flavours)**. | $49.99 with $55.98 struck through. The plans follow the choice: 3-month supply $104.97, Monthly subscription $39.99, One-time purchase $49.99. Both plans show **Free shipping**. Lemon & Ginger shows $27.99 with nothing struck through. |
| 1.11 | **Sleep** collection. | Each card has stars with a count under its name and up to two badges under the card. |
| 1.12 | Press **Vegan** under a product's title, then under the home banner. | `/page/quality` opens at its Vegan section both times. |
| 1.13 | The footer. | The Help column has **FAQ** and **Quality and testing**. The FDA statement sits above the copyright. |
| 1.14 | Menu › **Subscription** (`/collections/subscription`). | "Subscribe and save" above the grid: what each plan saves, three steps and when a shopper can skip, pause or cancel. |
| 1.15 | Electrolytes in **Wild Berries**: subscribe on the 3-month supply, pay, then open the account. | The subscription card reads "Wild Berries · 3-month supply · …". Commerce › Subscriptions › Subscribers › the new subscriber shows "Wild Berries" beside the SKU. |
| 1.16 | On Unwind's page, open **Need help?** and ask "What are the ingredients?", then "Which of your products contain magnesium?". Then ask "something for hydration". | The first answer reads Unwind's supplement facts and other ingredients, with a link to Unwind. The second is not Unwind's label (the assistant does not search the range by ingredient yet). The Electrolytes card offers **Choose options**, which opens its page, not Add to cart. |

### Vitaheal: subscriptions for BKM (2026-12-07)

The walkthrough is "Subscriptions for BKM" in the [Vitaheal script](vitaheal-demo-script.md). Restore
Vitaheal first.

| # | Check | Expected |
|---|---|---|
| 1.17 | **Sleep** › **Unwind Starter Kit**. | "In this kit": Unwind Can, 2 × Unwind Refill, "You save $21.98 compared with buying each one on its own." One purchase option, **3-month supply**, chosen: $69.99 "first delivery" with $99.99 struck through, "1 unit every 3 months", "Renews as 3 × Unwind Refill, $83.97 per delivery", "3 deliveries minimum, then cancel any time". No One-time card and no express buttons. |
| 1.18 | Open **All products** and **Subscription**; then the address `/products/unwind-refill-2010`. | Neither refill is listed. The address shows "We can’t find that page". |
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
| 1.30 | Sign in as an approved trade buyer (`hannah.whitfield@example.com`) and open the kit. | "Unwind Starter Kit is sold on a subscription only, so it can’t be bought with a trade account." No purchase options, quantity or Add to cart. **Quick order** has no kit row. |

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
| 4.2 | The library cards. | Six cards in this order: Vitaheal, Northfold, Torqline, Lumos, Aurora, Hallonvik. Each has its thumbnail (16:10, alt "Storefront of the {name} theme"), "v1.0", its kind, a description, "Showcase: {store}", and its actions. |
| 4.3 | The Vitaheal card on Vitaheal's page. | A "Current theme" chip, no Apply. Preview opens the store. |
| 4.4 | **Preview** on the Northfold card. | Northfold's storefront opens in a new tab. The link's name says it opens a new tab. |
| 4.5 | Make the window 375 px, then 768 px, then 1280 px. | One column, then two, then three. |
| 4.6 | Neelam-Store › Themes. | One info alert says library themes can be applied only to the demo stores and stores made with Create sales channel. Every card offers Preview only. The current theme is still Aurora, with the Lumos draft. |
| 4.7 | Themes installed: the row menu on a published theme. | "Actions for {name}": Edit theme and Duplicate, no Delete. |
| 4.8 | **Duplicate**. | Toast "Copy of Vitaheal added as a draft". The copy is a Draft, right after the original. |
| 4.9 | Reload. | The copy is still there (`mp.vitaheal-demo.themes.v1`). |
| 4.10 | The copy's menu › **Delete draft**, confirm. | Dialog "Delete Copy of Vitaheal?", "The draft is removed from this store. The published theme stays." The copy is gone, with a toast. |

### Apply

| # | Check | Expected |
|---|---|---|
| 4.11 | Restore Vitaheal first. Put Unwind in the cart on the Vitaheal storefront tab. Then, in the admin, **Apply** on the Northfold card. | Dialog "Apply Northfold to Vitaheal (demo)?", "Vitaheal (demo) becomes a copy of the Northfold store.", danger button **Apply theme**, and these lines: 20 products replace the 11 in this store; Northfold’s look, 6 collections, 8 pages and menus replace this store’s; 3 campaigns, 9 search rules and 5 size charts replace this store’s; The chatbot answers as a clothing store; Prices change to US dollars; Search works once this store connects to Merchandise Cloud; This store’s two subscription plans are paused, so no one new can subscribe; its nine subscribers keep their subscriptions; Changes you made to this store’s products and campaigns are not kept: a restore brings back the original store, not your changes; Orders already placed stay. The cart is emptied; Restore original store puts this store back as it started. |
| 4.12 | Press **Apply theme**. | Toast "Vitaheal (demo) is now a copy of Northfold" with **Show store**, which opens the storefront in a new tab. |
| 4.13 | The storefront tab that was already open. | It shows Northfold's look, products and dollar prices without a reload. The cart says "This store changed while you were shopping, so your cart was emptied: Unwind." with **Got it**. |
| 4.14 | The Themes page now. | Current theme Northfold, "Copied from Northfold on {today}", **Restore original store**. The Northfold card says Current theme. The Vitaheal card offers **Restore original store** and says its showcase store runs Northfold right now, so it can't be previewed. |
| 4.15 | Northfold (demo) › Themes. | Its Vitaheal card's Preview is unavailable, with the same line. |
| 4.16 | Commerce › Subscriptions. | Vitaheal's two plans are listed as Paused. The nine subscribers are still listed. |
| 4.17 | Place an order on the Vitaheal storefront (now Northfold). | It shows in Commerce › Orders, in dollars. |
| 4.18 | Reload both tabs. | Still Northfold, still dollars. |
| 4.19 | In Themes installed, **Duplicate** Northfold. Then apply **Torqline** to the same store. | No "Prices change" line (dollars to dollars). The store runs Torqline. Copy of Northfold is still listed, as a Draft. |
| 4.20 | Apply **Vitaheal** to Northfold (demo). | The dialog says "Vitaheal’s two subscription plans are added" and nothing about prices (both stores sell in US dollars). The storefront sells on plans, with Vitaheal's look. |
| 4.21 | Fill storage first (or block it), then Apply. | Error toast "The theme could not be applied. This browser has no room left to keep it." Nothing changes. |

### Restore

| # | Check | Expected |
|---|---|---|
| 4.22 | On Vitaheal (running Torqline), **Restore original store** on the Current theme card. | Dialog "Restore the original store?", "Vitaheal (demo) goes back to the products it started with.", danger button **Restore store**. Its first line says the theme goes back to Vitaheal, and it says theme drafts and copies are removed. |
| 4.23 | Press **Restore store**. | Toast "Vitaheal (demo) is back to how it started". Vitaheal's look, its eleven products (nine on the storefront), two active plans, nine subscribers. Theme copies are gone. |
| 4.24 | The order placed in 4.17. | Still in Commerce › Orders. |
| 4.25 | **Restore original store** on the Vitaheal card in the library, and in the Settings tab. | Both open the same dialog and do the same thing. |
| 4.26 | Apply a theme, then restore Northfold and Torqline the same way. | Each comes back as seeded, connected to Merchandise Cloud. |

### Start from a theme

| # | Check | Expected |
|---|---|---|
| 4.27 | Sales channels › Create sales channel › Web Store, **Enable Store Builder** on. | Four steps: Choose type, Configure, Theme, Review. |
| 4.28 | The Theme step. | "Start from a theme". **Blank** is selected. One card per theme with its thumbnail, kind and "Prices in …". Tab reaches each card and Space selects it. |
| 4.29 | Name it "Test Garage", pick **Torqline**, go to Review. | "Starts with": "A copy of Torqline: 21 products, 9 collections, 7 pages and 3 campaigns, priced in US dollars". |
| 4.30 | **Create sales channel**. | The store page opens. Toast "Test Garage is ready, as a copy of Torqline" with **Show store**. |
| 4.31 | **Show store**. | Torqline's storefront at `/accounts/2000290/sales_channels/test-garage/storefront`, with the vehicle finder. |
| 4.32 | Sales channels list. | Test Garage is last. Atlas Outfitters is still first among web stores. |
| 4.33 | Reload, and open the store in a new tab. | Test Garage is still there (`mp.store-builder.created-stores.v1`). |
| 4.34 | Apply Northfold to Test Garage, then Restore. | It runs Northfold, then Torqline again. |
| 4.35 | Create another store, **Blank**. | Review says "A blank store: no products, pages or campaigns yet". The store needs setup, has no products and no current theme. Any theme can be applied; a restore makes it blank again, in its own currency. |
| 4.36 | Create a web store with Store Builder off. | Three steps, no Theme step. Its Themes page shows the info alert and Preview only. It cannot be deleted. |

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
| 4.43 | Vitaheal (demo) › **Themes**, the Theme library card. | Tabs under its heading, named "Filter themes by industry": **All 6** first and chosen, then Health and wellness 1, Clothing 1, Auto parts 1, Home and furniture 1, Outdoor 1, Food and drink 1. |
| 4.44 | Press each tab, then do the same with the keyboard. | Each shows its own card only (Food and drink: Hallonvik); **All** shows the six. The tabs are reached with Tab and chosen with Enter or Space, and a screen reader hears which is selected. |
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
| 6.13 | Themes page of Northfold: apply Aurora, then restore. | Six library cards; Northfold becomes Aurora with its header and footer, then comes back as it was. |

## Part 7: Hallonvik

A candy wholesaler that sells to the trade only: anyone sees the catalogue, only its approved trade
buyer, signed in, sees prices and can order. Its approved buyer is `clara.holm@example.com` (any six
digits sign in on a demo store).

| # | Check | Expected |
|---|---|---|
| 7.1 | Sales channels list. | **Hallonvik Candy (demo)**, store #17, after Aurora Outdoor. |
| 7.2 | Storefront home at 1280, signed out. | "For retailers only. Prices show once your trade account is approved." above a light header (Pick and mix, Bags, Vegan, Export, FAQ); a drawn banner of candy spilling from a tub with "Apply for a trade account" and "Browse the catalogue"; three drawn tiles; Pick and mix tubs and Bagged candy without a price or Add to cart; "How trade works"; a dark footer whose bar has "Trade accounts" and no payment marks. Nothing says shop now or buy now. |
| 7.3 | Pick and mix, signed out: the filters and sort. | Category (Sour 2, Foam 1, Licorice 2, Gummies 2, Chocolate 1, Sugar-free 1), Flavor (seven flavors, A to Z; on **All candy**, twelve, the first six shown with "Show all") and Dietary (Vegan 5, Gelatin-free 6, Palm-oil-free 8). No Price group; the sort offers Featured, Newest and Name, A to Z only. |
| 7.3a | Choose Sour, then Vegan under Dietary. Then add `&price=0-30&sort=price-asc` to the address. | Sour leaves 2 tubs, Sour and Vegan 1 (Sour Raspberry Hearts, 2.5 kg tub), each chip removable. The price and sort in the address are ignored: same list, same order. The Vegan collection lists the same 10 products as **All candy** with Vegan chosen. |
| 7.4 | Milk Chocolate Toffee Bites, 2 kg tub. | A drawn tub with the name on it. Under the description, **Allergens and ingredients** is open: Allergens Milk and soy, May contain Hazelnuts, the ingredients with MILK and SOY in capitals, Dietary Gelatin-free. Then **Specifications**, open: article number HV-31108, GTIN 2736400031181, "1 tub of 2 kg, sold loose by weight", net weight, flavor, nutrition per 100 g, 9 months' shelf life, storage, 48 tubs per pallet, made in Sweden. No line is in both tables. No price, no Add to cart: "Sign in to see prices" and "Apply for a trade account". |
| 7.4a | The same page with a screen reader, and with the keyboard. | Each row is a disclosure that says whether it is open; each table is named by its row ("Allergens and ingredients", "Specifications") and reads label then value. |
| 7.4b | Sugar-Free Licorice Coins, case of 24 × 80 g, signed out. | Its card says Sold out, and so does its product page, above "Prices and ordering are for approved trade buyers". |
| 7.5 | A case of bags (Sour Raspberry Hearts, case of 18 × 100 g). | A drawn bag; "18 bags of 100 g" under Specifications; "Vegan, gelatin-free and palm-oil-free" under Allergens and ingredients; its description ends "Contains none of the major food allergens. May contain wheat." |
| 7.6 | Chat, signed out: "Do the milk chocolate toffee bites have nuts in them?", "What is the minimum order?", "How do I open a trade account?", "How much is a case of sour mix?". | The toffee's allergens and "Always check the label on the case"; "Trade orders start at $500.00"; the apply page; prices are for approved trade buyers. Cards say View only; no answer names a price. |
| 7.7 | Account › sign in as `clara.holm@example.com`. | Prices and Add to cart appear on every card and product page; no "Trade price" label (the catalogue prices are the trade prices). The account shows the trade account approved, "Trade orders start at $500.00." and **Quick order**; the footer has Quick order too. Pick and mix now has the Price filter, and the sort the two price orders. |
| 7.8 | Quick order. | 18 rows, nine tubs then nine cases, each name ending in its pack ("2.5 kg tub", "case of 20 × 100 g"), its article number as the SKU and its price; Sugar-Free Licorice Coins out of stock. |
| 7.8a | Type 10 beside Sour Raspberry Hearts, 2.5 kg tub, then 6 beside Fruit Gummy Mix, case of 20 × 100 g. | First "Trade orders start at $500.00. Add $185.00 more to check out.", then an order total of $513.00 and no note. **Add to cart** goes to the cart with both lines. |
| 7.8b | Checkout: type a PO number, choose Bank transfer, Place order. | Card and Bank transfer offered; delivery to the United States or Canada only. The order in Commerce is tagged Wholesale, has the PO number and waits for payment. A cart under $500 can't be checked out: it says how much more is needed. |
| 7.9 | Admin › CDP › Wholesale Applications. | Hallonvik's five: Northway Markets and Corner Pantry pending, Bijou Row Cinemas waiting on an answer, Saltwater Sweets approved, Bayfront Imports rejected with the reason shared (sent to the export team). |
| 7.10 | Store › Trade accounts. | "Approved trade buyers only" chosen; minimum order 500; bank transfer on; phone and tax ID required. |
| 7.11 | Themes page of Torqline: apply Hallonvik, then restore. | The Apply list says only approved trade buyers who are signed in will see prices and can order, and that the store has no approved trade buyer yet. Torqline becomes the candy catalogue with its prices hidden. The Restore list says every shopper sees prices and can order again, and Torqline comes back as it was, showing prices to everyone. |
| 7.12 | Themes page: the industry tabs. | A **Food and drink** tab with a count of 1, showing the Hallonvik card (and the store's own theme card while it can be restored). |
| 7.13 | Revoke Saltwater Sweets' trade access in the admin, then open the store's account page signed in as Clara. | "Your trade account was closed on {today}, so this store no longer shows you its prices." No prices anywhere; the buy box says she has no approved trade account here. Restore the store afterwards. |
| 7.13a | A Torqline part and a Lumos piece, and their collection pages. | As before: one Specifications (Torqline) or Dimensions and materials (Lumos) row with every spec, and no Flavor or Dietary filter. |

### Trade-only mode on another store

| # | Check | Expected |
|---|---|---|
| 7.14 | Restore Vitaheal. Its **Trade accounts** page (store editor, under Selling): **Who can see prices and order**. | **Everyone** is chosen, with the hint "Every shopper sees prices and can order. Approved trade buyers who are signed in see their trade prices." |
| 7.15 | Choose **Approved trade buyers only** (the hint changes to say what shoppers see) and press **Save changes**, then open the Vitaheal storefront signed out. | No price, sale mark, kit saving or Add to cart on any card or product page; no express buttons, payment marks or instalment line; the Subscription collection has no subscribe-and-save explainer. The cart and checkout show "Prices and ordering are for approved trade buyers." |
| 7.16 | Sign in as `ava.brown@example.com`, then as `hannah.whitfield@example.com`. | Ava: still no prices, and "no approved trade account with this store". Hannah: her trade prices, as before. |
| 7.17 | Choose **Everyone** again and press **Save changes**. | Prices are back for everyone, signed in or not. Restore Vitaheal. |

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
| B.2 | Edit a menu or a page, then reload. | The edit is gone: menus, pages, collections and the header and footer are not kept in the browser. |
| B.3 | With the storefront open in a second tab, change a product in the admin. | The second tab follows without a reload. |
| B.4 | With the storefront open in a second tab, apply a theme, then restore. | The second tab switches theme and back without a reload. Its cart is emptied each time. |
| B.5 | With the sales channels list open in a second tab, create a store, then delete it. | The second tab's list gains it, then loses it. |
| B.6 | Restore Northfold while Vitaheal and Torqline have saved changes. | Only `mp.demo-store.northfold-demo.*` keys go. The other stores' keys stay. `mp.vitaheal-demo.emails.v1` loses only Northfold's announcement emails. |
| B.7 | Apply a theme, then look at the store's keys. | `<prefix>installed.v1` holds `{ blueprintId, seedVersion, appliedAt }`. Restore removes it. |
| B.8 | Choose a vehicle and fill a cart, then paste the store's address into a new tab. | The new tab has an empty cart and no vehicle (they live in sessionStorage, per tab). |
| B.9 | Fill the browser's storage, then change a product. | One warning toast, "Changes not kept". The app keeps working. |
