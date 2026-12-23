import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fromOwnPage, refusal, visitorLimiter, visitorOf } from '../../src/server/guard.ts'

test('only a page on the same address is answered', () => {
  assert.equal(fromOwnPage({ origin: 'https://demo.example.com', host: 'demo.example.com' }), true)
  assert.equal(fromOwnPage({ origin: 'http://localhost:5173', host: 'localhost:5173' }), true)
  assert.equal(fromOwnPage({ origin: 'https://preview.example.com', 'x-forwarded-host': 'preview.example.com', host: 'internal' }), true, 'behind the host’s proxy')
  assert.equal(fromOwnPage({ origin: 'https://elsewhere.example', host: 'demo.example.com' }), false)
  assert.equal(fromOwnPage({ origin: 'https://demo.example.com.elsewhere.example', host: 'demo.example.com' }), false)
  assert.equal(fromOwnPage({ host: 'demo.example.com' }), false, 'no page at all: a script')
  assert.equal(fromOwnPage({ origin: 'null', host: 'demo.example.com' }), false)
  assert.equal(fromOwnPage({ origin: 'https://demo.example.com' }), false)
})

test('a visitor is told apart by address', () => {
  assert.equal(visitorOf({ 'x-real-ip': '203.0.113.7', 'x-forwarded-for': '198.51.100.1' }), '203.0.113.7')
  assert.equal(visitorOf({ 'x-forwarded-for': '198.51.100.1, 10.0.0.1' }), '198.51.100.1')
  assert.equal(visitorOf({}), 'unknown')
})

test('a visitor waits once they ask too often, and others do not', () => {
  const wait = visitorLimiter([{ max: 2, per: 1000 }, { max: 3, per: 10_000 }])
  assert.deepEqual([wait('a', 0), wait('a', 100)], [0, 0])
  assert.equal(wait('a', 200), 1, 'the third within a second')
  assert.equal(wait('b', 200), 0)
  assert.equal(wait('a', 1000), 0, 'the first has aged out; the refused one was not counted')
  assert.equal(wait('a', 5000), 5, 'three in ten seconds: until the first is ten seconds old')
  assert.equal(wait('a', 10_000), 0)
})

test('the refusal says which, and how long to wait', () => {
  const own = { origin: 'https://demo.example.com', host: 'demo.example.com' }
  assert.equal(refusal(own, () => 0), null)
  assert.equal(refusal({ host: 'demo.example.com' }, () => 0)?.status, 403)
  assert.deepEqual([refusal(own, () => 12)?.status, refusal(own, () => 12)?.retryAfter], [429, 12])
})
