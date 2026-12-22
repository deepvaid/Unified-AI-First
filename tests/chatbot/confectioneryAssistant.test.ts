import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ASSISTANT_PROFILES, assistantProfile } from '../../src/chatbot/assistantProfiles.ts'
import { candyName } from '../../src/chatbot/candyAnswers.ts'
import { NEW_CONVERSATION, assistantProduct, assistantReply, withoutPrice } from '../../src/chatbot/storeAssistant.ts'
import type { AssistantContext, AssistantReply, AssistantState } from '../../src/chatbot/storeAssistant.ts'
import { HALLONVIK_BLUEPRINT } from '../../src/storefront/demoStores/hallonvik.ts'
import { historyFor, snapshotFor } from '../../src/storefront/demoStores/install.ts'
import { productHandle } from '../../src/storefront/handles.ts'

// The confectionery profile (a candy wholesaler), on the Hallonvik Candy (demo) seed
// itself: each product's specification rows (Allergens, May contain, Ingredients,
// Dietary, Nutrition per 100 g, Case pack, Net weight, Shelf life, Storage, Article
// number, GTIN), the chatbot's knowledge entries, and the store's trade accounts as the
// chat hands them in. The store shows prices to approved trade buyers only, so everyone
// else's chat is handed the products without prices (withoutPrice), as StorefrontChat does.

const TODAY = '2026-12-07'
const home = snapshotFor(HALLONVIK_BLUEPRINT.homeChannel, 'hallonvik', TODAY)
const priced = home.products.map((p) => assistantProduct(p, `/products/${productHandle(p)}`))
const entries = home.chatbot.config.knowledgeSources!.flatMap((s) => (s.entries ?? []).map((e) => ({ title: e.title, text: e.text, url: e.url, source: s.name })))
const LABEL = 'Always check the label on the case: it is the one that counts, and recipes can change.'

/** A visitor who is not an approved trade buyer: no prices, applications open, a $500 minimum. */
const ctx: AssistantContext = {
  email: null,
  orders: [],
  subscriptions: [],
  products: priced.map(withoutPrice),
  entries,
  shoppingEnabled: true,
  trackingEnabled: true,
  demo: true,
  profile: 'confectionery',
  trade: { minOrder: '$500.00', applying: true, approved: false, pricesShown: false },
}
/** The store's approved buyer, signed in: prices, and Quick order. */
const buyer: AssistantContext = { ...ctx, email: 'clara.holm@example.com', products: priced, trade: { ...ctx.trade!, approved: true, pricesShown: true } }

const ask = (message: string, context: AssistantContext = ctx, state: AssistantState = NEW_CONVERSATION) => assistantReply(message, context, state)
const first = (message: string, context: AssistantContext = ctx): AssistantReply => ask(message, context).replies[0]!
const textOf = (message: string, context: AssistantContext = ctx): string => first(message, context).text
const productIdOf = (name: string): number => home.products.find((p) => p.name === name)!.id

test('the profile is registered, with a careful answer that sends the shopper to the label on the case', () => {
  const profile = ASSISTANT_PROFILES.confectionery!
  assert.equal(assistantProfile('confectionery'), profile)
  assert.ok(profile.confectionery)
  assert.match(profile.caution.text, /check the label on the case/)
  assert.equal(profile.subscriptions, false)
})

test('allergens come from the product\'s own rows, and every answer ends with the label on the case', () => {
  // As the store's earlier chat answered it.
  const seeded = historyFor('hallonvik-demo', TODAY)!.conversations[0]!.messages
  assert.equal(textOf(seeded[0]!.text), seeded[1]!.text)
  assert.equal(textOf('Do the milk chocolate toffee bites have nuts in them?'), `Milk Chocolate Toffee Bites: Contains milk and soy. May contain hazelnuts. ${LABEL}`)
  // "Milk" in a candy's name is not a question about milk; "milk" in the question is.
  assert.equal(textOf('Does the toffee contain milk?'), `Milk Chocolate Toffee Bites: Contains milk and soy. May contain hazelnuts. ${LABEL}`)
  assert.equal(textOf('Is the sour mix gluten free?'), `Sour Mix: Contains none of the major food allergens. May contain wheat. ${LABEL}`)
  assert.equal(textOf('Are the salty licorice diamonds gluten free?'), `Salty Licorice Diamonds: Contains wheat. ${LABEL}`)
})

