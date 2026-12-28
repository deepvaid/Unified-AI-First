# New campaign (step 1: choose a type)

- **Live path:** `/accounts/2002172/campaigns/new`
- **Reached from:** Email Campaigns › "NEW CAMPAIGN"
- **Captured:** 2026-12-15 · window 1728×831 · screenshots: new-campaign.jpg
- **Older record:** `docs/rebuild/new-campaign/AUDIT.md` (not compared in detail)
- **Generation:** old layout (text link back, uppercase outlined Cancel) inside the new shell

## Top of page
- Top left, link with a left arrow icon: "Back To Campaign Index" (blue, underlined, 14px) → `/campaigns`
- No title bar, no breadcrumb. The left menu stays (Marketing highlighted).

## Notices
none

## Tabs and filters
none

## Main content
Centred block, top to bottom:
- Heading "Create New Campaign" (34px, weight 600)
- Sub-line "Select your campaign type." (16px, grey)
- Two outlined square cards side by side (about 232×210 each, 20px apart), each a large line icon over a label (14px, weight 500; the label is a link with href `#`):
  1. Envelope with a letter icon, "Email Campaign"
  2. Phone with a slash icon, "A/B Email Campaign"
- Outlined button below, centred: "CANCEL" (DOM "Cancel", painted uppercase, weight 700) → back to the campaign list

## Row actions
none

## Footer and pagination
none

## Empty and loading
none

## What opens on this page
The cards lead to the wizards: "Email Campaign" → `/campaigns/new/email` (seen 16 Dec, `email-campaign-wizard.md`), "A/B Email Campaign" → `/campaigns/new_ab_test` (seen 16 Dec, `ab-campaign-wizard.md`).

## Odd things
- Step 1 is a full page, not a dialog; no stepper is shown.
- Whole card is clickable (v-card--link), the label is also a `#` link.
- Page header has no title; heading sits in the middle of the page.

## Deviations
- Heading and sub-line: drawn as MpPageHeader's title and subtitle, centred (CurPage has no subtitle); no title bar, as live.
- Campaign type cards: live's size and its own two drawings over the name (product owner, 28 Dec 2026: "make email campaign screen card bigger with icons like UAT"), on the design system's card, left aligned under the page head. The drawings are `CampaignArt.vue`, in the text colour so they show in dark theme.
- Card label link (`href="#"`) + clickable card → one card that is a link, per type. "Email Campaign" opens the wizard at `/campaigns/new/email` (`email-campaign-wizard.md`, round 6); "A/B Email Campaign" opens `/campaigns/new_ab_test` (`ab-campaign-wizard.md`, round 7).
