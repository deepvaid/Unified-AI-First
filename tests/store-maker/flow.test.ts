import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { createPinia, setActivePinia } from 'pinia'
import { pairs } from '../../src/storeMaker/colors.ts'
import { CATALOG_NOT_FOLLOWED, NOT_FOLLOWED } from '../../src/storeMaker/conversation.ts'
import { IDEAS } from './ideas.ts'

register('../support/appImports.mjs', import.meta.url)
const { useStoreMakerStore } = await import('../../src/stores/useStoreMaker.ts')

const held = new Map<string, string>()
globalThis.localStorage = { getItem: (key: string) => held.get(key) ?? null, setItem: (key: string, value: string) => void held.set(key, value), removeItem: (key: string) => void held.delete(key), key: (index: number) => [...held.keys()][index] ?? null, get length() { return held.size } } as Storage

/** What the AI answers, by task; undefined: it cannot be reached. */
let ai: { idea?: unknown; brand?: unknown; catalog?: unknown } = {}
let asked: { task: string; input: Record<string, unknown> }[] = []
globalThis.fetch = (async (_url: string, init: RequestInit) => {
  const { task, input } = JSON.parse(String(init.body)) as { task: 'idea' | 'brand' | 'catalog'; input: Record<string, unknown> }
  asked.push({ task, input })
  if (ai[task] === undefined) throw new Error('offline')
  return new Response(JSON.stringify(ai[task]))
}) as typeof fetch

beforeEach(() => {
  held.clear()
  ai = {}
  asked = []
  setActivePinia(createPinia())
})

const ACCOUNT = '2000290'
function maker() {
  const store = useStoreMakerStore()
  store.setPace(0)
  return store
}
/** The brief once Da Vinci has answered. */
async function settled(store: ReturnType<typeof maker>, id: string) {
  while (store.working[id]) await new Promise((resolve) => setTimeout(resolve, 1))
  return store.find(ACCOUNT, id)!
}
const last = (brief: { turns: { text: string }[] }) => brief.turns[brief.turns.length - 1]!.text

test('without the AI: every idea goes from a sentence to a saved brand', async () => {
  for (const idea of IDEAS) {
    const store = maker()
    const id = store.start(ACCOUNT, idea)
    let brief = await settled(store, id)
    let asks = 0
    while (brief.asking !== 'approve') {
      assert.ok(++asks <= 4, `${idea}: too many questions`)
      await store.say(ACCOUNT, id, brief.asking === 'goods' ? 'Soy candles' : 'Decide for me')
      brief = store.find(ACCOUNT, id)!
    }
    assert.ok(brief.brand && brief.name && brief.product, idea)
    for (const { ratio } of pairs(brief.brand!.palette)) assert.ok(ratio >= 4.5)
    await store.say(ACCOUNT, id, 'I love it')
    brief = store.find(ACCOUNT, id)!
    assert.deepEqual(brief.done, ['brand'])
    assert.match(last(brief), /^Your brand is saved\. Now your catalog\./)
    assert.ok(brief.catalog.length && brief.catalog.every((item) => item.price === null), 'a start, with no price made up')
    store.remove(ACCOUNT, id)
  }
})

test('the pottery studio, answer by answer', async () => {
  const store = maker()
  const id = store.start(ACCOUNT, IDEAS[1]!)
  let brief = await settled(store, id)
  assert.equal(brief.asking, 'name')
  assert.equal(last(brief), 'Handmade mugs, bowls and vases, good. Does your shop have a name yet?')
  const answering = store.say(ACCOUNT, id, 'yes, it’s called Oddfire')
  assert.ok(store.working[id], 'Da Vinci is seen to be answering, also when no AI is asked')
  await answering
  brief = store.find(ACCOUNT, id)!
  assert.equal(brief.name, 'Oddfire')
  assert.equal(last(brief), 'Oddfire, got it. Who do you picture buying handmade mugs, bowls and vases?')
  await store.say(ACCOUNT, id, 'coffee drinkers with a favorite mug.')
  brief = store.find(ACCOUNT, id)!
  assert.equal(brief.audience, 'Coffee drinkers with a favorite mug')
  assert.equal(brief.asking, 'look')
  await store.say(ACCOUNT, id, 'Bold, with cobalt and mustard')
  brief = store.find(ACCOUNT, id)!
  assert.equal(brief.brand!.source, 'words')
  assert.match(last(brief), /^Here is Oddfire, in the colors you asked for\./)
  const first = brief.brand!
  await store.say(ACCOUNT, id, 'Make it calmer')
  brief = store.find(ACCOUNT, id)!
  assert.notEqual(brief.brand!.palette.main, first.palette.main)
  assert.deepEqual(brief.turns.find((turn) => turn.brand)!.brand, first, 'the first card still shows the first brand')
  await store.say(ACCOUNT, id, 'what is the weather like')
  assert.equal(last(store.find(ACCOUNT, id)!), NOT_FOLLOWED)
  await store.say(ACCOUNT, id, 'Try another look')
  const another = store.find(ACCOUNT, id)!
  assert.notEqual(another.brand!.palette.main, brief.brand!.palette.main)
  assert.equal(another.brand!.name, 'Oddfire')
  assert.match(last(another), /^Here it is in .+, with .+ beside it\./)
})

