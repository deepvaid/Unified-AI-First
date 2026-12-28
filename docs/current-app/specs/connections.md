# Connections

- **Live path:** `/accounts/2002172/connections`
- **Reached from:** avatar menu › ACCOUNT › "Connections" ("Manage connected services"); in the replica only by its address since 28 Dec 2026 (`shell.md` › Deviations)
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: connections--graphql.jpg, connections--infusionsoft.jpg, connections--infusionsoft-open.jpg, connections--rest-docs.jpg, connections--rest-nav.jpg
- **Older record:** none
- **Generation:** old layout (legacy page embedded in the new frame: cyan accents, uppercase tab strip, no page title, flat boxes). A blue API key example is printed in the REST API and GraphQL "Required Headers" cards: it was NOT kept in any screenshot (the shots start below it or crop it out), and is written below as `<key>`.

## Top of page
- No title and no breadcrumb. A white full-width tab strip sits flush with the top of the content panel (no rounded inset): tabs "REST API" · "GRAPHQL API" · "INFUSIONSOFT" (painted uppercase small). Selected tab = cyan filled block with white text and a small down-pointing triangle under it. Opens on REST API.

## Notices
none

## Tabs and filters
The three tabs above.

## Main content
### Tab "REST API" (default)
Stack of white bordered cards with cyan headings (thin light weight, large):
1. "Account ID: 2002172" — lines "JSON API URL: https://api-sandbox.maropost.com/accounts/2002172/lists.json" and "XML API URL: https://api-sandbox.maropost.com/accounts/2002172/lists.xml".
2. "Required Headers JSON/XML" — "Authorization: ApiKey your_api_key", "(Example, Authorization: ApiKey <key>)", "Content-Type: application/json", "Accept: application/json", "OR", "Content-Type: application/xml", "Accept: application/xml".
3. "Datatype Information" — "String: Maximum 255 characters", "Accept: application/json", "OR", "Content-Type: application/xml", "Accept: application/xml".
4. Below (scroll): an API reference: a left column list of grey rows, painted uppercase (sticky as the page scrolls): "REPORTS", "CONTENTS", "CONTENT TEMPLATES", "CONTENT IMAGE", "AB TEST CAMPAIGNS", "CAMPAIGNS", "CONTACTS", "TAGS", "CUSTOM FIELDS", "LISTS", "SECURE LISTS", "DO NOT MAIL LIST", "BRANDS DO NOT MAIL LIST", "SMS DO NOT MESSAGE LIST", "PRODUCT/REVENUE", "JOURNEYS", "RELATIONAL TABLES", "SMS CAMPAIGNS", "TRANSACTIONAL", "TRANSACTIONAL SMTP", "PUSH NOTIFICATIONS" (list continues past this). Right: sections with an uppercase heading ("GROWTH AND ATTRITION REPORTS API", "REPORTS API"), endpoint rows (grey bar, cyan left edge: `GET https://api-sandbox.maropost.com/v2/2002172/analytics/custom_reports/:id(.:format)` with the italic note "(To get report and its data.)" and, at the right, the controller name `custom_reports#show`; the `POST` row with `custom_reports#create`), a sentence, and a grey code block with a syntax coloured JSON sample (fake values).

### Tab "GRAPHQL API"
Cards "Account ID: 2002172" with "GRAPHQL API URL: https://api-sandbox.maropost.com/accounts/2002172/graphql.json", "Required Headers" (same Authorization lines with `<key>`), "Datatype Information" (two "String: Maximum 255 characters" lines, "DateTime Format: YYYY-MM-DDTHH:MM:SS-05:00", "Maximum Float Precision: Upto 2 decimal places") and "Optional Parameters" ("page (by default there are 200 records on each page, use this to fetch records for a specific page)").

### Tab "INFUSIONSOFT"
- Left card: heading "Infusionsoft" (cyan) and the button "Add Settings" (cyan filled, right, DOM sentence case) on one row, then an empty list below.
- Right card "How to use?" (cyan heading): intro "We have added the following features as part of the integration between Infusionsoft and Maropost:" then three numbered lines "I. Contact Import ( to import contacts in bulk ).", "II. Product contact import ( it doesn't matter whether purchase is successful or not, it will import the contact for sure ).", "III. Product revenue ( those contacts which have completed the purchase and also the product revenues )." Then an accordion of eight grey bars with a ▸ at the left: "Contact Import", "Product Contact Import", "Products & Revenue", "Form Contact Import", "Contact Tag Import", "Contact Custom Field", "Add To DNM List", "DNM to Infusionsoft". Opening one shows numbered setup steps and a bold line "Login to your infusionsoft account. Then under main menu, click on Profile section >> then API Settings >> then scroll down and you will see Legacy API Key. This is the API key you need to copy and paste into the required field in Maropost." (only "Contact Import" opened).

## Row actions
none

## Footer and pagination
none

## Empty and loading
The Infusionsoft list is empty (no settings added).

## What opens on this page
- Infusionsoft accordion bars expand inline (connections--infusionsoft-open.jpg).
- "Add Settings" not opened (it creates a connection).
- This page is the API reference; the real API Keys, JSON Web Token and SFTP pages (forbidden) are different pages and were not opened.

## Odd things
- The whole screen is the old style: no title, cyan palette, painted uppercase tabs, full-bleed tab strip not inset like the new pages.
- It is documentation more than a "connections" list; only the Infusionsoft tab holds something to connect.
- Account id appears in the card heading.

## Deviations
- No visible title (live has none): a screen-reader-only h1 "Connections" gives the page its heading.
- API reference: only the Reports sections were captured; the left list highlights the chosen row but the right side always shows Reports. The JSON sample is plain (no syntax colours). Sample email in the payload is fictional.
- Infusionsoft accordion: only "Contact Import" has captured body text; the other seven open with no body. "Add Settings" does nothing. Left list is empty as live.
- Reports API: only the first endpoint row (`reports#opens`) of live's second section was seen; live's rest-docs / rest-nav shots are scroll positions of the same page and are not reshot.
