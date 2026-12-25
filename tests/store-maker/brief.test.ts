import { test } from 'node:test'
import assert from 'node:assert/strict'
import { brandFor } from '../../src/storeMaker/brand.ts'
import { NO_STORE_YET, briefTitle, nextQuestion, stageState, type StoreBrief } from '../../src/storeMaker/brief.ts'
import { BRAND_FONTS, mergeBrand, mergeChange, mergeIdea } from '../../src/storeMaker/aiAnswers.ts'
import { DECIDE, EXAMPLES, answers, approves, ask, leavesIt } from '../../src/storeMaker/conversation.ts'
import { pairs } from '../../src/storeMaker/colors.ts'
import { readIdea } from '../../src/storeMaker/idea.ts'
import { MAX_BRIEFS, briefsKey, readBriefs, withBrief, writeBriefs } from '../../src/storeMaker/storage.ts'
import { IDEAS } from './ideas.ts'

function brief(idea: string, over: Partial<StoreBrief> = {}): StoreBrief {
  return {
    id: 'b1', accountId: '1', createdAt: '2026-12-24T10:00:00Z', updatedAt: '2026-12-24T10:00:00Z', idea, ...readIdea(idea),
    wish: '', photos: [], photoColors: [], ideas: { names: [], buyers: [] }, asking: null, settled: [], brand: null, lookIndex: 0, catalog: [], currency: 'USD', offer: null, ...NO_STORE_YET, done: [], turns: [], ...over,
  }
}

function memory() {
  const held = new Map<string, string>()
  return { held, getItem: (key: string) => held.get(key) ?? null, setItem: (key: string, value: string) => void held.set(key, value), removeItem: (key: string) => void held.delete(key) }
}

test('the first message is read for what it says, and nothing else', () => {
  const read = (idea: string) => { const { name, kind, product, audience, feel } = readIdea(idea); return [name, kind, product, audience, feel] }
  assert.deepEqual(read(IDEAS[0]!), ['Bloom & Fizz', 'drinks', 'fizzy energy drink', null, null])
  assert.deepEqual(read(IDEAS[1]!), [null, 'ceramics', 'handmade mugs, bowls and vases', null, null])
  assert.deepEqual(read(IDEAS[3]!), [null, 'pets', 'natural dog treats', 'Picky eaters', null], '"natural" is about the treats, not the look')
  assert.deepEqual(read(IDEAS[4]!), ['Slow Kettle', 'coffee', 'coffee', null, null])
  assert.deepEqual(read(IDEAS[5]!), ['Oddfire', 'ceramics', 'mugs', null, null])
  assert.deepEqual(read(IDEAS[9]!), ['Paper Rocket', 'kids', 'wooden toys', 'Children under six', null])
  assert.deepEqual(read(IDEAS[10]!), [null, 'general', '', null, null])
  assert.deepEqual(read(IDEAS[17]!), [null, 'stationery', 'notebooks and planners', 'Students', 'clean'])
  assert.deepEqual(read(IDEAS[19]!), [null, 'art', 'art prints', 'People with a bare wall', 'bold'])
  assert.deepEqual(read('Natural dog treats for picky eaters, called Good Sit').slice(0, 4), ['Good Sit', 'pets', 'natural dog treats', 'Picky eaters'], 'the name is not one of the buyers')
  assert.equal(read('My brother and I build armchairs and nightstands for people in small flats')[2], 'armchairs and nightstands')
  assert.equal(read('I want to create a store for candles')[2], 'candles')
})

