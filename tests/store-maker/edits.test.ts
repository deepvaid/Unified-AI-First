// Changing the page by talking: what a request means, what it does to the store, and that what the
// merchant changed by hand stays.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { StoreCore } from '../../src/storeMaker/brief.ts'
import { brandFor } from '../../src/storeMaker/brand.ts'
import { buildMade } from '../../src/storeMaker/blueprint.ts'
import { setItem, startCatalog } from '../../src/storeMaker/catalog.ts'
import { NO_REVIEWS, cannot, quoted, wantsPublish, wantsUndo, wantsUndoAll } from '../../src/storeMaker/conversation.ts'
import { sandboxed } from '../../src/storeMaker/frameSandbox.ts'
import { USUAL_LAYOUT, homeOrder } from '../../src/storeMaker/home.ts'
import { readIdea } from '../../src/storeMaker/idea.ts'
import { mergeEdits } from '../../src/storeMaker/aiAnswers.ts'
import type { MadeStore } from '../../src/storeMaker/madeStores.ts'
import { applyEdit, placeAsked, readEdit, wantsPart, wantsReviews, type PageView, type StoreEdit } from '../../src/storeMaker/storeEdits.ts'
import { caughtUp, chromeWords, lookAfter, menusAfter, pagesAfter, productsAfter, viewOfPage } from '../../src/storeMaker/storeDiff.ts'
import type { InstallContext } from '../../src/storefront/demoStores/types.ts'

const ctx: InstallContext = {
  channelId: 'shop', channelName: 'Oddfire', domain: 'oddfire.maropost.store', today: '2026-12-24', home: false, prefix: 'shop--m',
  ids: { product: (n) => 1_109_000 + n, variant: (productId, n) => productId * 100 + n, collection: (n) => 1_109_900 + n },
}
const read = readIdea('Oddfire is a pottery studio. We make mugs, bowls and vases for coffee drinkers. Bold and playful look.')
const brand = brandFor({ ...read, photoColors: [], ideas: { names: [], buyers: [] } } as unknown as Parameters<typeof brandFor>[0])
const [mug, bowl, vase] = startCatalog('mugs, bowls and vases', 'ceramics', (n) => ['mug', 'bowl', 'vase'][n]!).map((item, index) => ({ ...item, guess: false, price: [28, 34, 62][index]!, stock: [40, 20, 12][index]!, description: `A ${item.name}.` }))
const set = { ...setItem({ name: 'Mug and Bowl Set', parts: ['mug', 'bowl'], apart: 62, price: 55 }, 'set'), description: 'A mug and a bowl, together.' }
const CORE: StoreCore = { brand, catalog: [mug!, bowl!, vase!, set], currency: 'USD', words: {}, layout: USUAL_LAYOUT }
const NUMBERS = { mug: 1, bowl: 2, vase: 3, set: 4, plate: 5 }
const build = (core: StoreCore, channelName = 'Oddfire') => buildMade({ id: 'made-test_1', version: 1, madeAt: '2026-12-24T10:00:00.000Z', kind: 'ceramics', product: 'mugs, bowls and vases', photos: [], numbers: NUMBERS, ...core } as MadeStore, { ...ctx, channelName })
const viewOf = (core: StoreCore): PageView => { const store = build(core); return viewOfPage(store.theme.templates.home, chromeWords(store.chrome), ctx.prefix) }
const VIEW = viewOf(CORE)
const done = (core: StoreCore, edit: StoreEdit) => { const result = applyEdit(core, edit, viewOf(core), ['Credit or debit card', 'Apple Pay']); assert.ok(typeof result !== 'string', String(result)); return result }

test('the page as the merchant sees it: its parts in order, and what each place says', () => {
  assert.deepEqual(VIEW.parts, ['hero', 'names', 'products', 'set', 'about'])
  assert.equal(VIEW.words['hero.headline'], brand.tagline.replace(/\.$/, ''))
  assert.equal(VIEW.words['hero.button'], 'Shop all')
  assert.equal(VIEW.words['products.title'], 'Shop Oddfire')
})