test('a name that is no name is asked for again', async () => {
  const store = maker()
  const id = store.start(ACCOUNT, IDEAS[1]!)
  await settled(store, id)
  await store.say(ACCOUNT, id, 'well my grandmother always said that we should name it after the street')
  const brief = store.find(ACCOUNT, id)!
  assert.equal(brief.name, null)
  assert.equal(brief.asking, 'name')
  await store.say(ACCOUNT, id, 'not yet')
  assert.equal(store.find(ACCOUNT, id)!.name, 'Softkiln', 'no name yet: Da Vinci picks its first')
})

test('photos give the colors, and the look is not asked for', async () => {
  const store = maker()
  const photo = { id: 'p1', name: 'mug.jpg', url: 'data:image/jpeg;base64,AA', colors: ['#b4462a', '#2846c8'] }
  const id = store.start(ACCOUNT, 'Oddfire is a pottery studio. We make mugs for coffee drinkers', [photo])
  const brief = await settled(store, id)
  assert.equal(brief.asking, 'approve')
  assert.equal(brief.brand!.source, 'photos')
  assert.match(last(brief), /^Here is Oddfire\. The terracotta and the .+ are from your photo\./)
  assert.ok(asked.every(({ input }) => !JSON.stringify(input).includes('base64')), 'a photo is never sent')
})

test('with the AI: its words and colors are used where they are sound', async () => {
  ai = {
    idea: { name: 'none', kind: 'ceramics', product: 'handmade mugs, bowls and vases', audience: 'none', names: ['Loud Kiln', 'Odd Ember', 'Clay Hour'], buyers: ['People who love slow mornings', 'Friends buying a gift', 'Parents setting a table'] },
    brand: { name: 'X', main: '#0b6b3a', pop: '#ffc93c', soft: '#dcf2de', headingFont: 'Fredoka', bodyFont: 'Figtree', corner: 'round', tagline: 'Mugs with a bit of nerve.', feel: 'Green, bold and simple', voice: 'It talks like a friend.', says: 'Fill it up.', avoids: 'Our award-winning range.', said: 'You will see the deep green first.' },
  }
  const store = maker()
  const id = store.start(ACCOUNT, IDEAS[1]!)
  let brief = await settled(store, id)
  assert.deepEqual(brief.ideas.names, ['Loud Kiln', 'Odd Ember', 'Clay Hour'])
  await store.say(ACCOUNT, id, 'Odd Ember')
  await store.say(ACCOUNT, id, 'Decide for me')
  await store.say(ACCOUNT, id, 'Decide for me')
  brief = store.find(ACCOUNT, id)!
  assert.equal(brief.name, 'Odd Ember')
  assert.equal(brief.brand!.palette.main, '#0b6b3a')
  assert.equal(brief.brand!.tagline, 'Mugs with a bit of nerve.')
  assert.equal(last(brief), 'Here is Odd Ember. You will see the deep green first. Are you happy with it, or shall we push it further?')
  ai.brand = { ...(ai.brand as object), main: '#7a1fa2', said: 'It is a deep purple now, like a record sleeve.' }
  await store.say(ACCOUNT, id, 'could it look a bit more like the sleeve of an old seventies record')
  assert.match(last(store.find(ACCOUNT, id)!), /^It is a deep purple now, like a record sleeve\./)
})

