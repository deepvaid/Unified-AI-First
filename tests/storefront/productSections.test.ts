import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ingredientCards } from '../../src/storefront/productContent.ts'
import {
  benefitsFor,
  comparisonMark,
  comparisonRows,
  ingredientsFor,
  quotesFor,
  reviewsInSections,
  storyFor,
  withProductName,
} from '../../src/storefront/productSections.ts'
import { createBlock, createSection, sectionCatalog } from '../../src/storefront/themeSections.ts'
import { VITAHEAL_THEME_TEMPLATES, vitahealProducts } from '../../src/storefront/vitahealDemo.ts'

// The storytelling sections (2026-12-11, after Shopify's Flawless › Heal preset, from
// Rubbecca's feedback that the Vitaheal store lacked a supplement brand's depth): what
// each draws for a product, and that every product Vitaheal sells has something to show.

const products = vitahealProducts()
const byName = (name: string) => products.find((p) => p.name === name)!
const sold = products.filter((p) => !p.hiddenFromStorefront)
const product = (id: string) => VITAHEAL_THEME_TEMPLATES.product.find((s) => s.id === id)!

test('{product} in a title is the product’s name; off a product page the token goes and the words close up', () => {
  assert.equal(withProductName('Why {product}', 'Unwind'), 'Why Unwind')
  assert.equal(withProductName('{product}, explained', 'Clear Focus'), 'Clear Focus, explained')
  assert.equal(withProductName('What’s in {product}', undefined), 'What’s in')
  assert.equal(withProductName('{product}, explained', undefined), 'explained', 'a leading token takes its comma with it')
  assert.equal(withProductName('Our promise', 'Unwind'), 'Our promise')
})

test('ingredient cards read the facts panel: the form apart from the name, Daily Values where established, no nutrition lines', () => {
  const unwind = ingredientCards(byName('Unwind').detail!.supplementFacts)
  assert.deepEqual(unwind, [
    { name: 'Magnesium', form: 'As magnesium bisglycinate', amount: '200 mg', dailyValue: '48% Daily Value' },
    { name: 'Glycine', form: '', amount: '3 g', dailyValue: '' },
    { name: 'L-theanine', form: '', amount: '200 mg', dailyValue: '' },
    { name: 'Lemon balm leaf extract', form: '', amount: '150 mg', dailyValue: '' },
  ])
  // Calories, fat and protein are the panel's nutrition lines, not ingredients.
  assert.deepEqual(ingredientCards(byName('Collagen+').detail!.supplementFacts).map((c) => c.name), ['Vitamin C', 'Hydrolyzed collagen peptides'])
  assert.deepEqual(ingredientCards(byName('Plant Protein').detail!.supplementFacts).map((c) => c.name), ['Pea and rice protein isolate'])
  // Nasal Strips has no facts panel, so its page has no ingredient cards.
  assert.deepEqual(ingredientsFor(byName('Nasal Strips')), [])
  assert.deepEqual(ingredientCards(undefined), [])
})

test('every product Vitaheal sells has its own story and three benefits; a kit or refill tells its product’s', () => {
  for (const p of sold) {
    const story = storyFor(p)
    assert.ok(story?.title && story.body, `${p.name} has a story`)
    assert.equal(story!.image, p.imageUrls![1], `${p.name}'s story shows its second photo`)
    assert.equal(p.detail!.benefits!.length, 3, `${p.name} has three benefits`)
    for (const benefit of p.detail!.benefits!) assert.ok(benefit.icon && benefit.title && benefit.text, `${p.name}: ${benefit.title}`)
  }
  // The stories differ from product to product.
  const titles = new Set(sold.filter((p) => !['Unwind Starter Kit', 'Balance Refill'].includes(p.name)).map((p) => p.detail!.story!.title))
  assert.equal(titles.size, sold.length - 2)
  assert.deepEqual(byName('Unwind Starter Kit').detail!.story, byName('Unwind').detail!.story)
  assert.deepEqual(byName('Balance Refill').detail!.benefits, byName('Balance').detail!.benefits)
  // Every supplement with a facts panel has ingredient cards.
  for (const p of sold.filter((x) => x.detail!.supplementFacts)) assert.ok(ingredientsFor(p).length > 0, `${p.name} has ingredient cards`)
})