test('one question at a time, never one already settled, never one the message answered', () => {
  assert.equal(nextQuestion(brief('help me open a store')), 'goods')
  assert.equal(nextQuestion(brief(IDEAS[1]!)), 'name')
  assert.equal(nextQuestion(brief(IDEAS[1]!, { settled: ['name'] })), 'audience')
  assert.equal(nextQuestion(brief(IDEAS[1]!, { settled: ['name', 'audience'] })), 'look')
  assert.equal(nextQuestion(brief(IDEAS[1]!, { settled: ['name', 'audience'], photoColors: ['#b5472b'] })), null, 'photos already say how it looks')
  assert.equal(nextQuestion(brief(IDEAS[9]!)), 'look', 'it has a name and an audience')
  assert.equal(nextQuestion(brief(IDEAS[17]!, { name: 'Margin Notes' })), null)
  const drawn = brief(IDEAS[1]!, { settled: ['name', 'audience', 'look'] })
  drawn.brand = brandFor(drawn)
  assert.equal(nextQuestion(drawn), 'approve')
  assert.equal(nextQuestion({ ...drawn, done: ['brand'] }), 'products', 'then the catalog')
  assert.equal(nextQuestion({ ...drawn, done: ['brand', 'catalog'] }), 'launch', 'then whether to open the store')
  assert.equal(nextQuestion({ ...drawn, done: ['brand', 'catalog', 'store'] }), 'change', 'and then what to change')
})

test('the brief panel: done, now, later', () => {
  assert.deepEqual((['brand', 'catalog', 'store'] as const).map((stage) => stageState({ done: [] }, stage)), ['now', 'later', 'later'])
  assert.deepEqual((['brand', 'catalog', 'store'] as const).map((stage) => stageState({ done: ['brand'] }, stage)), ['done', 'now', 'later'])
  assert.equal(briefTitle(brief(IDEAS[1]!)), 'Handmade mugs, bowls and vases')
})

test('leaving it to Da Vinci, and being happy with it', () => {
  for (const text of [DECIDE, 'Pick one for me', 'you decide', 'surprise me', 'I don’t know', 'up to you.', 'Not sure']) assert.ok(leavesIt(text), text)
  for (const text of ['Oddfire', 'people who decide late', 'choose blue']) assert.ok(!leavesIt(text), text)
  for (const text of ['I love it', 'love it!', 'yes', 'Perfect', 'looks great', 'Yes, that’s the one', 'ok, next', 'Great. Let’s go']) assert.ok(approves(text), text)
  for (const text of ['love it but make it darker', 'bolder', 'make it nice', 'no', '', '?', 'yes but blue']) assert.ok(!approves(text), text)
})

test('every question has words, and its buttons are answers', () => {
  const b = brief(IDEAS[1]!, { ideas: { names: ['Softkiln', 'Third Glaze'], buyers: ['Coffee drinkers'] } })
  for (const question of ['goods', 'name', 'audience', 'look', 'approve'] as const) {
    assert.match(ask(question, b, true), /[?.]$/)
    for (const answer of answers(question, b)) assert.ok(answer.label && (answer.text || answer.photos))
  }
  assert.deepEqual(answers('name', b).map((answer) => answer.text), ['Softkiln', 'Third Glaze', 'Pick one for me'])
  for (const example of EXAMPLES) assert.notEqual(readIdea(example.text).kind, 'general')
  // How a thing is made is not its name, unless it stands before it.
  assert.equal(readIdea('Bike bags sewn in Portland, for people who ride to work').product, 'bike bags')
  assert.equal(readIdea('We sell home baked cookies').product, 'home baked cookies')
})

test('the AI’s reading: what the merchant said wins, and nothing is put in their mouth', () => {
  const own = readIdea(IDEAS[1]!)
  const merged = mergeIdea(own, { name: 'Mudlark', kind: 'home', product: 'handmade mugs bowls and vases', audience: 'Millennials', names: ['Softkiln', 'Softkiln', '<b>Slow Clay</b>', 'x'.repeat(60)], buyers: ['Certified organic shoppers', 'Coffee drinkers'] }, IDEAS[1]!)
  assert.equal(merged.name, null, 'a name the merchant never wrote is an idea, not their name')
  assert.equal(merged.audience, null)
  assert.equal(merged.kind, 'ceramics')
  assert.equal(merged.product, 'handmade mugs, bowls and vases', 'their own words for it stay')
  assert.deepEqual(merged.names, ['Softkiln', 'Slow Clay'])
  assert.deepEqual(merged.buyers, ['Coffee drinkers'])
  assert.deepEqual(mergeIdea(own, null, IDEAS[1]!), { ...own, names: [], buyers: [] })
  assert.equal(mergeIdea(readIdea('We run oddfire from a garage'), { name: 'Oddfire' }, 'We run oddfire from a garage').name, 'Oddfire', 'it is in their words')
})

