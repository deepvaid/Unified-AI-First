import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { assistantReply } from '../../src/chatbot/storeAssistant.ts'
import { fingerprint, runCorpus } from './wellnessCorpus.ts'

// The Vitaheal assistant answers exactly as it did before the apparel profile
// existed (commit 7d9f70f3): every turn of the corpus, in every context, has the
// same replies, links, cards and state. The fixture keeps a fingerprint of each
// turn, and the words of the guest turns and the chats so a change reads plainly.
// If a wellness answer is meant to change, regenerate the fixture from the new
// code on purpose and say so in the commit.
// Regenerated on 2026-11-30 by running this corpus on commit 34e716b4, which has no apparel profile
// either: there the store moved to US dollars and US delivery, so 49 of the 560 turns read differently.
// Changed on purpose on 2026-12-07 (the health and supplements theme): the knowledge entry on delivery
// now says shipping is free on every order, as the checkout charges, not "on orders over $50". Only
// the 24 turns that answer with it moved ("Do you ship to Norway?", "Is shipping free?", "How long
// does delivery take?" in each of the 8 contexts); every other turn is as it was.
// Changed on purpose later on 2026-12-07 (subscriptions for BKM): the knowledge entry on how subscriptions
// work no longer promises cancelling at any time; it says the 3-month supply can be cancelled after its
// third delivery. Only the 33 turns that answer with that entry moved ("How do subscriptions work?",
// "Can I cancel anytime?", "Do you offer a subscription?" and "anything under 300 kr?" in each of the 8
// contexts, and "I need more focus at work" with shopping off). The corpus now hands in the store's
// products as the chat widget does, without the refills hidden from the storefront; the starter kit it
// adds changes no other answer.
// Changed on purpose on 2026-12-08: an order that has not shipped no longer promises an email, which
// the prototype never sends; the answer says the account page shows the tracking number once it ships.
// Only the 14 turns that answer about such an order moved; every other turn is as it was.
// Regenerated on 2026-12-08 when this work was merged with master (sixteen products, the Lumos look):
// against master's fixture exactly the 71 turns above differ (24 delivery, 33 subscriptions, 14 orders).
// Changed on purpose on 2026-12-22 (chatbots): 73 turns. With order tracking or the shopping assistant
// turned off, the help no longer offers what is off (15 and 26 turns). A shown order is remembered, so
// "Can I cancel it?" is about it, and a question that found nothing keeps waiting for another email
// (state only); an email that has no order is not signed in. One sentence reads differently: an order
// number that is not found now says another email can be given (chat 3.1).
// Regenerated on 2026-12-23: a shown order carries its status as the account page says it, so the 16 turns that show
// one have a new fingerprint. No turn's words changed.

const fixture = JSON.parse(readFileSync(new URL('./fixtures/wellness-replies.json', import.meta.url), 'utf8')) as Record<string, { says?: string[]; sha: string }>

test('the wellness store answers every question exactly as before', () => {
  const now = runCorpus(assistantReply)
  assert.deepEqual(Object.keys(now), Object.keys(fixture), 'the corpus itself changed')
  for (const [key, turn] of Object.entries(now)) {
    const was = fixture[key]!
    const is = fingerprint(turn)
    if (was.says) assert.deepEqual(is.says, was.says, key)
    assert.equal(is.sha, was.sha, `${key}: ${is.says.join(' | ')}`)
  }
})

test('the corpus asks the wellness store a clothing store’s questions too', () => {
  const now = runCorpus(assistantReply)
  // No size, fabric or allergy answer reaches a wellness store: an allergy gets its doctor answer.
  assert.match(now['guest · I’m allergic to wool']!.replies[0]!.text, /doctor or pharmacist/)
  assert.equal(now['guest · between M and L']!.state.productId, undefined)
})
