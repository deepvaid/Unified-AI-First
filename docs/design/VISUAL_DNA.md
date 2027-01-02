# Visual DNA: the widget builder, "Headline desk"

Read this before changing how the widget builder looks. It adds no colour, no typeface and no new
corner to Marobase: the character comes from how the page is put together, in the system's own parts.

## 1. Thesis

> **The chart desk of a newspaper, run on Marobase: you finish the sentence, it draws the proof.**

- **Should feel:** sure of itself, specific, quick to read.
- **Refuses to look like:** a form beside a preview, a wall of outlined fields, a poster.
- **Useful first.** Nothing decorates. Each large thing on the page either is a control or says what was
  found. Nothing moves by itself.

## 2. The six moves

1. **The sentence is the control.** "Show *net revenue* from *orders* *by sales channel* for the
   *last 30 days* sorted *largest first*." It replaces the side panel. It has no commas: one would stand
   after a choice's chevron, away from its word. A choice opens its own list; the data is
   searched by name or by what it holds, since there will be very many.
2. **Two tones.** The words in between are muted; the choices are ink with an accent underline and a
   chevron. Read only the ink and you have the widget. This is `.mp-headline-duo` used inside a line.
3. **The chart is chosen by looking.** Each kind is a small drawing of the widget's own figures.
4. **The finding has a headline.** Beside the card, one sentence says what the figures show ("Online
   Store makes up about half of net revenue"), above the figures themselves. It names what it is about, so
   it can be read on its own. It is worked out from them, and is left
   out when there is nothing true and useful to say.
5. **The card does not change.** It is `DashboardWidgetCard`, exactly as the dashboard will draw it.
6. **A list shows what you would get.** A row is one line: the name, and at its end what the choice gives, from the
   account's own records: a figure with its shape over the period, how much data there is, what a field holds
   ("Online Store +7"), which row would come first. What a choice means is said once, under the list, for the row
   you are on. So a list is read down its two edges, and no row is taller than the next.

## 3. Colour (Marobase tokens only)

| Share | Role | Token | Light |
|---|---|---|---|
| 60 | The page behind the work | `--mp-canvas-bed` with its dots | `#F9F9F9` |
| 30 | The sentence's band, cards, tiles | `--surface-primary` | `#FFFFFF` |
| | Hairlines | `--border-subtle` | `#E2E8F0` |
| | Choices, figures, headings | `--text-primary` | `#1A1814` |
| | The words in between, captions | `--text-muted` | `#5A6573` |
| 10 | Underlines, the chosen tile, the one filled button | `--accent-default` | `#0071A8` |

One accent. Chart colours belong to the chart. Dark theme: the same tokens, nothing set by hand.

## 4. Type (Inter only)

| Where | Style |
|---|---|
| The sentence | `display.sm`: 32, 700, -0.01em; balanced, so no choice is left alone on a line |
| The finding | 20, 700, -0.01em |
| A list's names and figures | 14, 500 · 13, muted, tabular numerals |
| "Show it as", "On your dashboard" | `text.sectionTitle`: 16, 650 |
| Controls and figures | 14; figures in tabular numerals |
| Captions | 12, muted |

## 5. Surface, space and motion

- Cards `component.card.radius` (16), tiles `component.input.radius` (10), buttons `full`. No shadows.
- The band is padded 20 / 32; the three columns gap on 24. In a laptop's window (1440 by 789) the whole
  chart is in sight without scrolling.
- Columns: chart tiles 208, the card's column as wide as the card (560 at least, for its controls), and the
  figures right beside it, 300 to 480 wide and ending where the card ends. Room left over in a wide window
  is at the end of the page, never between the card and its figures. With nothing to show, the message
  takes both columns. Where the page is under 1180, or
  the card is a wide one, the figures go under it; under 860 the tiles stand in a row above; below the builder's own limit it asks for a larger screen, as the other builders do.
- Lists: `component.menu.listWidth` (384) for every one, so a list does not change width while it is searched. The
  chosen row has the tint of the word it opened from; the row you are on is grey. A heading has a hairline over it.
  Where there is more, the last row fades; it is never cut.
- Motion: `motion.duration.fast` on hover and when a list opens. Nothing on load.

## 6. Parts

| On the page | Part |
|---|---|
| Top bar, back, Cancel, Add to dashboard | `MpBuilderShell` |
| The sentence, and a choice in it | `WidgetSentence`, `SentenceWord` (the data and the split are searched) |
| Every list, and what opens it: a word, or Add filter, Add a figure and Break down by | `ChoiceList` in `ChoiceMenu` |
| Chart tiles | `ChartTiles` |
| Size | `MpSegmentedControl`, `sm` |
| The finding and the figures | `WidgetFigures`; the words are decided in `src/widgetBuilder/finding.ts` |
| Nothing matches, widget not found | `MpEmptyState` / `MpErrorState` with an `MpIllustration` |

## 7. Where it starts: Add widget

- Two ways to make a widget, side by side and equal: **Create with Da Vinci** and **Build your own**. Their pictures
  are a pair: the same three bars, said on the left and drawn on the right. They stand on the card itself: no
  ring of dots (`plain`) and no colour behind them, and no colour behind a ready-made widget's drawing either.
- Then the ready-made widgets, each drawn with what it would show on this dashboard (`WidgetSketchView`): its own
  figures and names, in the accent and its lighter steps. No icon where the widget itself can be.
- The recommended ones are a group of their own, not a badge on every card. The search and the filter stay at the top.

## 8. Pictures

They join the illustrations the system already has (`src/assets/illustrations`), and never sit beside them
in another style.

- **Medium:** flat geometric vector illustration. Solid shapes, two or three planes to a thing, rounded
  corners, no outlines except a thin pale edge on white paper.
- **Light:** from the top left; the right-hand plane is the deep blue. A soft grey ellipse on the ground.
- **Colours:** `#0071A8`, deep `#004B6E`, mid `#94C3DA`, soft `#D6E8F1`, white, grey `#D4D7DD`, and one
  small touch of gold `#EBB672`.
- **Subject:** a chart made of a shop's own things, and the blue pencil that underlines the sentence.
- **Background:** flat `#FFFFFF`, about a fifth clear on every side.
- **Never:** words, letters, numbers, logos, hands, people, glow, gradients, glossy 3D, a frame, clutter.

**How one is made.** `docs/design/style-anchor.png` is made first, with the system's own illustrations as
its reference, and every later picture takes the anchor as a reference. A picture from the generator is the
drawing to work from: what ships is redrawn as an SVG on the `--il-*` colours, so it follows the light and
dark themes and weighs a few kilobytes.

**The pictures.** One story: the same parcels, bag, bars and pencil, and a dotted blue outline for whatever
is not there. Nowhere else has one: a page with a chart on it has its picture.

| Where | Says | Drawn from, in `docs/design/pictures`, and shipped as |
|---|---|---|
| No record matches the filters | The chart's places are there, nothing stands in them | `no-matches.png`, `no-matches` |
| The widget was removed, or the link is wrong | One card has come off the dashboard | `not-found.png`, `widget-missing` |
| "Use a larger screen" | Only the middle of the chart fits the phone | `small-screen.png`, `small-screen` |
| "Build your own" in Add widget | A bar half drawn, the pencil still on it | `build-your-own.png`, `build-chart` |
| "Create with Da Vinci" in Add widget | Two lines are said, and the chart stands there | `ask-davinci.png`, `ask-davinci` |
| A price list with no prices by quantity yet | One, two, and a strapped pack of six: more for less | `more-for-less.png`, `more-for-less` |

Their briefs are in `assets-manifest.json`; `style-reference.png` is four of the system's own
illustrations, given to the generator with the anchor.

## 9. Also built this way: a price list

The editor of a price list (Commerce › Price lists) takes three of the moves, in the same parts and tokens:

- **The result leads.** Beside the form, and staying there, one sentence says what the list does ("25% off at Torqline
  for group Wholesale"), in ink and muted words, and the store's own products stand under it at the prices it gives.
- **Figures are drawn from themselves.** A product's prices by quantity are steps, each as tall as its price
  (`PriceSteps`): with amounts where they are set, as a small mark in a row.
- **Numbers are said as what they do.** A smallest order of 12 and packs of 12 read "They can order 12, 24, 36 and so on".

## 10. What was studied

Structure only, never a skin.

| Pattern | Seen in |
|---|---|
| Chart choices drawn with the person's own data | [Canva](https://mobbin.com/screens/4187b50a-349d-4852-bc78-a65079f2a964) |
| Start from a question, not a field | [Mixpanel](https://mobbin.com/screens/5b32114e-8b17-4478-a525-5473b9509ed1) |
| The work in the middle, tools at its edge | [Craft](https://mobbin.com/screens/05d29bce-8f1c-45d8-8a0f-251393ab6be1) |
| Figures in small named groups | [Front](https://mobbin.com/screens/1e4063f1-19c0-4fc0-9209-dbdc301447e7) |
| A count at the end of each choice | [Linear](https://mobbin.com/screens/9dab540b-f7d4-47d4-be77-5facc75f89fa) |
| One explanation, for the choice you are on | [Amplitude](https://mobbin.com/screens/164aafbf-f9ed-4dbc-a93b-b9eeed39f240) |
| The card shows the widget itself | [ClickUp](https://mobbin.com/screens/120afa81-27a8-42e6-997f-dda3dd26a96b) |
| Equal cards for each way to start, one drawing each | [Typeform](https://mobbin.com/screens/cca8cb28-f54e-4ec3-85d5-9b45f8a96d74) |
| What is recommended has a section | [Klaviyo](https://mobbin.com/screens/f5a5327a-5aee-47a8-b1c3-5d86a9bd0191) |
| What the person on the other side pays, beside the field that decides it | [Booking.com](https://mobbin.com/screens/75b7e8f8-5d89-4783-b438-a865e73d7974) |
| How a product is packed is said beside its quantity | [Faire](https://mobbin.com/screens/21bc409a-1d01-4003-8709-2bcb845a8199) |
| An optional setting is a button until it is used | [Attio](https://mobbin.com/screens/82a2ce66-6a1a-403a-9390-edb80d166c1d) |
| An empty page: one picture, one line, one action | [Typeform](https://mobbin.com/screens/12d883dc-d528-4003-8bed-12bab5a39af0) |
