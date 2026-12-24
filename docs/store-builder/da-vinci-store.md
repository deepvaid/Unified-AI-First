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

Any other idea works the same way: type it in your own words, with or without photos.

## Ways in

| From | How |
|---|---|
| Da Vinci's chat, any surface | "Open a store for my candles". The page starts from that sentence when it says what is sold |
| Da Vinci's first screen | The starter **Open a new store** |
| Create sales channel | "Or make a web store with Da Vinci", under the three types |
| Sales channels, when there are none | **Make a store with Da Vinci** |
| The store's own page, before it opens | "This store isn't open yet": **Go on with Da Vinci** |

New trial merchants do not land here yet. Changing an open store from the conversation, and asking for new features,
are not built yet either; Da Vinci says so.

## How it is put together

- **The brief** (`src/storeMaker/brief.ts`) is the conversation, the brand, the products and, once made, which store it
  became (`store: { channelId, madeId }`). Kept per account under `mp.store-maker.v1:<accountId>`, five at most.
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
  conversation (`?preview=davinci`, and only inside a frame). `openStore()` clears it.
- **Deleting:** deleting a brief takes its store along only while that never opened. Deleting the store from Sales
  channels removes what it was made from; the brief then offers to make it again.

## What it never does

- Make up a price or a count: only numbers from the merchant's own message are used.
- Write reviews, health claims or a delivery promise beyond what the checkout does.
- Answer shoppers with an assistant that does not know the shop: the store's chatbot starts switched off.
- Show a store half made: a browser with no room left is told so, and nothing is created.

## Limits

Photos share the browser's storage (about 5 MB): they are shrunk, twelve to a store. An order placed in the frame before
the store opens is an ordinary order. One browser can make 90 stores in all, deleted ones and
those from Create sales channel included.

Tests: `npm run test:store-maker` (`tests/store-maker/`). The words are in `conversation.ts` and `catalogReplies.ts`.
