import { test } from 'node:test'
import assert from 'node:assert/strict'
import { brandFor, changeBrand, swatchesOf, wantsAnotherLook, type Brand } from '../../src/storeMaker/brand.ts'
import { cleanHex, colorName, colorsNamedIn, hueGap, mainColors, pairs, paletteFrom, paletteFromPhotos, readable } from '../../src/storeMaker/colors.ts'
import { readIdea } from '../../src/storeMaker/idea.ts'
import { FEELS, LOOKS, SHOP_KINDS, looksFor } from '../../src/storeMaker/looks.ts'
import { BRAND_FONTS } from '../../src/storeMaker/aiAnswers.ts'
import { IDEAS } from './ideas.ts'

const NONE = { names: [], buyers: [] }
const brandOf = (idea: string, index = 0, colors: string[] = [], photoColors: string[] = []) => brandFor({ ...readIdea(idea), photoColors, ideas: NONE }, index, colors)

/** Every text a brand is drawn with can be read on what it is drawn on. */
function assertReadable(brand: Brand, what: string) {
  for (const { on, text, ratio } of pairs(brand.palette)) assert.ok(ratio >= 4.5, `${what}: ${text} on ${on} is ${ratio.toFixed(2)}`)
}

test('warmer and cooler: never by way of a colour nobody asked for', () => {
  const toBlue = (hex: string) => hueGap(hex, '#1a6fd1')
  // An orange with a blue accent: the blue leads. With no cool colour, it takes one.
  const orange = changeBrand(brandOf(IDEAS[0]!), 'use orange and blue')!.brand
  assert.ok(toBlue(changeBrand(orange, 'make the colors cooler')!.brand.palette.main) < 40)
  const warm = changeBrand(brandOf(IDEAS[0]!), 'use orange and yellow')!.brand
  for (const ask of ['make the colors cooler', 'something for the winter, colder colors']) {
    const next = changeBrand(warm, ask)!.brand
    assertReadable(next, ask)
    assert.ok(toBlue(next.palette.main) < 40, `${ask}: ${colorName(next.palette.main)}`)
  }
  const navy = changeBrand(brandOf(IDEAS[0]!), 'use navy and teal')!.brand
  assert.ok(hueGap(changeBrand(navy, 'warmer')!.brand.palette.main, '#d9622b') < 40)
})

test('every idea gets a whole, readable brand without the AI', () => {
  for (const idea of IDEAS) {
    for (let index = 0; index < LOOKS.length; index++) {
      const brand = brandOf(idea, index)
      for (const [key, value] of Object.entries(brand)) assert.ok(typeof value !== 'string' || value.trim(), `${idea}: ${key} is empty`)
      assert.ok(BRAND_FONTS.includes(brand.headingFont) && BRAND_FONTS.includes(brand.bodyFont))
      assertReadable(brand, idea)
    }
  }
})

test('looks: every kind and feel has the whole list once, its own feel first', () => {
  for (const kind of SHOP_KINDS) {
    for (const feel of FEELS) {
      const looks = looksFor(kind, feel)
      assert.equal(new Set(looks.map((look) => look.id)).size, LOOKS.length)
      assert.equal(looks[0]!.feel, feel)
    }
  }
})

test('the next look is a different one', () => {
  const [first, second] = [brandOf(IDEAS[1]!, 0), brandOf(IDEAS[1]!, 1)]
  assert.notEqual(first.palette.main, second.palette.main)
  assert.ok(wantsAnotherLook('Try another look'))
  assert.ok(wantsAnotherLook('hmm, something else?'))
  assert.ok(!wantsAnotherLook('Make it bolder'))
})

test('any two colors make a readable palette', () => {
  for (let hue = 0; hue < 360; hue += 15) {
    for (const lightness of [8, 30, 50, 70, 92]) {
      const hex = `#${[0, 8, 4].map((n) => {
        const k = (n + hue / 30) % 12
        const a = 0.9 * Math.min(lightness / 100, 1 - lightness / 100)
        return Math.round(255 * (lightness / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0')
      }).join('')}`
      for (const { ratio, on, text } of pairs(paletteFrom(hex))) assert.ok(ratio >= 4.5, `${hex}: ${text} on ${on} is ${ratio.toFixed(2)}`)
    }
  }
})

test('a palette that already reads well is left as it was picked', () => {
  for (const look of LOOKS) {
    const { main, soft, paper } = readable(look.palette)
    assert.deepEqual({ main, soft, paper }, { main: look.palette.main, soft: look.palette.soft, paper: look.palette.paper }, look.id)
  }
})

test('colors by name: the longest name wins, in the order they are said', () => {
  assert.deepEqual(colorsNamedIn('sky blue with a little burnt orange, not brown').map((c) => c.name), ['Sky blue', 'Burnt orange', 'Brown'])
  assert.deepEqual(colorsNamedIn('nothing about it'), [])
  assert.equal(colorName('#2438c9'), 'Cobalt')
  assert.equal(colorName('#ffffff'), 'White')
  assert.equal(cleanHex('#ABC'), '#aabbcc')
  assert.equal(cleanHex('red'), null)
})

/** A picture of `parts`: each a colour and how many pixels it covers. */
const photo = (...parts: [number, number, number, number][]) => parts.flatMap(([r, g, b, n]) => Array.from({ length: n }, () => [r, g, b, 255])).flat()