test('a reload keeps the brief, and a message left without its answer gets one', async () => {
  const store = maker()
  const id = store.start(ACCOUNT, IDEAS[1]!)
  // The page goes before the reply lands: only the merchant's message was kept.
  setActivePinia(createPinia())
  const after = maker()
  const brief = after.find(ACCOUNT, id)!
  assert.deepEqual(brief.turns.map((turn) => turn.by), ['merchant'])
  await after.catchUp(ACCOUNT, id)
  assert.equal(after.find(ACCOUNT, id)!.asking, 'name')
  await after.catchUp(ACCOUNT, id)
  assert.equal(after.find(ACCOUNT, id)!.turns.length, 2, 'an answered message is not answered twice')
  assert.deepEqual(after.briefs('1'), [], 'another account has none of it')
})

test('a store deleted while Da Vinci is answering stays deleted', async () => {
  const store = maker()
  const id = store.start(ACCOUNT, IDEAS[1]!)
  store.remove(ACCOUNT, id)
  await new Promise((resolve) => setTimeout(resolve, 20))
  assert.equal(store.find(ACCOUNT, id), undefined)
})

// ── The catalog ──────────────────────────────────────────────────────────────

const photoOf = (name: string) => ({ id: name, name, url: 'data:image/jpeg;base64,AA', colors: ['#b4462a'] })
/** The pottery studio, its brand approved. */
async function branded(store: ReturnType<typeof maker>, idea = 'Oddfire is a pottery studio. We make mugs, bowls and vases for coffee drinkers. Bold and playful look.') {
  const id = store.start(ACCOUNT, idea)
  await settled(store, id)
  await store.say(ACCOUNT, id, 'I love it')
  return id
}
const wares = (brief: { catalog: { name: string; price: number | null; stock: number | null }[] }) => brief.catalog.map(({ name, price, stock }) => [name, price, stock].join(' ').trim())

test('the catalog, message by message, with the AI off', async () => {
  const store = maker()
  const id = await branded(store)
  const now = () => store.find(ACCOUNT, id)!
  assert.equal(last(now()), 'Your brand is saved. Now your catalog. I’ve started with three: a mug, a bowl and a vase. What does each one cost?')
  await store.say(ACCOUNT, id, 'Mugs are $28 and bowls $34')
  assert.equal(last(now()), 'Got it. What does the vase cost?')
  await store.say(ACCOUNT, id, '62')
  assert.equal(last(now()), 'Got it. How many of each do you have?')
  await store.say(ACCOUNT, id, '40, 20 and 12')
  assert.deepEqual(wares(now()), ['Mug 28 40', 'Bowl 34 20', 'Vase 62 12'])
  assert.match(last(now()), /Do you have photos\?/)
  await store.say(ACCOUNT, id, '', [photoOf('bowl.jpg'), photoOf('IMG_2.jpg')])
  assert.deepEqual(now().catalog.map((item) => item.photoIds), [['IMG_2.jpg'], ['bowl.jpg'], []])
  assert.match(last(now()), /^The photos are on the mug and the bowl\. One idea: sell the mug and the bowl together for \$55 instead of \$62\. /)
  await store.say(ACCOUNT, id, 'Add the set')
  assert.equal(last(now()), 'The Mug and Bowl Set is in, at $55. That makes 3 products and a set. Is that everything?')
  await store.say(ACCOUNT, id, 'That’s everything')
  assert.deepEqual(now().done, ['brand', 'catalog'])
  assert.match(last(now()), /^Here is Oddfire, as shoppers will see it\./)
  assert.ok(now().catalog.every((item) => item.description), 'each product says something about itself')
  // And it can still be changed.
  await store.say(ACCOUNT, id, 'the mug is $70 now')
  assert.match(last(now()), /^The mug is \$70 now\. Your store shows the change\.$/)
  await store.say(ACCOUNT, id, 'mug $10 and bowl $12')
  assert.match(last(now()), /The Mug and Bowl Set now costs as much as its parts, so tell me a new price for it\./)
  await store.say(ACCOUNT, id, 'the set is $20')
  assert.equal(now().catalog.find((item) => item.parts)!.price, 20)
  assert.deepEqual(now().done, ['brand', 'catalog'])
})

