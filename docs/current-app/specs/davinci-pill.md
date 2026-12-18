# Top bar › DaVinci pill

- **Live path:** none (an overlay on any page; the full-screen choice goes to DaVinci's own page)
- **Reached from:** top bar, the "DaVinci" pill right of the bell and gear, left of the avatar
- **Captured:** 2026-12-16 · window 1728×887 · screenshots: davinci-pill--menu.jpg, davinci-pill.jpg
- **Verified 2026-12-18:** `2000290`, read only. The popup had an existing exchange. "Expand to full screen" kept it at `/davinci/chat`. No prompt was sent.
- **Older record:** `docs/current-app/gaps.md`
- **Generation:** other: a small menu, then a docked chat popup

## Top of page
The pill: spinning-orb icon + "DaVinci" (DOM "DaVinci", no uppercase). It turns a blue-violet fill while its menu is open.

## What opens on this page
### DaVinci pill → menu (two rows, white card under the pill, right aligned)
1. "Co-pilot" / "Chat with DaVinci in a popup" (robot icon)
2. "Ask DaVinci" / "Chat with DaVinci in full screen" (waveform icon). Not opened in the Dec 16 capture.

### "Co-pilot" → chat popup (docked bottom right, about 335×530 px, page stays usable behind)
- Header, solid blue bar: chat-bubble icon + "DaVinci" (white) and right icon buttons: history ("Conversations"), "Expand to full screen", "Close" (✕).
- Body: bot name "DaVinci" with small avatar; text "How can we help?"; four outlined suggestion buttons, centred text: "A customer says their emails aren't arriving" · "find the Summer buyers list" (these two side by side), "list the people who opened emails in the past 15 days" (full width), "Hey! Flash sale this weekend, 20% off everything in store." (full width).
- Composer bottom: field placeholder "Write a message..." (focused blue border), mic button "Dictate", blue square send button "Send"; caption "Powered by Maropost". Nothing typed or sent.
- The popup covers the store chat bubble at the page's bottom right corner. Closed with ✕.

## Odd things
- Header says only "DaVinci", never "Co-pilot".
- The suggestions are fixed examples, not tied to the page.

## Deviations
- D1 simulates both captures: first popup on `2002172` opens empty; on `2000290` it opens a fictional email-delivery exchange. Subsequent opens share the account's selection and draft with [Ask DaVinci](ask-davinci.md). Reload resets them.
- Suggestions and Send append deterministic local replies. Dictate stays disabled. Conversations reuses full-screen history. These interactions were not run live.
- **Owner direction, 18 Dec:** the replica uses the target Co-pilot sidebar in place of the bottom-right popup. The menu says “Chat with DaVinci in a side drawer”. The orb header includes the existing New Conversation, Conversations, Expand and Close actions. The greeting, four prompt pills and composer use the target styling. Expand still opens Ask DaVinci; the target’s other modes and tools are not included.
- At desktop widths the 400px panel (`layout.copilotWidth`) sits beside the page. The main navigation steps back to icons, and the Journey palette moves above a narrow canvas. Below 960px it becomes a temporary overlay with keyboard focus contained inside. Escape backs out of rename or history first; closing the drawer returns focus to the pill.
