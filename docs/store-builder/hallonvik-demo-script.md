# Hallonvik demo: the walkthrough script

For a sales person showing the Hallonvik Candy (demo) store to a prospect that wholesales candy to
retailers. About 5 minutes live, plus whatever they ask to see. A film of
about four minutes follows the steps below (`npm run build`, then
`npm run demo:film -- --film=hallonvik` makes `output/demo-video/hallonvik.mp4`), so you can play
it or do the same steps live. It applies as a new shop, as in steps 4 and 5.

Hallonvik is a made-up Swedish candy maker that sells to shops, chains and cinemas in the US and
Canada, in US dollars, from stock in a US warehouse. It sells to the trade only: anyone can browse
the catalogue and its spec sheets, but prices, Add to cart and checkout are for approved trade
buyers. It sells pick and mix tubs and cases of bagged candy, and has no subscriptions. Nothing is
charged and nothing leaves your browser.

## Before you start

1. Open the store's page: **Sales channels › Hallonvik Candy (demo)**.
2. In its **Settings** tab, press **Restore original store**, then **Restore store**. This puts back
   the theme, the candy, the trade account settings and applications, the chatbot and the search
   rules, and reconnects Merchandise Cloud, so the demo starts the same way every time. Orders you
   placed before stay in Commerce.
3. Press **View store**. Keep the store in one tab and the admin in another. The store tab must be
   signed out: if **Your account** shows an email, sign out there first.
4. If the page was open while a new version went out, reload it once.

## The story in one line

A wholesaler shows its whole range to the public and its prices only to the businesses it has
approved. A retailer reads the spec sheet, applies, is approved in the admin, signs in and orders by
the case, paying by bank transfer.

## Steps

| # | Where | Do | Say |
|---|---|---|---|
| 1 | Store, home | Scroll the home page: the bar at the top, the banner, **Browse the range**, **Pick and mix tubs**, **How trade works**. | "A candy maker's trade catalogue. The bar says it plainly: for retailers only. The banner asks a business to apply, not a shopper to buy, and no card has a price or an Add to cart." |
| 2 | Store, Pick and mix | Open **Pick and mix** in the menu. In the filters choose **Sour** under **Category**, then **Vegan** under **Dietary**. Point at **Flavor**. | "Retailers buy by candy type, flavor and dietary need, so those are the filters. Sour and vegan leaves the raspberry hearts. There is no price filter and no sort by price while prices are hidden." |
| 3 | Store, product | Clear the filters and open **Milk Chocolate Toffee Bites, 2 kg tub**. Read **Allergens and ingredients**, then **Specifications**. | "The allergens come first, straight under the description: milk and soy, may contain hazelnuts, the ingredients with the allergens in capitals. Then everything a buyer needs before listing it: article number, GTIN, case pack, net weight, nutrition per 100 g, shelf life and storage. Where the price would be, it asks you to sign in or apply." |
| 4 | Store, apply | Press **Apply for a trade account** in the buy box. Fill it in as a new business, with an email you have not used here. Phone and tax ID are required. Tick the trade terms and press **Send application**. Enter any six digits and select **Verify and submit**. The demo sends no email. | "A shop, a chain or a cinema applies on the store, with the terms the store sets. No password: they sign in with a code." |
| 5 | Admin, Commerce | Open **Commerce › B2B › Trade Applications** and pick **Hallonvik Candy (demo)** in the **Store** filter (the queue covers every store). Your application is first under **Pending**. Open it, press **Approve**, keep **Wholesale** as the customer group and press **Approve**. | "Five businesses applied before you: a grocery chain's central warehouse and a convenience group are waiting, a cinema chain was asked where to deliver, a pick and mix shop is approved, and an importer was sent to the export team. Approving takes one click." |
| 6 | Store, account | Back in the store tab, open **Your account**: you are still signed in with the email you applied with, and it now says **Approved**. Open **Pick and mix** again. | "Approved and signed in, the prices appear on every card and page, with Add to cart, and the price filter and sort come back. They are the catalogue's trade prices, per tub or case." |
| 7 | Store, Quick order | Open **Your account** and press **Quick order**. Type 10 beside **Sour Raspberry Hearts, 2.5 kg tub**: the page says $185.00 more is needed. Type 6 beside **Fruit Gummy Mix, case of 20 × 100 g**: $513.00, and the note goes. Press **Add to cart**, then **Checkout**. | "A buyer orders the whole range from one page, by the tub and the case: the pack is in each name and the article number beside it. Trade orders start at $500, checked here, in the cart and at checkout." |
| 8 | Store, checkout | Type a **PO number**. Choose **Bank transfer** and press **Place order**. | "Their own purchase order number goes on the order. Bank transfer is offered to approved buyers only, and the order ships once the money has arrived. Delivery is to the US or Canada only; every other country buys from the export team." |
| 9 | Store, then admin | On the confirmation press **the order in Commerce**: it opens in a new tab. | "It is tagged Wholesale, has the PO number in its details, and waits for the transfer." |

