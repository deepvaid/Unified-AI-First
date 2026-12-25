# A store Da Vinci makes

`/accounts/:id/da-vinci/store` (route `DaVinciStore`). The merchant says what they sell; Da Vinci shapes the brand,
sets out the catalog and builds a real web store beside the conversation. Nothing opens to shoppers until the merchant
presses **Launch**.

## Showing it

1. Open the page (ways in below) and press **A pottery studio with its own photos**, then send. This is the rehearsed
   shop, Oddfire: its photos are in the project and its words are written, so it is the same every time and works with
   the AI off.
2. Press the first answer each time: *I love it*, the prices, the stock, *Add the set*, *That's everything*.
3. The store is built and shown. Follow its links, put a mug in the bag, switch to the phone view.
4. Say "make it navy and mustard", or "the mug is $30 now": the store beside it changes.
5. **Launch** lists what to check, then opens the store. *Run the store* leads to its page in Sales channels.
6. Open the store in a second tab, as a shopper. Back in the conversation say "Change the headline to Color for
   breakfast", "the mug is $30 now" or "add questions below the products". The store beside the conversation changes and
   says **Draft**; the shopper's tab does not. **Undo** takes the last one back, **Publish** changes the shopper's tab.
7. Ask "Can people book a class?" and press the first answer three times. The booking page opens beside the
   conversation. Press **Make the phone number required**, then **Publish**.
8. As the shopper, open **Book a class** in the menu and book a place. *Run the store*, then **Bookings**, shows who is
   coming.

Any other idea works the same way: type it in your own words, with or without photos.

## Ways in

| From | How |
|---|---|
| Da Vinci's chat, any surface | "Open a store for my candles". The page starts from that sentence when it says what is sold |
| Da Vinci's first screen | The starter **Open a new store** |
| Create sales channel | "Or make a web store with Da Vinci", under the three types |
| Sales channels, when there are none | **Make a store with Da Vinci** |
| The store's own page, before it opens | "This store isn't open yet": **Go on with Da Vinci** |
| The store's own page, once it is open | **Change with Da Vinci**, above the storefront preview |

## On a free trial

**Sign-up does not lead here.** `/signup` opens a new trial on Get started, and Get started does not mention this page. It
stands on its own, reached from the ways in above on a trial as on any account. Commit `a733c6ac` shows how sign-up
opened on it, should that come back.

An account someone signed up for has one empty store, named after their company. Da Vinci **fills that store** instead
of adding a second (`useDemoStores().ownStoreOf` says which, `fill` does it): it takes the shop's name and address, keeps
its id, its Merchandise Cloud connection and any package bought for it, and is closed to shoppers until Launch. The
company's name is the first name Da Vinci offers for the shop. Get started counts the product and theme steps as done.

- **The plan's stores are all used** (`useStoreMaker().canMake` is false): the page says so in place of the question, with
  See plans and the store itself. A store filled by hand or with the sample products is never replaced.
- **Pages, campaigns or search rules in the empty store** are replaced; the question page says so first.
- **Deleting the brief before Launch** makes the store empty again (`unfill`), under the company's name. It is not deleted.
- **Ending the trial** (user menu) takes the brief, what the store was made from and the store out of the browser.
- To show it: sign up at `/signup`, then open the page from Sales channels or by asking Da Vinci. To show it again, end the trial
  from the user menu first.

## Changing it by talking

| What | For example |
|---|---|
| The look | "make it navy and mustard", "calmer", "a serif for the headings", "something for the winter" |
| Words | "change the headline to Color for breakfast", "make the headline shorter", "the button should say Get yours" |
| Parts of the home page | "add questions below the products", "remove the moving strip", "move the set to the top", "put something in about our kiln" |
| Products and prices | "the mug is $30 now", "add a plate for $25", "remove the bowl", "put the vase first"; or press a product |
| The name | "call the shop Slowkiln" (an open store keeps its address) |

"Undo", "undo everything" and "publish" work when typed too. The rules read all of this with the AI off; the AI reads
what they cannot, and writes only what was asked for. Reviews are never written, and another currency is refused once
the store is open.

## Asking for a new feature

| Feature | Asked for as | What Da Vinci asks | Where it shows |
|---|---|---|---|
| Bookings | "Can people book a class?", "people keep asking to come for a tasting" | What, when, how many people, the price | `/book` in the store, its menu and its home page. The merchant's list: the store's page › **Bookings** |
| Subscribe and save | "let people subscribe", "a bag every 2 weeks without ordering again" | The discount | On every product page. Commerce › Subscriptions |
| Business accounts | "I want to sell to cafes" | The discount | `/trade/apply` in the store. Commerce › B2B, and the store's page › Business accounts |

Everything can be in one message ("Saturdays at 10 and 2, $45 each, 8 people"): only what is missing is asked for. A
feature that is on is changed the same way: "add Sundays at 11", "pause the bookings for now", "make subscriptions 15%
off", "take out the bookings". For anything else (a blog, a map) Da Vinci says it can't build that yet, and what it can.

