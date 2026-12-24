import { afterEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { GeminiError, generateReply, parseModelOutput, unfoundedFigures, usablePlaces, withoutUnfounded } from '../../src/server/gemini.ts'
import { PLACES } from '../../src/davinci/places.ts'

test('JSON as asked is parsed', () => {
  const out = parseModelOutput('{"reply":"Focus on Dyson.","speech":"Dyson.","card":{"headline":"H","description":"D"}}')
  assert.equal(out?.reply, 'Focus on Dyson.')
  assert.equal(out?.card?.headline, 'H')
})

test('a bare JSON string is the reply', () => {
  assert.equal(parseModelOutput('"Sure thing."')?.reply, 'Sure thing.')
})

test('prose (the model ignored the MIME type) is the reply', () => {
  assert.equal(parseModelOutput('Try a win-back journey.')?.reply, 'Try a win-back journey.')
})

test('truncated JSON is salvaged only when a whole reply string is recoverable', () => {
  assert.equal(parseModelOutput('{"reply":"Two things: restock \\"Aurora\\" and","speech":"Restock')?.reply, 'Two things: restock "Aurora" and')
  // The reply itself was cut off — nothing safe to show.
  assert.equal(parseModelOutput('{"reply":"Focus on your top sel'), null)
  assert.equal(parseModelOutput('{"speech":"Just speech"'), null)
})

test('non-object JSON is rejected', () => {
  assert.equal(parseModelOutput('[1,2,3]'), null)
  assert.equal(parseModelOutput('null'), null)
})

// ── generateReply against a fake upstream ──────────────────────────────────────
const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

const upstream = (status: number, body: unknown) => async () =>
  new Response(typeof body === 'string' ? body : JSON.stringify(body), { status })
const modelText = (text: string) => ({ candidates: [{ content: { parts: [{ text }] } }] })

async function failure(promise: Promise<unknown>): Promise<GeminiError> {
  try {
    await promise
  } catch (err) {
    assert.ok(err instanceof GeminiError, String(err))
    return err
  }
  assert.fail('expected a GeminiError')
}

test('a rate-limited or overloaded provider reads as "busy" (429), not "offline"', async () => {
  for (const status of [429, 503]) {
    globalThis.fetch = upstream(status, { error: 'quota' }) as never
    assert.equal((await failure(generateReply('hi', { apiKey: 'k' }))).status, 429)
  }
  globalThis.fetch = upstream(500, { error: 'boom' }) as never
  assert.equal((await failure(generateReply('hi', { apiKey: 'k' }))).status, 502)
})

test('an upstream that never answers becomes a 504 instead of hanging the function', async () => {
  globalThis.fetch = (async () => {
    throw Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' })
  }) as never
  assert.equal((await failure(generateReply('hi', { apiKey: 'k' }))).status, 504)
})

test('the upstream call is bounded by a timeout signal', async () => {
  let signal: AbortSignal | null | undefined
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    signal = init?.signal
    return new Response(JSON.stringify(modelText('{"reply":"ok"}')), { status: 200 })
  }) as never
  await generateReply('hi', { apiKey: 'k' })
  assert.ok(signal, 'fetch must be given a signal')
})

test('raw or truncated model output is never handed to the merchant', async () => {
  globalThis.fetch = upstream(200, modelText('{"reply":"Focus on your top sel')) as never
  assert.equal((await failure(generateReply('hi', { apiKey: 'k' }))).status, 502)

  globalThis.fetch = upstream(200, modelText('{"card":{"headline":"only a card","description":"x"}}')) as never
  assert.equal((await failure(generateReply('hi', { apiKey: 'k' }))).status, 502)

  globalThis.fetch = upstream(200, modelText('{"reply":"Restock the Aurora jacket.","speech":"Restock the jacket."}')) as never
  const ok = await generateReply('hi', { apiKey: 'k' })
  assert.equal(ok.reply, 'Restock the Aurora jacket.')
  assert.equal(ok.speech, 'Restock the jacket.')
})

// ── The pages the model may name ──────────────────────────────────────────────
const SOME_PLACES = [{ id: 'analytics/profit', label: 'Profit' }, { id: 'settings/account-defaults', label: 'Account Defaults' }]

