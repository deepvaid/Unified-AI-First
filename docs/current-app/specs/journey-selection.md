# Journey Selection, its template dialogs, and the journey settings forms

- **Live paths:** `/accounts/2002172/journeys/new` (Journey Selection) · `/journeys/new/template` (Journey Templates wizard) · `/journeys/new/scratch` (Journey Settings, "Create from scratch" and Build with AI) · `/journeys/:id/edit` (the same settings form, "Edit Journey Settings" in the Journeys row menu)
- **Reached from:** Journeys › "NEW JOURNEY"; the row menu's "Edit Journey Settings"
- **Captured:** 2026-12-16 · window 1528×784 · screenshots: journey-selection.jpg, journey-selection--welcome.jpg, journey-selection--abandoned-cart.jpg, journey-selection--re-engagement.jpg, journey-selection--lapsed-buyer.jpg
- **Older record:** `docs/rebuild/new-journey/AUDIT.md` (2 Sep 2026, account 116000, same paths, same legacy layout; today's selection page and dialogs match it). **The template wizard, the scratch form and the edit form come from it and were not seen live today**: the dialog's CREATE and the "Create from scratch" card were not clicked (the safety check refused CREATE), and both forms bounce to Journey Selection when loaded by address.
- **Generation:** old layout (text breadcrumb, display title, uppercase buttons) inside the new shell

## Journey Selection (already built: `journeys.md` › NEW JOURNEY)
Unchanged except what its cards and Build with AI open:
- "Create from scratch" → the Journey Settings form (`/journeys/new/scratch`)
- "BUILD WITH AI" → the same form (`/journeys/new/scratch?buildWithAI=true`, identical page)
- each template card → its template dialog (below)

## Template dialog (seen live)
A centred modal, about 910px wide, white, over a dark scrim:
- Header: the template's name (20px, Montserrat bold) at the left, ✕ at the right.
- The template's flow drawn edge to edge on a light grid (a picture live): step tiles in their group colours (trigger sky, email green, delay pink, filter indigo, end red) with a white icon and a small label under each, joined by thin grey arrows; branches carry tiny "Yes" / "No" or "20%" labels.
- The description, 13px grey paragraphs, verbatim below.
- Footer: "CREATE" (filled black, painted uppercase) at the right.
- Long descriptions make the dialog nearly the window's height; its body scrolls.

Flows (left → right):
- **Welcome:** New Subscription → Email 1 → 1 day delay → Email 2 → 1 day delay → Email 3 → End (zigzag: trigger and delays on the upper row, emails on the lower row)
- **Abandoned Cart:** Abandoned Cart → Email 1 → 1 day delay → Email 2 → End (same zigzag)
- **Nurture:** Product Purchased → Email 1 → 1 day delay → Email 2 → 1 day delay → Email 3 → End
- **Advocacy:** Segment Event → Email 1 → 1 day delay → Email 2 → 1 day delay → Email 3 → End
- **Email Re-Engagement:** Segment Event → Percent Split → five branches labelled 20% into "5 min delay", "1 day delay", "2 day delay", "3 day delay", "4 day delay" → all join into Email 1 → 3 day delay → Filter 1 → "No": End / "Yes": Email 2 → 3 day delay → Filter 2 → "No": End / "Yes": Email 3 → 3 day delay → Filter 3 → "No": End / "Yes": Email 4 → 3 day delay → Filter 4 → "No": End / "Yes": Add to Do Not Mail → End (a staircase going down to the right)
- **Lapsed Buyer:** Segment Event → Email 1 → 3 day delay → Has bought? → "Yes": Email 5 → End / "No": Email 2 → 3 day delay → Has bought? → "Yes": Email 5 → End / "No": Email 3 → 3 day delay → Has bought? → "Yes": Email 5 → End / "No": Email 4 → 3 day delay → Has bought? → "Yes": Email 5 → End / "No": End

Descriptions (paragraph breaks as live):
- **Welcome:** "This Journey will introduce new subscribers to your brand and will restate the benefits of being a subscriber." / "You can use this opportunity to tell them what to expect and what to do next." (one paragraph, a line break between)
- **Abandoned Cart:** "This Journey only works if you have connected your Marketing Cloud account with your website that sends Abandoned Cart triggers to Maropost. If a customer abandons their cart during a shopping session then this Journey will trigger." ¶ "After a delay of 30 minutes (or more, or less, this can easily be changed) the customer will receive an email. You can include the Abandoned Cart tag within the email to automatically send the customer their most recent items. To learn more about the Abandoned Cart tag " + underlined link "please click here" (help site) ¶ "The second email will sent to the customer a day later. In this email you can include the Abandoned Cart tag once again, with a content as to why they should come back and purchase from your store. The multi-email approach can remind your customers about their purchase at a better time."
- **Nurture:** "This Journey targets users who just bought a particular product or service. This series of emails can provide the customer with information about the product they purchased. It helps built trust and allows them to feel comfortable with your brand." ¶ "The emails can have care instructions or complementary products or services."
- **Advocacy:** "This Journey targets repeat buyers with the goal of getting them to give a positive testimonial about products or services. This is especially good for service based industries, such as coaches. This Journey is built to move the relationship between your company and your loyal subscribers beyond transactional. Many choose to send advocacy emails to people who have just purchased or repeat buyers." ¶ "There are no pre-built segments for this Journey because the segment of your subscribers that you want to reach is highly dependant on your product or service. Some examples could be:" ¶ "Transactional: Bought in the last 30 days" / "Repeat Buyers: Bought at least 2 products in the last 90 days" ¶ "You can ask your customers for multiple advocacy actions such as:" / "Leave a product review" / "Provide a quote for the website" / "Refer someone else with a coupon and get a discount based on the referral"
- **Email Re-Engagement:** "This Journey helps to maintain your deliverability by only keeping subscribers that actually want to be there, on your lists. ISP’s keep track of open and click-through rates. If the click rate goes up then your reputation goes up. If people are repeatedly deleting your emails, it will impact your reputation score." ¶ "You want to remove people from your list that are not interested in your content. With this Journey you can get rid of contacts that don’t want to receive your emails Additionally you will also re-engage subscribers that are interested but have not sought out your content on their own." ¶ "This Journey should allow for re-triggering, as subscribers might lapse multiple times in the future. This Journey includes subscribers that have been inactive with your content for at least 90 days." ¶ "Each Yes/No segments checks to see if the subscribers have taken action with your content. If they continue to be inactive they will continue on the Journey and eventually be unsubscribed. If they take action then they will exit the Journey and continue to be subscribed."
- **Lapsed Buyer:** "This Journey helps to connect with subscribers that have purchased something over 6 months ago but have not purchased in the last 90 days. It encourages lapsed buyers to purchase again. In this Journey, the Yes/No filters check if a subscriber has purchased something. If they do, then the Journey sends them a thank you email, with a coupon code or a similar benefit for their next purchase." ¶ "If a subscriber continues not to purchase anything they will experience the entire Journey, which will be a set of emails explaining why they should purchase something, show them the best available products and develop a relationship with the subscriber. " + underlined link "To create a set of product recommendations to use in an email, please click here." (→ the account's Product Recommendations) ¶ "This Journey should not be re-triggered."

CREATE → the Journey Templates wizard for that template (live: no request, nothing saved). ✕, Esc or the scrim close it.

## Journey Templates wizard (`/journeys/new/template`; September record §2)
Built from the record's "Layout and hierarchy", "Step 2 per template" and "Data, labels, validation copy (verbatim)" sections, which are the spec for it: breadcrumb "My Journeys > Journey Selection > Journey Templates", a two-number stepper with no labels, step 1 "Settings for <Template> Journey" (Journey Name *, End Date, End Time, Enable Journey, Retrigger Journey; CANCEL · NEXT) and step 2 "Setup for <Template> Journey" (the flow on the right, Pre-Requisites, From Name *, From Email Address *, the trigger section per template, Set Up Content with one Select Content * per email, Set Up Do Not Mail List for Email Re-Engagement, Set Up Filter for Lapsed Buyer; BACK · FINISH). Loaded by address without a template picked, it goes back to Journey Selection (as live).

## Journey Settings (`/journeys/new/scratch`; September record §3)
The same form as the wizard's step 1, with breadcrumb "Journeys › Journey Selection › New Journey" (chevrons), title "Journey Settings", no stepper, buttons CANCEL (→ Journey Selection) · CREATE (disabled until valid). `?buildWithAI=true` looks the same. Loaded by address without coming from Journey Selection, it goes back there (as live).

## Edit Journey Settings (`/journeys/:id/edit`; September record §3, last bullet)
The same form, filled with the journey's settings, "Update" for CREATE, Cancel → Journeys.

## Odd things
- "will sent", "helps built", "dependant", "emails Additionally" are live's wording.
- The scratch form's breadcrumb says "Journeys", the wizard's "My Journeys".
- Build with AI opens a form identical to Create from scratch.

## Deviations
- The flow picture → drawn with the replica's step tiles and arrows (the Journey Builder's look), not an image.
- Dialog → `MpDialog` size lg; CREATE is the primary button.
- Help-site link ("please click here") goes nowhere (outside `/current`).
- The wizard, the scratch form and the edit form are from the September record, not seen live today.
- 18 Dec local simulation: scratch Create and template Finish open an account-local graph in `/builder`; Update returns to the list. This is a review destination, not a verified template redirect. The September `/journey-builder` was a different editor. Setup preserves selected sender, content, trigger values, branch labels and graph topology. Reload discards changes. Back retains setup fields; direct entry without a selection goes to the chooser.
- **Build with AI is blocked beyond Journey Settings.** On `2000290` Marketing → Automation → Journeys returned No Product Access (18 Dec). July recorded an interview and separate Generate action; September did not run Create. Neither confirms the current result. The prototype disables AI Create even with a valid name. Do not substitute manual creation, a prompt-first screen or a generated canvas. See [evidence needed for J2](../december-journeys-davinci.md).
- Flow tiles use the builder's soft tag colours and glyphs (Segment Event = people, End = power), small and in one picture that scales to its box; Nurture and Advocacy (not shot today) use Welcome's zigzag. Branch labels sit before each turn.
- Lapsed Buyer's dialog link opens Product Recommendations in the same tab (live: a new tab).
- Wizard stepper: `MpWizardSteps` with empty labels; after Back, ① shows as current, not ✓. Step 2's flow thumbnail sits in the title row's actions.
- Form layout not recorded: one 880-wide column, each checkbox's explanation beside it, buttons at the left. End Date is a date field; End Time a select of the 96 slots.
- Next, manual Create and Update enable once a valid name is typed (live: after blur); the name-taken and past-time snackbars are not drawn. A picked time whose slot has passed stays.
- Step 2's paragraphs (setup, trigger, filter, emails, Do Not Mail): the record gives their place, not their words; the text is the copy the September crawl read from the live app's template data (`src/stores/journeyTemplateSetup.ts`), unchanged, and "There are N Emails that are being sent within this Journey…" is completed from it. Not verbatim.
- Select Product, Store, Segment and Brand turn invalid with no message (the record gives none). Abandoned Cart's ⓘ after its trigger description is left out (its text was not recorded).
- Pickers are autocompletes over the replica's sample rows (live searches the server 10 at a time): lists, segments, email contents (names once each), the 40 products and their categories, the three shops of the sample journeys as stores. Select Source drops "Sk Test" (a source of the captured account); Brands has no options and Select Brand only All Brands (the account has no brands); "Trigger for all products" counts 40.
- From Email's "Click here" goes to Settings › Sending Domains, and Lapsed Buyer Email 4's link to `/product_recommendations/product_feeds` (targets not recorded beyond the record's paths).
- Edit Journey Settings: breadcrumb "Journeys › Edit Journey" (not recorded); the name and Enable Journey come from the journey's row, End Date, End Time and Retrigger start empty (the row has none).