const WORDS: [string, string, string][] = [
  ['Change the headline to Color for breakfast', 'hero.headline', 'Color for breakfast'],
  ['the headline should say “Loud mugs, quiet mornings”', 'hero.headline', 'Loud mugs, quiet mornings'],
  ['Can you make the headline say Good clay, good days please', 'hero.headline', 'Good clay, good days'],
  ['headline: Pots with a pulse', 'hero.headline', 'Pots with a pulse'],
  ['Change the line under the headline to Thrown in Austin', 'hero.line', 'Thrown in Austin'],
  ['the bar at the top should say Closed on Mondays', 'strip.text', 'Closed on Mondays'],
  ['change the button to Order now', 'hero.button', 'Order now'],
  ['Change "Shop Oddfire" to "On the shelf"', 'products.title', 'On the shelf'],
  ['replace Shop all with Browse', 'hero.button', 'Browse'],
  ['the footer line should say See you at the wheel', 'footer.line', 'See you at the wheel'],
  ['change the title of the newsletter to Kiln news', 'newsletter.title', 'Kiln news'],
]
for (const [said, place, text] of WORDS) test(`words: ${said}`, () => assert.deepEqual(readEdit(said, CORE, VIEW), { do: 'words', place, text }))

const PARTS: [string, StoreEdit][] = [
  ['Move the set section above the products', { do: 'move', key: 'set', to: { side: 'before', key: 'products' } }],
  ['put the products below the about section', { do: 'move', key: 'products', to: { side: 'after', key: 'about' } }],
  ['move the about section up', { do: 'move', key: 'about', to: 'up' }],
  ['can you move the products to the top', { do: 'move', key: 'products', to: 'top' }],
  ['remove the moving strip', { do: 'remove', key: 'names' }],
  ['get rid of the about section', { do: 'remove', key: 'about' }],
  ['I don’t want the scrolling text', { do: 'remove', key: 'names' }],
  ['Add a newsletter sign-up', { do: 'add', kind: 'newsletter' }],
  ['add frequently asked questions below the products', { do: 'add', kind: 'questions', near: { side: 'after', key: 'products' } }],
  ['Add a section about our studio in Austin', { do: 'add', kind: 'story', title: 'Our studio in Austin' }],
  ['add a part about the kiln: We fire twice a week, on Tuesdays and Fridays.', { do: 'add', kind: 'story', title: 'The kiln', text: 'We fire twice a week, on Tuesdays and Fridays.' }],
  ['Put the vase first', { do: 'order', itemId: 'vase', to: 'first' }],
  ['show the bowl before the mug', { do: 'order', itemId: 'bowl', to: { side: 'before', itemId: 'mug' } }],
]
for (const [said, edit] of PARTS) test(`parts: ${said}`, () => assert.deepEqual(readEdit(said, CORE, VIEW), edit))

test('what is about something else, or needs someone to write it, is left to others', () => {
  for (const said of ['the mug is $30 now', 'make it navy and mustard', 'make the headline shorter', 'something funnier for the headline', 'remove the vase', 'add a plate for $25', 'call the shop Slowkiln', 'What is the weather like?', 'remove the set', 'make the colors calmer', 'Change the headline'])
    assert.equal(readEdit(said, CORE, VIEW), null, said)
  assert.equal(placeAsked('make the headline shorter', VIEW)?.place, 'hero.headline')
  assert.ok(wantsPart('Add a part to the page') && wantsPart('can you add a section') && !wantsPart('add a section about us'))
  for (const said of ['add some customer reviews', 'can you add what our customers say about us', 'show what people think of us']) assert.ok(wantsReviews(said), said)
  for (const said of ['add a mug', 'say what we do in one line', 'tell people we fire everything twice']) assert.ok(!wantsReviews(said), said)
})

test('a new part goes where the merchant says: the top and the bottom are the very top and bottom', () => {
  const first = VIEW.parts[0]!, last = VIEW.parts[VIEW.parts.length - 1]!
  const near = (said: string) => (readEdit(said, CORE, VIEW) as Extract<StoreEdit, { do: 'add' }>).near
  assert.deepEqual(near('add promises at the bottom'), { side: 'after', key: last })
  assert.deepEqual(near('add questions at the very top'), { side: 'before', key: first })
  assert.equal(near('add promises'), undefined)
})

