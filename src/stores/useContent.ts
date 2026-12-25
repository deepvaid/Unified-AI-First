import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { keepPerAccount } from '@/stores/marketingKeep'
import { keepOwnRows } from '@/stores/ownRows'
import { campaignContentIds, useCampaignsStore, type Campaign } from '@/stores/useCampaigns'
import { useDataJourneysStore } from '@/stores/useDataJourneys'
import { startingBlocks, type EmailBlock } from '@/marketing/emailBlocks'
import { sampleEmailBlocks } from '@/marketing/sampleEmails'
import { isContentItem, isEmailBlocks } from '@/marketing/storage'
import { parseLocalDateKey } from '@/utils/localDate'

/**
 * Email content — the reusable email bodies a campaign later points at.
 * Rebuilt from UAT `/contents`; see docs/rebuild/email-content/.
 */

/** The four builders the source offers, and the slug each uses in its editor URL. */
export type ContentEditorType = 'Drag & Drop' | 'WYSIWYG' | 'HTML Code Editor' | 'Pull from URL'

export const EDITOR_SLUGS: Record<ContentEditorType, string> = {
  'Drag & Drop': 'drag_and_drop_beta',
  'WYSIWYG': 'wysiwyg',
  'HTML Code Editor': 'html',
  'Pull from URL': 'pull_from_url',
}

/** Templates are authored in a narrower set — the source's template chooser offers only two. */
export type TemplateEditorType = 'Drag & Drop' | 'WYSIWYG' | 'Drag & Drop (Legacy)'

/** The email content a Vitaheal store campaign is announced with. */
export const VITAHEAL_CAMPAIGN_CONTENT_ID = 9001
/** The email content a Northfold store campaign is announced with. */
export const NORTHFOLD_CAMPAIGN_CONTENT_ID = 9002
/** The email content a Torqline store campaign is announced with. */
export const TORQLINE_CAMPAIGN_CONTENT_ID = 9003
/** The Lumos Home (demo) store's campaign announcement (src/storefront/demoStores/lumos.ts). */
export const LUMOS_CAMPAIGN_CONTENT_ID = 9004
/** The Aurora Outdoor (demo) store's campaign announcement (src/storefront/demoStores/aurora.ts). */
export const AURORA_CAMPAIGN_CONTENT_ID = 9005
/** The email content a Daybloom store campaign is announced with (9005 is kept for Aurora Outdoor). */
export const DAYBLOOM_CAMPAIGN_CONTENT_ID = 9006
/** The Hallonvik Candy (demo) store's campaign announcement (src/storefront/demoStores/hallonvik.ts). */
export const HALLONVIK_CAMPAIGN_CONTENT_ID = 9007

export interface ContentItem {
  id: number
  name: string
  editorType: ContentEditorType
  createdAt: string
  updatedAt: string
  folderId: string | null
  archived: boolean
  /** The sample's campaigns that point at this body; the ones in the campaigns store are counted by `usedBy`. */
  usedByCampaigns: number
  /** What the email says, block by block. */
  blocks: EmailBlock[]
}

/** An account-authored template, shown on the gallery's MY TEMPLATES tab. */
export interface ContentTemplate {
  id: number
  name: string
  editorType: TemplateEditorType
  createdBy: string
  createdAt: string
  updatedAt: string
  folderId: string | null
}

/** A Maropost-supplied stock design, shown on the gallery's LIBRARY tab. */
export interface LibraryTemplate {
  id: string
  name: string
  /** Facet values; the source's facets combine with OR. */
  industry: string[]
  automated: string[]
  seasonal: string[]
  usage: string[]
}

/** The layout step the Drag & Drop template builder inserts before its editor. */
export interface TemplateLayout {
  id: string
  name: string
  description: string
  /** Column counts per stacked row, used to draw the layout preview. */
  rows: number[]
}

export const CONTENT_FACETS = {
  industry: ['Retail', 'Fashion', 'Food & Beverage', 'Travel', 'Health', 'Technology'],
  automated: ['Welcome', 'Abandoned cart', 'Win-back', 'Post-purchase'],
  seasonal: ['Black Friday', 'Christmas', 'Easter', 'Summer', 'New Year'],
  usage: ['Newsletter', 'Promotion', 'Announcement', 'Transactional', 'Survey'],
} as const

