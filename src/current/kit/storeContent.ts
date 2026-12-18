// What a web store's admin shows: its pages, blogs, policies, menus, campaigns, assets and themes.
// Read once from the target app's demo stores (the same stores Sales Channels lists), then kept here
// for the visit: saving in the replica never changes the target's stores. A store with no entry of
// live's kind gets live's own (six policies, two pages, three menus as a new store has them).
import { reactive } from 'vue'
import { useStoreAssetsStore } from '@/stores/useStoreAssets'
import { useStoreCampaignsStore } from '@/stores/useStoreCampaigns'
import { useStoreContentStore } from '@/stores/useStoreContent'
import { useStoreNavigationStore } from '@/stores/useStoreNavigation'
import { campaignStatus } from '@/storefront/campaigns'
import { SAMPLE_TODAY, ago, liveDateTime } from './seed'
import type { WebStore } from './stores'

export type EntryStatus = 'Active' | 'Inactive'

export interface StoreEntry {
  id: string
  title: string
  body: string
  status: EntryStatus
  template: string
  seoTitle: string
  seoDescription: string
  handle: string
  imageName: string
  imageAlt: string
  author: string
  publishedAt: string
  updatedAt: string
}

export interface MenuNode {
  id: string
  title: string
  resource: string
  link: string
  hidden: boolean
  children: MenuNode[]
}

export interface StoreMenuRow {
  id: string
  name: string
  status: EntryStatus
  items: MenuNode[]
}

export interface StoreCampaignRow {
  id: string
  name: string
  lists: string
  template: string
  status: string
  from: string
  to: string
}

export interface StoreAssetRow {
  id: string
  name: string
  uploadedAt: string
}

export interface StoreAdmin {
  pages: StoreEntry[]
  blogs: StoreEntry[]
  policies: StoreEntry[]
  menus: StoreMenuRow[]
  campaigns: StoreCampaignRow[]
  assets: StoreAssetRow[]
}

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
let made = 0
export const newId = (kind: string) => `${kind}-new-${++made}`
/** Now, as the sample clock has it. */
export const stamp = () => liveDateTime(SAMPLE_TODAY)

export function blankEntry(kind: string): StoreEntry {
  return {
    id: newId(kind), title: '', body: '', status: 'Inactive', template: 'Default', seoTitle: '', seoDescription: '', handle: '',
    imageName: '', imageAlt: '', author: '', publishedAt: '', updatedAt: '',
  }
}

const entry = (title: string, body: string, status: EntryStatus, when: string): StoreEntry => ({
  ...blankEntry('entry'), id: slug(title), title, body, status, handle: slug(title), seoTitle: title, publishedAt: status === 'Active' ? when : '', updatedAt: when,
})

/** Live's six policies, with the store's own words where the demo store has written one. */
const POLICIES: [title: string, body: string][] = [
  ['Refund policy', '<h2>Refund Policy</h2><p>We want you to be completely satisfied with your purchase. If you are not happy with your order, we are here to help.</p><h3>Returns</h3><p>Send an item back within 30 days of receiving it, unused and in its original packaging.</p>'],
  ['Privacy policy', '<h2>Privacy Policy</h2><p>This policy explains what we collect when you visit or buy from our store, and how we use it.</p>'],
  ['Terms of service', '<h2>Terms of Service</h2><p>By using our store you agree to these terms.</p>'],
  ['Shipping policy', '<h2>Shipping Policy</h2><p>Orders leave our warehouse within two working days.</p>'],
  ['Contact information', '<h2>Contact Information</h2><p>Write to us and we will answer within one working day.</p>'],
  ['Subscription policy', '<h2>Subscription Policy</h2><p>Change, pause or cancel a subscription from your account at any time.</p>'],
]
const PAGES: [title: string, body: string][] = [
  ['About Us', '<h2>About Us</h2><p>We are a small team dedicated to quality products and a good shopping experience.</p>'],
  ['Frequently Asked Questions', '<h2>Frequently Asked Questions</h2><p>Answers to what shoppers ask us most.</p>'],
]

const LINK_LABEL: Record<string, string> = {
  homepage: 'Home page', search: 'Search', 'collection-list': 'Collection list', blog: 'Blog', collection: 'Collection', product: 'Product', page: 'Page', url: 'Custom URL',
}
export const RESOURCE_TYPES = Object.values(LINK_LABEL)