test('undo and publish, as people say them', () => {
  for (const said of ['Undo', 'undo that', 'go back', 'Actually, put it back', 'never mind', 'I liked it better before', 'no, take it back']) assert.ok(wantsUndo(said), said)
  for (const said of ['take back the vase', 'bring back the about section', 'a mug with my name on the back']) assert.ok(!wantsUndo(said), said)
  for (const said of ['undo everything', 'discard all the changes', 'forget the draft']) assert.ok(wantsUndoAll(said), said)
  for (const said of ['publish', 'ok publish it', 'make it live', 'put them live']) assert.ok(wantsPublish(said), said)
  assert.equal(quoted('make it navy and mustard.'), '“make it navy and mustard”')
  assert.match(cannot('a booking page'), /^I can’t add a booking page yet\. I can change /)
  assert.match(NO_REVIEWS, /people who bought/)
})

test('each change does what was asked, and says so', () => {
  assert.equal(viewOf(done(CORE, { do: 'words', place: 'hero.headline', text: 'Color for breakfast' }).core).words['hero.headline'], 'Color for breakfast')
  assert.deepEqual(viewOf(done(CORE, { do: 'move', key: 'set', to: { side: 'before', key: 'products' } }).core).parts, ['hero', 'names', 'set', 'products', 'about'])
  const quiet = done(CORE, { do: 'remove', key: 'names' })
  assert.deepEqual([viewOf(quiet.core).parts, quiet.said], [['hero', 'products', 'set', 'about'], 'The moving strip is gone.'])
  assert.deepEqual(viewOf(done(quiet.core, { do: 'show', key: 'names' }).core).parts, VIEW.parts)
  const asked = done(CORE, { do: 'add', kind: 'questions', near: { side: 'after', key: 'products' } })
  assert.deepEqual(viewOf(asked.core).parts, ['hero', 'names', 'products', 'questions', 'set', 'about'])
  const faq = build(asked.core).theme.templates.home.find((section) => section.kind === 'faq')!
  assert.deepEqual(faq.blocks!.map((block) => block.settings.answer), ['It takes 3 to 5 business days, and it’s free.', 'By credit or debit card and Apple Pay.', 'Tell us, with your order number, and we will put it right.'])
  const first = done(CORE, { do: 'order', itemId: 'vase', to: 'first' })
  assert.deepEqual(build(first.core).products.map((product) => [product.id - 1_109_000, product.name]), [[3, 'Vase'], [1, 'Mug'], [2, 'Bowl'], [4, 'Mug and Bowl Set']], 'each keeps its own number')
  assert.match(String(applyEdit(CORE, { do: 'remove', key: 'products' }, VIEW)), /I would keep the products/)
  assert.match(String(applyEdit(CORE, { do: 'remove', key: 'newsletter' }, VIEW)), /There is no sign-up part/)
})

test('a part that comes later stands where it usually does', () => {
  assert.deepEqual(homeOrder({ order: ['hero', 'about', 'products'], hidden: [], added: [] }, ['hero', 'names', 'products', 'set', 'about']), ['hero', 'names', 'about', 'products', 'set'])
})

// ── What a change does to a store that is there ──────────────────────────────

const store = build(CORE)
const look = () => JSON.parse(JSON.stringify(store.theme)) as typeof store.theme

