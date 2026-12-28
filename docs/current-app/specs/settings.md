# Settings

- **Live path:** `/accounts/2002172/settings`
- **Reached from:** the gear icon in the top bar; in the replica, All Settings in the user menu since 28 Dec 2026 (also user menu › Account & Billing is a different page)
- **Captured:** 2026-12-15 · window 1728×887 · screenshots: settings.jpg, settings--2.jpg
- **Older record:** none
- **Generation:** new layout (rounded outlined cards, pill-style search and tabs, Inter-like type).

## Top of page
- Title: "Settings" (bold, large, left).
- Next to the title: search field (outlined pill, about 285 wide, search icon, placeholder "Search by keyword"). Filters the cards by title and keywords (each tile carries keywords such as api, keys, token). Not typed into.
- No action buttons.

## Notices
none.

## Tabs and filters
Eight tabs in a row under the title, each with a hairline below the row. DOM-case labels, not uppercase; the selected tab is blue text with a blue rounded outline/underline: "Connections" (selected on load), "DNS Setup", "Contacts", "Campaigns", "Store Setup", "Others", "Service", "Integrations".
A tab click **scrolls** to its section; it does not filter. All eight sections stay on one long page (checked: clicking "Others" scrolled down, all sections remain in the DOM). The tab row scrolls away with the page (not sticky).