Shoppers do not pay for a booking online: the page says what it costs and that it is paid when they come. No email is
sent; the shopper keeps the booking's own link.

## The film

`npm run demo:film -- --film=store-from-idea` (after `npm run build`) makes a film of all of the above from the real
app: the pottery studio from its first sentence to a booked class, then three other ideas, in 78 seconds, with word
cards and music and no voice. The finished film is `output/demo-video/store-from-idea.mp4`, which git ignores.

- `scripts/demo-video/films/store-from-idea.mjs` has what is filmed (`takes`), and the cut and the music's plan in
  beats (`cut`). The app's built-in rules answer, not the AI, so the film is the same every time.
- `scripts/demo-video/framed/` makes any film of this kind: `record.mjs` films the takes, `cut.mjs` turns beats and
  named moments into seconds, `stage.html` and `picture.mjs` draw each frame, `score.mjs` plays the music with
  Chrome's own synthesizer. No recording, sample or stock footage is used.
- To work on one part: `--steps=takes`, `picture` or `music` (several with commas), `--takes=ask,pay` films only
  those again, `--stills=20,60.5` draws single beats, `--music=<file>` uses another track.
- Film on a quiet Mac: a busy one drops frames, and the take shows it.

## How it is put together

- **The brief** (`src/storeMaker/brief.ts`) is the conversation, the brand, the products and, once made, which store it
  became (`store: { channelId, madeId }`, with `own` when it is the one the account came with). Kept per account under `mp.store-maker.v1:<accountId>`, five at most.
- **What a store is made from** (`madeStores.ts`) is a copy of the brief's brand, products and photos, kept under
  `mp.store-maker.made.v1:<madeId>`, with an index of versions under `mp.store-maker.made.v1`.
- **The blueprint** (`blueprint.ts`) turns that copy into the same shape every demo store has (`StoreSnapshot`): theme,
  products, menus, pages, checkout. `demoStoreFor()` finds it by its id (`made-…`), so the storefront, the admin,
  Restore and Delete treat it like any other store. It is never in `DEMO_STORES`, so never in the theme library.
- **Order matters:** what the store is made from is saved before the store. A created store whose blueprint cannot be
  found is dropped at the next start, and then erased.
- **Following a change:** the copy is saved with the next version and the store is restored from it. Other tabs and
  the preview frame hear of it through the browser's storage events and do the same.
- **Not open yet:** `webStore.unopened`. The storefront says it is opening soon, except in the frame beside the
  conversation (known by the frame's name, `frame.ts`). `openStore()` clears it.
- **A change** (`storeEdits.ts`, `home.ts`) makes a new *core*: the brand, products, currency, words and page layout
  everything is built from. The store is built from the old core and the new, and only what differs between the two is
  applied (`storeDiff.ts`), so a price changed in Products or a title changed in the theme builder stays. Undo goes back
  to the core before; the brief keeps the last twenty.
- **Draft and Publish** (`src/stores/useStoreChanges.ts`): on an open store the look, words and parts go into the
  theme's own draft, the one the theme builder shows. Products, the name, menus and the About page have no draft of
  their own, so they are applied at Publish. Before the store opens there is no draft: a change is simply made.
- **A feature** (`features.ts`, words in `featureReplies.ts`) is part of the core too, so it has the same draft, Undo and
  Publish. `brief.adding` holds what the merchant has said of it while something is still missing. Days, places, prices
  and discounts come only from the merchant's own words, the AI's reading included.
- **Bookings** are rules in `src/bookings/` (`setup.ts`, `bookings.ts`, and `read.ts`, which reads days and times out of a
  sentence), kept per store by `src/stores/useBookings.ts`. Taking bookings out keeps the ones people made.
- **Subscribe and save** is a plan with delivery options, **business accounts** the store's trade settings with one price
  list: what the store builder already has.
- **The frame** reads the browser's storage and never writes to it (`frameSandbox.ts`, installed first in `main.ts`).
  It lays the waiting products, name and pages over its own copy, and an order tried in it is nobody's order.
- **Deleting:** deleting a brief takes its store along only while that never opened. Deleting the store from Sales
  channels removes what it was made from; the brief then offers to make it again.

## What it never does

- Make up a price or a count: only numbers from the merchant's own message are used.
- Show shoppers a change nobody published.
- Write reviews, health claims or a delivery promise beyond what the checkout does.
- Answer shoppers with an assistant that does not know the shop: the store's chatbot starts switched off.
- Show a store half made: a browser with no room left is told so, and nothing is created.

## Limits

Photos share the browser's storage (about 5 MB): they are shrunk, twelve to a store. A store that was given another
theme from the library is not changed from the conversation; Da Vinci says so. Changes made before the last Publish
cannot be undone. One browser can make 90 stores in all, deleted ones and
those from Create sales channel included.

Tests: `npm run test:store-maker` (`tests/store-maker/`) and `npm run test:bookings` (`tests/bookings/`). The words are in `conversation.ts` and `catalogReplies.ts`.
