import { afterEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { BRAND_FONTS } from '../../src/storeMaker/aiAnswers.ts'
import { SHOP_KINDS } from '../../src/storeMaker/looks.ts'
import { ART_SHAPES } from '../../src/storeMaker/productArt.ts'

register('../support/appImports.mjs', import.meta.url)
const { answerStoreBrief, ART_IDS, BODY_FONTS, HEADING_FONTS, KIND_IDS } = await import('../../src/server/storeBrief.ts')

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

/** Answers every request with `text`, and keeps what was sent. */
function upstream(text: string, status = 200) {
  const sent: { url: string; body: { systemInstruction: { parts: { text: string }[] }; contents: { parts: { text: string }[] }[]; generationConfig: { responseSchema: { required: string[] } } } }[] = []
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    sent.push({ url, body: JSON.parse(String(init.body)) })
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status })
  }) as typeof fetch
  return sent
}
const status = (expected: number) => (err: { status?: number }) => err.status === expected

test('the server’s lists are the app’s', () => {
  assert.deepEqual(KIND_IDS, [...SHOP_KINDS])
  assert.deepEqual([...ART_IDS, 'set'], [...ART_SHAPES], 'a set is drawn from its parts, so the AI is not offered it')
  for (const font of [...HEADING_FONTS, ...BODY_FONTS]) assert.ok(BRAND_FONTS.includes(font), font)
})

test('each task is asked with its own shape, and the answer comes back as it is', async () => {
  const sent = upstream('{"name":"none","product":"mugs"}')
  assert.deepEqual(await answerStoreBrief('idea', { idea: 'mugs' }, { apiKey: 'k' }), { name: 'none', product: 'mugs' })
  assert.ok(sent[0]!.body.generationConfig.responseSchema.required.includes('buyers'))
  await answerStoreBrief('brand', { name: 'Oddfire' }, { apiKey: 'k' })
  assert.ok(sent[1]!.body.generationConfig.responseSchema.required.includes('headingFont'))
  await answerStoreBrief('edit', { message: 'shorter headline' }, { apiKey: 'k' })
  assert.deepEqual(sent[2]!.body.generationConfig.responseSchema.required, ['about', 'edits', 'feature', 'missing'])
  assert.equal(sent[1]!.body.contents[0]!.parts[0]!.text, '{"name":"Oddfire"}', 'the merchant’s words are the message, never the instruction')
  assert.ok(!sent[1]!.body.systemInstruction.parts[0]!.text.includes('Oddfire'))
})

test('no key, an unknown task, too much to read and a broken answer each say so', async () => {
  await assert.rejects(answerStoreBrief('idea', { idea: 'x' }, { apiKey: undefined }), status(503))
  await assert.rejects(answerStoreBrief('poem', { idea: 'x' }, { apiKey: 'k' }), status(400))
  await assert.rejects(answerStoreBrief('idea', { idea: 'x'.repeat(7000) }, { apiKey: 'k' }), status(400))
  await assert.rejects(answerStoreBrief('idea', undefined, { apiKey: 'k' }), status(400))
  upstream('{"name":"Odd')
  await assert.rejects(answerStoreBrief('idea', { idea: 'x' }, { apiKey: 'k' }), status(502))
  upstream('busy', 503)
  await assert.rejects(answerStoreBrief('idea', { idea: 'x' }, { apiKey: 'k' }), status(429))
})
