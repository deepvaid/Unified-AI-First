# A partner in an account its merchant already has

An agency or an app maker asks to work in a merchant's own account, and the merchant decides. Nobody shares a password.
The idea is Shopify's collaborator access; where this differs, the reason is below.

- **The partner:** Merchant accounts, `/partners/merchants`. Not in today's portal.
- **The merchant:** Settings › Partner access, `/accounts/:accountId/settings/partner-access`, for the owner and Admins.

## How it goes

1. The merchant gives the partner two numbers from Settings › Partner access: the account number and the access code.
2. The partner asks. It says what it needs (None, View or Edit, for eight parts of an account), what it will do there, and who of its team comes.
3. The merchant gets a notification, reads the request, changes what the partner may do if it wants to, and lets it in or declines with a word.
4. The partner opens the account. The merchant can change what it may do, or end it, on any day. So can the partner end it.

| Status | What it means | What can happen next |
|---|---|---|
| Request sent (the merchant reads Waiting) | Nothing is open yet | Let in, declined, taken back, or over after 30 days |
| Active | The chosen people can open the account | Changed, ended by either side, or over after 90 days without a visit |
| Paused | Maropost suspended the partner | Active again with the partner. The merchant can end it meanwhile |
| Expired | Nobody answered for 30 days, or nobody used it for 90 | The partner asks again. Access that went unused can also be given again by the merchant |
| Declined, Ended, Cancelled | Over | The partner asks again, with the code of that day |

## Decisions

| Decision | Why |
|---|---|
| Two numbers are always needed, also where the partner's app is installed. | With them only somebody the merchant spoke to can ask, so there is no limit on how many requests may wait. Shopify leaves the code out for an installed app. |
| The code has six digits and a partner has five tries a day. A wrong code and an account that does not exist read the same. | Shopify's has four. Nobody should find an account by trying. |
| The code only lets a partner ask. A new code stops the old one and leaves everybody who is in. | It can be read out on the phone. |
| Billing, users and payouts are never part of it. | No agency needs them, and no merchant should have to think of it. |
| The partner names the people who come, and the merchant reads their names and emails. Who leaves the partner's team has no way in. | The merchant knows who works in its store, and nobody has to remember to take somebody out. |
| The merchant can give less than was asked for, and the partner sees the difference. | Otherwise the partner finds out when something does not open. |
| To do more later, the partner asks the merchant, who changes it. There is no second request. | The two are in touch, and it is one click. |
| After a no, the partner can ask again. When declining, the merchant can make a new code in the same step. | One way to stop somebody, in place of a list of blocked partners. |
| One partner and one account have one history, however often it asks. Only the merchant reads who of its people answered. | The merchant sees at once that it has said no before. |
| What the merchant does is in its audit log. | Like everything else about who can do what. |

## Open questions

- **An end date.** Should a merchant be able to give access until a day, for one project?
- **30 and 90 days.** The 90 are Shopify's, the 30 are ours.
- **Who may ask.** Everybody in the partner's team can today. Should a role decide?
- **The parts of an account** are eight of our own. They have to fit Roles & Permissions in the real app.
- **More than one brand.** Should access be for one store of an account?
- **Maropost's side** does not list who works where. Does support need that?

## Showing it

As Fennimoor Studio's request waits in Scooter Village: open the bell or Settings › Partner access, review it, take something away, let it in.
In the portal, as Fennimoor: the bell says so, and Merchant accounts shows what was given beside what was asked for.
From the start: copy the two numbers in Settings, and ask with them as Dovetide, once its agreement is signed.

Limits: emails are not sent. **Open account** opens the whole account, as the prototype's pages do not hide what a partner may not see.
What is changed is kept in this browser (`mp.partner-access.v1`); **Start again with the sample data** puts it back.

Rules: `src/partners/access.ts`, samples in `seedsAccess.ts`. Store: `src/stores/useAccountAccess.ts`. Pages: `PartnerMerchants.vue` and
`src/views/Settings/pages/PartnerAccessPage.vue`. Parts: `AccountRightsField`, `AccessHistory`. Tests: `tests/partners/access*.test.ts`.