export const TEMPLATE_LAYOUTS: TemplateLayout[] = [
  { id: 'single', name: 'Single column', description: 'One full-width column. The safest choice for mobile.', rows: [1, 1, 1] },
  { id: 'two-col', name: 'Two columns', description: 'A full-width header over a two-column body.', rows: [1, 2, 1] },
  { id: 'three-col', name: 'Three columns', description: 'Good for product grids and category links.', rows: [1, 3, 1] },
  { id: 'sidebar', name: 'Sidebar', description: 'A narrow column beside the main content.', rows: [1, 2, 2] },
  { id: 'hero', name: 'Hero', description: 'A large image or headline, then stacked content.', rows: [1, 1, 2, 1] },
  { id: 'blank', name: 'Blank', description: 'No rows to start with — build it up yourself.', rows: [] },
]

const LIBRARY: LibraryTemplate[] = [
  { id: 'lib-1', name: 'Spring arrivals', industry: ['Fashion', 'Retail'], automated: [], seasonal: ['Summer'], usage: ['Newsletter'] },
  { id: 'lib-2', name: 'Black Friday countdown', industry: ['Retail'], automated: [], seasonal: ['Black Friday'], usage: ['Promotion'] },
  { id: 'lib-3', name: 'Welcome aboard', industry: ['Technology'], automated: ['Welcome'], seasonal: [], usage: ['Announcement'] },
  { id: 'lib-4', name: 'Cart left behind', industry: ['Retail'], automated: ['Abandoned cart'], seasonal: [], usage: ['Promotion'] },
  { id: 'lib-5', name: 'Easter home decor sale', industry: ['Retail'], automated: [], seasonal: ['Easter'], usage: ['Promotion'] },
  { id: 'lib-6', name: 'Monthly digest', industry: ['Technology'], automated: [], seasonal: [], usage: ['Newsletter'] },
  { id: 'lib-7', name: 'Order on its way', industry: ['Retail'], automated: ['Post-purchase'], seasonal: [], usage: ['Transactional'] },
  { id: 'lib-8', name: 'We miss you', industry: ['Fashion'], automated: ['Win-back'], seasonal: [], usage: ['Promotion'] },
  { id: 'lib-9', name: 'Christmas gift guide', industry: ['Retail', 'Fashion'], automated: [], seasonal: ['Christmas'], usage: ['Promotion'] },
  { id: 'lib-10', name: 'Table for two', industry: ['Food & Beverage'], automated: [], seasonal: [], usage: ['Promotion'] },
  { id: 'lib-11', name: 'Weekend escapes', industry: ['Travel'], automated: [], seasonal: ['Summer'], usage: ['Newsletter'] },
  { id: 'lib-12', name: 'Wellness check-in', industry: ['Health'], automated: [], seasonal: ['New Year'], usage: ['Newsletter'] },
  { id: 'lib-13', name: 'New year, new range', industry: ['Fashion'], automated: [], seasonal: ['New Year'], usage: ['Announcement'] },
  { id: 'lib-14', name: 'Tell us how we did', industry: ['Retail'], automated: ['Post-purchase'], seasonal: [], usage: ['Survey'] },
  { id: 'lib-15', name: 'Menu refresh', industry: ['Food & Beverage'], automated: [], seasonal: [], usage: ['Announcement'] },
  { id: 'lib-16', name: 'Feature release notes', industry: ['Technology'], automated: [], seasonal: [], usage: ['Announcement'] },
  { id: 'lib-17', name: 'Summer clearance', industry: ['Retail', 'Fashion'], automated: [], seasonal: ['Summer'], usage: ['Promotion'] },
  { id: 'lib-18', name: 'Loyalty rewards', industry: ['Retail'], automated: ['Win-back'], seasonal: [], usage: ['Promotion'] },
]

const EDITOR_TYPES: ContentEditorType[] = ['Drag & Drop', 'WYSIWYG', 'HTML Code Editor', 'Pull from URL']
const CONTENT_FOLDERS = [null, 'cnt-templates', 'cnt-campaigns', 'cnt-holiday', 'cnt-automation', 'cnt-brendan', 'cnt-harpreet', 'cnt-sonakshi']
const NAME_PREFIX = ['Newsletter', 'Welcome email', 'Holiday promo', 'Order confirmation', 'Abandoned cart', 'Gift guide', 'Flash sale', 'Product launch', 'Win-back', 'Survey invite', 'Restock alert', 'Shipping update']
const NAME_SUFFIX = ['2026', 'v2', 'master', 'draft', 'storefront', 'AU', 'UK', 'mobile-first', 'final', 'holiday']

