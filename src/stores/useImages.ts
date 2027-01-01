import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useAccountsStore } from '@/stores/useAccounts'
import { keepOwnRows } from '@/stores/ownRows'
import { localDateKey } from '@/utils/localDate'
import { pictureForSku } from '@/utils/productPicture'

export interface ImageItem {
  id: number
  name: string
  size: string
  /** Created date (ISO day). */
  date: string
  updatedAt: string
  /** CDN URL of the asset (mock). */
  url: string
  folderId: string | null
}

/** Mock CDN base, mirroring production's uploads bucket shape. */
const CDN_BASE = 'https://cdn.maropost.example/uploads/account_'

function mockUrl(id: number): string {
  return `https://picsum.photos/seed/mp-image-${id}/600/400`
}

/** The shop's logo, drawn: a stock photo is no logo. */
function logo(ink: string, wall: string, words: boolean): string {
  const mark = `<circle cx="0" cy="0" r="46" fill="${ink}"/><path d="M-20 14 h34 M14 14 L2 -22 h-12" fill="none" stroke="${wall}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-20" cy="18" r="8" fill="${wall}"/><circle cx="18" cy="18" r="8" fill="${wall}"/>`
  const body = words
    ? `<g transform="translate(140 200)">${mark}</g><text x="210" y="214" font-family="Inter, Arial, sans-serif" font-size="40" font-weight="700" fill="${ink}">Scooter Village</text>`
    : `<g transform="translate(300 200) scale(2)">${mark}</g>`
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400"><rect width="600" height="400" fill="${wall}"/>${body}</svg>`)}`
}

export const useImagesStore = defineStore('images', () => {
  const items = ref<ImageItem[]>([
    { id: 1, name: 'hero_summer_sale.jpg', size: '412 KB', date: '2026-03-07', updatedAt: '2026-03-07', url: mockUrl(1), folderId: 'img-banners' },
    { id: 2, name: 'banner_free_shipping.png', size: '188 KB', date: '2026-03-05', updatedAt: '2026-03-05', url: mockUrl(2), folderId: 'img-banners' },
    { id: 3, name: 'banner_new_arrivals.jpg', size: '256 KB', date: '2026-03-02', updatedAt: '2026-03-04', url: mockUrl(3), folderId: 'img-banners' },
    { id: 4, name: 'scooter_glide350_black.jpg', size: '340 KB', date: '2026-02-27', updatedAt: '2026-02-27', url: pictureForSku('SKU-10003')!, folderId: 'img-products' },
    { id: 5, name: 'helmet_urban_matte_black.jpg', size: '298 KB', date: '2026-02-25', updatedAt: '2026-02-25', url: pictureForSku('SKU-10010')!, folderId: 'img-products' },
    { id: 6, name: 'ebike_metro_step_through.jpg', size: '365 KB', date: '2026-02-21', updatedAt: '2026-02-22', url: pictureForSku('SKU-10007')!, folderId: 'img-products' },
    { id: 7, name: 'lifestyle_morning_commute.jpg', size: '480 KB', date: '2026-02-18', updatedAt: '2026-02-18', url: mockUrl(7), folderId: 'img-lifestyle' },
    { id: 8, name: 'lifestyle_home_office.jpg', size: '452 KB', date: '2026-02-14', updatedAt: '2026-02-14', url: mockUrl(8), folderId: 'img-lifestyle' },
    { id: 9, name: 'logo_primary_dark.svg', size: '18 KB', date: '2026-01-30', updatedAt: '2026-01-30', url: logo('#1a1814', '#f3f1ec', true), folderId: 'img-logos' },
    { id: 10, name: 'logo_mark_light.svg', size: '12 KB', date: '2026-01-30', updatedAt: '2026-01-30', url: logo('#ffffff', '#1f5f8b', false), folderId: 'img-logos' },
    { id: 11, name: 'newsletter_header_march.png', size: '210 KB', date: '2026-03-01', updatedAt: '2026-03-01', url: mockUrl(11), folderId: null },
    { id: 12, name: 'promo_countdown_bg.jpg', size: '388 KB', date: '2026-02-08', updatedAt: '2026-02-08', url: mockUrl(12), folderId: null },
  ])

  /** The CDN link the copy-link action puts on the clipboard. */
  function cdnLink(item: ImageItem): string {
    const { signedUp, activeId } = useAccountsStore()
    return `${CDN_BASE}${signedUp ? activeId : '2000290'}/${item.id}/${item.name}`
  }

  function nextId(): number {
    return Math.max(0, ...items.value.map(i => i.id)) + 1
  }

  /** Registers uploaded files (names only — the sandbox stores no binaries). */
  function addImages(names: string[], folderId: string | null = null): ImageItem[] {
    const now = localDateKey(new Date())
    const added = names.map((name, i) => {
      const id = nextId() + i
      return { id, name, size: `${120 + ((id * 37) % 400)} KB`, date: now, updatedAt: now, url: mockUrl(id), folderId }
    })
    items.value.unshift(...added)
    return added
  }

  function renameImage(id: number, name: string) {
    const item = items.value.find(i => i.id === id)
    if (!item) return
    item.name = name
    item.updatedAt = localDateKey(new Date())
  }

  function deleteImages(ids: number[]) {
    items.value = items.value.filter(i => !ids.includes(i.id))
  }

  function moveToFolder(id: number, folderId: string | null) {
    const item = items.value.find(i => i.id === id)
    if (item) item.folderId = folderId
  }

  /** Nulls folderId on items whose folder was deleted. */
  function reassignFolder(folderId: string) {
    for (const item of items.value) {
      if (item.folderId === folderId) item.folderId = null
    }
  }

  keepOwnRows('images', { items })

  return { items, cdnLink, addImages, renameImage, deleteImages, moveToFolder, reassignFolder }
})