test('the set: a yes, a price for it, a no, and a message about one product that is none of these', async () => {
  const offered = async () => {
    const store = maker()
    const id = await branded(store)
    for (const text of ['Mugs are $28, bowls $34 and vases $62', 'Don’t count stock', 'Keep the drawings']) await store.say(ACCOUNT, id, text)
    assert.equal(store.find(ACCOUNT, id)!.asking, 'set')
    return { say: async (text: string) => { await store.say(ACCOUNT, id, text); return store.find(ACCOUNT, id)! }, done: () => store.remove(ACCOUNT, id) }
  }
  const after = async (text: string) => { const { say, done } = await offered(); const brief = await say(text); done(); return brief }
  assert.deepEqual(wares(await after('yes please')).slice(3), ['Mug and Bowl Set 55'])
  assert.deepEqual(wares(await after('yes but at $50')).slice(3), ['Mug and Bowl Set 50'])
  assert.deepEqual(wares(await after('make it the mug and the vase')).slice(3), ['Mug and Vase Set 81'])
  assert.deepEqual(wares(await after('No set, thanks')).slice(3), [])
  const dear = await after('yes but at $70')
  assert.equal(dear.catalog.length, 3)
  assert.equal(last(dear), 'One by one they cost $62, so the set should cost less. What price would you like?')
  assert.deepEqual((await after('That’s everything')).done, ['brand', 'catalog'], 'no set, and done')
  const bumped = await after('bump the bowl up to 40')
  assert.deepEqual(wares(bumped), ['Mug 28', 'Bowl 40', 'Vase 62'])
  assert.equal(bumped.asking, 'set', 'and the set is offered again, at the new price')
  assert.match(last(bumped), /for \$61 instead of \$68/)
})

test('a catalog is not saved while a product has no price', async () => {
  const store = maker()
  const id = await branded(store)
  const now = () => store.find(ACCOUNT, id)!
  for (const text of ['I’ll set prices later', 'Don’t count stock', 'Keep the drawings']) await store.say(ACCOUNT, id, text)
  assert.equal(now().asking, 'catalog')
  await store.say(ACCOUNT, id, 'That’s everything')
  assert.deepEqual(now().done, ['brand'])
  assert.match(last(now()), /^Almost: the store can’t open with a product that has no price\./)
  await store.say(ACCOUNT, id, '$28 each')
  await store.say(ACCOUNT, id, 'No set, thanks')
  await store.say(ACCOUNT, id, 'yes')
  assert.deepEqual(now().done, ['brand', 'catalog'])
})

test('photos on a product Da Vinci had guessed go to the ones the merchant names, and "that’s everything" is never a dead end', async () => {
  const store = maker()
  const id = store.start(ACCOUNT, 'We sell furniture for people in small flats. Called Snug and Sons. Clean and modern look.', [photoOf('chair-1.jpg'), photoOf('nightstand.jpg')])
  await settled(store, id)
  await store.say(ACCOUNT, id, 'I love it')
  await store.say(ACCOUNT, id, 'the chair is 480 and the nightstand 190')
  const now = () => store.find(ACCOUNT, id)!
  assert.deepEqual(now().catalog.map((item) => [item.name, item.price, item.photoIds]), [['Chair', 480, ['chair-1.jpg']], ['Nightstand', 190, ['nightstand.jpg']]])
  for (let i = 0; i < 4 && now().asking !== 'launch'; i++) await store.say(ACCOUNT, id, 'That’s everything')
  assert.equal(now().asking, 'launch')
})

test('products left out of a count are asked for once more', async () => {
  const store = maker()
  const id = await branded(store)
  await store.say(ACCOUNT, id, '$28 each')
  await store.say(ACCOUNT, id, '40 mugs')
  assert.equal(last(store.find(ACCOUNT, id)!), 'Got it. And how many of the bowl and the vase?')
  await store.say(ACCOUNT, id, 'Don’t count stock')
  assert.equal(store.find(ACCOUNT, id)!.asking, 'photos')
})