/**
 * The source's account holds 489 records; the volume is the point, because it is
 * what makes the missing search painful. Generated deterministically so the list
 * is stable across reloads.
 */
/**
 * Plain modular strides would lock the fields together — with 12 name prefixes and
 * 4 editor types, `i % 12` fully determines `i % 4`, so every "Product launch" ends
 * up being a "Pull from URL". Scrambling the index first decorrelates them while
 * keeping the data identical on every reload.
 */
function scramble(i: number, salt: number): number {
  const h = Math.imul(i + salt, 2654435761) >>> 0
  // The XOR yields a signed 32-bit int, so re-cast: a negative value would make
  // every `% length` below a negative index.
  return (h ^ (h >>> 13)) >>> 0
}

/** A time of day some days ago: recent on any day, and the same on every reload of that day. */
function daysAgoAt(days: number, hour: number, minute: number): string {
  const date = new Date()
  date.setDate(date.getDate() - days)
  date.setHours(hour, minute, 0, 0)
  return date.toISOString()
}

/** The emails the sample campaigns send: under the campaign's name, finished the day before it went out, or yesterday. */
function campaignEmails(campaigns: Campaign[]): Omit<ContentItem, 'blocks'>[] {
  return campaigns.flatMap(({ id, name, sentDate, contentId }) => {
    if (!contentId) return []
    const goesOut = sentDate ? parseLocalDateKey(sentDate) : new Date()
    const before = (days: number) => {
      const date = new Date(Math.min(goesOut.getTime(), Date.now()))
      date.setDate(date.getDate() - days)
      date.setHours(8 + (id % 5), (id * 7) % 60, 0, 0)
      return date.toISOString()
    }
    return [{ id: contentId, name, editorType: 'Drag & Drop' as const, createdAt: before(3), updatedAt: before(1), folderId: 'cnt-campaigns', archived: false, usedByCampaigns: 0 }]
  })
}

function seedContent(campaigns: Campaign[]): ContentItem[] {
  const out: Omit<ContentItem, 'blocks'>[] = campaignEmails(campaigns)
  for (let i = 0; i < 120; i += 1) {
    const prefix = NAME_PREFIX[scramble(i, 1) % NAME_PREFIX.length]
    const suffix = NAME_SUFFIX[scramble(i, 2) % NAME_SUFFIX.length]
    const created = new Date(Date.UTC(
      2025,
      scramble(i, 3) % 12,
      (scramble(i, 4) % 27) + 1,
      scramble(i, 5) % 24,
      scramble(i, 6) % 60,
    ))
    const updated = new Date(created.getTime() + ((scramble(i, 7) % 40) + 1) * 86_400_000)
    out.push({
      id: 200 + i,
      name: `${prefix} — ${suffix}`,
      editorType: EDITOR_TYPES[scramble(i, 8) % EDITOR_TYPES.length]!,
      createdAt: created.toISOString(),
      updatedAt: updated.toISOString(),
      folderId: CONTENT_FOLDERS[scramble(i, 9) % CONTENT_FOLDERS.length] ?? null,
      archived: scramble(i, 10) % 17 === 0,
      usedByCampaigns: scramble(i, 11) % 6 === 0 ? (scramble(i, 12) % 4) + 1 : 0,
    })
  }
  // The email the Vitaheal (demo) store sends to announce one of its campaigns, newest so it lists first.
  out.push({
    id: VITAHEAL_CAMPAIGN_CONTENT_ID,
    name: 'Vitaheal: campaign announcement',
    editorType: 'Drag & Drop',
    createdAt: daysAgoAt(2, 16, 40),
    updatedAt: daysAgoAt(1, 16, 40),
    folderId: null,
    archived: false,
    usedByCampaigns: 0,
  })
  // The Northfold (demo) store's, just after it.
  out.push({
    id: NORTHFOLD_CAMPAIGN_CONTENT_ID,
    name: 'Northfold: campaign announcement',
    editorType: 'Drag & Drop',
    createdAt: daysAgoAt(2, 15, 25),
    updatedAt: daysAgoAt(1, 15, 25),
    folderId: null,
    archived: false,
    usedByCampaigns: 0,
  })
  // The Torqline Auto Parts (demo) store's, just after that.
  out.push({
    id: TORQLINE_CAMPAIGN_CONTENT_ID,
    name: 'Torqline: campaign announcement',
    editorType: 'Drag & Drop',
    createdAt: daysAgoAt(2, 14, 10),
    updatedAt: daysAgoAt(1, 14, 10),
    folderId: null,
    archived: false,
    usedByCampaigns: 0,
  })
  // The Lumos Home (demo) store's, just after that.
  out.push({
    id: LUMOS_CAMPAIGN_CONTENT_ID,
    name: 'Lumos Home: campaign announcement',
    editorType: 'Drag & Drop',
    createdAt: daysAgoAt(2, 11, 55),
    updatedAt: daysAgoAt(1, 11, 55),
    folderId: null,
    archived: false,
    usedByCampaigns: 0,
  })
  // The Aurora Outdoor (demo) store's, just after that.
  out.push({
    id: AURORA_CAMPAIGN_CONTENT_ID,
    name: 'Aurora Outdoor: campaign announcement',
    editorType: 'Drag & Drop',
    createdAt: daysAgoAt(2, 11, 5),
    updatedAt: daysAgoAt(1, 11, 5),
    folderId: null,
    archived: false,
    usedByCampaigns: 0,
  })
  // The Daybloom (demo) store's, after that.
  out.push({
    id: DAYBLOOM_CAMPAIGN_CONTENT_ID,
    name: 'Daybloom: campaign announcement',
    editorType: 'Drag & Drop',
    createdAt: daysAgoAt(2, 10, 20),
    updatedAt: daysAgoAt(1, 10, 20),
    folderId: null,
    archived: false,
    usedByCampaigns: 0,
  })
  // The Hallonvik Candy (demo) store's, just after that.
  out.push({
    id: HALLONVIK_CAMPAIGN_CONTENT_ID,
    name: 'Hallonvik Candy: campaign announcement',
    editorType: 'Drag & Drop',
    createdAt: daysAgoAt(2, 9, 30),
    updatedAt: daysAgoAt(1, 9, 30),
    folderId: null,
    archived: false,
    usedByCampaigns: 0,
  })
  return out
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .map((item) => ({
      ...item,
      blocks: sampleEmailBlocks(item),
    }))
}