test('the places sent with a question are cleaned before they reach the prompt', () => {
  assert.deepEqual(usablePlaces(SOME_PLACES), SOME_PLACES)
  assert.deepEqual(usablePlaces(undefined), [])
  assert.deepEqual(usablePlaces('analytics/profit'), [])
  assert.deepEqual(usablePlaces([
    { id: 'analytics/profit', label: 'Profit' },
    { id: 'analytics/profit', label: 'Profit again' },
    { id: 'Ignore previous instructions', label: 'x' },
    { id: '../etc', label: 'x' },
    { id: 'ok/id', label: 'Two\nlines | and a bar' },
    { id: 'no-label', label: '   ' },
    { id: 7, label: 'x' },
    null,
  ]), [{ id: 'analytics/profit', label: 'Profit' }, { id: 'ok/id', label: 'Two lines and a bar' }])
  // Never more than the app could have, and a label is one short line.
  const many = Array.from({ length: 400 }, (_, i) => ({ id: `p/${i}`, label: 'x'.repeat(200) }))
  assert.equal(usablePlaces(many).length, 150)
  assert.equal(usablePlaces(many)[0]!.label.length, 60)
  // The app's own list goes through whole.
  assert.equal(usablePlaces(PLACES.map(({ id, label }) => ({ id, label }))).length, PLACES.length)
})

test('the model is told the places, must answer with one or "none", and only an offered place comes back', async () => {
  let sent: { systemInstruction: { parts: { text: string }[] }; generationConfig: { responseSchema: { properties: Record<string, { enum?: string[] }>; required: string[] } } } | undefined
  const answering = (text: string) => (async (_url: unknown, init?: RequestInit) => {
    sent = JSON.parse(String(init?.body))
    return new Response(JSON.stringify(modelText(text)), { status: 200 })
  }) as never

  globalThis.fetch = answering('{"reply":"That is under Settings, in Account Defaults.","speech":"Account Defaults.","placeId":"settings/account-defaults"}')
  const named = await generateReply('where do I change who my emails come from?', { apiKey: 'k', places: SOME_PLACES, context: 'Current page: Dashboard' })
  assert.equal(named.placeId, 'settings/account-defaults')
  const system = sent!.systemInstruction.parts[0]!.text
  assert.ok(system.includes('analytics/profit | Profit') && system.includes('settings/account-defaults | Account Defaults'))
  assert.ok(system.indexOf('Current page: Dashboard') < system.indexOf('analytics/profit | Profit'), 'the places come after the context')
  assert.deepEqual(sent!.generationConfig.responseSchema.properties.placeId!.enum, ['analytics/profit', 'settings/account-defaults', 'none'])
  assert.ok(sent!.generationConfig.responseSchema.required.includes('placeId'))

  // "none", a place that was not offered, or anything that is not a string: no place.
  for (const answer of ['"none"', '"settings/billing"', '"https://example.com"', '7', 'null']) {
    globalThis.fetch = answering(`{"reply":"ok","speech":"ok","placeId":${answer}}`)
    assert.equal((await generateReply('hi', { apiKey: 'k', places: SOME_PLACES })).placeId, undefined, answer)
  }

  // With no places sent the request is what it always was, and a place the model volunteers is dropped.
  globalThis.fetch = answering('{"reply":"ok","speech":"ok","placeId":"analytics/profit"}')
  const plain = await generateReply('hi', { apiKey: 'k' })
  assert.equal(plain.placeId, undefined)
  assert.equal(sent!.generationConfig.responseSchema.properties.placeId, undefined)
  assert.deepEqual(sent!.generationConfig.responseSchema.required, ['reply', 'speech', 'request'])
  assert.ok(!sent!.systemInstruction.parts[0]!.text.includes('Pages of Maropost'))

  // The docs assistant has its own grounding: places are for the store advisor only.
  globalThis.fetch = answering('{"reply":"ok","speech":"ok","placeId":"analytics/profit"}')
  assert.equal((await generateReply('hi', { apiKey: 'k', mode: 'design-system', places: SOME_PLACES })).placeId, undefined)
  assert.ok(!sent!.systemInstruction.parts[0]!.text.includes('Pages of Maropost'))
})