### The signed-in shortcut

Short on time: skip steps 4 and 5. In step 6 sign in as `clara.holm@example.com` (any six digits as
the code). She runs Saltwater Sweets, a pick and mix shop, and is already approved; her account page
says so, with the store's welcome message and **Quick order**.

## More to show if they ask

- **The setting behind it:** in the admin open the store's **Trade accounts** page (store editor,
  under **Selling**). **Who can see prices and order** is **Approved trade buyers only**. Switch it to
  **Everyone** and the same store shows its prices to all; switch it back for the next demo.
- **The theme:** open **Themes** on **Torqline Auto Parts (demo)**. Choose the **Food and drink** tab,
  press **Apply** on **Hallonvik**, read the list (it says only approved trade buyers will see prices,
  and that Torqline has none yet), press **Apply theme**, then open the store: Torqline is now a candy
  catalogue with its prices hidden. Back on **Themes**, press **Restore original store**,
  then **Restore store**, and Torqline shows its parts and prices to everyone again.
- **Chat:** open **Questions?** and type "Do the milk chocolate toffee bites have nuts in them?",
  "What is the minimum order?" and "How much is a case of sour mix?". It answers from the product's
  own label, ends every allergen answer with "Always check the label on the case", knows the $500
  minimum, and never names a price to someone who can't see prices.
- **An order they emailed in:** Commerce › Orders › Draft Orders › **New Draft Order**, choose
  **Hallonvik Candy (demo)** as the sales channel, press **Create New Contact** and type
  `clara.holm@example.com`, add the lines and their prices, press **Mark as Paid**. The order is the
  store's and is tagged Wholesale. It shows in the admin only, not on the buyer's account page.
- **Export:** the **Export** page explains how retailers outside the US and Canada buy from the export
  team in Sweden, by the pallet, and how long it takes.
- **Questions from retailers:** the FAQ answers the minimum order, lead times, shelf life, allergens,
  vegan and gelatin, case packs and pallets, and how to open a trade account.
- **Sold out:** **Sugar-Free Licorice Coins** is sold out; **Foam Bananas** has 6 cases left.
- **Search:** search **liquorice** (a synonym finds the licorice), **marshmallow** (the foam candy),
  **export** (opens the export page).
- **Taking it back:** on Saltwater Sweets' application the menu has **Revoke trade access**. The buyer
  sees no prices again, and their account page says the account was closed.

## What not to promise

Candy wholesalers have asked about these. None is part of this demo; if asked, say so.

- **EDI:** orders sent from a retailer's own system. Orders come in through the store, Quick order or
  a draft order your team keys in.
- **Lot or batch tracking:** no lot numbers or best-before dates per case. Shelf life is a line on the
  spec sheet.
- **Pallets and freight booking:** a buyer asks for a pallet by writing to the trade desk (or staff
  note it on a draft order); the store's order has no field for it. There are no pallet prices,
  freight quotes or carrier bookings; delivery is included in the prices.
- **Credit limits and payment terms:** no credit limit, invoice terms or "net 30". Bank transfer means
  the order ships once the money has arrived.
- **Consignment:** no sale-or-return stock.
- Also not here: emails to applicants or buyers (they read every answer on their account page),
  selling single bags to the public beside the trade catalogue, and a price for one named customer.

## If something looks wrong

- **Prices show before anyone signs in:** someone switched **Who can see prices and order** to
  Everyone. Restore the store.
- **No price after signing in:** the email is not an approved buyer on this store. Use
  `clara.holm@example.com`, or approve the application first.
- **The numbers differ from this script:** someone used the demo before you. Restore the store.
- **The store looks like Torqline or Vitaheal:** another theme is applied. Restore the store.
- **The Hallonvik card in the theme library has no picture:** its thumbnail has not been captured yet
  (`npm run themes:thumbnails -- --only=hallonvik`).

## Company credit at Saltwater Sweets

Open Hallonvik signed out to show that prices are restricted. Sign in with **clara.holm@example.com** and any six digits.
Under **Your account → Company**, show Elsa Norberg and the $2,400 available against a $3,000 Net 30 limit.
Open **Company orders** and select #68001 to see the $600 invoice. In the merchant tab filter **B2B → Invoices** by Saltwater Sweets and record payment.
Check that Clara sees Paid and the full $3,000 available. **elsa.norberg@example.com** can buy but cannot manage other buyers.
Restoring Hallonvik returns this invoice to Open and leaves Northside’s records alone.
