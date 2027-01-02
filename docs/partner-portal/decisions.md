# Partner portal

Where companies that build on Maropost, or bring it customers, do their work with Maropost; where merchants find
their apps and agencies; and where Maropost reviews and follows all of it. It has its own addresses, menus and top
bars, outside any merchant account.

Source: Jira MEI-581; MEI-513 with MEI-514 and MEI-518 for the agency profile; and today's portal, looked through
page by page.

**Two portals, each at its own address.** `/partners` is the future portal. It includes everything today's portal does for
a partner, drawn in this design system, and what MEI-581 adds. `/partners-today` is today's portal, redrawn: it leaves out
what is new, so the two can be compared, or built one after the other. A strip at the top of it says so, and opens the same
page in the new portal. The address alone decides, so a reload, Back or a second tab never shows the other one. Both are in
the nine-dot icon, top right. Links from when they shared one address still work: `?view=today` and `?view=future`.

## What is built

### The partner's side

| Page | Address | Today's portal | What it does |
|---|---|---|---|
| Home | `/partners` | Redrawn | What was earned, the one thing to do first with the app it is about, what comes after that, the tier, what stores say, latest activity; first steps for someone new. While the partner is suspended: why, what has to change, and a button to say it is fixed |
| My apps, App | `/partners/apps` | New | Every app with its ID, status and what is next; listing with a live preview, keys and store data, review progress, stores and reviews; why one is frozen, and what has to change |
| Themes, Theme | `/partners/themes` | Redrawn | Send in a ZIP file, follow the review, put it in the theme store, send a new version |
| Agency profile | `/partners/profile` | New | Write, preview, send for approval, answer reviews; what a project costs and the stores built |
| Referrals | `/partners/referrals` | Redrawn | What the partner's customers bring it a month, its link and one for each campaign, and every customer it sent: how far it got, since when, and what it brings |
| Earnings | `/partners/earnings` | New | The next payout, its day and the bank account it goes to; which apps and customers earned this month's money, with the change on the month before; every month with its statement |
| Your tier | `/partners/tier`, from the tier in the top bar and on Home | New | What the next tier still takes, what it adds and is worth this month, where merchants see the agency now, and all four side by side: what each takes, then what it gives |
| Merchant accounts | `/partners/merchants` | New | Work in the account a merchant already has: ask with its account number and access code, see what the merchant gave, choose who comes ([how it works](merchant-access.md)) |
| Sandbox accounts | `/partners/accounts` | Redrawn | Create accounts to build in, hand a finished one over to its merchant |
| Team | `/partners/team` | Redrawn | Invite people, choose what each can do |
| Settings | `/partners/settings` | Redrawn | Company details and what a payout needs, documents, roles; the agreement with what the partner earns by it, new terms to sign, and asking for other ones |
| Developer docs | `/partners/docs` | Redrawn | Guides and APIs, what a theme file holds |
| Search | in the top bar | New | Pages, apps, themes, referrals and accounts by name or number; and something to start, such as an app or a referral |
| Notifications | in the top bar | Redrawn | What Maropost, a store or a merchant did. The last week's are new until they are read |
| Help | in the top bar | New | A chat that answers from the partner's own records, and hands over to a person |

### Public

| Page | Address | Today's portal | What it does |
|---|---|---|---|
| App store, App | `/apps` | New | The three most used apps, the ones stores in the visitor's country use most, then every app by what a store wants done, each at work in a demo store; all of them by category, search, sort, and the nearest ones when none has every word; an app's listing, plans, store data and reviews; install, and how to set it up |
| Your apps | `/your-apps` | New | What the store has, what its apps add to the Maropost bill, and whether an app Maropost took out of the store still works |
| Agency directory, Agency | `/agencies` | New | A search that understands a sentence, filters, tiers, prices, work and reviews |
| Get started | `/get-started?ref=` | Redrawn | The form behind a partner's referral link |
| Become a partner | `/become-a-partner` | Redrawn | The application, with the standard terms. Who accepts them, and whose details fit, is in at once |

### Maropost's side