test('the AI’s brand: each good field is taken, each bad one left out', () => {
  const base = brandFor(brief(IDEAS[1]!))
  assert.equal(mergeBrand(base, 'nonsense', ''), base)
  assert.equal(mergeBrand(base, null, ''), base)
  const broken = mergeBrand(base, { main: 'blue', headingFont: 'Comic Sans', bodyFont: 'Fredoka', corner: 'wavy', tagline: 'Award-winning mugs', feel: 42, says: '' }, IDEAS[1]!)
  assert.deepEqual(broken, base)
  const good = mergeBrand(base, { main: '#FFE94A', pop: '#777777', soft: '#101010', headingFont: 'Fredoka', corner: 'round', tagline: 'Mugs with a bit of nerve.' }, IDEAS[1]!)
  assert.equal(good.headingFont, 'Fredoka')
  assert.equal(good.tagline, 'Mugs with a bit of nerve.')
  for (const { ratio } of pairs(good.palette)) assert.ok(ratio >= 4.5)
  assert.equal(mergeBrand(base, { main: '#112233' }, '', { keepColors: true }).palette, base.palette)
  assert.equal(mergeBrand(base, { tagline: 'Organic soap, plainly.' }, 'We make organic soap').tagline, 'Organic soap, plainly.', 'the merchant said organic')
})

test('a change by the AI: the same brand back is no change, and a new name must be the merchant’s', () => {
  const base = brandFor(brief(IDEAS[1]!))
  assert.equal(mergeChange(base, { ...base, ...base.palette }, 'hmm'), null)
  assert.equal(mergeChange(base, { name: 'Another Name' }, 'make it nicer'), null)
  assert.equal(mergeChange(base, { name: 'Oddfire' }, 'oddfire would be better')!.brand.name, 'Oddfire')
  const changed = mergeChange(base, { main: '#0b6b3a', said: 'It is green now.' }, 'like a forest')!
  assert.equal(changed.said, 'It is green now.')
  assert.equal(changed.brand.source, 'words')
})

test('briefs are kept per account, newest first, and a damaged one is left out', () => {
  const storage = memory()
  const drawn = brief(IDEAS[1]!)
  drawn.brand = brandFor(drawn)
  drawn.turns = [{ id: 't', by: 'davinci', text: 'Here', brand: drawn.brand }]
  let list: StoreBrief[] = []
  for (let i = 0; i < MAX_BRIEFS + 2; i++) list = withBrief(list, { ...drawn, id: `b${i}` })
  assert.equal(list.length, MAX_BRIEFS)
  assert.equal(list[0]!.id, `b${MAX_BRIEFS + 1}`)
  assert.ok(writeBriefs(storage, '1', list))
  assert.deepEqual(readBriefs(storage, '1'), list)
  assert.deepEqual(readBriefs(storage, '2'), [])
  storage.held.set(briefsKey('1'), JSON.stringify([{ id: 'x' }, { ...drawn, photos: [{ id: 'p', name: 'x', url: 'https://example.com/x.jpg', colors: [] }] }, drawn, { ...drawn, id: 'c', brand: { ...drawn.brand, palette: {} } }]))
  assert.deepEqual(readBriefs(storage, '1').map((each) => each.id), ['b1'])
  storage.held.set(briefsKey('1'), '{{')
  assert.deepEqual(readBriefs(storage, '1'), [])
  assert.equal(writeBriefs({ ...storage, setItem: () => { throw new Error('full') } }, '1', list), false)
})

test('the fonts the AI may name are the store themes’ own', () => {
  assert.ok(BRAND_FONTS.length >= 10 && !BRAND_FONTS.includes('system-ui'))
})
