# Release 4: who may do what, and deposits

Five screens: a manager approves an order, spending limits for each buyer, what each buyer can do, a salesperson for each
company, and a deposit paid at checkout. All kept with the store's other business account records; `useTradeTeam.ts` works
with them.

To see it: open Torqline's store as Luis, who may order up to $1,000 alone, and as Nina, who decides:
`/accounts/2000290/sales_channels/torqline-demo/storefront/account/approvals?as=luis.salgado@example.com` and
`…?as=nina.kowalski@example.com`.

## Limits, and what a buyer can do

Rules: `src/b2b/buyerRules.ts`. One drawer for both, on the Company page in the store (the company's admin) and on the
company's page in the admin (your team).

| Decision | Why |
|---|---|
| Three ways to order: without asking, asks above an amount, always asks. | It is what a manager says out loud. |
| Two amounts, for one order and for a month. Either one is enough. | Small orders add up. |
| Five more things can be on or off: on account, quotes, repeat orders, invoices, approving others. | More than that nobody keeps up to date. |
| Somebody nobody made a rule for can do what they could before. | Nothing changes on the day it goes live. |
| The company's admin has no limits. | Somebody has to be able to order. |
| What a buyer may not do is not in their menu. A link to it says who decides. | A dead end without a name is a support call. |

## A manager approves an order

Rules: `src/b2b/approvals.ts`.

| Decision | Why |
|---|---|
| "Send for approval" takes the place of Checkout on the cart, with the reason. | The buyer finds out before filling in a form. |
| Whoever decides sees the products, the note, and what the buyer ordered this month. | It is what the decision hangs on. |
| "Approve and order" places it on account straight away, in the buyer's name. | One step less. |
| A company that pays at checkout: it is approved, and the buyer pays it. | No manager should type somebody's card in. |
| Prices are those of the day it was asked. | What was approved is what is ordered. |
| The store sees what waits on the company's page, and can do nothing with it. | It is the company's decision. |

## A salesperson for each company

| Decision | Why |
|---|---|
| Chosen on the company's page, or for many at once in the list. | A new salesperson takes over forty companies, not one. |
| A location has the one of the whole business, unless it has its own. | One contact for one customer. |
| "Mine" is a tab of Companies. | It is where somebody's day starts. |
| The company sees the name on its page in the store. | So they know whom to call. |

## Deposits

Rules: `src/b2b/deposits.ts`. B2B Settings › Deposits, or on one quote.

| Decision | Why |
|---|---|
| A percentage, from an amount on, and only for some collections if the store wants that. | Made-to-order goods are a collection; costly orders are an amount. |
| The order gets an invoice for all of it, and the deposit is the first payment on that. | Statements, reminders and accounting work as they are. |
| The deposit is paid by card. | It has to be there now. |
| It counts whatever the company's credit is. | The store asked for money up front instead. |

Limit: when an order with a deposit is cancelled, the deposit is given back by hand.

## Open

- Should a salesperson see only their own companies?
- Should an approval end by itself after some days?
- Does a deposit have to be paid before the order is made, or can the store start earlier?
