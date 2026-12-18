# New Next Gen Segment (segment builder)

- **Live path:** `/accounts/2002172/segments/next-gen` (page title "Maropost - Next Gen Segments")
- **Reached from:** Segments (`/segments`) › "New Segment" (a link to `/segments/next-gen`)
- **Captured:** 2026-12-16 · window 1728×831 (screenshots 1568×754) · screenshots: segment-builder.jpg, segment-builder--ai-drawer.jpg, segment-builder--ai-prompts.jpg, segment-builder--category.jpg, segment-builder--category-chosen.jpg
- **Older record:** `docs/rebuild/new-segment/AUDIT.md`
- **Generation:** old layout (text breadcrumb, uppercase buttons, label-in-border fields)

## Top of page
- Breadcrumb: "My Segments" (link to `/segments`) > "New Next Gen Segment" (plain text)
- Title: "New Next Gen Segment" (bold, left)
- Left menu: CDP highlighted

## Notices
none on the page. Below the rules, small text: "Total criteria count: 1/100" (bold) · "You can select nested segments with a maximum total of 100 filters. Having a high filter count affects the performance of the segment negatively." · "Note: Segments are calculated using Eastern Time (ET)".

## Tabs and filters
none

## Main content
In order:
1. Row: "Segment Name *" (text field, full width, label inside) · at the right a blue switch (on) labelled "AND (Match all)" (the label changes with the switch; the off label was not seen)
2. Switch (off, grey) "Include all active contacts" with an info icon; tooltip begins "By default, segments only …" and mentions subscribed to any list and "This still excludes contacts …" (cut off at the window edge)
3. Rule card (white, shadow) headed "Rule 1" (bold) with a drag grip at its left. Inside, an inner white card per criteria: drag grip, a select "Select the category *" (outlined, painted value uppercase once chosen: DOM value "Contact Attributes" shown as "CONTACT ATTRIBUTES"), and at the far right a square trash icon button (white, shadow). Below the criteria: "+ Add Criteria" (painted uppercase, plus icon, text button) and a green chip-button "Build with AI" (painted uppercase, green fill, small node icon).
4. "+ Add Rule" (painted uppercase, plus icon, text button) under the rule card
5. Count and notes (above)
6. Footer buttons, left: "Cancel" (outlined, painted uppercase) · "Save" (painted uppercase, disabled grey)
Nothing typed. After a category is chosen the criteria row stays as one select (no further fields shown until a field is picked; not explored).

## Row actions
Drag grips on the rule and on each criteria row (reorder). Trash button deletes the criteria row (not pressed).

## Footer and pagination
none

## Empty and loading
none

## What opens on this page
### "Build with AI" → right drawer "Build Segments with AI" (screenshots -ai-drawer, -ai-prompts). It was already open when the page first rendered after clicking New Segment, and closed with its ✕.
- Drawer about 800px wide, white, over a grey scrim; title "Build Segments with AI" with ✕ at the right.
- Intro: "This feature uses natural language processing to build segments using human readable sentence structure. This currently supports a limited set of records - " + link "Learn More".
- Accordion card 1 (open): "Describe Segment Rule or Select Prompt*" · right-aligned outlined button "Segment Prompts" (painted uppercase, refresh icon) · text field "Segment Rule*" with a search icon at the right, counter "0/1000" · buttons "Preview Rule" and "Generate" (both painted uppercase, outlined/disabled grey).
- Accordion card 2 (closed): "Preview Segment Rule" with chevron.
- "Segment Prompts" opens a list under the field, five rows: "New subscribers within the last 30 days" · "Subscribers who have not clicked or opened an email in the last 30 days" · "Subscribers who have not purchased in the last 30 days" · "Contacts whose domain is gmail.com" · "Subscribers who have purchased at least 3 times in the last 90 days".
### Select the category → menu (screenshot -category)
Options in order: "Contact Attributes", "Purchase Activity", "Membership", "Relational Data", "Site Visits", "Campaign Activity".

## Odd things
- The AI drawer shows on first load of the page, over the form, before anyone asks for it.
- Mixed paint: select value uppercased, labels sentence case, buttons uppercase.
- Two drag-and-drop levels (rules and criteria) each with its own grip.

## Deviations
- First render: the replica's plain screenshot shows the AI drawer open, as the page first renders; live's plain screenshot was taken after closing it (`--ai-drawer` is the same view).
- AI drawer: about 800px → `MpDrawerWrapper` lg (640). Its two accordion cards → Vuetify `v-expansion-panels` (no design-system accordion; gaps.md).
- On 18 Dec `2000290` showed the five prompts above followed by “Contacts who have received atleast 5 emails on the month of May”, “Subscribers who have made more than $1000 in purchases over the last 120 days”, “Subscribers whose Lifetime value is more than $1000”, “Subscribers who have clicked more than once in the last 30 days”. The replica offers all nine in this order. Selecting one fills the field and updates the counter; closing resets it.
- Preview Rule and Generate start disabled on the live page. The replica leaves them disabled even after selection (the earlier preview never returned; Generate was not run). "Preview Segment Rule" does not open (never opened live). Learn More does nothing (its address was not captured).
- Drag grips on the rule and each criteria row: drawn, do not drag (no design-system drag and drop).
- Rule and criteria cards: bordered cards (live: white with a shadow). Trash: an outlined icon button. "Build with AI": a tonal green button (live: green filled chip). The chosen category shows in its DOM case, not painted uppercase.
- Match switch: its label stays "AND (Match all)" when off, and the Include tooltip is the August record's full sentence (docs/rebuild/new-segment/AUDIT.md; cut off in this capture).
- Save: enabled by a name and a category in every criteria row (live waits for complete criteria; nothing after the category showed on 16 Dec), and returns to Segments. Deleting a rule's last criteria removes the rule, as the August record says.
- AND / OR connectors between criteria and between rules (August record) were not seen on 16 Dec and are left out.