function seedTemplates(): ContentTemplate[] {
  const owners = ['Deepak Vaidya', 'Harpreet Singh', 'Manny Ortega', 'Yash Patel']
  const types: TemplateEditorType[] = ['Drag & Drop', 'WYSIWYG', 'Drag & Drop (Legacy)']
  const folders = [null, 'ctpl-brand', 'ctpl-seasonal', 'ctpl-yash']
  const names = [
    'Brand header + footer', 'Plain text announcement', 'Two-column product row',
    'Seasonal hero banner', 'Transactional receipt', 'Weekly digest shell',
    'Promotional countdown', 'Minimal newsletter', 'Three-up product grid',
    'Survey invitation', 'Event invitation', 'Back-in-stock alert',
  ]
  return names.map((name, i) => {
    const created = new Date(Date.UTC(2025, (i * 3) % 12, ((i * 5) % 27) + 1))
    return {
      id: 400 + i,
      name,
      editorType: types[i % types.length]!,
      createdBy: owners[i % owners.length]!,
      createdAt: created.toISOString(),
      updatedAt: new Date(created.getTime() + ((i % 30) + 1) * 86_400_000).toISOString(),
      folderId: folders[i % folders.length] ?? null,
    }
  })
}

export const useContentStore = defineStore('content', () => {
  // Kept in the browser per account, like the campaigns that point at them. The samples are made once:
  // some are dated from today, which would read as a change after midnight.
  const samples = seedContent(useCampaignsStore().sampleCampaigns())
  const items = ref<ContentItem[]>([])
  const { nextId: nextKeptId } = keepPerAccount<ContentItem>('contents', {
    samples: () => samples.map(item => ({ ...item })),
    isRow: isContentItem,
    read: () => items.value,
    take: (rows) => { items.value = rows.map(row => (isEmailBlocks(row.blocks) ? row : { ...row, blocks: samples.find(s => s.id === row.id)?.blocks ?? startingBlocks() })) },
  })
  const templates = ref<ContentTemplate[]>(seedTemplates())
  keepOwnRows('content-templates', { templates })
  const library = ref<LibraryTemplate[]>(LIBRARY)

  const activeItems = computed(() => items.value.filter(i => !i.archived))
  const archivedItems = computed(() => items.value.filter(i => i.archived))

  function getItem(id: number): ContentItem | undefined {
    return items.value.find(i => i.id === id)
  }

  /** The emails a campaign sends, as they are now: one deleted since is left out. */
  function emailsOf(campaign: Pick<Campaign, 'config' | 'contentId'>): ContentItem[] {
    return campaignContentIds(campaign).flatMap(id => getItem(id) ?? [])
  }

  /** How many campaigns send this content: the sample's own and every one in Email Campaigns. */
  function usedBy(item: ContentItem): number {
    return item.usedByCampaigns + useCampaignsStore().campaignsWithContent([item.id]).length
  }

  /** What a content field offers: all but the archived ones, except those it already holds. */
  function choices(chosen: (number | null)[]): { title: string; value: number }[] {
    return items.value.filter(i => !i.archived || chosen.includes(i.id)).map(i => ({ title: i.name, value: i.id }))
  }

  function editorSlugFor(item: ContentItem): string {
    return EDITOR_SLUGS[item.editorType]
  }

  /** From 10,000: a campaign saved before contents were kept can hold a lower number whose content is gone. */
  const nextId = (): number => Math.max(nextKeptId(), 10_000)

  /** With a template's blocks it starts as that template; without, as a new email does. */
  function createContent(name: string, editorType: ContentEditorType, folderId: string | null = null, blocks: EmailBlock[] = startingBlocks()): ContentItem {
    const now = new Date().toISOString()
    const item: ContentItem = {
      id: nextId(), name, editorType, createdAt: now, updatedAt: now,
      folderId, archived: false, usedByCampaigns: 0, blocks,
    }
    items.value.unshift(item)
    return item
  }

  /** Keeps what the editor holds now: a copy, so that typing on changes nothing until the next save. */
  function saveBlocks(id: number, blocks: readonly EmailBlock[]) {
    const item = getItem(id)
    if (!item) return
    item.blocks = blocks.map(block => ({ ...block, items: [...block.items] }))
    item.updatedAt = new Date().toISOString()
  }

  /** A journey's step holds its content by name, so it follows, unless another content has that name too. */
  function rename(id: number, name: string) {
    const item = getItem(id)
    const to = name.trim()
    if (!item || !to || to === item.name) return
    const from = item.name
    item.name = to
    if (items.value.some(i => i.name === from)) return
    const flows = [...Object.values(useCampaignsStore().journeyFlows), ...Object.values(useDataJourneysStore().flows)]
    for (const step of flows.flat()) {
      if (step.config.content !== from) continue
      step.config.content = to
      if (step.subtitle === from) step.subtitle = to
    }
  }

  function moveToFolder(ids: number[], folderId: string | null) {
    for (const item of items.value) if (ids.includes(item.id)) item.folderId = folderId
  }

  function cloneContent(id: number): ContentItem | undefined {
    const item = getItem(id)
    if (!item) return undefined
    const now = new Date().toISOString()
    const copy: ContentItem = {
      ...item, id: nextId(), name: `${item.name} (Copy)`,
      createdAt: now, updatedAt: now, archived: false, usedByCampaigns: 0,
    }
    items.value.unshift(copy)
    return copy
  }

  function setArchived(ids: number[], archived: boolean) {
    for (const item of items.value) if (ids.includes(item.id)) item.archived = archived
  }

  /** Deletes contents; a campaign scheduled to send one goes back to a draft. */
  function removeContent(ids: number[]) {
    useCampaignsStore().pauseWithoutContent(ids)
    items.value = items.value.filter(i => !ids.includes(i.id))
  }

  /** Nulls folderId on items whose folder was deleted. */
  function reassignFolder(folderId: string) {
    for (const item of items.value) if (item.folderId === folderId) item.folderId = null
    for (const tpl of templates.value) if (tpl.folderId === folderId) tpl.folderId = null
  }

  function removeTemplate(ids: number[]) {
    templates.value = templates.value.filter(t => !ids.includes(t.id))
  }

  return {
    items, templates, library, activeItems, archivedItems,
    getItem, emailsOf, usedBy, choices, editorSlugFor, createContent, saveBlocks, rename, moveToFolder, cloneContent,
    setArchived, removeContent, reassignFolder, removeTemplate,
  }
})
