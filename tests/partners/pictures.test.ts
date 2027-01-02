// The sample partners' pictures (src/partners/pictures.ts): each one named has its file, and an uploaded one is never
// put aside for it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import type { ListedAgency } from '../../src/partners/directory.ts'
import { listedAgencies, workToShow } from '../../src/partners/directory.ts'
import { appPictures, shopPicture, storePicture, withLogo, withPicture, workPicture } from '../../src/partners/pictures.ts'
import { isCustomer } from '../../src/partners/referrals.ts'
import { ALL_PARTNERS, PARTNER_COMPANIES, seedRecord } from '../../src/partners/seeds.ts'
import { blankTheme, newTheme } from '../../src/partners/themes.ts'

const records = ALL_PARTNERS.map((company) => ({ company, ...seedRecord(company.id, new Date(2026, 11, 31, 10)) }))
const apps = records.flatMap((record) => record.apps)
const agencies = listedAgencies(records.flatMap(({ company, profile }) => (profile ? [{ company, profile }] : [])))
const there = (src: string | undefined) => assert.ok(src?.startsWith('/') && existsSync(`public${src}`), `${src} is missing`)

test('every sample app that has pictures shows two, each with its line and its words in full, and a logo', () => {
  for (const app of apps.filter((one) => one.pictures.length)) {
    const shown = appPictures(app)
    assert.equal(shown.length, 2, app.name)
    for (const { src, line, alt } of shown) { there(src); assert.ok(line && alt, app.name) }
    there(app.look.logo)
  }
})

test('a picture a partner uploaded shows, at its place among the sample ones', () => {
  const slotwise = apps.find(({ id }) => id === '1042')!
  const sources = (...pictures: string[]) => appPictures({ ...slotwise, pictures }).map(({ src }) => src)
  const [first, second] = sources('art:calendar', 'art:list')
  assert.deepEqual(sources('art:calendar', 'art:list', 'data:,x'), [first, second, 'data:,x'])
  assert.deepEqual(sources('art:list', 'art:calendar'), [second, first], 'put in another order')
  assert.deepEqual(sources('data:,x', 'art:list'), ['data:,x', second], 'the main one was taken out')
  assert.deepEqual(sources('art:calendar', 'art:list', 'art:settings'), [first, second], 'a drawing with no picture in its place')
  assert.deepEqual(sources('data:,x'), ['data:,x'])
  assert.ok(appPictures({ id: '1999', look: { hue: 'sky' }, pictures: ['art:calendar'] })[0]!.src.startsWith('data:image/svg+xml'), 'an app of one’s own keeps its drawing')
})

test('a store keeps its picture when its name is put right', () => {
  const work = agencies[0]!.fields.work[0]!
  assert.equal(workPicture({ ...work, store: `${work.store} Ltd` }), workPicture(work))
  assert.equal(workPicture({ store: 'Ashgrove Interiors', picture: 'art:rooms', hue: 'amber' }), '/partners/stores/ashgrove-interiors.jpg', 'a record from before the pictures')
})

test('what a partner uploaded for a store is the one that shows', () => {
  const app = apps[0]!
  assert.equal(storePicture({ ...app, pictures: [] }), '')
  assert.equal(workPicture({ store: 'Vitaheal', picture: 'data:image/png;base64,AAAA', hue: 'sky' }), 'data:image/png;base64,AAAA')
  assert.equal(withLogo('1999', { hue: 'sky', icon: 'zap' }).logo, undefined, 'an app somebody added')
  assert.ok(workPicture({ store: 'A shop nobody drew', picture: 'art:storefront', hue: 'sky' }).startsWith('data:image/svg+xml'))
})

test('every agency in the directory has pictures of its stores, and a store that speaks well of it', () => {
  assert.ok(agencies.length > 5)
  for (const agency of agencies) {
    for (const work of agency.fields.work) there(workPicture(work))
    assert.ok(workToShow(agency)?.said, agency.company.name)
  }
})

test('an agency is shown with the store that speaks well of it; without one, with its first', () => {
  const agency = agencies.find(({ company }) => company.id === 'larkfield')!
  const only = (store: string, rating = 5): ListedAgency => ({ ...agency, profile: { ...agency.profile, reviews: agency.profile.reviews.filter((one) => one.store === store).map((one) => ({ ...one, rating })) } })
  assert.equal(workToShow(only('Lumos Home'))?.work.store, 'Lumos Home')
  assert.deepEqual(workToShow(only('Lumos Home', 2)), { work: agency.fields.work[0], said: '' }, 'a poor review is not quoted')
  assert.equal(workToShow({ ...agency, fields: { ...agency.fields, work: [] } }), undefined)
})

test('every sample theme shows its home page and a mark of its own; one somebody sends in keeps what it has', () => {
  const themes = records.flatMap((record) => record.themes)
  assert.equal(themes.length, 4)
  for (const theme of themes) { there(theme.picture); there(theme.look.logo) }
  const own = newTheme('999', { ...blankTheme(), name: 'Mine', industry: 'Wholesale', summary: 'Plain', version: '1.0.0', file: { name: 'mine.zip', size: 1 } }, '2026-12-31')
  assert.equal(withPicture(own), own)
  const before = { ...themes[0]!, picture: 'art:rooms', look: { hue: 'green' as const, icon: 'palette' } }
  assert.equal(withPicture(before).picture, themes[0]!.picture, 'a record a browser kept from before')
})

test('a customer of a partner one can open shows what its shop sells', () => {
  const customers = PARTNER_COMPANIES.flatMap(({ id }) => seedRecord(id, new Date(2026, 11, 31)).referrals.filter(isCustomer))
  assert.ok(customers.length >= 8)
  for (const { company } of customers) there(shopPicture(company))
})

test('every partner has a logo', () => {
  for (const { company } of records) there(company.look.logo)
})

test('every shop that left a review has a picture', () => {
  const shops = new Set(records.flatMap(({ apps: made, profile }) => [...made.flatMap((app) => app.reviews), ...(profile?.reviews ?? [])]).map((review) => review.store))
  for (const store of shops) there(shopPicture(store))
})
