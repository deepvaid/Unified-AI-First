# An order staff take for a company

Somebody from a company calls or writes, and staff place the order for them. It is the order the company's buyer would place
in the store: the same prices and packs, the same credit and invoice, the same history.

- **Where:** Commerce › Orders › Draft orders › "Order for a company" (`/commerce/:accountId/orders/company`), or "Create order"
  on a company's page. A draft of one opens at `/commerce/:accountId/orders/company/:draftId`.
- **The rules:** `src/b2b/staffOrder.ts`. What places it is the store checkout's own path (`useMaropay`), with `placedBy`.
- **The parts:** `src/views/Commerce/CompanyOrder.vue`, and `StaffOrderLine` in `src/components/b2b/`.

## How it goes

1. Find the company by its name, its city or the person on the phone. Its store, prices, terms, people and addresses come with it.
2. Add one of its last three orders again, or products by name or SKU. Every line is at the company's price for that quantity.
3. Choose how it pays: on account, by bank transfer, or with a payment link.
4. Place it. The order is in Orders, in the buyer's own orders and in the company's, with its invoice when it is on account.

## Decisions

| Decision | Why |
|---|---|
| A page of its own, beside the draft order for a person. | A company brings its store, people, prices, terms and last orders. None of that is in a draft for a person. |
| The order is in the name of one of the company's buyers. A shop without one is ordered for by whoever manages the business. | It has to be somebody the company knows, and they see it in their own orders. |
| Order again comes first, at today's prices. | Most phone orders are the last one again. |
| Staff can set a price for a line. The line says so, and the order keeps who did it and what the price was. | An agreement on the phone happens. Nobody should have to guess later why a price differs. |
| Pack sizes and stock hold for staff too. | What the warehouse cannot send is no order. |
| Under the store's smallest trade order, the page says so and lets it through. | The store made the rule for its buyers, and staff know why they make an exception. |
| On account only within the credit that is left. The choice says how much it is over. | The same rule as in the store. |
| A draft is priced again when it is opened, except for prices set by hand. | A price list may have changed since. |

## Limits of the prototype

- Delivery is free, as in the demo stores. Tax is added where the store charges it (`buying-without-tax.md`).
- The payment link is a sample: nobody can pay with it.
- No discount on the whole order, and no item that is not in the store. Both are in the draft order for a person.

## Open questions

- May every member of staff set a price, or only some roles?
- May staff go over a company's credit, or hold the order for somebody who can?
- Is the buyer told by email when staff place an order for them?
- Should a salesperson see their own companies first?
