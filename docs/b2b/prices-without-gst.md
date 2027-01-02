# Prices shown without GST

In Australia a store's prices have GST in them, and shoppers see nothing else. A business claims the GST back, so it compares
prices without it. A store can show its business buyers every price without GST, and add the GST on its own line at checkout.

- **Where it is set:** the store's Business accounts page, under "Tax in prices". "Change" sets the store's tax itself: its name,
  its rate, and whether it is in the prices or added at checkout.
- **Where it shows:** product lists, product pages, Quick order, the chat, the cart, checkout, the order, and an order staff place.
- **The rules:** `src/b2b/tax.ts`. The store's tax is `webStore.tax`; the choice is `withoutTax` in its business account settings.
- **The parts:** `TaxInPrices` and `StoreTaxDrawer` in `src/components/b2b/`.
- **To show it:** open `/accounts/2000290/sales_channels/torqline-demo/trade_accounts?tax=gst`. It gives Torqline 10% GST, in this
  browser only. "Restore original store" in the store's settings takes it back.

## What each one sees

| | A shopper | A business buyer |
|---|---|---|
| Product | $64.99 | $44.31 ex GST, and under it $48.74 with GST |
| Cart and checkout | Total $64.99, "Includes $5.91 GST" | Subtotal ex GST $44.31, GST 10% $4.43, total $48.74 |

## Decisions

| Decision | Why |
|---|---|
| Without GST is the starting choice. | It is how businesses compare, and it changes nothing for a store whose tax is added at checkout. |
| Every price says "ex GST", not only a note at the top of the page. | A price that could be either one is a wrong price. |
| The product page also says the price with GST. | It is what they pay in the end. |
| The price is worked out without GST first, then the price list and the quantity price. | Every amount on the page then adds up. |
| Prices in a price list are typed with GST, like the store's own. | A merchant should not have to keep two kinds of price in mind. |
| A company that buys without tax always sees prices without it. | A price with a tax it does not pay makes no sense. |
| The smallest trade order is measured on the prices the buyer sees. | They check it against the subtotal in their cart. |
| The setting shows both views of a real product, side by side. | The merchant sees what the switch does before saving. |

## Limits of the prototype

- No demo store sells in Australia, so Torqline stands in for one. It keeps its US dollars and addresses.
- One rate for everything. There are no products without GST, and delivery, which is free in the demo stores, has none.
- Each price is rounded to the cent without GST, so an order can come to a cent or two more or less than with it.
- The admin's price list page shows prices as the store writes them, with GST.

## Open questions

- Is an order rounded once for the whole order, or for each product? It decides those cents.
- Does one choice for the whole store do, or is it needed for each customer group?
- Should a buyer be able to switch between the two in the store?
- Is this on a store's page, or with the account's other tax settings?