test('on a product page, "it" is that product; a follow-up keeps to the product the last answer was about', () => {
  const page = { ...ctx, currentProductId: productIdOf('Sour Raspberry Hearts, 2.5 kg tub') }
  assert.equal(textOf('Does it contain milk?', page), `Sour Raspberry Hearts: Contains none of the major food allergens. May contain wheat. ${LABEL}`)
  const turn = ask('Is the fruit gummy mix vegan?')
  assert.equal(turn.replies[0]!.text, 'Fruit Gummy Mix: Palm-oil-free. It isn’t vegan. It contains pork gelatin.')
  const next = ask('And how many calories?', ctx, turn.state)
  assert.equal(next.replies[0]!.text, 'Per 100 g of Fruit Gummy Mix: Energy 1431 kJ / 342 kcal; fat 0.1 g, of which saturates 0.1 g; carbohydrate 77 g, of which sugars 53 g; protein 6.4 g; salt 0.03 g.')
})

test('dietary needs, ingredients, nutrition, case packs, shelf life and article numbers, from the rows', () => {
  assert.equal(textOf('Is the sour mix vegan?'), 'Sour Mix: Palm-oil-free. It isn’t vegan. It contains pork gelatin.')
  assert.equal(textOf('Is there palm oil in the toffee bites?'), 'Milk Chocolate Toffee Bites: Gelatin-free. It contains palm oil.')
  assert.equal(textOf('Are the vegan fruit stars vegan?'), 'Vegan Fruit Stars: Vegan, gelatin-free and palm-oil-free.')
  assert.equal(
    textOf('What are the ingredients of the salty licorice diamonds?'),
    `Ingredients of Salty Licorice Diamonds: Sugar, WHEAT flour, glucose syrup, molasses, ammonium chloride (salmiak), licorice extract, salt, vegetable oil (coconut), color (vegetable carbon), flavoring, glazing agent (carnauba wax). Contains wheat. ${LABEL}`,
  )
  // A candy sold in both formats: the question says which.
  assert.equal(textOf('How many bags in a case of sour raspberry hearts?'), 'Sour Raspberry Hearts, case of 18 × 100 g: 18 bags of 100 g, 1.8 kg (3.97 lb) a case; 100 g (3.5 oz) a bag. A pallet holds 120 cases.')
  assert.equal(textOf('How heavy is the sour raspberry hearts tub?'), 'Sour Raspberry Hearts, 2.5 kg tub: 1 tub of 2.5 kg, sold loose by weight, 2.5 kg (5.51 lb). A pallet holds 48 tubs.')
  assert.equal(textOf('What is the shelf life of the milk chocolate raspberry drops?'), 'Milk Chocolate Raspberry Drops keeps for 9 months from the day it is made; at least 5 months left when it leaves our warehouse. Store it cool and dry, 59–64°F (15–18°C), out of direct sunlight and away from strong smells.')
  assert.equal(textOf('What is the GTIN of the foam bananas?'), 'Foam Bananas, case of 24 × 80 g: article number HV-32104, GTIN 2736400032140.')
})

test('a fact asked of no product in particular gets the store\'s own words; a dietary need gets suggestions', () => {
  const keep = first('How long does the candy keep?')
  assert.equal(keep.kind, 'answer')
  assert.match(keep.text, /^Most of our candy keeps for 12 months/)
  const packs = first('Can I order single bags?')
  assert.equal(packs.kind, 'answer')
  assert.match(packs.text, /We sell whole tubs and cases only/)
  assert.match(first('Do you list allergens?').text, /Every product lists its allergens/)
  assert.equal(textOf('What is the GTIN?'), ASSISTANT_PROFILES.confectionery!.confectionery!.askProduct)
  // "Which candy is vegan?" is a request for vegan candy.
  const vegan = first('Which candy is vegan?')
  assert.equal(vegan.kind, 'products')
  const veganIds = new Set(home.products.filter((p) => p.collections.includes('Vegan')).map((p) => p.id))
  assert.ok(vegan.kind === 'products' && vegan.productIds.length > 0 && vegan.productIds.every((id) => veganIds.has(id)))
  const sour = first('Do you have sour candy?')
  assert.ok(sour.kind === 'products' && sour.productIds.every((id) => home.products.find((p) => p.id === id)!.collections.includes('Sour')))
  // On a product page too, the quick prompt asks for vegan candy; "Is it vegan?" is about the page.
  const page = { ...ctx, currentProductId: productIdOf('Milk Chocolate Toffee Bites, 2 kg tub') }
  const onPage = first('Which candy is vegan?', page)
  assert.equal(onPage.kind, 'products')
  assert.ok(onPage.kind === 'products' && onPage.productIds.length > 0 && onPage.productIds.every((id) => veganIds.has(id)))
  assert.equal(textOf('Is it vegan?', page), 'Milk Chocolate Toffee Bites: Gelatin-free. It isn’t vegan. It contains palm oil.')
})

