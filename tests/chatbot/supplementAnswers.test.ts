import { test } from 'node:test'
import assert from 'node:assert/strict'
import { NEW_CONVERSATION, assistantProduct, assistantReply } from '../../src/chatbot/storeAssistant.ts'
import type { AssistantContext, AssistantState } from '../../src/chatbot/storeAssistant.ts'
import { productHandle } from '../../src/storefront/handles.ts'
import { VITAHEAL_CHATBOT, vitahealProducts } from '../../src/storefront/vitahealDemo.ts'

// What is in a Vitaheal product and how to take it, answered from the product's own
// supplement facts, other ingredients and directions (src/chatbot/supplementAnswers.ts),
// on the store's real seed, as the chat widget hands it in (assistantProduct).

const seed = vitahealProducts()
const products = seed.map((p) => assistantProduct(p, `/products/${productHandle(p)}`))
const idOf = (name: string) => seed.find((p) => p.name === name)!.id
const entries = VITAHEAL_CHATBOT.knowledgeSources!.flatMap((s) => (s.entries ?? []).map((e) => ({ ...e, source: s.name })))

const ctx = (over: Partial<AssistantContext> = {}): AssistantContext => ({
  email: null, orders: [], subscriptions: [], products, entries,
  shoppingEnabled: true, trackingEnabled: true, demo: true, profile: 'wellness', ...over,
})

/** The words of the first reply, and its link. */
function ask(message: string, context = ctx(), state: AssistantState = NEW_CONVERSATION) {
  const turn = assistantReply(message, context, state)
  const reply = turn.replies[0]!
  return { turn, text: reply.text, link: 'link' in reply ? reply.link : undefined }
}

/** Words that would make a reply a health claim. ("Vitaheal" has no word break before "heal".) */
const HEALTH_CLAIMS = /\b(cur(e|es|ed|ing)|heal(s|ed|ing)?|treat(s|ed|ment)?|prevent\w*|boost\w*|immun\w*|improv\w*|support\w*|relie\w*)\b/i

test('"What’s in Unwind?" lists one serving’s facts and the other ingredients, and links the product', () => {
  const { turn, text, link } = ask('What’s in Unwind?')
  assert.equal(text, 'One serving of Unwind, 1 scoop (6 g), has: Magnesium (as magnesium bisglycinate) 200 mg, Glycine 3 g, L-theanine 200 mg, Lemon balm leaf extract 150 mg. Other ingredients: Natural raspberry flavor, citric acid, stevia leaf extract.')
  assert.deepEqual(link, { label: 'See Unwind', href: `/products/${productHandle(seed.find((p) => p.name === 'Unwind')!)}` })
  assert.equal(turn.state.productId, idOf('Unwind'))
  assert.equal(turn.offerPrompts, false)
})

test('"How do I take Clear Focus?" reads its directions', () => {
  assert.equal(ask('How do I take Clear Focus?').text, 'How to use Clear Focus: Take two capsules with breakfast and a glass of water.')
  assert.match(ask('How much Collagen+ should I use?').text, /^How to use Collagen\+: Stir one scoop into coffee/)
  assert.match(ask('What is the dosage for Daily NAD+?').text, /^How to use Daily NAD\+: Take one capsule each morning/)
  // Asking the price is not asking how much to take.
  assert.doesNotMatch(ask('How much does Unwind cost?').text, /How to use/)
})

test('asked both at once, it says both', () => {
  const { text } = ask('What are the ingredients in the electrolytes and how do I take them?')
  assert.match(text, /^One serving of Vitaheal Electrolytes, 1 stick \(5 g\), has: .*Sodium \(as sodium citrate and sea salt\) 500 mg/)
  assert.match(text, /How to use Vitaheal Electrolytes: Mix one stick into 16 fl oz/)
})

test('"Balance" is Balance, not Balance Refill, which shares the word', () => {
  assert.equal(ask('What’s in Balance?').turn.state.productId, idOf('Balance'))
  assert.equal(ask('What’s in Balance Refill?').turn.state.productId, idOf('Balance Refill'))
  assert.match(ask('How do I use Balance Refill?').text, /^How to use Balance Refill: Pour the bag into your Balance can\./)
})

test('a follow-up needs no name, and on a product page neither does the first question', () => {
  const first = ask('What’s in Collagen+?')
  assert.match(first.text, /Hydrolyzed collagen peptides \(bovine\) 9\.9 g/)
  assert.match(ask('and how should I take it?', ctx(), first.turn.state).text, /^How to use Collagen\+:/)
  assert.match(ask('What are the ingredients?', ctx({ currentProductId: idOf('Daily NAD+') })).text, /^One serving of Daily NAD\+, 1 capsule, has: /)
  // A question that does not point at the product is not about it, even on its page.
  assert.doesNotMatch(ask('How do I use a gift card?', ctx({ currentProductId: idOf('Unwind') })).text, /How to use Unwind/)
})

test('a product without a facts panel answers only what its page lists: Nasal Strips has directions, not ingredients', () => {
  assert.match(ask('How do I use the nasal strips?').text, /^How to use Nasal Strips: Wash and dry your nose\./)
  assert.doesNotMatch(ask('What’s in the nasal strips?').text, /One serving|Nasal Strips:/)
})

test('a health question still gets the careful answer, never the label', () => {
  for (const message of ['Can I take Unwind while pregnant?', 'How much Clear Focus can I take with my blood pressure medication?']) {
    assert.match(ask(message).text, /^I can’t give medical advice\./, message)
  }
})

test('a question about the store’s pages is not read as one about the product page it is asked on', () => {
  const { text } = ask('What is in your refund policy?', ctx({ currentProductId: idOf('Unwind') }))
  assert.doesNotMatch(text, /One serving/)
})

test('a question across the range or about a plan is not answered with the label of the page it is asked on', () => {
  for (const [message, page] of [
    ['Which of your products contains magnesium?', 'Clear Focus'],
    ['Do you have anything that contains no caffeine?', 'Unwind'],
    ['What does the 3-month plan contain?', 'Unwind'],
  ] as const) {
    assert.doesNotMatch(ask(message, ctx({ currentProductId: idOf(page) })).text, /One serving of/, `${message} on ${page}`)
  }
  // Pointing at the product in hand still reads its label.
  assert.match(ask('Does this contain caffeine?', ctx({ currentProductId: idOf('Unwind') })).text, /^One serving of Unwind,/)
})

test('a store whose products carry no label fields answers as before', () => {
  const bare = ctx({ products: seed.map((p) => ({ id: p.id, name: p.name, subtitle: p.detail!.subtitle, description: p.detail!.description, collections: p.collections })) })
  assert.doesNotMatch(ask('What’s in Unwind?', bare).text, /One serving/)
  assert.doesNotMatch(ask('How do I take Clear Focus?', bare).text, /How to use/)
})

test('no answer about any product makes a health claim', () => {
  for (const p of seed) {
    for (const message of [`What's in ${p.name}?`, `How do I take ${p.name}?`]) {
      const { text } = ask(message)
      assert.equal(text.match(HEALTH_CLAIMS)?.[0], undefined, `${message} → ${text}`)
    }
  }
})
