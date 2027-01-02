# Prices by quantity, and pack sizes

In a price list, a product can have prices of its own: what one costs from 12, from 48, and the quantities it is sold in.
Every other product keeps the list's percentage.

- **Where:** Commerce › Price lists, the card "Prices" (`/commerce/:accountId/price-lists/:priceListId`).
- **The rules:** `src/b2b/quantity.ts`; which lists fit a shopper is `priceListsFor` in `src/b2b/pricing.ts`.
- **The parts:** `ItemPrices`, `ItemPricesDrawer`, `PriceSteps` and `PriceListPreview` in `src/components/b2b/`; in the store,
  `StorefrontQuantityPrices` on the product page.

## What can be set for a product, or for one of its variants

| Field | Empty or left as it is | Rule |
|---|---|---|
| Price by quantity | The list's percentage | A whole number, each once, and a price. The highest one the quantity reaches counts. It may be dearer than for fewer, and the page says so |
| Smallest order | 1 | 1 or more |
| In packs of | 1 | The smallest order, then whole packs more: 12 in packs of 6 is 12, 18, 24 |
| Largest order | No limit | Not less than the smallest order |

## What a shopper pays

1. Every price list that fits the shopper is worked out by itself. One that does not sell the quantity is out.
2. Its highest step gives the price, or its percentage where it has none.
3. The lowest price wins. At the same price, the list that names the customer, then the first.
4. When every list is out, the quantity is refused, with the ones that work: "Sold in packs of 12: order 12 or 24". It is
   never sold at the store's usual price instead.

| Page | What it does |
|---|---|
| Product | Opens on the smallest order. A tile for each price; a tap buys from that many. Plus and minus go by whole packs |
| Cart | The price follows the quantity, and the next cheaper one is a tap away. Checkout waits for a quantity that can be ordered |
| Quick order | The prices and packs stand under the product's name, and the line total follows what is typed |
| Order, for staff | Each product says its price list and the step: "the price from 48" |

## Decisions

| Decision | Why |
|---|---|
| A typed quantity is never changed in silence. | Somebody who wants 13 has to know why they get 12. |
| The three pack numbers are read back as the quantities they make. | Nobody should have to work out what 10 in packs of 6 does. Where the smallest order is not whole packs, one tap makes it so. |
| A price that is never reached, or first at another quantity, is said and does not stop a save. | It may be meant. |
| The page shows the store's own products at the prices being set. | "25%" is not a price, and a mistake in it is hard to see. |
| A new price list starts with "Lower by", where it was "Increase". | That is what nearly every one does. |

## Limits of the prototype

- A store's cart holds 99 of one item, so a step above that is never reached there.
- A subscription starts from the price for the smallest order; packs count for what is bought once.
- No import from a file, no copy to several products at once, and no price preview for one customer.

## Open questions

- Does a quantity count from the smallest order (10, 16, 22 in packs of 6) or in whole packs (12, 18, 24)? The page does the
  first, as it was first described, and offers the second.
- Can a step be a percentage too, so that one rule fits many products?
- Which plans have it? Here, every plan that has price lists.
- Do different sizes or colors of one product count together towards a step? Here they do not.