test('a change of look leaves what was edited by hand', () => {
  const now = look()
  now.templates.home.find((section) => section.id.endsWith('home-products'))!.settings.title = 'Fresh from the kiln'
  now.templates.home.splice(3, 0, { id: 'theirs', kind: 'testimonials', label: 'Testimonials', settings: { title: 'Kind words' } })
  const next: StoreCore = { ...CORE, brand: { ...brand, name: 'Slowkiln', palette: { ...brand.palette, main: '#172a5a' } } }
  const after = lookAfter(now, store.theme, build(next).theme, ctx.prefix)
  assert.equal(after.styles.brandColor, '#172a5a')
  assert.equal(after.templates.home.find((section) => section.id.endsWith('home-products'))!.settings.title, 'Fresh from the kiln')
  assert.equal(after.templates.home.find((section) => section.id.endsWith('home-about'))!.settings.heading, 'About Slowkiln', 'what was not touched follows')
  assert.equal(after.templates.home[3]!.id, 'theirs')
  // Asked for outright, the new words go over their own.
  const words = lookAfter(now, store.theme, build({ ...CORE, words: { 'products.title': 'On the shelf' } }).theme, ctx.prefix, ['products.title'])
  assert.equal(words.templates.home.find((section) => section.id.endsWith('home-products'))!.settings.title, 'On the shelf')
})

test('every change to the page is taken back exactly', () => {
  const edits: StoreEdit[] = [
    { do: 'words', place: 'hero.headline', text: 'Color for breakfast' }, { do: 'words', place: 'hero.button', text: 'Order now' }, { do: 'move', key: 'set', to: 'top' }, { do: 'remove', key: 'about' },
    { do: 'add', kind: 'story', title: 'The kiln', text: 'We fire twice a week.' }, { do: 'add', kind: 'promises' }, { do: 'add', kind: 'newsletter' }, { do: 'order', itemId: 'vase', to: 'first' },
  ]
  let core = CORE
  let now = look()
  const steps: [StoreCore, string][] = []
  for (const edit of edits) {
    steps.push([core, JSON.stringify(now)])
    const next = done(core, edit).core
    now = { ...now, ...lookAfter(now, build(core).theme, build(next).theme, ctx.prefix) }
    assert.deepEqual(now.templates, build(next).theme.templates, `${JSON.stringify(edit)}: as if it had been built so`)
    core = next
  }
  for (const [before, drawn] of steps.reverse()) {
    now = { ...now, ...lookAfter(now, build(core).theme, build(before).theme, ctx.prefix) }
    assert.equal(JSON.stringify(now), drawn)
    core = before
  }
})

test('a price changes the price; what was sold, and what the merchant wrote, stay', () => {
  const rows = store.products.map((product) => JSON.parse(JSON.stringify(product)) as typeof product)
  rows[0]!.detail!.variantsList[0]!.stock = { 'Oxford Warehouse': 37 }
  rows[0]!.inventory = 37
  rows[0]!.detail!.material = 'Stoneware'
  rows.push({ ...rows[1]!, id: 77, name: 'Made by hand in Products' })
  const next = { ...CORE, catalog: CORE.catalog.map((item) => (item.id === 'mug' ? { ...item, price: 30 } : item)) }
  const after = productsAfter(rows, store.products, build(next).products)
  assert.deepEqual([after[0]!.price, after[0]!.detail!.variantsList[0]!.price, after[0]!.inventory, after[0]!.detail!.variantsList[0]!.stock, after[0]!.detail!.material], ['30.00', '30.00', 37, { 'Oxford Warehouse': 37 }, 'Stoneware'])
  assert.deepEqual(after.slice(1, 3), rows.slice(1, 3), 'the others are as they were')
  assert.equal(after[3]!.components![0]!.price, '30.00', 'and the set knows its part’s price')
  assert.equal(after.at(-1)!.name, 'Made by hand in Products')
})

test('a product comes and goes, with its set, its menu and the About page', () => {
  const plate = { ...mug!, id: 'plate', name: 'Plate', price: 25, stock: 8 }
  const more = build({ ...CORE, catalog: [mug!, bowl!, vase!, plate, set] })
  assert.deepEqual(productsAfter(store.products, store.products, more.products).map((product) => product.name), ['Mug', 'Bowl', 'Vase', 'Plate', 'Mug and Bowl Set'])
  const fewer = build({ ...CORE, catalog: [bowl!, vase!] })
  assert.deepEqual(productsAfter(store.products, store.products, fewer.products).map((product) => product.id - 1_109_000), [2, 3])
  assert.deepEqual(menusAfter(store.menus, store.menus, fewer.menus)[0]!.items.map((item) => item.title), ['Shop all', 'About'])
  assert.deepEqual(menusAfter(fewer.menus, fewer.menus, store.menus)[0]!.items.map((item) => item.title), ['Shop all', 'Sets', 'About'])
  assert.deepEqual(pagesAfter(store.content, store.content, more.content).map((page) => page.handle), ['about'])
  const theirs = store.content.map((page) => ({ ...page, body: `${page.body}<p>And more.</p>` }))
  assert.deepEqual(pagesAfter(theirs, store.content, more.content), [], 'a page they rewrote is theirs')
})