test('photo colors: what stands out wins over the white table and the gray wall', () => {
  const colors = mainColors(photo([250, 250, 248, 6000], [128, 128, 130, 2000], [180, 70, 42, 900], [40, 70, 200, 500], [255, 0, 255, 4]))
  assert.equal(colors.length, 2)
  assert.ok(hueGap(colors[0]!, '#b4462a') < 6)
  assert.ok(hueGap(colors[1]!, '#2846c8') < 6)
  assert.deepEqual(mainColors(photo([240, 240, 240, 500], [20, 20, 20, 500])), [], 'a photo without color has none to give')
  assert.equal(paletteFromPhotos([]), null)
})

test('photo colors: the strongest is the brand’s, and only what is in a photo is said to be', () => {
  // A taupe sofa, a terracotta bed, a sage bed.
  const rooms = paletteFromPhotos(['#95846b', '#b5613f', '#8a9478'])!
  assert.ok(hueGap(rooms.palette.main, '#b5613f') < 4)
  assert.ok(rooms.whole)
  assert.ok(['#95846b', '#8a9478'].some((hex) => hueGap(rooms.palette.pop, hex) < 12))
  const one = paletteFromPhotos(['#b5613f'])!
  assert.equal(one.whole, false, 'the second color was worked out, not found')
  const pale = paletteFromPhotos(['#f3c6c4', '#1d5a34'])!
  assert.ok(hueGap(pale.palette.main, '#1d5a34') < 4, 'a pale color is not the brand’s own when there is a stronger one')
})

test('a brand on photo colors keeps them, and says where they are from', () => {
  const brand = brandOf(IDEAS[1]!, 0, [], ['#b4462a', '#2846c8'])
  assert.equal(brand.source, 'photos')
  assert.ok(hueGap(brand.palette.main, '#b4462a') < 4)
  assert.ok(hueGap(brand.palette.pop, '#2846c8') < 4)
  assertReadable(brand, 'photos')
})

test('each thing a merchant can ask for changes the brand, and the result can be read', () => {
  const brand = brandOf(IDEAS[1]!)
  const cases: [ask: string, check: (next: Brand) => boolean][] = [
    ['Call it Oddfire', (next) => next.name === 'Oddfire' && next.palette === brand.palette],
    ['change the name to Blue Door please', (next) => next.name === 'Blue Door' && next.palette === brand.palette],
    ['Make it bolder', (next) => next.palette.main !== brand.palette.main],
    ['Make it calmer', (next) => next.palette.main !== brand.palette.main],
    ['a bit darker', (next) => next.palette.main !== brand.palette.main],
    ['warmer', (next) => next.palette.main !== brand.palette.main],
    ['use navy and mustard', (next) => hueGap(next.palette.main, '#172a5a') < 4 && hueGap(next.palette.pop, '#e3a21a') < 4 && next.source === 'words'],
    ['make the accent pink', (next) => next.palette.main === brand.palette.main && hueGap(next.palette.pop, '#f06ba8') < 4],
    ['a cream background', (next) => next.palette.main === brand.palette.main && next.palette.soft !== brand.palette.soft],
    ['round corners', (next) => next.corner === 'round'],
    ['sharper corners and a sans font', (next) => next.corner === 'sharp' && next.headingFont === 'Bricolage Grotesque'],
    ['more premium', (next) => next.headingFont === 'Instrument Serif'],
    ['another font', (next) => next.headingFont !== brand.headingFont],
  ]
  for (const [ask, check] of cases) {
    const result = changeBrand(brand, ask)
    assert.ok(result, `"${ask}" was not followed`)
    assert.ok(check(result.brand), `"${ask}" gave ${JSON.stringify(result.brand)}`)
    assert.match(result.said, /^Done: .+\.$/)
    assertReadable(result.brand, ask)
  }
})

test('one color can be moved without the others', () => {
  const brand = changeBrand(brandOf(IDEAS[1]!), 'use navy and pink')!.brand
  const next = changeBrand(brand, 'make the pink punchier')!
  assert.equal(next.brand.palette.main, brand.palette.main)
  assert.notEqual(next.brand.palette.pop, brand.palette.pop)
  assert.ok(hueGap(next.brand.palette.pop, brand.palette.pop) < 6, 'it is still that pink')
  assert.equal(next.said, 'Done: the pink is punchier.')
})

test('"no blue" takes the blue out', () => {
  const brand = changeBrand(brandOf(IDEAS[1]!), 'use cobalt and mustard')!.brand
  const next = changeBrand(brand, 'nice, but no blue please')!.brand
  assert.ok(hueGap(next.palette.main, '#1f55d6') > 50 && hueGap(next.palette.pop, '#1f55d6') > 50)
})

test('a message that asks for nothing changes nothing', () => {
  const brand = brandOf(IDEAS[1]!)
  for (const text of ['what is the weather', 'hmm', 'how much does it cost?']) assert.equal(changeBrand(brand, text), null, text)
})

test('the swatches name the colors', () => {
  const named = swatchesOf(brandOf(IDEAS[1]!))
  assert.deepEqual(named.map((swatch) => swatch.job), ['main', 'pop', 'soft', 'ink', 'paper'])
  assert.equal(named[0]!.name, 'Terracotta')
})
