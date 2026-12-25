import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { createPinia, setActivePinia } from 'pinia'
import { pairs } from '../../src/storeMaker/colors.ts'
import { BRAND_DONE, NOT_FOLLOWED } from '../../src/storeMaker/conversation.ts'
import { IDEAS } from './ideas.ts'

register('../support/appImports.mjs', import.meta.url)
const { useStoreMakerStore } = await import('../../src/stores/useStoreMaker.ts')

const held = new Map<string, string>()
globalThis.localStorage = { getItem: (key: string) => held.get(key) ?? null, setItem: (key: string, value: string) => void held.set(key, value), removeItem: (key: string) => void held.delete(key) } as Storage

/** What the AI answers, by task; undefined: it cannot be reached. */
let ai: { idea?: unknown; brand?: unknown } = {}
let asked: { task: string; input: Record<string, unknown> }[] = []
globalThis.fetch = (async (_url: string, init: RequestInit) => {
  const { task, input } = JSON.parse(String(init.body)) as { task: 'idea' | 'brand'; input: Record<string, unknown> }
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
    assert.equal(last(brief), BRAND_DONE)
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