test('the minimum order and how to open a business account come from the store\'s trade settings', () => {
  const seeded = historyFor('hallonvik-demo', TODAY)!.conversations
  // As the store's earlier chats answered them.
  for (const conversation of seeded.slice(1)) assert.equal(textOf(conversation.messages[0]!.text), conversation.messages[1]!.text)
  assert.equal(textOf('What is the minimum order?'), 'Trade orders start at $500.00, before tax. Mix any tubs and cases you like to reach it.')
  assert.equal(textOf('Is there a minimum order?', { ...ctx, trade: { ...ctx.trade!, minOrder: null } }), 'There’s no minimum order.')
  const apply = first('How do I open a business account?')
  assert.ok(apply.kind === 'text' && apply.link?.href === '/trade/apply')
  const approved = first('How do I open a trade account?', buyer)
  assert.ok(approved.kind === 'text' && approved.link?.href === '/quick-order')
  assert.match(approved.text, /^You already have an approved business account/)
  const closed = first('Can I apply for a wholesale account?', { ...ctx, trade: { ...ctx.trade!, applying: false } })
  assert.ok(closed.kind === 'text' && closed.link?.href === '/page/contact')
  // The words buyers used before still find it.
  assert.deepEqual(first('How do I open a trade account?'), apply)
  assert.match(textOf('Has my trade account application been approved yet?'), /^Your account page shows where your application stands/)
})

test('a price is never named to a visitor the store hides prices from; the approved buyer is not told they are hidden', () => {
  const hidden = first('How much is a case of sour mix?')
  assert.equal(hidden.text, ASSISTANT_PROFILES.confectionery!.confectionery!.pricesHidden)
  assert.ok(hidden.kind === 'text' && hidden.link?.href === '/trade/apply')
  // Nothing anyone asks puts a price in an answer.
  const questions = [
    'How much is a case of sour mix?', 'What does the toffee cost?', 'What do you recommend?', 'Do you have licorice under $30?',
    'Do you have vegan candy?', 'What is the minimum order?', 'Hi', 'Show me pick and mix', 'What are the cheapest bags?',
  ]
  for (const question of questions) {
    // The minimum order is the store's rule, not a price of anything it sells. The whole reply is
    // read, so a price in a product's note or a link's label is caught as well as one in the text.
    for (const reply of ask(question).replies) {
      const all = JSON.stringify(reply).replaceAll('$500.00', '')
      assert.equal(all.match(/\$\s?\d/)?.[0], undefined, `${question}: ${all}`)
    }
  }
  assert.notEqual(textOf('How much is a case of sour mix?', buyer), ASSISTANT_PROFILES.confectionery!.confectionery!.pricesHidden)
})

test('health questions get the careful answer, never a product; orders and greetings are answered as on every store', () => {
  assert.equal(textOf('Is the toffee safe for someone with a severe nut allergy?'), ASSISTANT_PROFILES.confectionery!.caution.text)
  assert.equal(textOf('Can my diabetic customers eat the sugar-free drops?'), ASSISTANT_PROFILES.confectionery!.caution.text)
  assert.match(textOf('Where is my order?'), /Which email did you order with\?/)
  assert.match(textOf('Hi'), /^Hi! I can tell you what is in our candy/)
  assert.equal(textOf('Do you have a subscription?'), ASSISTANT_PROFILES.confectionery!.noSubscription.text)
})

test('every product the store sells is named by its own words, in either format', () => {
  for (const product of home.products) {
    const candy = candyName(product)
    const turn = ask(`What are the allergens in the ${candy.toLowerCase()}?`)
    assert.ok(turn.replies[0]!.text.startsWith(`${candy}:`), `${candy}: ${turn.replies[0]!.text}`)
  }
})
