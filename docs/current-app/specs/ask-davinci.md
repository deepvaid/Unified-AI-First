# Ask DaVinci (full-screen chat)

- **Live path:** `/davinci/chat` (no account id)
- **Reached from:** the DaVinci pill in the top bar › "Ask DaVinci", or "Expand to full screen" in [Co-pilot](davinci-pill.md)
- **Captured:** 2026-12-16 · window 1528×784 · screenshots: ask-davinci.jpg, ask-davinci--row-hover.png, ask-davinci--message-hover.png. The account had one earlier conversation; nothing was typed, sent, renamed or deleted.
- **Verified 2026-12-18:** `2000290`, read only. Expanding the popup retained the exchange at `/davinci/chat`. History, search, copy, new conversation and the composer were present. No prompt or write was tested live.
- **Generation:** new (inside the shell; the left menu highlights "DaVinci AI")

## Top of page
No title bar. The page is one card split in two: a history panel (about 265px) on the left, the conversation on the right, a hairline between.

## History panel (left)
- "Conversation history" (20px semibold), a hairline under it.
- A grey search field, placeholder "Search conversations..." (aria-label "Search conversations").
- Group label "TODAY" (11px uppercase grey), then the conversations, newest first: each a row with its title (14px semibold) and the time ("17:40") under it. The open conversation's row is tinted light blue. On hover a row shows two icon buttons at its right: pencil ("Rename") and trash ("Delete").

## Conversation (right)
- Top right: "NEW CONVERSATION" (outlined, painted uppercase).
- The thread, centred in a column about 725px wide:
  - A day divider: a hairline with "Today" in the middle.
  - The person's message: a light-blue bubble at the right, the text, the time ("17:40") under it at the bubble's right. On hover a copy icon ("Copy message") shows at the bubble's left.
  - DaVinci's reply: at the left, no bubble; a small blue square chat icon, "DaVinci" (bold) and the time, then the text. On hover a copy icon shows at the right.
- Composer at the bottom of the column: a field with a blue focus border, placeholder "Write a message..." (aria-label "Message"); a microphone icon button ("Dictate"); a blue square send button ("Send"). Under it, centred, 11px grey: "Powered by Maropost". (An "Attach files" button exists in the markup but is not shown.)
- Hidden in the markup: a confirm with "Start new" and "Keep this one" (what NEW CONVERSATION asks when a conversation is open; not opened).

## Odd things
- The person's own name shows only to screen readers ("<name>, 17:40:").

## Local simulation (D1)
- Direct entry starts with one fictional email-delivery conversation. The [Co-pilot sidebar](davinci-pill.md) and full screen share the active conversation, drafts, history and title search per account. The shell keeps the last route account on ID-less pages; a fresh direct visit uses `2002172`. Reload resets all changes.
- Send or Enter appends a local reply. New Conversation uses the two captured choices when a thread is open. A new thread joins history on its first message. Selecting a row restores its own draft.
- Rename saves a nonblank title with Enter or the check mark; Escape cancels. Delete removes only that local row and, if active, selects the newest remaining conversation or the empty state. Copy writes just the message text to the clipboard. These outcomes are simulations, not verified live behavior.

## Deviations
- Bubbles and the reply → `MpChatBubble` (end / accent for the person, start / neutral for DaVinci, with its avatar slot).
- History rows → `MpListRow`; the action icons show on hover, keyboard focus or touch. The inline rename field, no-results wording and new-conversation prompt layout are local approximations.
- The time is the replica's sample "now". Dictate is disabled; no microphone or service is used. The hidden Attach files button is omitted.
- The reply keeps `MpChatBubble`'s bubble (live's has none); the person's time sits in the meta row above the bubble (live: inside, under the text); the copy icon sits in the meta row for both, not beside the bubble.
- The history panel uses `--mp-layout-sectionRailWidth` (260px); the thread's column is 720px. On small screens Conversations switches between history and chat. The empty state reuses Co-pilot's four suggestions.
- Live's hover screenshots are not paired in the shots script.
