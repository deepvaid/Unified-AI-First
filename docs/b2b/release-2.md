# Release 2: faster ordering

Six screens: a pasted list, saved lists, quotes, repeat orders, emailed orders, and the store's own fields. To see the
buyer's side, open Torqline's store as a buyer:
`/accounts/2000290/sales_channels/torqline-demo/storefront/account/lists?as=nina.kowalski@example.com`.

All of it is kept with the store's other business account records (`CompanyRecords` in `src/b2b/accounts.ts`), so a reload,
another tab and "Restore original store" treat it like them. `src/stores/useTradeDesk.ts` is the store for it.

## Paste or upload a list (Quick order)

Rules: `src/b2b/orderList.ts`. A part number and how many, in any order, one product to a line; or a CSV or text file.

| Decision | Why |
|---|---|
| Every line says what it was read as while somebody types. | Nothing is found out at checkout. |
| A line that is not clear asks, with its answers to press. | A guess puts the wrong part in a van. |
| The lines that are ready do not wait for the others. | One typing mistake should not stop forty lines. |

## Saved lists

Rules: `src/b2b/savedLists.ts`. Saved from the cart or Quick order; under Lists in the buyer's account.

| Decision | Why |
|---|---|
| A list keeps products and quantities, never prices. | It shows what it comes to today. |
| Shared with the company, or only one's own. | Most are the workshop's, some are one person's. |
| What cannot be bought now stays on the list and is left out of the cart. | It is back when the stock is. |

## Quotes

Rules: `src/b2b/quotes.ts`. Asked from the cart; answered in Commerce › B2B › Quotes; ordered at `checkout?quote=Q-1002`.

| Decision | Why |
|---|---|
| The store answers with a price for each product and a last day. | An offer without an end is a price list. |
| "Take off 5%" sets every line. | Most answers are one number. |
| The buyer orders it at checkout, with exactly those products. | No second cart, and no code on top. |
| Staff can place it for them. | Many say yes on the phone. |
| If the stock is gone, ordering waits and the price stays. | The store promised the price, not the stock. |

Open: who in the team may send a quote? Does a big discount need a second person? Is stock kept for a quote?

## Repeat orders

Rules: `src/b2b/repeatOrders.ts`. Started from a list or a past order; under Repeat orders in the buyer's account. Staff see
and pause them on the company's page.

| Decision | Why |
|---|---|
| Only for companies with payment terms. | Each one goes on the account; no card is kept for it. |
| Prices are those of the day. | As if they had ordered that day. |
| Ordered by itself, or "ask me first". | Some want to look at it every time. |
| Skip one, pause, change or end at any time. | |

Limit: the prototype does not place one when its day comes; "Order it now" shows what happens.

## Emailed orders

Rules: `src/b2b/emailOrder.ts`. Commerce › B2B › Emailed Orders. Three sample emails, or paste one.

| Decision | Why |
|---|---|
| The email stays beside what was read, with the words marked. | Checking is comparing. |
| What is not sure is a question with its answers ready. | Never a guess in an order. |
| It becomes a draft in the form staff know. | Prices, pack sizes, stock and credit are checked there as always. |
| Nothing is placed without somebody here. | |

Limits: fixed rules stand in for Da Vinci's reading, so the same email always reads the same. Attachments are not read.
Open: should a buyer whose orders are always right skip the check?

## Your own fields

Rules: `src/b2b/ownFields.ts`. Commerce › B2B › Custom Fields, for each store: on companies, orders and quotes.

| Decision | Why |
|---|---|
| A field is the buyer's to fill in, or only the team's. | A job number is theirs; a sales territory is not for them to see. |
| An order keeps the words as they were. | Renaming a field does not change old orders. |
| A company's fields come from its application, and can be changed on its page. | |

Open: should they be in the exports, and in reports?