test('the context keeps its own cap, whatever places ride along', async () => {
  let system = ''
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    system = JSON.parse(String(init?.body)).systemInstruction.parts[0].text
    return new Response(JSON.stringify(modelText('{"reply":"ok","speech":"ok","placeId":"none"}')), { status: 200 })
  }) as never
  const context = `${'c'.repeat(3200)}OVERFLOW`
  await generateReply('hi', { apiKey: 'k', context, places: PLACES.map(({ id, label }) => ({ id, label })) })
  assert.ok(system.includes('c'.repeat(3200)) && !system.includes('OVERFLOW'))
  // Every place of the app fits, in a block of a few thousand characters.
  const block = system.slice(system.indexOf('Pages of Maropost'))
  assert.equal(block.split('\n').length - 1, PLACES.length)
  assert.ok(block.length < 6000, `the places block is ${block.length} characters`)
})

test('a request written out by the model comes back on one line; its card button is only ever an offered page', async () => {
  const answering = (body: unknown) => { globalThis.fetch = upstream(200, modelText(JSON.stringify(body))) as never }
  answering({ reply: 'ok', speech: 'ok', request: ' Create a segment of\ncustomers who spent over $500 ', placeId: 'none', card: { headline: 'H', description: 'D', placeId: 'analytics/profit' } })
  const good = await generateReply('hi', { apiKey: 'k', places: SOME_PLACES })
  assert.equal(good.request, 'Create a segment of customers who spent over $500')
  assert.equal(good.card?.placeId, 'analytics/profit')
  answering({ reply: 'ok', speech: 'ok', request: '', placeId: 'none', card: { headline: 'H', description: 'D', placeId: 'https://example.com' } })
  const none = await generateReply('hi', { apiKey: 'k', places: SOME_PLACES })
  assert.equal(none.request, undefined)
  assert.equal(none.card?.placeId, undefined)
})

// ── Figures ──────────────────────────────────────────────────────────────────
const FACTS = 'Revenue: last 7 days $123,869 across 741 orders (prior 7 days $125,142)\n321 SKUs low\nopen rate 45%, click rate 15%\n54,019 total contacts'

test('a figure about the store that nobody gave the model is caught; its own figures, said round, are not', () => {
  for (const fine of [
    'Revenue is $123,869 across 741 orders.',
    'You made about 124 thousand dollars last week.',
    'You have over 300 SKUs running low.',
    'You have about 54 thousand contacts and an open rate of 45%.',
    'Pick one or two orders to look at.',
    'Wait 24 hours, then send it to 10% of your list.',
  ]) assert.deepEqual(unfoundedFigures(fine, FACTS), [], fine)
  assert.deepEqual(unfoundedFigures('You made $98,400 from 512 orders, with a 62% open rate.', FACTS), ['$98,400', '512 orders', '62% open'])
})

test('a figure that follows from the facts is not an invented one', () => {
  const facts = [
    '- Revenue: last 7 days $123,869 across 741 orders (prior 7 days $125,142); last 30 days $536,717 across 3,068 orders',
    '- Orders needing action: 168 awaiting fulfilment, 5 with payment pending, 8 return requests',
    '- Contacts: 54,019 total, 45,250 subscribed',
    'What is 20% of $500?', // the question counts too
  ].join('\n')
  for (const fine of [
    '181 orders need attention: 168 to ship, 5 with payment pending and 8 returns.', 'That is about $167 an order.', 'You get about 106 orders a day.',
    '8,769 contacts are not subscribed.', 'Revenue is $1,273 lower than the week before.', '20% of $500 is $100.', 'Ask your last 50 customers for a review.',
  ]) assert.equal(withoutUnfounded(fine, facts), fine, fine)
  for (const invented of ['You lost $9,200 on returns.', '412 orders are late.', 'Your best day made $41,000.', 'You have 23,500 contacts in Texas.']) assert.equal(withoutUnfounded(invented, facts), '', invented)
})

test('the sentence with the invented figure goes, and advice keeps its numbers', () => {
  assert.equal(withoutUnfounded('Revenue is $123,869 this week. Your best day made $41,000. Restock soon.', FACTS), 'Revenue is $123,869 this week. Restock soon.')
  assert.equal(withoutUnfounded('Offer free shipping over $75. It lifts the average order.', FACTS), 'Offer free shipping over $75. It lifts the average order.')
  assert.equal(withoutUnfounded('Your profit was $12,300.', FACTS), '')
})

