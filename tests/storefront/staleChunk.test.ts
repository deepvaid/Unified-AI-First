import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createMemoryHistory, createRouter } from 'vue-router'
import { recoverFromStaleChunks } from '../../src/router/staleChunk.ts'

const page = { template: '<p />' }

/**
 * A tab left open while a new version went live: the file of every page in `gone` answers 404. As in the
 * built app, Vite reports the missing file and then hands the router nothing to show. `load` is a fresh
 * load of an address, in the same tab. The pages in `unstyled` miss their styles only.
 */
function tab(gone: string[], blocked = false, unstyled: string[] = []) {
  const kept = new Map<string, string>()
  const loads: string[] = []
  const messages: string[] = []
  ;(globalThis as { sessionStorage?: unknown }).sessionStorage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => { if (blocked) throw new Error('blocked'); kept.set(key, value) },
  }
  /** `earlier` is the page before it in the tab's history. */
  async function load(address: string, earlier = '/') {
    let missing = (_: { preventDefault(): void }) => {}
    let stepped = () => {}
    const at = new URL(address, 'http://app.test')
    const location = { pathname: at.pathname, search: at.search, hash: at.hash, assign: (to: string) => loads.push(to), reload: () => loads.push(address) }
    ;(globalThis as { window?: unknown }).window = {
      location,
      addEventListener: (type: string, listener: () => void) => { if (type === 'popstate') stepped = listener; else missing = listener },
    }
    const fails = () => missing({ preventDefault() {} })
    const history = createMemoryHistory()
    history.push(earlier)
    history.push(address)
    const router = createRouter({
      history,
      routes: ['/list', '/detail', '/other'].map((path) => ({ path, component: () => {
        if (unstyled.includes(path)) fails()
        if (!gone.includes(path)) return Promise.resolve(page)
        fails()
        return Promise.resolve(undefined as never)
      } })),
    })
    recoverFromStaleChunks(router, (what) => messages.push(what === 'gone' ? 'gave up' : what))
    const open = (to: string) => router.push(to).catch(() => {})
    await open(address)
    /** The browser's Back to an address: it is in the address bar before the router looks for the page. */
    const back = async (to: string) => {
      const settled = new Promise<void>((resolve) => { router.onError(() => resolve()); router.afterEach(() => resolve()) })
      location.pathname = to
      router.back()
      await settled
    }
    return { open, fails, back, stepped: () => { location.pathname = router.currentRoute.value.path; stepped() } }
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

test('the page on screen is never thrown away for a part of it', async () => {
  const { load, loads, messages } = tab([])
  const { open, fails } = await load('/list')
  await open('/other?q=1')
  fails()
  fails() // a page can miss several files at once
  assert.deepEqual([loads, messages], [[], ['part']])
})

test('without a connection nothing is loaded afresh: that would end on the browser’s own error page', async () => {
  const { load, loads, messages } = tab(['/detail'])
  const { open } = await load('/list')
  const online = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', { value: { onLine: false }, configurable: true })
  try {
    await open('/detail')
  } finally {
    if (online) Object.defineProperty(globalThis, 'navigator', online)
    else delete (globalThis as { navigator?: unknown }).navigator
  }
  assert.deepEqual([loads, messages], [[], ['offline']])
  // Connected again, the page is loaded.
  await open('/detail')
  assert.deepEqual(loads, ['/detail'])
})

test('with storage blocked nothing is loaded again', async () => {
  const { load, loads, messages } = tab(['/detail'], true)
  await (await load('/list')).open('/detail')
  assert.deepEqual([loads, messages], [[], ['gave up']])
})

test('Back to a page whose file is gone loads it once the router has stepped back, which would cut an earlier load off', async () => {
  const { load, loads, messages } = tab(['/list'])
  const { back, stepped } = await load('/other', '/list')
  await back('/list')
  assert.deepEqual([loads, messages], [[], []])
  stepped()
  assert.deepEqual([loads, messages], [['/list'], []])
})

test('a page that opens without its styles is loaded afresh once it is open', async () => {
  const { load, loads, messages } = tab([], false, ['/detail'])
  await (await load('/list')).open('/detail')
  assert.deepEqual([loads, messages], [['/detail'], []])
})
