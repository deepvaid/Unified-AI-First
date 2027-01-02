# Release 1: import companies, product access, and switching between companies

Three screens that finish the first release. The other two of it have pages of their own: `staff-order.md`,
`buying-without-tax.md` and `prices-without-gst.md`.

## Import companies and their buyers from a file

- **Where:** Commerce › B2B › Companies › "Import companies" (`/accounts/:accountId/companies/import`).
- **The rules:** `src/b2b/companyImport.ts`. "Try it with a sample file" has the mistakes such lists have.

| Decision | Why |
|---|---|
| One row for each buyer, with the company beside them. | It is how old systems export it, and one file is enough. |
| Columns are matched by the names shops use, and can be changed. | Nobody should have to rename columns first. |
| A row that fails says what is wrong, field by field, and is fixed on the page. | Going back to the file for one email is slow. The failed rows can be taken away too, with a column that says what to fix. |
| The rows that are right do not wait for the others. | One bad row should not stop 400 companies. |
| A company that is there keeps its details and gets the buyers. Somebody who is there is left alone. | A file can be imported again after a fix. |
| Emailing the buyers is a choice, off to start with. | A shop may want to check first. The link works once, for 7 days, and can be sent again from the company's page. |

Open: who may import? How many rows at most? Should it update the details of companies that are there?

## Which products a company sees

- **Where:** Commerce › B2B › Product Access (`/commerce/:accountId/product-access`). A company's page says how many it sees.
- **The rules:** `src/b2b/productAccess.ts`. Who a rule is for is chosen with `WhoForChooser`, as for a price list.
- **To try it:** Torqline has the draft "Workshop range". Switch it on, and the coated rotors are for the Wholesale group only.

| Decision | Why |
|---|---|
| Two ways round: products only they see, or the only products they see. | Dealer ranges and agreed ranges are different asks with the same parts. |
| A product somebody may not see is not in lists, search or the chat, and its page says "not found". | Saying it is for somebody else tells competitors it exists. |
| A rule can take whole collections. | New products in them follow by themselves. |
| A product that is no longer theirs leaves the cart, and the cart says so. | They find out before they pay. |
| Staff ordering for a company see what it sees. | The same order, whoever places it. |

Limits: the demo stores know a shopper's customer group and name, not their contact lists or tags.
Open: should a product's own page in the admin say which rule it is in?

## Switching between companies

- **Where:** the bar under the store's header, for somebody who buys for more than one business.
- **To try it:** `/accounts/2000290/sales_channels/torqline-demo/storefront?as=avery.keene@example.com`.

| Decision | Why |
|---|---|
| The bar is on every page, checkout too. | Nobody should place an order for the wrong business. |
| The list opens by itself the first time. Later the store starts with the last one. | The first choice has to be made, the next ones are usually the same. |
| Each company has its own cart. | Mixing two would put one business's parts on the other's invoice. |
| The list says what changes: prices, how it pays, tax, and what is in its cart. | It is why somebody switches. |
| One place in each business, and a role in each. | A bookkeeper can be the admin of one and a buyer of another. |
| The choice is the tab's. | Two tabs can buy for two companies. |

Open: should a buyer be able to leave a company by themselves?
