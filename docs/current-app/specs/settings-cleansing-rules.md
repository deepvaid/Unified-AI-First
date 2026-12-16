# Cleansing Rules

- **Live path:** `/accounts/2002172/cleansing_rules` (new: `/cleansing_rules/new`, `/cleansing_rules/new/mega`)
- **Reached from:** Settings › Contacts › Cleansing Rules
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: settings-cleansing-rules.jpg, --new-non-openers, --new-mega-openers
- **Older record:** none
- **Generation:** list page new layout; New Rule pages mixed (see Odd things)

## Top of page
- Breadcrumb: "SETTINGS · CLEANSING RULES" (painted uppercase)
- Title: "Cleansing Rules"
- Action right: filled blue pill "New Rule" (DOM case) → opens the New Cleansing Rule page.

## Notices
none.

## Tabs and filters
none.

## Main content
Card, title "Cleansing Rules", "0 RECORDS" (painted uppercase). No select-all.
| # | Header | Painted | Cell | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | "Name" | uppercase | text | no | left |
| 2 | "Cleansing Rule Status" | uppercase | status (not seen: no rows) | no | left |
| 3 | "Cleansed Contacts" | uppercase | integer (assumed) | no | left |
| 4 | "Created At" | uppercase | date (assumed) | no | left |
| 5 | "Updated At" | uppercase | date (assumed) | no | left |
| 6 | "Actions" | uppercase | kebab (assumed) | no | right |

## Row actions
Account has no rules, so row click and kebab were not seen.

## Footer and pagination
"Rows per page:" select (10), "0-0 of 0", previous/next chevrons (disabled).

## Empty and loading
Centered text "No cleansing rules found."

## What opens on this page
### New Rule → page `/cleansing_rules/new` (`--new-non-openers`)
Breadcrumb "CLEANSING RULES · NEW CLEANSING RULE". Title "New Cleansing Rule". Tabs (DOM lowercase here): "cleanse non-openers" (selected, blue with underline), "cleanse mega-openers". Muted line "To determine inactive subscribers who do not open your email campaigns". Outlined input "Name*". Divider, heading "Rule". Grey bands separated by "AND" labels:
1. "Subscribed AT LEAST" [input "Enter a Number*"] "Days Ago"
2. "Received AT LEAST" [input "Enter a Number*"] "Campaigns IN Past" [input "Enter a Number*"] "Days"
3. "Did Not Open ANY Campaign IN Past" [input "Enter a Number*"] "Days"
4. "Contact Domain Name is" [input "Enter a Name"], helper: "Enter one or more domain names separated by comma (Example: yahoo.com, gmail.com)", "Leave blank if you want to select all domain names", "You can use astrisk (*) as wildcard to get a range of domain names (Example: yahoo.co.*, gmail.*)" (typo "astrisk" is live).
Footer: "Cancel", "Save".
### cleanse mega-openers tab → page `/cleansing_rules/new/mega` (`--new-mega-openers`)
Navigates to a new URL and reloads. Breadcrumb here is a link "Cleansing Rules" › "New Cleansing Rule" (not the uppercase kind). Tabs now painted uppercase: "CLEANSE NON-OPENERS", "CLEANSE MEGA-OPENERS" (selected, cyan). Line "To determine internet bots that record multiple opens for your email campaigns". Large outlined input "Name*". Heading "Rule". Grey band: "Opened a Campaign more than" [input "Enter a Number*"] "Times"; bullets "Number of opens cannot be less than 50." and "Contacts with more than ‘N’ number of opens for any particular campaign will be added to the DNM List. They will also be unsubscribed from all lists with status updated as ‘Cleansed’." Buttons: outlined "CANCEL", disabled grey "SAVE" (painted uppercase).

## Odd things
- The two New Rule tabs are two different designs of the same form: non-openers has lowercase tabs, pill-free inputs and a narrow-field layout; mega-openers has uppercase tabs, a cyan accent, wider inputs, rectangular uppercase buttons and a linked breadcrumb.
- Tab text is lowercase in the DOM and styled differently per page; "cleanse" is not capitalised.
- Nothing was typed; Save never pressed.

## Deviations
- The two New Rule forms share one skin (live draws them as two designs); each has its own route (`new`, `new/mega`) and its own shots entry, slugs `settings-cleansing-rules--new-non-openers` / `--new-mega-openers`. The tabs keep their lowercase DOM text on both. Mega-openers Cancel is outlined, as live; non-openers Cancel is text.
- Grey condition bands use the surface-container token.
