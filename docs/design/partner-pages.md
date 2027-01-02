# Visual DNA: partner portal, app store and agency directory

How the partner pages look, and how their pictures are made. Done so far: the public side (the app store's front and list, an
app's page, the agency directory and an agency's page) and, of the partner's own side, Home, My apps, Themes, Referrals,
Earnings and Your tier; and of Maropost's side Overview, Partners and Apps. The other pages have the logos, and keep their simple tables and forms.

## 1. Thesis

- **Product:** where a merchant finds an app or an agency for a Maropost store, and where partners run their side of it.
- **Should feel:** at work, trustworthy, warm.
- **Thesis:** *The shop is the picture.* A quiet Maropost page where every app is shown doing its job in a real store.
- **What it is not:** a theme. No metaphor laid over the product, no drawn objects, no new typeface, no headline that takes over the page.

## 2. What was studied (structure only)

| Axis | Reference | Pattern taken |
| :-- | :-- | :-- |
| Same job | [Shopify app store, home](https://mobbin.com/sites/sections/192657a8-ed9c-4d84-8fbf-20bb5ebe4d0b) | Search first, short groups named by what a merchant wants, one large feature beside small entries |
| Same job | [Shopify app store, uses](https://mobbin.com/sites/sections/af0f702b-89d2-4c5b-be76-32cb7c47b61e) | A strong icon, name, rating and price in one glance; the group says why it is there |
| Same job | [Canva apps](https://mobbin.com/screens/002e984f-d9f5-49fe-b58b-67c5b8e2018f) | Large collections above, compact rows below: two densities on one page |
| Craft | [Linear integrations](https://mobbin.com/screens/0be2f3c5-f3cd-4704-9621-dd1c62744b6c) | The feature shows the product's own screen, cropped close, on a calm colour |
| Craft | [Framer experts](https://mobbin.com/sites/sections/54d2c887-b351-42ac-bcbf-ce841cfa5024) | Work first, name second |
| Same job | [Contra, a product](https://mobbin.com/screens/32e564e1-b739-4d2c-b9b4-4e97120c5aa0) | The work large, and one card beside the words with the price, the choices and the one button |
| Same job | [Contra, reviews](https://mobbin.com/screens/b94d25b7-3d4a-4c10-9730-77b81fe1fce5) | Who the client is stands beside what it says |
| Same job | [Teachable, an app](https://mobbin.com/screens/2c0bc32e-74f7-4413-a9d3-29cc2abd775e) | Logo, name, one line and Install in one row |
| Same job | [Booking.com, Genius](https://mobbin.com/screens/684a2242-2dbd-4f3b-bbc5-e50b8126df85) | How far the next level is, in one plain sentence, before what it gives |
| Same job | [Programa, Pulse](https://mobbin.com/screens/0956942e-851a-418c-bb5a-e063b7021c3a) | What to do today, each with a button that says what it does |
| Moment | [Stripe, no apps yet](https://mobbin.com/screens/ff54e5ea-d40a-4180-b0cf-9731f077ed92) | An empty page names the next step and shows what others use |

## 3. Colour

Only the app's own tokens; no new hue. 60 the page (`--mp-canvas-bed`), 30 surfaces (`--surface-primary`), 10 the accent
(`--accent-default`), kept for links and the one main button. The life in a page comes from the photos. An app's icon is the
only other strong colour, and it is small.

## 4. Type

Inter, as everywhere. A page title is `display.sm` (32), the agency part 24, a group's title 20,
an agency's name in the list 18, an app's name 16, all semibold. What an app or an agency says of itself is 16, for reading;
the rest is 14 and 13. Weight and space make the order, not size.

## 5. Surfaces and motion

- A picture has the card radius and no frame. Its words stand under it on the page, without a box: fewer lines, more air.
- One card on the page: the country's top apps on the front; on an app's or an agency's page the price and the way to get it, which stays
  in view while the reviews are read. A list of agencies has none.
- An app's page and an agency's are one layout (`src/components/partners/_listing.scss`): head, pictures, words beside the card.
- A picture stands above its words. On a phone only the first group and a short result keep it; the rest are a logo and words.
- The three most used apps stand on top of the front. Where one comes back under its goal it shows what the merchant sees of it, so no picture is
  there twice. The country's top apps are names without pictures: a list to compare.
- Only whole rows on the front: a group never ends in a single app beside a hole.
- The front of the app store is white, and every second section stands on a soft grey (`--surface-canvas`) from edge to edge, so that one reads
  where the next begins. The country's top apps keep their white card there.
- Nothing plays by itself. On hover the name is underlined, as a link is.

### The partner's own side

The portal is a tool: the frame, the white cards and the tables stay as they are, and a picture is there only where it says
what something is about.

- **Home.** One thing to do first stands by itself, words beside the app it is about. That picture is never cut.
  It quotes what was asked word for word, and its button is the page's one main button. The rest is a list below. What stores
  say stands beside it, each with a close-up of what that store sells.
- **My apps.** A table, because apps are compared. Each row starts with the app at work, small, and its logo on the corner that
  no app's screen reaches. What is next is a link when it waits for the partner, and plain words when it waits for Maropost.
- **Your tier.** What is still missing is the headline, with the one button that helps. Then what the next tier adds and what
  it is worth this month, the agency's own row as merchants see it, and the table with all four.
- **Referrals.** What the partner's customers bring it a month is the headline, beside its link: the way to the next one. A
  customer shows what its shop sells once it is one; until then it shows its first letter, for Maropost has no store of it yet.
  How far it got is four parts of a line, the day it got there, and what happens now.
- **Earnings.** The next payout is the headline: how much, on which day, to which account. Then what earns this month's money, each
  app by its logo and each customer by its shop, with the change on the month before. What stores paid and what Maropost kept is in the
  statement.
- **Themes.** Each is the home page of a made-up store in that theme, with what the theme is good at in view, and a close-up of what that
  store sells is its mark in the lists.
- **Maropost's side.** Each page is the twin of one of the partner's: Overview of Home, Apps of My apps, Partners the same table again. One
  card leads, and only on the Overview: the thing to do first, lower than Home's, so that the next ones stay in sight. Only an app or a theme
  has a picture there. What is next is a link when it waits for Maropost, and plain words when it waits for the partner. A funnel shows who is on the way, by their logos, and not only how many. On Apps the work is a table, and what is live stands
  below it as the app store shows it. When everything is answered, the Overview says so beside a photo of a desk with an empty tray.
- **Nothing yet.** A new partner's Home shows two people on their first day; My apps shows what stores install most.

## 6. Pictures

Five kinds. What a partner uploaded always shows instead (`src/partners/pictures.ts`).

**An app at work.** A photo from a demo store fills the frame. Over it sits one piece of the app's own screen, close up: real
words, real prices, readable at card size (main words 17 or more in the 640 wide frame, small lines 15 or more, and drawn nearer where four stand in a row). The store in the photo is a store that reviewed the app. Made from
`scripts/partner-pictures/`, with photos in `public/storefront/` (licences in each folder's `CREDITS.md`).

**What the merchant sees.** The second picture of an app: its own window on a pale shade of its logo's colour, cut off at the
foot, three lines of real things, 17 or more. It shows the other half of the same story (the day's slots after the shopper chose
one) and only what the listing says the app does.

**A store an agency built.** The store's own page in its own typeface, with the part the agency made in view: the workshop's
calendar, the case prices, the search that understands. Never a whole page made small: it cannot be read. The demo stores one can
visit stand on their own photos. The photos of the other stores are made with Gemini from the same reference as the people below: goods on a table by the same window. A
close-up of the same photo stands beside that store's reviews.

**A theme.** Its home page, drawn the same way. A theme somebody sends in keeps a drawing: the form asks for no picture.

**People at work.** Made with Gemini, always with `docs/design/partner-pages-anchor.png` as the reference:

- *Medium:* documentary photograph for a trade magazine, 50 mm, shallow depth of field, fine natural grain.
- *Light:* one large window on the left, late morning, soft shadows to the right.
- *Colour:* true to life. Pale walls, oak, linen, one piece of clothing in a clear colour.
- *People:* busy with something, never looking at the camera, never posed. Small shops and studios, not offices.
- *Never:* text, letters, logos, screens with a picture on them, neon, lens flare, plastic skin, extra fingers.