test('the brief catches up with what was changed in Products', () => {
  const rows = store.products.map((product) => ({ ...(JSON.parse(JSON.stringify(product)) as typeof product), status: 'In stock' }) as unknown as Parameters<typeof caughtUp>[2][number])
  rows[0]!.price = '31.00'
  rows[0]!.detail!.variantsList[0]!.stock = { 'Oxford Warehouse': 37 }
  const idOf = (id: string) => ctx.ids.product(NUMBERS[id as keyof typeof NUMBERS])
  const draft = { ...CORE, catalog: CORE.catalog.map((item) => (item.id === 'bowl' ? { ...item, price: 36 } : item)) }
  const { core, base } = caughtUp(draft, CORE, rows.filter((row) => row.id !== idOf('vase')), idOf)
  assert.deepEqual(core.catalog.map((item) => [item.id, item.price, item.stock]), [['mug', 31, 37], ['bowl', 36, 20], ['set', 55, null]], 'the bowl’s new price is the draft’s own')
  assert.deepEqual(base.catalog.map((item) => item.price), [31, 34, 55])
  const still = caughtUp(CORE, CORE, store.products as never, idOf)
  assert.ok(still.core === CORE && still.base === CORE, 'nothing changed: the same')
})

// ── The AI's part ────────────────────────────────────────────────────────────

test('the AI’s changes are held to what is on the page, and to what the merchant said', () => {
  const read = (raw: unknown, own = '') => mergeEdits(raw, { view: VIEW, layout: CORE.layout, own })
  const none = { place: '', part: '', kind: 'none', title: '', text: '', to: 'none', other: '' }
  assert.deepEqual(read({ about: 'page', edits: [{ ...none, do: 'words', place: 'hero.headline', text: 'Mugs for loud mornings' }], missing: 'none' }), { about: 'page', edits: [{ do: 'words', place: 'hero.headline', text: 'Mugs for loud mornings' }], missing: null })
  assert.deepEqual(read({ about: 'page', edits: [{ ...none, do: 'words', place: 'hero.nowhere', text: 'x' }, { ...none, do: 'remove', part: 'gone' }, { ...none, do: 'burn' }, null], missing: 'none' }).edits, [])
  assert.deepEqual(read({ about: 'page', edits: [{ ...none, do: 'words', place: 'hero.headline', text: 'Rated 5 stars by 10,000 customers' }], missing: 'none' }).edits, [], 'no claim nobody made')
  assert.deepEqual(read({ about: 'other', edits: [], missing: 'a booking page' }).missing, 'a booking page')
  assert.deepEqual(read('nonsense'), { about: 'other', edits: [], missing: null })
})

// ── The frame ────────────────────────────────────────────────────────────────

test('the frame keeps what it writes to itself, until the store changes outside', () => {
  const outside = new Map([['a', '1'], ['b', '2']])
  const frame = sandboxed({ getItem: (key) => outside.get(key) ?? null, key: (index) => [...outside.keys()][index] ?? null, get length() { return outside.size } })
  frame.setItem('a', 'draft')
  frame.removeItem('b')
  frame.setItem('c', 'new')
  assert.deepEqual([frame.getItem('a'), frame.getItem('b'), frame.getItem('c'), frame.length], ['draft', null, 'new', 2])
  assert.deepEqual([...outside], [['a', '1'], ['b', '2']], 'nothing got out')
  outside.set('a', '9')
  frame.forget('a')
  assert.equal(frame.getItem('a'), '9')
  assert.deepEqual([...Array(frame.length).keys()].map((index) => frame.key(index)), ['a', 'c'])
})
