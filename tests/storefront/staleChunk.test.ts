import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createMemoryHistory, createRouter } from 'vue-router'
import { recoverFromStaleChunks } from '../../src/router/staleChunk.ts'

const page = { template: '<p />' }

/**
 * A tab left open while a new version went live: the file of every page in `gone` answers 404. As in the
 * built app, Vite reports the missing file and then hands the router nothing to show. `load` is a fresh
 * load of an address, in the same tab.
 */
function tab(gone: string[], blocked = false) {
  const kept = new Map<string, string>()
  const loads: string[] = []
  const messages: string[] = []
  ;(globalThis as { sessionStorage?: unknown }).sessionStorage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => { if (blocked) throw new Error('blocked'); kept.set(key, value) },
  }
  async function load(address: string) {
    let missing = (_: { preventDefault(): void }) => {}
    const at = new URL(address, 'http://app.test')
    ;(globalThis as { window?: unknown }).window = {
      location: { pathname: at.pathname, search: at.search, hash: at.hash, assign: (to: string) => loads.push(to), reload: () => loads.push(address) },
      addEventListener: (_type: string, listener: typeof missing) => { missing = listener },
    }
    const fails = () => missing({ preventDefault() {} })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: ['/list', '/detail', '/other'].map((path) => ({ path, component: () => {
        if (!gone.includes(path)) return Promise.resolve(page)
        fails()
        return Promise.resolve(undefined as never)
      } })),
    })
    recoverFromStaleChunks(router, () => messages.push('gave up'))
    const open = (to: string) => router.push(to).catch(() => {})
    await open(address)
    return { open, fails }
  }
  return { load, loads, messages, forget: () => kept.clear() }
}

test('a link to a page whose file is gone loads that page afresh, once', async () => {
  const { load, loads, messages } = tab(['/detail'])
  const { open } = await load('/list?tab=open')
  await open('/detail?id=4#notes')
  assert.deepEqual(loads, ['/detail?id=4#notes'])
  assert.deepEqual(messages, [])
})

test('a page whose file is still missing after that says so instead of loading again', async () => {
  const { load, loads, messages } = tab(['/detail'])
  await (await load('/list')).open('/detail')
  await load(loads[0]!)
  assert.deepEqual([loads, messages], [['/detail'], ['gave up']])
})

test('two broken pages that lead to each other do not load for ever', async () => {
  const { load, loads, messages } = tab(['/detail', '/other'])
  await (await load('/list')).open('/detail')
  await (await load('/list')).open('/other')
  await (await load('/list')).open('/detail')
  assert.deepEqual([loads, messages], [['/detail'], ['gave up', 'gave up']])
})

test('a file the page on screen misses reloads that page, also after another page failed', async () => {
  const first = tab([])
  const { open, fails } = await first.load('/list')
  await open('/other?q=1')
  fails()
  assert.deepEqual(first.loads, ['/other?q=1'])

  const second = tab(['/detail'])
  const list = await second.load('/list')
  await list.open('/detail')
  second.forget()
  await list.open('/other')
  list.fails()
  assert.deepEqual(second.loads, ['/detail', '/other'])
})

test('with storage blocked nothing is loaded again', async () => {
  const { load, loads, messages } = tab(['/detail'], true)
  await (await load('/list')).open('/detail')
  assert.deepEqual([loads, messages], [[], ['gave up']])
})