| Page | Address | Today's portal | What it does |
|---|---|---|---|
| Overview | `/partner-admin` | New | The one thing to do first, everything else that waits with what is late on top, the next payout and what is on hold, and three funnels: apps, customers from agencies, customers from Trusted Advisors |
| Partners | `/partner-admin/partners` | Redrawn | Every partner with its tier, what it brings, what it earned and what is next with it; who waits for Maropost stands first. App partners, agencies and Trusted Advisors each have a tab with their own figures. Who applied, and what to look at, has one too |
| Partner | `/partner-admin/partners/:companyId` | New | One partner: what is going on with it, what its apps and customers brought in, its tier and terms, who to talk to, what happened. Suspending it, its terms and its tier start here |
| Apps, App review | `/partner-admin/apps` | New | Every app from sent to live in one list, with its stage, what is next and by when; the review agent's checks, approve or ask for changes, then on to the next. Sales of every app for a month, and of one app for 12 |
| Themes | `/partner-admin/themes` | Redrawn | Try, approve, ask for changes, refuse |
| Agency partners | `/partner-admin/profiles` | New | Every agency with its tier, commission, customers and how many it won, and where its profile stands. Read one, with what changed; approve, ask, refuse, take out of the directory |
| Submissions | `/partner-admin/submissions` | Redrawn | Every customer partners sent, by stage, all together or only those from agencies or Trusted Advisors; move one on, set what it pays |
| Approvals | `/partner-admin/approvals` | New | What takes two people: freezing an app, suspending a partner, bringing either back, and terms of a partner's own. Who asked and why, who decided, and when |
| App billing | `/partner-admin/billing` | New | What stores paid, Maropost's share, what each partner is paid, and why a payout waits |
| Sandbox accounts | `/partner-admin/accounts` | Redrawn | Every account and whether it is on its way to a merchant |
| Search | in the top bar | New | Partners, applicants, apps, themes, submissions and sandbox accounts, by name or number |

Not drawn: signing in, the programme's landing page, and Maropost's pages for users, reports, email texts and
agreement texts. Four forms are drawn from today's lists and rules only (send in a theme, invite someone, create an account,
edit company details), and need a check against the real fields.

## Today's words and these

| Today's portal | Here |
|---|---|
| Provisioning | Setting up |
| Transfer: Not Initiated, Pending, Signup Completed, Payment Pending | Hand-over: Not started, Invitation sent, Signed up, Waiting for payment |
| Theme version: Deprecated | Replaced |
| Partner application: Pending | Waiting |
| Referral: Pending, Converted | Submitted, In talks, Won, Live, Not won |
| Partner super admin | Super admin |
| My Referrals and Refer a Customer (two pages) | Referrals, with a button |

## Decisions

