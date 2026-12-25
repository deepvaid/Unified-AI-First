// How a sign-up form's background is painted, in the form builder, its preview and the Forms list.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)

const { formBackground } = await import('@/stores/useForms')

test('words are dark on a light background color and light on a dark one', () => {
  assert.deepEqual(formBackground({ backgroundType: 'color', backgroundColor: '#FFFFFF', backgroundImage: '' }), { background: '#FFFFFF', dark: false })
  assert.equal(formBackground({ backgroundType: 'color', backgroundColor: '#1A1A2E', backgroundImage: '' }).dark, true)
})

test('an image with no address yet keeps the background color and its words', () => {
  for (const backgroundImage of ['', '  ']) {
    assert.deepEqual(formBackground({ backgroundType: 'image', backgroundColor: '#FFFFFF', backgroundImage }), { background: '#FFFFFF', dark: false })
  }
})

test('an image is dimmed under light words, whatever its address holds', () => {
  const { background, dark } = formBackground({ backgroundType: 'image', backgroundColor: '#FFFFFF', backgroundImage: 'https://example.com/a (1).jpg' })
  assert.equal(dark, true)
  assert.match(background, /^linear-gradient\(.*url\("https:\/\/example\.com\/a \(1\)\.jpg"\)/)
})
