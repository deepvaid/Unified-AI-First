// What the app bar remembers over a refresh: the language, the photo and which notifications were read.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, String(value)) },
  removeItem: (key: string) => { memory.delete(key) },
}
Object.assign(globalThis, { localStorage, window: Object.assign(new EventTarget(), { localStorage }) })

const { createPinia, setActivePinia } = await import('pinia')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { useNotifications } = await import('@/stores/useNotifications')
const { useUserProfile } = await import('@/stores/useUserProfile')

function startApp() {
  setActivePinia(createPinia())
  return { accounts: useAccountsStore(), bell: useNotifications(), profile: useUserProfile() }
}

test('the language and the photo are kept, and a value nobody could have chosen is not used', () => {
  memory.clear()
  const { profile } = startApp()
  profile.setLanguage('fr')
  profile.setAvatar('data:image/jpeg;base64,AAAA')
  assert.equal(startApp().profile.language, 'fr')
  assert.equal(startApp().profile.avatarUrl, 'data:image/jpeg;base64,AAAA')
  memory.set('mp_demo_language', 'xx')
  memory.set('mp_demo_visitor_photo', 'javascript:alert(1)')
  assert.equal(startApp().profile.language, 'en-US')
  assert.equal(startApp().profile.hasAvatar, false)
  startApp().profile.clearAvatar()
  assert.equal(memory.has('mp_demo_visitor_photo'), false)
})

test('"Not you?" forgets the photo with the name', () => {
  memory.clear()
  const { profile } = startApp()
  profile.setName('Sarah Connor')
  profile.setAvatar('data:image/png;base64,AAAA')
  profile.clearName()
  const later = startApp().profile
  assert.deepEqual([later.isGuest, later.hasAvatar], [true, false])
})

test('a name given, or forgotten, in another tab is taken over', () => {
  memory.clear()
  const { profile } = startApp()
  const otherTab = (name: string | null) => {
    if (name === null) memory.delete('mp_demo_visitor_name')
    else memory.set('mp_demo_visitor_name', name)
    window.dispatchEvent(Object.assign(new Event('storage'), { key: 'mp_demo_visitor_name' }))
  }
  otherTab('Sarah Connor')
  assert.equal(profile.displayName, 'Sarah Connor')
  otherTab(null)
  assert.equal(profile.isGuest, true)
})

test('read notifications stay read after a refresh, in their own account', () => {
  memory.clear()
  const { bell, accounts } = startApp()
  assert.equal(bell.unreadCount, 8)
  bell.markRead('n-1')
  assert.equal(startApp().bell.unreadCount, 7)
  bell.markAllRead()
  assert.equal(startApp().bell.unreadCount, 0)
  // The alert about a store and a partner's request are told to their own account only.
  accounts.switchTo('2000293')
  assert.equal(bell.unreadCount, 6)
  accounts.switchTo('2000290')
  assert.equal(bell.unreadCount, 0)
})

test('something new is unread beside what was read, also where storage is blocked', () => {
  memory.clear()
  const setItem = localStorage.setItem
  localStorage.setItem = () => { throw new Error('blocked') }
  const { bell } = startApp()
  bell.markAllRead()
  bell.push({ id: 'new', title: 'New' })
  bell.push({ id: 'new', title: 'New' })
  assert.equal(bell.unreadCount, 1)
  localStorage.setItem = setItem
})

test('an account made by signing up starts with an empty bell and is told only its own news', () => {
  memory.clear()
  const { accounts, bell } = startApp()
  accounts.addAccount({ id: '2000304', name: 'Birch', initials: 'B', color: 'primary', subscriptions: [], owner: { name: null, email: 'sam@example.com', role: 'Owner' } })
  accounts.switchTo('2000304')
  assert.deepEqual(bell.items, [])
  bell.push({ id: 'theirs', title: 'Another store', to: { name: 'X', params: { accountId: '2000290' } } })
  bell.push({ id: 'ours', title: 'Our store', to: { name: 'X', params: { accountId: '2000304' } } })
  assert.deepEqual(bell.items.map((n) => n.id), ['ours'])
})