| # | Decision | Why |
|---|---|---|
| 1 | One set of records for all sides (`usePartnerNetwork`). | What a partner sends arrives at Maropost, what Maropost approves is in the store, a merchant's review reaches the partner. |
| 2 | The menu follows what a company does: app partner, agency, Trusted Advisor, or more than one. | An app partner sees app revenue, an agency or advisor its commission. |
| 3 | Four tiers, Select, Plus, Premier and Platinum, set by Maropost by hand. The tier is in the top bar, written "Tier: Select". | MEI-581. "Select partner" beside a name read like a button. |
| 4 | An app starts with a name. A list says what is left before it can be sent, and each line opens its field. | Partners enter an app early, and it is tracked from there. |
| 5 | An app goes Draft, Submitted, In review, Changes requested, Approved, Live. The partner decides when an approved app goes live. | MEI-581's funnel, plus the partner's own launch day. |
| 6 | A review agent settles what a rule can settle and leaves edits to store data and personal data to a person, who ticks each. Maropost can let it approve what leaves nothing to a person. | MEI-581 asks for an agent with little human work, not for none. |
| 7 | What Maropost has is locked. It can be taken back until a person starts testing. | Nobody reviews something that changes under them. |
| 8 | A plan that stores pay for keeps its price and cannot be removed, and a live app is not saved with a part missing. | Past statements must not change, and stores see a save at once. |
| 9 | A changed profile or theme waits; the approved one stays where it is. | Merchants never see what nobody approved. |
| 10 | A partner sees a referral's stage and its day, never the deal's notes or price. | The price is between Maropost and the customer. |
| 11 | A store reviews an app it installed and an agency it worked with, once each. Partners can reply. Three stars or fewer without a reply is on Home. | An unhappy customer is worth an answer. |
| 12 | Stores pay for apps on their Maropost bill; Maropost keeps a share and pays the partner. | MEI-581. |
| 13 | Nothing is sent to Maropost before the agreement is signed. A newer version waiting stops nothing. | As today. |
| 14 | An account handed over stays the partner's until the merchant has paid. | As today. |
| 15 | An agency can show what a project costs and up to three stores it built. | The directories that help people choose show a price and past work. |
| 16 | The directory's search reads a sentence. A country, a language and at least one service have to fit, and each agency says what it meets. | People describe a job; they do not know our filters. |
| 17 | Something that waits for Maropost seven days is late, by its name and in colour. An app or theme has its partner's tier's clock: 7, 5, 4 and 3 days. | A queue without a clock is not worked. The numbers are ours. |
| 18 | Every figure is worked out from the same apps, referrals and rates (`earnings.ts`, `rates.ts`). What was paid stays as it was: a month keeps the tier it was earned at, and a payout with something missing is on hold from the day it went missing. | No two pages can disagree, and no statement changes afterwards. |
| 19 | The help chat uses rules over the partner's own records, not a model. | It never says more than the pages do. A model can take its place behind the same questions. |
| 20 | The portal has the app's parts, colours and list pages, but a simpler frame of its own: the menu open with names, the company and its tier first, Settings on one page. | It has ten pages and people come now and then. The app's icon menu, "+" menu, Da Vinci panel and Settings rail were tried here and made it heavier. Search and notifications stayed, as they help by themselves. |
| 21 | The company's button switches partner, as the account button does in the app, and for that tab only. The other places, each with its address, are in one icon on every side. The menu under your initials is about you only. | Two different questions, who am I and where am I going, were in one menu. |
| 22 | The tier sets what a partner earns. An agency's commission is the one in today's public partner agreement: 5% for the first 12 months, then 10% and 20% for as long as the customer stays. No tier changes the part of app sales (37). | One table says what a tier is worth, and the portal works out the rate. |
| 23 | Beside money, a tier gives a place: a badge, standing higher in the directory, faster answers and reviews, a partner lead from Premier, features early, marketing together. | Our own proposal, from how public partner programmes work. |
| 24 | What a tier takes: active customers for an agency (6 and 21 as in the agreement, at the top 50 and a rating of 4.5, MEI-581) and for a Trusted Advisor (3, 6, then 12); installs and a rating for who makes apps, at the top with no low review left unanswered. One kind is enough. The page says in one sentence what is still missing. | Partners elsewhere complain most about rules they cannot follow and a place they cannot see. |
| 25 | Maropost sees who has what the next tier takes and raises it on that partner's page, where a dialog first says what changes. One person is enough, and a toast takes it back. It never happens by itself, and a tier reached is kept for at least a year. | MEI-581: tiers are set by hand. Losing one hurts more than reaching one helps. |
| 26 | What is typed stays. A long form has its Save and Discard at the foot of the window, a click beside a form does not close it, and leaving asks first. | Losing a page of text is the worst thing a portal can do to a partner. |
| 27 | Partners, apps and customers are made up. The reviewing stores are this prototype's demo stores. | No real company gets invented reviews or revenue. |
| 28 | The directory puts the best match first, a name that was typed before anything else, then the tier, then rating and number of reviews, and says so above the list. Platinum partners share the top: nobody is promised first place. Each tier has a heading while nothing is asked, and there are 20 to a page. | With hundreds of agencies a merchant asks why one is on top, and a partner why it is not. Many good reviews count for more than one perfect one. |
| 29 | Taking something away takes two people, and so does giving it back: freezing an app, suspending a partner. Whoever asked cannot approve; anybody else at Maropost can. Both say why and what has to change, and the partner reads it. | MEI-581. It takes a company's income away, so nobody does it alone or in a hurry. **To confirm:** who may approve. |
| 30 | What cannot wait happens at once, and a second person still has to approve it by the next day. A no undoes it, as if it had never happened. Whoever did it can take it back alone until then. Past the day it stays as it is, and shows as late. | A dangerous app cannot wait for a colleague to come back from lunch. **To confirm.** |
| 31 | A frozen app keeps working for the stores that have it, and so do the apps of a suspended partner, unless the request says to stop them. A stopped app is not charged for. | The stores did nothing wrong, and most reasons are not dangerous. **To confirm.** |
| 32 | A suspended partner sees and prepares everything and sends nothing. Merchants do not find it, its apps are out of the app store, its referral link does not name it, and its payouts wait: what came together goes out on the first payout day after. Its Home says what has to change, and it tells Maropost there when that is done. | It can only put something right that it can see. Our own proposal. |
| 33 | A store reads that an app was stopped, never that its maker is suspended, and never why. | That is between Maropost and the partner. |
| 34 | Who accepts the standard terms is in at once, with the agreement signed, when the details fit: an email address at its own website, a website that fits the name, and no partner that has it already. Otherwise a person looks, and the list says why. So it is for who was refused before or still waits, also under another name. Nothing of a new partner is public before its first review. | Nobody has to wait for a yes that is certain. **To confirm.** |
| 35 | Terms of a partner's own are a version of its agreement. A partner asks in its own words, somebody at Maropost writes the percentages beside the standard ones, a second person approves them, and the partner signs. They count from the month it signs and stay the same at every tier; earlier months do not change, and what they leave out follows the tier. Every offer has a number of its own, and until it is signed one person can take it back: nothing has changed so far, and the partner reads that it was taken back. | One place says what was agreed, from when, and who signed it. |
| 36 | Every partner and every app has its own figures, and the lists download as CSV. All of them are cut out of the statements App billing adds up (`reports.ts`). | MEI-581. The same sum is the same number everywhere. |
| 37 | Maropost keeps nothing of the first $1 million stores pay for a partner's apps, over all its apps and years, and 10% of what comes after, at every tier (`APP_SHARE` in `rates.ts`, `statementFor` in `earnings.ts`). In the month the million is reached, every app gives the same part of its sales. A share of its own takes the place of the 10%, not of the first million. | MEI-581. A new app partner keeps everything while it grows. |
| 38 | Agencies and Trusted Advisors have a funnel each, beside the apps', and their commission is added up apart (`senderOf` in `model.ts`). A company that is both counts as an agency, as in what it earns. | MEI-581. One builds the store, the other makes the introduction: they are paid and won differently. |
| 39 | The app store's front leads with three apps, not one, then names the top apps of the visitor's country (`where.ts`). The browser's time zone says which country that is, and it can be changed. | MEI-581. Some apps are at home in one region: one knows its carriers, another its tax rules. |
| 40 | What waits for Maropost has one name and one day everywhere (`work.ts`): a thing to do, named, with the last day it is on time. Late comes first, and among that what takes two people; then what is due soonest. Overview, Partners and Apps read it from there, and each line opens the record where it is decided. | A queue with counts says how much there is, not what to do. |
| 41 | Apps is a list, not a board with a column for each stage. The stage is a chip and a filter, and how many got how far is the funnel on the Overview. | Nine of sixteen apps are live, so finished work set the height of the board, and the four that wait were spread over it. |