const node = (title: string, link: string, children: MenuNode[] = [], resource = 'Custom URL'): MenuNode => ({
  id: newId('item'), title, resource, link, hidden: false, children,
})

const held = new Map<string, StoreAdmin>()

export function useStoreAdmin(store: WebStore): StoreAdmin {
  const known = held.get(store.key)
  if (known) return known
  const id = store.channelId
  const base = liveDateTime(ago(store.addedDaysAgo, store.number * 61))
  const content = useStoreContentStore()
  const read = (kind: 'page' | 'blog' | 'policy'): StoreEntry[] => content.entriesForChannel(id, kind).map((e, i) => ({
    ...blankEntry(kind),
    id: slug(e.handle || e.title) || e.id,
    title: e.title,
    body: e.body,
    status: e.status,
    template: e.template,
    seoTitle: e.seoTitle,
    seoDescription: e.seoDescription,
    handle: e.handle || slug(e.title),
    imageName: e.imageName,
    author: kind === 'blog' ? store.title : '',
    publishedAt: e.status === 'Active' ? liveDateTime(ago(store.addedDaysAgo - 1 - i * 2, i * 47)) : '',
    updatedAt: liveDateTime(ago(Math.max(1, store.addedDaysAgo / (i + 3)), i * 83)),
  }))

  const own = { pages: read('page'), blogs: read('blog'), policies: read('policy') }
  const policies = POLICIES.map(([title, body]) => {
    const key = title.split(' ')[0]!.toLowerCase()
    const written = own.policies.find((p) => p.title.toLowerCase().includes(key))
    return written ? { ...written, id: slug(title), title } : entry(title, body, 'Inactive', base)
  })

  const menus: StoreMenuRow[] = useStoreNavigationStore().menusForChannel(id).map((menu) => ({
    id: menu.handle || menu.id,
    name: menu.name,
    status: menu.status,
    items: menu.items.map((item) => node(item.title, item.linkType === 'url' ? item.target : `/${slug(item.title)}`, [], LINK_LABEL[item.linkType] ?? 'Custom URL')),
  }))
  const footer: StoreMenuRow = {
    id: 'footer-main-menu',
    name: 'footer-main-menu',
    status: 'Active',
    items: [
      node('Legal', '/service', [node('Privacy Policy', '/policies/privacy-policy'), node('Refund Policy', '/policies/refund-policy')]),
      node('About us', '/page/about-us', [node('Products', '/products'), node('Blog', '/blogs')]),
      node('Information', '/info', [node('About', '/page/about-us'), node('FAQs', '/page/faqs')]),
    ],
  }
  const home: StoreMenuRow = { id: 'home-menu', name: 'Home Menu', status: 'Active', items: [node('Home', '/'), node('Contact Us', '/page/contact-us')] }
  const second: StoreMenuRow = { id: 'footer-second-menu', name: 'footer-second-menu', status: 'Inactive', items: [node('Accessibility', '/page/accessibility'), node('Contact', '/page/contact-us'), node('Sitemap', '/sitemap')] }
  const allMenus = [...menus]
  for (const menu of [footer, home, second]) if (!allMenus.some((m) => m.id === menu.id)) allMenus.push(menu)

  const admin = reactive<StoreAdmin>({
    pages: own.pages.length ? own.pages : PAGES.map(([title, body]) => entry(title, body, 'Active', base)),
    blogs: own.blogs,
    policies,
    menus: allMenus,
    campaigns: useStoreCampaignsStore().campaignsForChannel(id).map((c) => ({
      id: c.id,
      name: c.name,
      lists: 'All Contacts',
      template: 'Home',
      status: campaignStatus(c, SAMPLE_TODAY),
      from: liveDateTime(new Date(`${c.startDate}T${c.startTime || '00:00'}`)),
      to: liveDateTime(new Date(`${c.endDate}T${c.endTime || '23:59'}`)),
    })),
    assets: useStoreAssetsStore().assetsForChannel(id).map((a) => ({ id: a.id, name: a.name, uploadedAt: a.uploadedAt })),
  })
  held.set(store.key, admin)
  return admin
}
