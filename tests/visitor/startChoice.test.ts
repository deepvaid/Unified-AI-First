// The link's first screen asks how to start once per tab (src/visitor/startChoice.ts): kept for the tab,
// remembered for the page when the browser blocks storage, and forgotten by "Not you?".
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { START_CHOSEN_KEY, forgetStartChoice, markStartChosen, startChosen } from '../../src/visitor/startChoice.ts'

function tab() {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value) },
    removeItem: (key: string) => { data.delete(key) },
  }
}

const blocked = {
  getItem: (): string | null => { throw new Error('blocked') },
  setItem: () => { throw new Error('blocked') },
  removeItem: () => { throw new Error('blocked') },
}

test('a new tab has not chosen; choosing is kept for the tab', () => {
  const storage = tab()
  forgetStartChoice(storage)
  assert.equal(startChosen(storage), false)
  markStartChosen(storage)
  assert.equal(startChosen(storage), true)
  assert.equal(storage.data.get(START_CHOSEN_KEY), '1')
})

test('"Not you?" forgets the choice, so the first screen asks again', () => {
  const storage = tab()
  markStartChosen(storage)
  forgetStartChoice(storage)
  assert.equal(startChosen(storage), false)
  assert.equal(storage.data.has(START_CHOSEN_KEY), false)
})

test('a browser that blocks storage still remembers the choice for the page', () => {
  forgetStartChoice(blocked)
  assert.equal(startChosen(blocked), false)
  markStartChosen(blocked)
  assert.equal(startChosen(blocked), true)
  forgetStartChoice(blocked)
  assert.equal(startChosen(blocked), false)
})
