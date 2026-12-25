// The rehearsed shop: from its first sentence to an open store by pressing buttons, with no AI at all.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { register } from 'node:module'
import { answers } from '../../src/storeMaker/conversation.ts'
import { colorName, colorsTogether, paletteFromPhotos } from '../../src/storeMaker/colors.ts'
import { SAMPLE_HERO, SAMPLE_IDEA, SAMPLE_PHOTOS, SAMPLE_SET, isSampleIdea } from '../../src/storeMaker/sample.ts'

register('../support/appImports.mjs', import.meta.url)
const memory = new Map<string, string>()
let asked = 0
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => void memory.set(key, value), removeItem: (key: string) => void memory.delete(key),
    key: (index: number) => [...memory.keys()][index] ?? null, get length() { return memory.size },
  },
  fetch: async () => { asked++; throw new Error('offline') },
})
const { createPinia, setActivePinia } = await import('pinia')
const { useStoreMakerStore } = await import('@/stores/useStoreMaker')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useStoreThemesStore } = await import('@/stores/useStoreThemes')

test('pressing the first answer each time makes the whole store, and never asks the AI', async () => {
  setActivePinia(createPinia())
  const maker = useStoreMakerStore()
  maker.setPace(0)
  const id = maker.start('2000290', SAMPLE_IDEA, SAMPLE_PHOTOS)
  const now = () => maker.find('2000290', id)!
  while (maker.working[id]) await new Promise((resolve) => setTimeout(resolve, 1))
  const pressed: string[] = []
  while (now().asking !== 'launch') {
    assert.ok(pressed.length < 8, pressed.join(' | '))
    const [answer] = answers(now().asking!, now())
    pressed.push(answer!.label)
    await maker.say('2000290', id, answer!.text)
  }
  assert.equal(asked, 0)
  assert.equal(pressed.length, 5, pressed.join(' | '))
  const brief = now()
  assert.deepEqual([brief.name, brief.brand!.tagline, brief.brand!.source], ['Oddfire', 'Color, straight from the kiln', 'photos'])
  assert.deepEqual(brief.catalog.map(({ name, price, stock, option }) => [name, price, stock, option?.values.join(' ') ?? '']), [
    ['Mug', 28, 40, 'Sunset Meadow Ocean'], ['Bowl', 34, 20, ''], ['Vase', 62, 12, ''], ['Mug and Bowl Set', 55, null, ''],
  ])
  assert.ok(brief.catalog.filter((item) => !item.parts).every((item) => item.photoIds.length && item.description.length > 40))
  const channel = maker.channelOf(brief)!
  const products = useCommerceStore().products.filter((product) => product.channelIds?.includes(channel.id))
  assert.deepEqual(products.map((product) => product.imageUrls?.[0]), ['mug-1', 'bowl-1', 'vase-1', 'set'].map((name) => `/storefront/oddfire/${name}.jpg`))
  assert.equal(useStoreThemesStore().publishedThemeFor(channel.id)!.templates.home.find((section) => section.kind === 'image-banner')!.settings.image, SAMPLE_HERO)
})

test('its photos are in the project, and any other idea is not it', () => {
  for (const url of [...SAMPLE_PHOTOS.map((photo) => photo.url), SAMPLE_HERO, SAMPLE_SET]) assert.ok(existsSync(new URL(`../../public${url}`, import.meta.url)), url)
  assert.equal(isSampleIdea('Oddfire is a pottery studio.'), false)
})

test('one colour unlike the rest is kept from a set of photos, and becomes the second of the pair', () => {
  const together = colorsTogether(SAMPLE_PHOTOS.map((photo) => photo.colors))
  const { palette } = paletteFromPhotos(together)!
  assert.deepEqual([colorName(palette.main), colorName(palette.pop)], ['Apricot', 'Powder blue'])
  // Nothing unlike the rest: strongest first, near-twins once, as ever.
  assert.deepEqual(colorsTogether([['#b5472b', '#9c4221'], ['#b5482c']]), ['#b5472b'])
})
