# Maropost in Marobase — December leadership review and engineering handoff

Prepared 18 December 2026 · Review target 31 December 2026 · Local prototype, not a release

**Status: ready for a local walkthrough.** The documented paths have been rehearsed from reset.
Account-specific Journey parity and post-Create AI behavior still require owner evidence.

## Leadership brief

Show a marketer building and reopening a journey, asking DaVinci for help without losing the
conversation, and exploring a commerce question. Show where AI already appears in CDP and store
design. Review the look and usability of today's product, not a proposal for new capabilities.
The prototype uses fictional data. Nothing runs against UAT.

**Owner decisions:** Work in `/current`. Cover Journey Builder, DaVinci and verified AI entry
points across the app, not a wholesale rebuild. Make existing workflows clickable end to end
with local simulations. UAT determines features, wording and sequence; the future prototype
determines visual treatment. For Chatbots the owner specifically requested the target
prototype’s entire flow, including creation. Do not present that flow as verified in UAT.

**Main risk:** On 18 Dec, Marketing → Automation → Journeys for `2000290` linked to
`/accounts/2000290/journeys` but landed on No Product Access (`/preview/Marketing`). The
subsequent accessible tab showed Email Campaigns. Do not claim that account has a particular
builder or that AI generates working steps. Present the dated manual journey as a reference;
explain the account difference verbally, not in a new product banner.

## Presenter card

