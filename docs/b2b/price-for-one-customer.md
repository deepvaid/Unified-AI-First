# A price for one customer

A price list can name customers, beside the contact list, tag or group it could name before. Whoever fits either one gets
its prices.

- **Where:** Commerce › Price lists, the card "Who gets these prices" (`/commerce/:accountId/price-lists/:priceListId`).
- **The rules:** `src/b2b/whoFor.ts` (who it is for) and `priceListFor` in `src/b2b/pricing.ts` (which list a shopper buys by).
- **The parts:** `WhoForChooser` and `CustomerPickerDialog` in `src/components/b2b/`. The chooser does not know about prices:
  choosing which products a company sees can use it with other words (`what`).

## Decisions

| Decision | Why |
|---|---|
| The first question is "Only people I choose" or "Everyone", and a new list starts with the first. With nobody chosen it cannot be saved, as a draft either. | An empty list means everyone to the system, so leaving it empty must never be how somebody gets there. |
| "Everyone" says that guests get the prices too. | It is the one choice that changes the price for people nobody thought of. |
| A price list can name companies too, from Release 1: whoever buys for one of them gets the price, at every location. | One login can buy for several companies. A price agreed with one of them should not follow the buyer into the others; a price for a customer by name does. |
| Customers are found by name, email or company, or by pasting their emails. Pasting says who was added, who was on the list and who was not found. | A list of hundreds comes from a spreadsheet. Nobody should have to find out later who is missing. |
| Somebody who is on the list shows as chosen and cannot be added twice. | It is clear who is missing. |
| The list has its own search from eleven customers, ten to a page, and several can be removed at once. Removing can be undone. | Hundreds of customers should be as easy to look after as three. |
| The lowest price wins. At the same price, the list that names the customer, then the one that comes first. | A contract never makes a product dearer for the customer it is for. |
| A guest never gets a price that names people. | The store does not know who they are. |
| The store says "Your price" where a business buyer reads "Trade price". | It is theirs, not a group's. |
| A customer deleted from Contacts stays on the list, marked, until the next save takes them out. | The merchant sees what changed. |

## By plan

Choosing customers by name comes with Professional and Enterprise.

| On the free trial, Build or Essential | What the page does |
|---|---|
| No customers on the list | Shows the choice locked, with a button to upgrade. A contact list, tag or group works |
| Customers on the list from before | Shows them, says they do not get the price now, and keeps them when something else is saved |
| Only customers on the list | Says that nobody gets the price now. It is never everyone's |

## On the order

Each product keeps the price list it was sold by: its title, what it took off, the usual price, and whether it named the
customer. A later change to the list does not change the order. Where one product has a price list, the others say "Usual price".

## Limits of the prototype

- The demo stores give prices to everyone, by customer group and by customer. A contact list or a tag can be chosen and
  saved, but the stores do not show those prices yet.

## Open questions

- On a lower plan, can the service save another change to a list and leave its customers as they are? The page promises that.
- A customer with their own price can also subscribe, and the plan's discount comes after it. Is that wanted?