## Main content
Sections, one per tab, in the tab order. Each section: a small grey icon, bold heading (the tab's name), a hairline running to the right edge, then a 3-column grid of cards (1 column on narrow widths; 2 at medium). A card is a white rounded rectangle with a thin border, about 58 high, with a coloured icon at the left and a label. No description line. Cards are clickable blocks (div, no `<a href>`); the target comes from the page's data as `<scope>:<path>` and the app navigates by router.

Link targets: scope `accounts` → `/accounts/2002172<path>`, scope `commerce` → `/commerce/2002172<path>`, scope `service` → `/service/2002172<path>` (scope is read from the page data; the final URL was not opened). **Never opened:** API Keys, JSON Web Token, SFTP Access, SFTP Import and Export.

### Connections (heading icon: link)
| Card | Icon (colour) | Target |
|---|---|---|
| API Keys | key (indigo) | accounts `/settings/api-keys` (not opened) |
| JSON Web Token | code brackets (teal) | accounts `/settings/token` (not opened) |
| SFTP Access | folder with person (brown/orange) | accounts `/settings/sftp_access` (not opened; needs the ftp role) |
| SFTP Import and Export | file with sync (orange) | commerce `/settings/sftp` (not opened) |
| HTTP Post URL | globe box (blue) | accounts `/settings/http-post-url` |
| Conversion Attribution | shield check (green) | accounts `/settings/conversion-attribute` |

### DNS Setup (icon: server/dns)
| Sending Domains | paper plane (green) | accounts `/settings/sending-domains` (dns_setup role) |
| Link Tracking Domains | chain link (indigo) | accounts `/settings/link-tracking-domains` (dns_setup role) |
| SMS Link Tracking Domains | message with dots (blue) | accounts `/settings/sms-link-tracking-domains` (mobile and dns_setup roles) |
| Brand Management | watermark tile (orange) | accounts `/brands` (contacts role) |

### Contacts (icon: people)
| Global Suppression Lists | no-entry circle (red) | accounts `/settings/global-suppression-lists` |
| Bulk Delete Contacts | trash with lines (grey) | accounts `/settings/bulk-delete-contacts` |
| Cleansing Rules | funnel (green) | accounts `/cleansing_rules` |

### Campaigns (icon: megaphone)
| Test Campaign Subject Line | flask (pink) | accounts `/settings/campaign-subject-line` |
| SMS Campaign Compliance | shield with search (blue) | accounts `/settings/sms-compliance-settings` |
| SMS Keywords | chat bubble dots (orange/brown) | accounts `/mobile_keywords` |
| Permitted SMS Sending Hours | clock (grey/blue) | accounts `/settings/sms-permitted-hours-settings` |
| Opt-out Rate limits | speedometer (grey) | accounts `/settings/opt-out-rate-limits` |
| Sending Numbers | phone with message (blue) | accounts `/settings/sending-numbers` |
| Web Analytics Query Parameters | link (grey) | accounts `/settings/web-analytics-query-parameters` |
(Seven cards; the grid wraps 3 + 3 + 1.)

### Store Setup (icon: store)
| Region | globe (brown) | commerce `/settings/region` |
| Account Config | person with gear (indigo) | commerce `/settings/account-configuration` |
| Manage Reasons | help circle (teal) | commerce `/settings/reasons` |
| Locations | warehouse (blue) | commerce `/settings/locations` |
| Product Categories | shapes (blue) | commerce `/settings/categories` |
| Taxes | receipt (grey) | commerce `/settings/taxes` |
| Packages | package box (brown) | commerce `/settings/packages` |
| Fulfillment Agent | agent face (green) | commerce `/settings/fulfillment-agent` |
| Shipping Settings | delivery truck (teal) | commerce `/settings/shipping-options/shipstation` |

### Others (icon: three dots)
| 301 Redirects | swap arrows (blue) | commerce `/settings/301-redirects` |
| Custom Domains | globe (indigo) | commerce `/settings/custom-domains` |
| Custom Fields | list with pencil (grey) | commerce `/settings/custom-fields` |
| Archives | archive box with down arrow (teal) | accounts `/archive` |

### Service (icon: org tree)
| Reply Templates | reply arrow (pink) | service `/settings/reply-templates` |
| Ticket Types | ticket (orange) | service `/settings/ticket-types` |
| Ticket Tags | label (purple) | service `/tags` |
| Inboxes | envelope (blue) | service `/settings/inboxes` |
| Agent Settings | agent face (indigo) | service `/settings/agents` |

### Integrations (icon: puzzle)
| QuickBooks Online | QuickBooks "qb" green logo | accounts `/settings/quickbooks-integration` |

## Row actions
Click on a card goes to its target. Hover turns the card fill light grey (Product Categories shown in that state in settings--2.jpg).

## Footer and pagination
none. The page ends after Integrations with bottom padding.

## Empty and loading
A full load shows the shell first, then the sections. The Contacts-onward sections are role-filtered (`userRoles` in page data), so another account may show fewer cards.

## What opens on this page
Nothing opens in place (no dialogs). Tab click scrolls. Cards navigate.

## Odd things
- Tabs scroll to sections instead of filtering, so the page is one long scroll with all eight headings.
- Cards have no descriptions and no href; the whole row is a div.
- Campaigns has seven cards (a lone card on the last row); Store Setup has nine.
- Targets on `/accounts/…/settings/...` vs a few outside (`/brands`, `/cleansing_rules`, `/mobile_keywords`, `/archive`, `/tags`) show the pages are not all under settings.
- Tab labels: "Store Setup" and "Others" are the sixth/seventh section names even though Store Setup holds commerce settings.

## Deviations
- Card icons: live's per-card colours (indigo, teal, orange…) → the one primary tonal avatar `MpOptionCard` draws; icons are the nearest Lucide names.
- QuickBooks Online: live's QuickBooks logo → Lucide `book-open` (no brand marks in the icon set).
- Section headings: the hairline running from the heading to the right edge is left out (`MpSectionHeader` has none).
- **The target look** (product owner's ask, 17 Dec 2026): the eight sections are a rail beside every settings page (`shell/SettingsShell.vue`, `nav/settingsRail.ts`), as the target's Settings has them. Live's "Search by keyword" is the rail's search, and live's tabs (Connections … Integrations) are its groups; this page keeps the cards. A section's own page drops its "Settings" eyebrow and back link; a page below one keeps the section as both.
- Search: live also matches each tile's hidden keywords (api, keys, token…), which were not captured; the replica matches the names only.
- Cards are links (`MpOptionCard :to`, an `<a>`), where live's are clickable divs.