## Open questions

- **Maropost's share of app sales** is decided (37), and the public agreement does not have it yet. Above $20 million in app sales, or for a
  company above $100 million, terms are agreed on one by one: nothing tells Maropost yet when a partner gets there, and whether its first million
  stays free is open.
- **Four tiers or three.** The agreement has Registered, Select and Premier. Here Select, Plus and Premier carry their terms, and Platinum
  comes on top: 50 active customers and a rating of 4.5 (MEI-581).
- **Platinum for who makes apps, and for Trusted Advisors.** 1,000 installs with a 4.5, and 12 customers, are still ours.
- **Trusted Advisors.** The agreement lets them choose $500 once or 10% for 12 months, the same at every tier. The form shows both and does not ask, and the
  sample one has the 10%. Where should it choose?
- **Freezing, suspending and joining at once.** What is marked "to confirm" above is how we would do it, not yet a rule.
- **One programme or two.** Shopify has a partner programme for who builds the store and an affiliate programme for who sends somebody with a link: one
  payment for each, and no tiers. Should Trusted Advisors become an affiliate programme like that, and what is it called?
- **A customer through a suspended partner's link** does not count for it, as the page no longer names it. Does the agreement allow that?
- **Ending own terms.** Going back to the standard needs the partner's signature here too. Can Maropost do it alone?
- **Whose address it is.** The review agent sees that an email address and a website fit together, not that the applicant reads that mailbox.
  A link sent there would prove it.