Start the **local** prototype with `npm run dev -- --port 5180 --strictPort`. Use a clean
browser tab at [Journeys](http://localhost:5180/current/accounts/2000290/journeys) on a
desktop. Reload this starting address between runs, **not** between saving and reopening.
An ID-less URL opened in a new tab starts on `2002172`; enter chat through the dashboard
or Journeys to keep `2000290`. The app is not connected to a live account.

1. **0:00–1:00 — context.** “These are current workflows in Marobase, using fictional data.
   Journeys is the Dec 16 reference because the review account returned No Product Access.”
2. **1:00–4:00 — recovery.** Open the `storefront` cart journey. Double-click **Email 1**
   (keyboard: Enter), change Subject to “Your basket is waiting”, Save, then **Save as Draft**.
   Exit → Ok → status **Draft** → reopen the same row. Show the subject and three steps.
   Close → Exit → Ok → New Journey → Build with AI. Stop at Journey Settings, then Cancel.
   Backup: `Test1` is empty; a template preview can be closed without creating anything.
3. **4:00–6:00 — two assistants.** DaVinci pill → Co-pilot. Ask “What does a hard bounce
   mean?” Leave a draft in the composer, then Expand. Show the same text and history.
   Choose **Conversations** in the sidebar, then “Top 10 products by revenue in last 30
   days”. Choose the **Dashboard directly above Conversations**, not the main Dashboard,
   to show saved examples and the missing-chart state. No claim that this query saved a chart.
4. **6:00–7:00 — adjacent entries.** Open [Next Gen Segment](http://localhost:5180/current/accounts/2000290/segments/next-gen)
   → Segment Prompts → “New subscribers within the last 30 days”. Close the drawer.
   DaVinci AI → Chatbots → **Create New Chatbot**. Enter “Harbour Goods”, leave Store URL
   blank and choose **Create & customize**. Point out the Appearance preview. Use **Back to
   Chatbots** to show the new Inactive row. On the
   [local theme](http://localhost:5180/current/commerce/2000290/stores/3/themes/vitaheal/builder)
   select Image banner and point to Edit with Da Vinci. Do not press Generate or Publish.
5. **7:00–8:00 — record three decisions.** Does the visual treatment suit the existing
   workflow? Which steps need a side-by-side check with an authorized owner? Is this ready
   for another prototype review or should engineering wait for evidence? Record each answer,
   owner and due date. No production sign-off is implied.

## Evidence and decisions (18–21 Dec)

Live = read-only Chrome accessibility inspection on 18 Dec. It verifies routes, text and controls,
not pixels, keyboard order, responsive behavior or the outcome of writes. No UAT record changed;
no prompt sent. Prior capture = a dated spec from a different session or account. Simulated =
behavior implemented locally. Tested locally does not upgrade a simulation to live evidence.

- **J1 — Journey Builder, high impact, large.** [Journeys](specs/journeys.md),
  [selection](specs/journey-selection.md) and [builder](specs/journey-builder.md) document
  `2002172` on Dec 15–16: `/builder`, free-position tiles, arrows and double-click dialogs.
  The [September flows](../rebuild/new-journey/FLOWS.md) distinguish scratch `/builder` from
  template `/journey-builder`; the final writes were not run. Do not merge the two builders
  or substitute the future vertical tree. Fourteen step settings have no capture.
- **J2 — AI Journey, high impact, medium after verification.** The [July 5 entry](../uat-parity/parity-tracker.md)
  records creation before a multi-turn interview, a table in chat and a separate “Generate
  Journey” button, but not a successful canvas result. The [September audit §3](../rebuild/new-journey/AUDIT.md)
  describes a post-Create drawer and explicitly says “Not executed.” A `?buildWithAI=true`
  flag is not evidence for a prompt-first wizard or automatic insertion.
- **D1 — Global assistant, high impact, medium.** Verified on `2000290`: DaVinci → Co-pilot
  or Ask DaVinci. Expanding the popup kept the existing exchange at `/davinci/chat`. History,
  search, copy, new conversation and composer were present. See [popup](specs/davinci-pill.md)
  and [chat](specs/ask-davinci.md) for earlier states. The original popup action dismissed the
  menu and the full-screen chat had a single sample thread.
- **D2 — Commerce AI, high impact, medium.** `/commerce/2000290/davinci` has its own Recent,
  search, New Conversation, six presets in Commerce, Customers and Trends, and Enter/Shift+Enter
  composer. `/commerce/2000290/davinci/dashboard` showed Saved Analytics, New Analysis, line,
  bar, doughnut, pie and “No chart data available”. The replica started with inert presets and
  one bar card. New Analysis destination and save-to-dashboard behavior were not tested.
- **A1 — CDP, medium impact, small.** `/accounts/2000290/segments/next-gen` automatically
  opened “Build Segments with AI”. Verified nine prompts (previous capture: five), 0/1000
  field, disabled initial Preview Rule and Generate, and Preview Segment Rule. Generation was
  not run. Preserve live prompt order and spelling in [the fixtures](../../src/current/pages/accounts/segments/next-gen/data.ts).
- **A2 — Chatbots and themes, medium impact, medium.** Expanding DaVinci AI exposed Ask
  DaVinci and Chatbots, alongside Dashboard and Conversations. `/davinci/chatbots` had Filter
  = All, Create New Chatbot and Store / Store URL / Status / Created On / Last Modified /
  Actions. This supersedes the absence note for this account only. Both addresses now use
  the [target chatbot flow](specs/chatbots.md) by owner request. Only the list entry,
  not the creation sequence, was inspected in UAT.
  [Theme builder](specs/theme-builder.md) records Edit with Da Vinci on `2000290`; Generate
  with AI in Add Section was not independently confirmed. Neither outcome is verified.

**Evidence gate:** Follow [capture rules](capture.md) in a user-authorized view: no typing,
wizard progression, creation, tests, generation, sending, publishing or entitlement changes.
Never include private screenshots, credentials or customer data. To resolve J1/J2, obtain a
redacted owner walkthrough or an already-open journey. Record routes by journey type, palette,
placement, settings, save/exit, AI entry, interview, preview, Generate result and cancel. For
write-dependent actions use owner-supplied evidence. Freeze the script by Dec 21; without
this evidence stop AI Journey at settings. Continue with independent work.

### AI entry-point inventory, 18 Dec

- **Present, live `2000290`:** Co-pilot → Ask DaVinci, DaVinci AI → Ask DaVinci / Chatbots,
  Commerce Dashboard and Conversations, CDP Build Segments with AI. The top-bar Search control
  is present; an assistant outcome there was **not inspected**. Do not treat “Find or Ask” as proof.
- **Restricted:** Marketing → Automation → Journeys on `2000290`. Build with AI is in the
  earlier [chooser](specs/journey-selection.md); no approved post-Create screen.
- **Present, prior capture:** [Theme builder](specs/theme-builder.md) section → Edit with
  Da Vinci. Add Section → Generate with AI exists in the shared prototype dialog only;
  its presence on UAT and both outcomes are **not verified**.
- **Campaign creation:** no explicit AI control recorded in [New Campaign](specs/new-campaign.md),
  [Email](specs/email-campaign-wizard.md) or [A/B](specs/ab-campaign-wizard.md).
- **Content:** none recorded in the [email editor](specs/email-content-editor.md) or
  [dynamic content editor](specs/dynamic-content-edit.md).
- **Products:** none recorded in the [list](specs/products.md), [new product](specs/product-new.md)
  or [editor](specs/product-editor.md). Catalog Co-Pilot in the future prototype is not evidence.
- **Data Journeys:** none recorded in [the list](specs/data-journeys.md). This is a separate
  feature from marketing automation. For these last four areas the dated specs and local
  replica were checked; additional live screens on `2000290` were **not inspected**. An
  omission in a prior capture is not evidence of absence across all accounts.

## Build contract and acceptance

Follow [recipe](recipe.md), [project guidance](../../CLAUDE.md) and [tokens](../../src/design-tokens/tokens.json).
The [future builder](../../src/views/Marketing/JourneyBuilder.vue) and [assistant](../../src/views/DaVinci/DaVinciExperience.vue)
are visual references only. Keep UAT regions, words, menu and interaction types. Compose
`CurPage`, `CurTable`, `MpOptionCard`, `MpFormGrid`, `MpDialog`, `MpDrawerWrapper`,
`MpChatBubble`, `MpListRow`, Lucide and token-backed surfaces. Keep active controls reachable.
Use `cur()` and [file-based routes](../../src/current/routes.ts); preserve [checks](../../scripts/check-current-app.mjs).
No future copilot import, new AI service, production store, persistent demo state, telemetry,
microphone, API calls, external writes, deployment or unrelated checkout work. Reload resets
new simulations. No stories under `src/current/`; shared components require their normal story.

### 21–24 Dec — Journeys

1. In [Journeys](../../src/current/pages/accounts/journeys/) keep the status switch, folders,
   filters, row actions, scratch, six templates, prerequisites, validation, Back and Cancel.
   Keep the selection guard, same settings for AI and scratch, and record the name-link
   discrepancy. Use visit-local per-account records and editor working copies, not disconnected
   list rows. Wire Create, Update and Finish. Reuse template flows and canvas helpers. Preserve
   branch labels and selected settings; unknown IDs must not edit another journey.
2. Keep the palette, move, connect, duplicate, detach, remove, search affordance, double-click
   settings and footer. Step Save changes a working copy; canvas Save or Save as Draft commits
   it locally. Never send or activate anything. Open Abandoned Cart → Send Email → End, edit,
   save a populated draft, exit, find it by Draft and reopen the same graph. Check Clear,
   cancellation, an empty draft, six previews, linear and branching setup.
3. Build with AI → Journey Settings only until confirmed. After verification simulate a fixed
   fictional welcome-series exchange in the observed sequence. No automatic insertion, save,
   activation or review action without evidence. Scratch stays free of AI.

### 22–29 Dec — DaVinci and adjacent AI

1. [Shell](../../src/current/shell/) and [chat](../../src/current/pages/davinci/chat/): right
   sidebar, empty state, fictional email-delivery thread, local replies, history actions, search
   and copy. Preserve draft, thread and account through expand and ID-less routes. Do not
   change the global default or mix accounts.
2. [Commerce](../../src/current/pages/commerce/davinci/): keep history independent, wire the
   six examples to sample exchanges and existing detail routes. Use [widgets](../../src/components/dashboards/widgets/)
   for four chart types plus the unavailable state. No invented saving, pinning or navigation.
3. [Segments](../../src/current/pages/accounts/segments/next-gen/): nine prompts, open/close,
   counter and disabled states. Do not invent preview output or an Apply step. Keep the
   target’s Chatbots list, drawer and builder with account-aware `/current` links. Verify theme entry
   points before replacing the placeholder. Check other candidates one module at a time.

## 29–31 Dec — validation and eight-minute walkthrough

- **Dec 29:** Check working vs saved state, account isolation, branch labels, validation, cancel,
  repeat opening, empty/populated states and sidebar-to-chat continuity in a real local browser.
  Run `npm run current:check`, `npm run transitional:check`, `npx vue-tsc --noEmit -p tsconfig.app.json`,
  `npm run contrast:check`, relevant regressions and integrated build.
- **Dec 30:** Update `shots.json`. Run `npm run current:shots -- --base=<local-dev-url> --only=journeys,journey-selection,journey-builder,journey-builder-steps,ask-davinci,davinci-conversations,davinci-dashboard,segment-builder,chatbots,theme-builder`.
  Shots default to `2002172`; test `2000290` and ID-less transitions separately. Check light/dark,
  1440/768/375 widths, keyboard, focus return, alternatives to dragging, scrolling, charts and console.
  Share only fictional prototype images, never the raw before/after sheet.
- **Dec 31:** Follow the presenter card above. Rehearse twice from reset.

To reproduce browser checks in a separate local Chrome profile, run
`node scripts/current-review.mjs http://localhost:5180`. Add `--screens` for the light/dark
captures and the **prototype-only** `output/current-app/december-review/Maropost-in-Marobase.pdf`.
The handout uses screenshots taken in that run, not the before/after folders. The files are
local, ignored by Git and reproducible from the script. Share the PDF, not the comparison sheet.

## Progress log

18 Dec | J1 | prior capture, simulated, tested locally | `2002172` Dec 16 reference,
`/current/accounts/2000290/journeys` | [builder spec](specs/journey-builder.md) |
[visit and editor](../../src/current/pages/accounts/journeys/) |
[Chrome test](../../scripts/current-review.mjs) passed manual edit, save, filter, reopen,
discard, empty draft, scratch, duplicate, six previews, Abandoned Cart and Email Re-Engagement
setup | live `2000290` entry and template destination remain unverified; Finish uses the
existing `/builder` in the simulation | compare an authorized existing journey when available.

18 Dec | J2 | prior capture, blocked after settings | `2000290` No Product Access |
July and September sources above | [settings](../../src/current/pages/accounts/journeys/new/scratch/page.vue) |
Chrome confirmed AI reaches settings with Create disabled even for a valid name, Cancel returns
to selection and manual Create works separately | no post-Create UI or generation simulated |
owner to supply redacted creation, interview, Generate outcome and cancellation screens.

18 Dec | D1 | verified live entry, simulated and tested locally | `2000290` dashboard →
`/davinci/chat` | popup and chat specs above | [shell](../../src/current/shell/),
[shared chat](../../src/current/pages/davinci/chat/) | Chrome passed expansion with a draft,
copy (stubbed clipboard), history search, new conversation, focus return, switch to `2002172`
and back | no microphone or live service | use the delivery example.

18 Dec | D2 | verified live controls, simulated and tested locally | `/commerce/2000290/davinci`
and `/dashboard` under it | [conversation](specs/davinci-conversations.md) and
[dashboard](specs/davinci-dashboard.md) specs | [commerce](../../src/current/pages/commerce/davinci/) |
Chrome passed six presets, Recent, follow-up, Shift+Enter, four chart types and no-data state,
then reopened the independent global draft | New Analysis and saving from chat not demonstrated |
open Saved Analytics from its sidebar link.

18 Dec | A1 | verified live entry, tested locally | `2000290` Next Gen Segments |
[segment-builder](specs/segment-builder.md) | [drawer and prompts](../../src/current/pages/accounts/segments/next-gen/) |
Chrome confirmed automatic opening, nine options, selection, 1,000-character limit and
close/reopen reset | preview and generation blocked | request owner examples of both outputs.

18 Dec | A2 | verified live Chatbots list, prior theme capture, tested locally | `2000290`
DaVinci AI → `/davinci/chatbots` and store theme section | [Chatbots](specs/chatbots.md),
[theme](specs/theme-builder.md) | [menu](../../src/current/nav/currentMenu.ts),
[list](../../src/current/pages/davinci/chatbots/), [links](../../src/current/kit/chatbotLinks.ts) |
Chrome verified the six headers, All, a store's conversation route and return address, and both
local theme controls | initial list-only walkthrough, superseded for Chatbots below |
theme AI results remain unverified. Other candidates are inventoried above.

18 Dec | Review | tested locally, not signed off in UAT | both account contexts |
[browser checks and PDF generator](../../scripts/current-review.mjs) | repeated clean Chrome
walkthroughs passed. The screenshot suite covered 17 screens plus interaction states. Checked
1440, 768 and 375 widths in both themes, keyboard editing and focus return. Fixed a reduced-motion
menu positioning issue, narrow Drag label, obscured Save/Exit actions and truncated prompt rows.
The initial 12-page handout contains only local prototype images. `current:check`, `transitional:check`,
`canvas:check`, application type checking, all 344 enforced contrast pairs, the marketing,
DaVinci, segment and chatbot test suites and `npm run build` passed. Vite still reports a
large-chunk warning. No UAT writes or deployment. Next: check for new owner evidence before
the Dec 21 script freeze, then repeat validation on the review machine before Dec 31.

18 Dec | D1 | owner-requested visual change, tested locally | both account contexts |
[Co-pilot](specs/davinci-pill.md) | [shell](../../src/current/shell/),
[chat](../../src/current/pages/davinci/chat/) and [Journey Builder](specs/journey-builder.md) |
The target's right sidebar replaces the UAT corner popup. Desktop makes room for the chat;
below 960px it overlays the page. Checked prompt selection, draft continuity, Escape and
canvas access in Chrome. This changes presentation only. Use the same presenter script.

18 Dec | A2 | owner-requested target flow, tested locally | `2000290` DaVinci AI →
`/current/davinci/chatbots` and both account-specific lists | [Chatbots](specs/chatbots.md) |
[shared list](../../src/views/Service/ChatbotList.vue) and [replica links](../../src/current/kit/chatbotLinks.ts) |
Chrome confirmed Cancel, validation, creation, Appearance preview, simulated publish, reopening
at Knowledge base, conversations, archive and restore. The [walkthrough](../../scripts/current-review.mjs)
adds the creation drawer and builder to the handout (14 pages). This is target prototype
behavior, not evidence of UAT creation. Use a fictional store and stop before publishing.

**Resume in any coding service:** Read this document, the recipe and the relevant spec. Confirm
the working tree and preserve unrelated work. Take the first approved unblocked slice, then
append `date | ID | status | account and route | evidence | files | checks | gap | next action`.
Mark unknowns blocked, never complete. The scope does not authorize UAT writes, deployment or
changes to the future prototype.
