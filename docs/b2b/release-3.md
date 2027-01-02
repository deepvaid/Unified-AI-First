# Release 3: money

Six screens: paying invoices online, statements and who is late, accounting, payment reminders, ways to pay for each
customer group, and what happens over the credit limit. Commerce › B2B › Statements and B2B Settings; the buyer's side is
Invoices in the store's account:
`/accounts/2000290/sales_channels/torqline-demo/storefront/account/invoices?as=nina.kowalski@example.com`.

## Paying invoices online

Rules: `src/b2b/invoices.ts` (`withPayment`, `owedOn`, `paymentProblem`). Staff record a part in the same drawer as before.

| Decision | Why |
|---|---|
| Tick several and pay them with one card payment. One payment number for all. | It is how a bookkeeper works. |
| Each can be paid in part, never for more than is owed. | The rest stays open, with what is left beside it. |
| A company admin pays for every location. | The invoices of a business go to one desk. |
| A reminder's link opens the page with its invoice ticked. | Nobody should look for it. |

## Statements, and who is late

Rules: `src/b2b/statements.ts`. What each company owes by how late it is; a statement to print, download or email.

| Decision | Why |
|---|---|
| The most money that is late comes first. | It is the next call to make. |
| The statement starts with the last three months, and can be one month. | On the first of a month, this month is empty. |
| The buyer sees the same statement in the store. | Both sides talk about the same figures. |

## Accounting

Rules: `src/b2b/accounting.ts`. Xero, MYOB or QuickBooks, one connection for each store.

| Decision | Why |
|---|---|
| Invoices go by themselves. One whose company has no contact waits, and says so. | A wrong contact in the books is worse than a late invoice. |
| Companies are matched to contacts by name, and can be changed. | Most match; the rest take a minute. |
| It starts with the last 30 days. | Older invoices may be there already. |

Limit: simulated. Nothing leaves the browser, and payments do not come back by themselves.

## Payment reminders

Rules: `src/b2b/reminders.ts`.

| Decision | Why |
|---|---|
| Three at most, before or after the due date. | Asked for so; more is nagging. |
| The email is beside the form, for the next invoice it will go out for. | The merchant reads what the customer reads. |
| Some companies can be left out. | Somebody calls the best ones. |

## Ways to pay

Rules: `src/b2b/payWays.ts`. A customer group is not shown some of the store's ways to pay, at checkout and in staff orders.

| Decision | Why |
|---|---|
| A group always keeps one way that everybody in it can use. | On account alone leaves companies without terms with nothing. |
| Bank transfer and on account stay for businesses. | As before. |

## Over the credit limit

Rules: `companyCredit`, `canCharge`, `overBy` in `src/b2b/invoices.ts`. Each store chooses.

| Decision | Why |
|---|---|
| Stop it, or hold it for the team. Stop is the starting choice. | It is what happened before. |
| A held order is placed, and not packed until somebody lets it go. | The buyer is told before and after. |
| A store can also stop companies that are late. | Off to start with. |
| Held orders are on top of Statements, and on the order. | The person who knows what a company owes decides. |

## Open

- Who may let an order go, and up to how much?
- Should a payment by bank in the store be possible, as well as by card?
- A payment recorded by mistake cannot be taken back yet.
