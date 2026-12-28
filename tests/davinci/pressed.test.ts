// The person's own bubble: the words on the button they pressed, and else what they said.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pressedWords } from '../../src/davinci/pressed.ts'

test('a pressed button shows its own words, and a typed message what was typed', () => {
  const request = 'Make a draft order for “olivia.murphy4@gmail.com” with 2 × “Brass Bell”'
  const asked = { role: 'assistant' as const, text: 'Which one is it?', componentData: [{ type: 'intentCards', props: {
    quickReplies: [{ label: 'olivia.murphy4@gmail.com · Dec 24', value: request }],
    cards: [{ type: 'job', props: { items: [{ title: 'Urban Helmet, Sand', act: { kind: 'answer', request: 'Put “Urban Helmet Sand” at $59' } }] } }],
  } }] }
  const said = (text: string) => pressedWords([asked, { role: 'user', text }], 1)
  assert.equal(said(request), 'olivia.murphy4@gmail.com · Dec 24')
  assert.equal(said('Put “Urban Helmet Sand” at $59'), 'Urban Helmet, Sand')
  assert.equal(said('the sand one'), 'the sand one')
  assert.equal(pressedWords([{ role: 'user', text: request }], 0), request)
})
