# A company that buys without tax

A business that sells on what it buys often pays no sales tax, as long as the store keeps its certificate. Staff look at the
certificate once and say it is good. From then on the store adds no tax to what the company buys.

- **Where staff decide:** the company's page, under "Sales tax" (Commerce › B2B › Companies), or while approving its application.
- **Where it shows:** the Tax column in Companies, the company's cart and checkout, its own company page in the store, an order
  staff place for it, and every order it places.
- **The rules:** `src/b2b/tax.ts`. The store's tax is `webStore.tax`; an order keeps its own in `order.tax`.
- **The parts:** `CompanyTaxCard`, `TaxExemptionFields` and `TaxExemptionDrawer` in `src/components/b2b/`.

## How it goes

1. The business sends its certificate with its application. The store's form says what it is for.
2. Staff approve the business. They can check the certificate there, or leave it for later: then the company pays tax, its cart
   says the certificate is being checked, and Companies says "Certificate to check".
3. To check it, staff open the file beside the business's name, tax ID and address, and tick that it is theirs. A certificate that
   came by email can be added there.
4. The company's next order has no tax. The order says by which certificate.
5. Staff can charge tax again at any time. The certificate stays on file.

## Decisions

| Decision | Why |
|---|---|
| A certificate does nothing until somebody checks it. | The store owes the tax when a certificate turns out to be wrong. |
| No company buys without tax unless a certificate is on file. | It is the proof the store is asked for later. |
| The business's details are beside the file. | Comparing them is the check. Nobody should have to look them up. |
| One decision for the whole business, its shops too. | It is one tax ID. |
| "Sales tax: None" stays in the sums. | A buyer who sees no line wonders whether it comes later. |
| An order keeps the tax it was placed with. | Changing the company later must not change what was sold. |
| A newer certificate waits to be checked, and the company goes on buying without tax. | The one on file was good. |
| The smallest trade order is measured before tax. | It is about the goods. |
| A decision is about the tax it was made for. Once the store charges another, the company pays that one. | An Ohio resale certificate says nothing about GST. |

## Limits of the prototype

- Only Torqline charges tax, 7.5% at every address. Its sample orders from before have no tax line.
- A certificate has no end date, and there are no rules for each state. Both are planned for later.
- A file staff add opens until the page is reloaded. After that only its name and size are kept.
- After its application a company cannot send a certificate in the store. It sends it to the store, and staff add it.
- A draft order's total is before tax.

## Open questions

- Which members of staff may decide this?
- Is the company told by email when its certificate is accepted, or when it is not?
- Is tax already paid given back when a certificate is accepted afterwards?
- What does a certificate need in each country? Tax and legal people should answer this before it is built.
