# DaVinci AI › Conversations

- **Live path:** `/commerce/2002172/davinci` (a conversation: `/commerce/2002172/davinci/conversations/<id>`)
- **Reached from:** left menu › DaVinci AI › Conversations
- **Captured:** 2026-12-16 · window 1728×831 (screenshots scaled to 1568×754) · screenshots: davinci-conversations.jpg, davinci-conversations--detail.jpg
- **Older record:** none
- **Generation:** other: a full-bleed chat layout with no page header and no eyebrow

## Top of page
none. The content area is a two-pane chat: left list column (~300 wide), right chat pane.

## Notices
none

## Tabs and filters
Left column, top to bottom:
- Avatar "D" + "DA VINCI" (h3) + "AI ASSISTANT" (muted, small)
- "NEW CONVERSATION" — full-width filled blue pill with plus icon (DOM text "NEW CONVERSATION")
- Search input "Search conversations..." (magnifier icon)
- Heading "Recent", then a list of past conversations, each: title (first prompt, e.g. "Top 10 products by revenue in last 30 days") and a date "DD/MM/YYYY". Selected item has a light blue fill. The list scrolls.

## Main content
Right pane, empty state: large "D" avatar with a small "AI" mark, "DA VINCI" (h2, painted large) and "AI ASSISTANT" muted; heading "What would you like to explore?" (h2); muted "Ask about products, sales, customers, or try one of these preset queries". Three groups with a pill label: "Commerce" (black pill, cart icon), "Customers" (brown pill, people icon), "Trends" (blue pill, chart icon). Under each, two outlined cards, each a bold title and a muted sub:
- Commerce: "Top 10 products by revenue in last 30 days" / "See your best performing products"; "AOV by channel this quarter" / "Compare average order values across channels"
- Customers: "Top 20 customers by spend this year" / "Identify your most valuable customers"; "Customer churn rate for last 12 months" / "Track customer retention trends"
- Trends: "Compare this month to last month" / "Year-over-year performance comparison"; "Return rate by category for last 90 days" / "Identify categories with high returns"
Footer composer pinned to the pane bottom: wide input placeholder "Ask about your store data... (e.g., 'Show me top products by revenue')", round grey send button at right (disabled while empty), caption "Press Enter to send, Shift+Enter for new line". Nothing typed or sent.

## Row actions
Click on a recent conversation (the click needs to land on its text) loads it in the right pane and changes the URL to `/davinci/conversations/<id>`: the first prompt as a blue right-aligned bubble with time "hh:mm AM" below, then a small left timestamp chip (the reply was empty in the one opened). No kebab.

## Footer and pagination
none

## Empty and loading
Right pane empty state is the "What would you like to explore?" screen.

## What opens on this page
Preset cards and New Conversation were not pressed (they would send a prompt / start a chat).

## Odd things
- No page title or eyebrow; the chat fills the frame.
- "DA VINCI" is spelled with a space here, "DaVinci" in the menu.
- Dates in the list are DD/MM/YYYY.
- An opened conversation showed an empty reply.

## Deviations

- Page heading: live has none; a visually hidden h1 "Conversations" is added (the screen needs one).
- Left column "Da Vinci": h3 → h2, so headings step down from the hidden h1 ("Recent" is the h3).
- The chat sits in a bordered card inside the content frame (the Tickets inbox's shape), not edge to edge.
- Group pills (Commerce / Customers / Trends): tonal chips in secondary / warning / primary, not solid black / brown / blue.
- Preset cards: left-aligned `MpOptionCard` text, not centred.
- Message times sit above each bubble (`MpChatBubble`'s meta row), not inside it; the empty reply is an empty bubble under its time.
- Not captured, so they keep their look and do nothing: New Conversation, the preset cards, sending (Enter or the send button).
- Search filters the Recent list by title (live's search was not tried); no empty message when nothing matches, as none was seen.
- Conversation titles, dates and times are fictional (some titles are the preset queries' own wording).