test('the brand can be changed in the middle of the catalog, and the question stays', async () => {
  const store = maker()
  const id = await branded(store)
  const before = store.find(ACCOUNT, id)!
  await store.say(ACCOUNT, id, 'make the colors calmer')
  const after = store.find(ACCOUNT, id)!
  assert.notEqual(after.brand!.palette.main, before.brand!.palette.main)
  assert.equal(after.asking, 'prices')
  assert.deepEqual(after.catalog, before.catalog)
  assert.match(last(after), /What does each one cost\?$/)
  await store.say(ACCOUNT, id, 'what is the weather like')
  assert.equal(last(store.find(ACCOUNT, id)!), CATALOG_NOT_FOLLOWED)
})

test('photos sent with the first message find their products by name', async () => {
  const store = maker()
  const id = store.start(ACCOUNT, 'Oddfire is a pottery studio. We make mugs, bowls and vases for coffee drinkers', [photoOf('vase-blue.jpg'), photoOf('studio.jpg')])
  await settled(store, id)
  await store.say(ACCOUNT, id, 'I love it')
  assert.deepEqual(store.find(ACCOUNT, id)!.catalog.map((item) => item.photoIds), [[], [], ['vase-blue.jpg']])
})

test('with the AI: it writes about the products, follows what the rules cannot, and sees no photo', async () => {
  ai = { catalog: { products: [] } }
  const store = maker()
  const id = await branded(store)
  const items = store.find(ACCOUNT, id)!.catalog
  ai.catalog = { products: items.map((item) => ({ id: item.id, name: item.name, price: 0, stock: 0, description: `Good company at the table, this ${item.name.toLowerCase()}.`, art: item.art, remove: false })) }
  await store.say(ACCOUNT, id, 'Mugs are $28, bowls $34 and vases $62', [photoOf('mug.jpg')])
  assert.equal(store.find(ACCOUNT, id)!.catalog[0]!.description, 'Good company at the table, this mug.')
  ai.catalog = { products: [{ id: items[0]!.id, name: 'Mug', price: 31, stock: 0, description: '', art: 'mug', remove: false }] }
  await store.say(ACCOUNT, id, 'let us round the first one up to 31')
  assert.equal(store.find(ACCOUNT, id)!.catalog[0]!.price, 31)
  const sent = asked.filter(({ task }) => task === 'catalog')
  assert.ok(sent.length && sent.every(({ input }) => !JSON.stringify(input).includes('base64') && !JSON.stringify(input).includes('mug.jpg')))
})

test('a product changed by hand: the question it answers is not asked again, and one taken out can come back', async () => {
  const store = maker()
  const id = await branded(store)
  const now = () => store.find(ACCOUNT, id)!
  for (const item of now().catalog) store.saveProduct(ACCOUNT, id, { ...item, price: 20 })
  assert.equal(now().asking, 'stock')
  assert.equal(last(now()), 'Saved. How many of each do you have?')
  assert.equal(now().turns.filter((turn) => turn.text.startsWith('Saved.')).length, 1, 'only the last one moved the talk on')
  store.saveProduct(ACCOUNT, id, { ...now().catalog[0]!, photoIds: ['new.jpg'] }, [photoOf('new.jpg')])
  assert.ok(now().photos.some((photo) => photo.id === 'new.jpg'))
  const back = store.removeProduct(ACCOUNT, id, now().catalog[2]!.id)!
  assert.deepEqual(now().catalog.map((item) => item.name), ['Mug', 'Bowl'])
  back()
  assert.deepEqual(now().catalog.map((item) => item.name), ['Mug', 'Bowl', 'Vase'])
  void store.say(ACCOUNT, id, 'Don’t count stock')
  assert.equal(store.saveProduct(ACCOUNT, id, { ...now().catalog[0]!, price: 99 }), false, 'not under an answer being worked out')
  await settled(store, id)
})

test('a brief kept before there were catalogs is read, with an empty one', async () => {
  const store = maker()
  const id = store.start(ACCOUNT, IDEAS[1]!)
  await settled(store, id)
  const key = [...held.keys()].find((each) => each.startsWith('mp.store-maker'))!
  const old = (JSON.parse(held.get(key)!) as Record<string, unknown>[]).map(({ catalog: _catalog, currency: _currency, offer: _offer, ...rest }) => rest)
  held.set(key, JSON.stringify(old))
  setActivePinia(createPinia())
  const brief = maker().find(ACCOUNT, id)!
  assert.deepEqual([brief.catalog, brief.currency, brief.offer], [[], 'USD', null])
})