- **How many it won** is out of all customers an agency sent. Out of the decided ones it would be more.
- **What a tier gives beside money** (`TIER_BENEFITS` in `src/partners/tiers.ts`) is a proposal. Can Maropost promise the times and the
  partner lead?
- **The names of the tiers.** Select, Plus and Premier are also what Shopify called its partner tiers until the end of 2026. It gave them up
  for Silver, Gold, Platinum and Diamond, partly because merchants took "Plus" for a price plan.
- **How long a review may take.** 7, 5, 4 and 3 days by tier are a guess, and seven for everything else.
- **Accounts handed to a merchant.** Should one count as a referral by itself?
- **What a payout needs.** Legal name, address, tax number and a bank account are assumed.
- **A store whose app is stopped** reads it under Your apps only. Should it get an email?

## Showing it

The nine-dot icon, top right, moves between the sides. The button with the company's name, top left, switches between sample partners:

- **Quillmark Labs** (app partner and agency, Premier): every page, with an app in every state but Submitted.
- **Fennimoor Studio** (agency, Plus): a profile sent back with changes, a new agreement to sign. A request to suspend it waits for a second person.
- **Pennant & Rye Advisory** (Trusted Advisor, Select): referrals and commission only. It has asked for other terms.
- **Dovetide Apps** (app partner, Select): has just joined. Five first steps, and an agreement to sign. A request to give it terms of its own waits for a second person.

Seven stories that cross the sides:

1. **An app.** As Dovetide: sign the agreement, add an app, fill it in, send it. At Maropost: start testing, tick, approve. As
   Dovetide: go live. In the app store: install it. As Dovetide: see the store and the money.
2. **A customer.** As Fennimoor: copy the link of the campaign spring-tasting on Referrals, open it, fill in the form. At Maropost:
   move it to won with what it pays. As Fennimoor, on Referrals: the campaign has one more customer, and it earns.
3. **A partner.** Apply on Become a partner with an email address at your own website, and accept the terms: you are in, and your portal opens.
   Apply again with another address, or ask for other terms: a person looks first. At Maropost, Partners, Applied: read why, and let it in.
4. **A tier.** As Quillmark: Your tier says one more customer is all that is missing for Platinum. At Maropost: under Submissions, mark
   Northgate Cycles as won with what it pays. Under Partners, Quillmark is then ready for Platinum: open it, and raise it. As Quillmark: the
   tier in the top bar and its place in the directory have changed.
5. **An app that has to stop.** At Maropost, Approvals: open "Freeze Giftwell Notes" and approve it, then "See what they read". As Quillmark:
   say it is fixed. Your apps, in the store: it has stopped, and costs nothing. At Maropost, on the app: ask to unfreeze it, continue as
   Odile Farrow, a made-up colleague, and approve.
6. **A partner that has to put something right.** The same on "Suspend Fennimoor Studio": its Home, the line on every page that sends something,
   and the payout that waits. The way back is on its page under Partners.
7. **Terms of its own.** At Maropost, under Partners: Pennant & Rye asks for other terms. Change the terms, continue as Odile Farrow,
   approve, "See what they read", sign. Earnings then counts the new commission from this month. Shorter: in Approvals, approve
   "Terms for Dovetide Apps", and sign them as Dovetide.

What is changed is kept in this browser (`mp.partner-portal.v1`), and other tabs follow. **Start again with the sample data**
in the menu under your initials puts it back.

Limits: nothing leaves the browser. Emails are not sent, files are not kept (only their name and size), keys open nothing, and
nobody pays.

## Where things are

Rules: `src/partners/`. Stores: `src/stores/usePartner*.ts`. Pages: `src/views/PartnerPortal/`, `PartnerMarket/` and
`PartnerAdmin/`. Parts: `src/components/partners/` (Storybook › Product › Partners). Tests: `tests/partners/`
(`npm run test:partners`). How the partner pages look: `docs/design/partner-pages.md`; their pictures: `scripts/partner-pictures/`.