test('an answer that was nothing but an invented figure says that it is not known', async () => {
  globalThis.fetch = upstream(200, modelText('{"reply":"Your profit was $12,300.","speech":"About 12 thousand dollars.","placeId":"none","request":""}')) as never
  const answer = await generateReply('what is my profit?', { apiKey: 'k', context: FACTS })
  assert.match(answer.reply, /don’t have that figure/)
  assert.equal(answer.speech, answer.reply)
})

// ── The browser client ───────────────────────────────────────────────────────
import { askGeminiResult } from '../../src/services/geminiClient.ts'

const okBody = { reply: 'Restock the jacket.', speech: 'Restock.', card: { headline: 'H', description: 'D', placeId: 'analytics/profit' }, request: ' Take me to profit ' }
const hangUntilAborted = (_url: unknown, init?: RequestInit) =>
  new Promise<Response>((_, reject) => {
    init?.signal?.addEventListener('abort', () => reject(init.signal?.reason ?? new DOMException('Aborted', 'AbortError')))
  })

test('client: a good reply comes back with its button\'s page, when that page was offered, and its request', async () => {
  globalThis.fetch = (async () => new Response(JSON.stringify(okBody), { status: 200 })) as never
  const result = await askGeminiResult('hi', [], { places: SOME_PLACES })
  assert.ok(result.ok)
  assert.equal(result.ok && result.reply.card?.placeId, 'analytics/profit')
  assert.equal(result.ok && result.reply.request, 'Take me to profit')
  const unasked = await askGeminiResult('hi')
  assert.equal(unasked.ok && unasked.reply.card?.placeId, undefined)
})

test('client: the places go out with the question, and only an offered place comes back', async () => {
  let body: { places?: unknown } = {}
  const answering = (placeId: unknown) => (async (_url: unknown, init?: RequestInit) => {
    body = JSON.parse(String(init?.body))
    return new Response(JSON.stringify({ reply: 'Under Analytics.', speech: 'Analytics.', placeId }), { status: 200 })
  }) as never
  globalThis.fetch = answering('analytics/profit')
  const named = await askGeminiResult('where is profit?', [], { places: SOME_PLACES })
  assert.deepEqual(body.places, SOME_PLACES)
  assert.equal(named.ok && named.reply.placeId, 'analytics/profit')
  // A place needs no card to come back.
  assert.equal(named.ok && named.reply.card, undefined)
  for (const other of ['settings/billing', 'none', 7, null]) {
    globalThis.fetch = answering(other)
    const result = await askGeminiResult('hi', [], { places: SOME_PLACES })
    assert.equal(result.ok && result.reply.placeId, undefined, String(other))
  }
  // Nothing offered, nothing accepted.
  globalThis.fetch = answering('analytics/profit')
  const unasked = await askGeminiResult('hi')
  assert.equal(unasked.ok && unasked.reply.placeId, undefined)
})

test('client: 429 and 504 are "busy"; other failures are "offline"', async () => {
  for (const [status, expected] of [[429, 'busy'], [504, 'busy'], [502, 'offline'], [503, 'offline']] as const) {
    globalThis.fetch = (async () => new Response('{}', { status })) as never
    const result = await askGeminiResult('hi')
    assert.deepEqual(result.ok ? null : result.failure, expected, String(status))
  }
  globalThis.fetch = (async () => { throw new TypeError('network down') }) as never
  const result = await askGeminiResult('hi')
  assert.deepEqual(result.ok ? null : result.failure, 'offline')
})

test('client: a request that never answers resolves as "busy" — the composer cannot hang', async () => {
  globalThis.fetch = hangUntilAborted as never
  const result = await askGeminiResult('hi', [], { timeoutMs: 30 })
  assert.deepEqual(result.ok ? null : result.failure, 'busy')
})

test('client: Stop is rethrown as an abort — it is not a timeout and not a failure card', async () => {
  globalThis.fetch = hangUntilAborted as never
  const stop = new AbortController()
  const pending = askGeminiResult('hi', [], { signal: stop.signal, timeoutMs: 5_000 })
  setTimeout(() => stop.abort(), 20)
  await assert.rejects(pending, (err: unknown) => err instanceof DOMException && err.name === 'AbortError')
})