test('a section that reads the product draws its data; one that reads its blocks draws those; nothing found, nothing drawn', () => {
  const unwind = byName('Unwind')
  const pillars = product('vitaheal-product-benefits')
  assert.deepEqual(benefitsFor(pillars, unwind).map((b) => b.title), ['An evening ritual', 'Nothing hidden', 'Refill, don’t rebuy'])
  assert.deepEqual(benefitsFor(pillars, null), [], 'off a product page a product section has nothing')
  // A new pillars section reads its own three starter features.
  const own = createSection('benefit-pillars')
  assert.equal(own.settings.source, undefined)
  assert.equal(benefitsFor(own, unwind).length, 3)

  const reviews = product('vitaheal-product-reviews')
  assert.deepEqual(quotesFor(reviews, unwind).map((q) => q.author), ['Rachel M.', 'Daniel K.', 'Anita S.'])
  const quotes = { ...createSection('testimonials', { count: 1 }), blocks: [createBlock('quote', { text: 'Lovely.', author: 'Sam P.', rating: 7 }), createBlock('quote', { text: 'Second.', author: 'Al B.' })] }
  assert.deepEqual(quotesFor(quotes, null).map((q) => [q.text, q.rating]), [['Lovely.', 5]], 'as many as its count, stars kept to 5')
  assert.equal(storyFor({ name: 'Plain', detail: {} }), null)
})

test('the buy box leaves out the reviews only while a shown testimonials section reads the product', () => {
  assert.equal(reviewsInSections(VITAHEAL_THEME_TEMPLATES.product), true)
  assert.equal(reviewsInSections(VITAHEAL_THEME_TEMPLATES.product.map((s) => (s.kind === 'testimonials' ? { ...s, hidden: true } : s))), false)
  assert.equal(reviewsInSections([createSection('testimonials')]), false, 'quotes of its own are not the product’s reviews')
  assert.equal(reviewsInSections(undefined), false)
})

test('the comparison is Vitaheal beside two generic columns, never a named brand, and says only what the store says of itself', () => {
  const table = product('vitaheal-product-compare')
  assert.deepEqual([table.settings.ourLabel, table.settings.firstLabel, table.settings.secondLabel], ['Vitaheal', 'Typical store brand', 'Typical gummy'])
  const rows = comparisonRows(table)
  assert.deepEqual(rows.map((r) => r.feature), [
    'Every batch tested by an independent lab',
    'The amount of every ingredient on the label',
    'Refills, so one can lasts for years',
    'Skip or pause a subscription anytime',
    'Made in',
  ])
  assert.deepEqual(rows.map((r) => r.values[0]), ['Yes', 'Yes', 'Yes', 'Yes', 'Sweden'])
  assert.deepEqual(['Yes', ' no ', 'Sweden', ''].map(comparisonMark), ['yes', 'no', 'text', 'text'])
  assert.deepEqual(comparisonRows({ blocks: [createBlock('comparison-row', { feature: '' })] }), [], 'a row without a point is left out')
})

test('the home page and the product page share the store’s FAQ, figures and promises; every new kind is in the catalogue with a component name', () => {
  const faq = product('vitaheal-product-faq')
  assert.equal(faq.blocks!.length, 6)
  assert.equal(faq.settings.link, '/page/faq')
  assert.deepEqual(product('vitaheal-product-stats').blocks!.map((b) => b.settings.value), ['100%', '16', '30 days'])
  assert.equal(product('vitaheal-product-marquee').blocks!.length, 5)
  for (const kind of ['marquee', 'product-story', 'benefit-pillars', 'ingredient-cards', 'comparison-table', 'stats-strip', 'faq']) {
    const def = sectionCatalog.find((d) => d.kind === kind)!
    assert.equal(def.drawing, 'sections', `${kind} is the sections drawing's`)
  }
})
