# Email Content

- **Live path:** `/accounts/2002172/contents` (templates: `/contents/template`, archives: `/archive?filter=contents`)
- **Reached from:** left menu › Marketing › Content › Email Content
- **Captured:** 2026-12-15 · window 1728×831 · screenshots: email-content.jpg, email-content--type-select.jpg, email-content--row-menu.jpg, email-content--new-content.jpg, email-content--view-archives.jpg, email-content--my-templates.jpg
- **Older record:** `docs/rebuild/email-content/AUDIT.md` (not compared in detail)
- **Generation:** old layout (text breadcrumb, uppercase black buttons, Vuetify 2 table); View Archives opens a new-layout page

## Top of page
- Breadcrumb: "My Email Contents" (plain text, 14px)
- Title: "Email Content" (h2, 24px, 600, no count)
- Left of the title: grey folder tab button (folders panel, same as Email Campaigns; not opened)
- Right of the title: outlined button "VIEW ARCHIVES" (painted uppercase) → Archives page
- Actions, right side, in order: status/type select "All" · "MY TEMPLATES" (filled black, painted uppercase) → template page, My Templates tab · "NEW CONTENT" (filled black, painted uppercase) → template page, Library tab

## Notices
none

## Tabs and filters
One select, no label, value "All": options in order "All", "Drag & Drop", "WYSIWYG", "HTML Code Editor", "Pull from URL" (they filter by editor type). No search, no tabs.

## Main content
Table in a white card, no card title. First column: header checkbox (select all) and row checkboxes (a row shows a drag handle and a checkbox on hover).
| # | Header | Painted | Cell type and format | Sortable? | Align |
|---|---|---|---|---|---|
| 1 | checkbox | — | select checkbox | no | left |
| 2 | "Name" | as typed | link (14-16px): `Email Content for <event> - Sales Channel <n>` | not seen | left |
| 3 | "Editor type" | as typed | text ("Drag & Drop") | not seen | left |
| 4 | "Updated At" | as typed | date "MMM DD, YYYY at hh:mm AM" | not seen | left |
| 5 | "Created At" | as typed | date "MMM DD, YYYY at hh:mm AM" | not seen | left |
| 6 | "Actions" | as typed | kebab icon button | no | left |
Rows are about 68px tall.

## Row actions
Name link opens the content (not followed). Kebab menu items in order, each with an icon at left: "Preview Content" (eye) · "Create a Campaign" (send arrow) · "Edit Content" (pencil) · "Archive Content" (archive box) · "Delete Content Permanently" (trash) · "Create a Duplicate Content" (copy). No dividers.

## Footer and pagination
Inside the card: "Rows per page:" select "10", "1-10 of 51", previous and next chevrons. A loading state shows "Loading... Please wait" with a blue progress bar under the header, over a dimmed page with a spinner.

## Empty and loading
Empty text not seen (51 items). Loading as above ("1-0 of 10" while loading).

## What opens on this page
### NEW CONTENT → page "Select Template" (`/contents/template`)
Breadcrumb "My Email Contents" (blue link) > "Templates". A light blue onboarding card: "Onboarding: Create an email" / "You're completing this task as part of **Connect with Your Customers** onboarding process" / "7 of 16 completed", progress bar, "44%", link "View all tasks →". Then title "Select Template", tabs "LIBRARY" (selected, blue) and "MY TEMPLATES" (painted uppercase). Left filter column titled "Categories" with link "Clear All" and four collapsed accordions: "INDUSTRY", "AUTOMATED", "SEASONAL", "USAGE" (painted uppercase). Right: a grid of template cards; the first is "Blank Template" / "Start from scratch" with a filled black button "START DESIGNING" (pencil icon); the rest are tall email thumbnails. Bottom: outlined "BACK". Screenshot: email-content--new-content.jpg.
### MY TEMPLATES → same page, tab "MY TEMPLATES" (`?activeTab=mytemplate`)
Title row: "Select Template", select "All", "NEW TEMPLATE" (black) and "START FROM SCRATCH" (black). Table headers: "Name", "Created By", "Editor Type", "Updated At", "Created At", "Actions". Empty text "No data available". Footer "Rows per page: 10", "–". Outlined "BACK" below. Screenshot: email-content--my-templates.jpg.
### VIEW ARCHIVES → page "Archives" (`/archive?filter=contents`)
New layout: eyebrow "SETTINGS · ARCHIVES", title "Archives", a select at the right showing "Content" (rounded, chevron). Empty state: folder illustration, "You have no archived items.", "Archive outdated content or campaigns to keep your workspace up-to-date." Screenshot: email-content--view-archives.jpg.

## Odd things
- Three different generations of UI across one flow (old list, old template picker, new archives page).
- "New Content" goes to a template picker first; "My Templates" goes to the same picker on another tab.
- The template picker shows the onboarding progress card because the account's onboarding is unfinished.
- The checkbox column header exists but there is no bulk bar seen (nothing selected).

## Deviations
- Not built, states missing from shots.json for that reason: the Select Template page (New Content, My Templates; needs live's email thumbnails) and the Archives page (`/archive`, another screen's route).
- Templates (`/contents/template`, `?activeTab=mytemplate`), Archives and the content page are linked, not built. Row hover drag handle not drawn. Preview/Edit link to a content path; Archive Content removes the sample row (no archive page).
- Folders drawer is minimal, as on Email Campaigns. Loading state not drawn.
