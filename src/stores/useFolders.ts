import { defineStore } from 'pinia'
import { ref } from 'vue'
import { keepPerAccount } from '@/stores/marketingKeep'
import { isFolder } from '@/marketing/storage'

export type FolderScope =
  | 'campaigns'
  | 'contents'
  | 'images'
  | 'forms'
  | 'landing_pages'
  | 'content_templates'
  | 'content_feeds'
  | 'image_groups'
  // The replica of the current live app (/current) files these lists in folders too.
  | 'lists'
  | 'segments'
  | 'tags'
  | 'campaign_tags'
  | 'journeys'
  | 'data_journeys'

/** Owner-only, or visible to everyone on the account. Only the owner can change this. */
export type FolderPrivacy = 'private' | 'shared'

export interface Folder {
  id: string
  name: string
  parentId: string | null
  scope: FolderScope
  /** Display name of whoever created it. Governs which row actions are available. */
  owner: string
  privacy: FolderPrivacy
}

/** The signed-in user, for the ownership checks the source models. */
export const CURRENT_USER = 'Deepak Vaidya'

/** The source caps folder names at 36 characters. */
export const FOLDER_NAME_MAX = 36

/** Seeds a folder owned by someone else, so the shared-folder permission states are reachable. */
function shared(
  id: string,
  name: string,
  scope: FolderScope,
  owner: string,
  parentId: string | null = null,
): Folder {
  return { id, name, parentId, scope, owner, privacy: 'shared' }
}

/** Seeds a folder owned by the signed-in user. */
function mine(
  id: string,
  name: string,
  scope: FolderScope,
  parentId: string | null = null,
  privacy: FolderPrivacy = 'shared',
): Folder {
  return { id, name, parentId, scope, owner: CURRENT_USER, privacy }
}

/** A scope's folders: each top-level one followed by its children. */
function inScope(folders: Folder[], scope: FolderScope): Folder[] {
  const scoped = folders.filter(f => f.scope === scope)
  return scoped.filter(f => !f.parentId).flatMap(parent => [parent, ...scoped.filter(f => f.parentId === parent.id)])
}

export const useFoldersStore = defineStore('folders', () => {
  const sampleFolders = (): Folder[] => [
    // Campaigns
    mine('cmp-promotions', 'Promotions', 'campaigns'),
    mine('cmp-seasonal', 'Seasonal', 'campaigns'),
    mine('cmp-black-friday', 'Black Friday', 'campaigns', 'cmp-seasonal'),
    mine('cmp-announcements', 'Announcements', 'campaigns'),
    mine('cmp-automated', 'Automated', 'campaigns'),
    mine('cmp-newsletter', 'Newsletter', 'campaigns'),
    mine('cmp-transactional', 'Transactional', 'campaigns'),
    // Contents
    mine('cnt-templates', 'Templates', 'contents'),
    mine('cnt-campaigns', 'Campaigns', 'contents'),
    mine('cnt-holiday', 'Holiday 2026', 'contents', 'cnt-campaigns'),
    mine('cnt-automation', 'Automation', 'contents'),
    shared('cnt-brendan', 'Brendan', 'contents', 'Brendan Fox'),
    shared('cnt-harpreet', 'Harpreet_QA', 'contents', 'Harpreet Singh'),
    shared('cnt-sonakshi', 'Sonakshi', 'contents', 'Sonakshi Rao'),
    // Images
    mine('img-banners', 'Banners', 'images'),
    mine('img-products', 'Products', 'images'),
    mine('img-lifestyle', 'Lifestyle Shots', 'images', 'img-products'),
    mine('img-logos', 'Logos', 'images'),
    // Acquisition forms
    mine('frm-welcome', 'Welcome & Onboarding', 'forms'),
    mine('frm-promotions', 'Promotions', 'forms'),
    mine('frm-archive', 'Archived Experiments', 'forms', null, 'private'),
    shared('frm-harpreet', 'Harpreet_QA', 'forms', 'Harpreet Singh'),
    shared('frm-manny', 'Manny', 'forms', 'Manny Ortega'),
    // Landing pages
    mine('lp-campaigns', 'Campaign Pages', 'landing_pages'),
    mine('lp-evergreen', 'Evergreen', 'landing_pages'),
    shared('lp-harpreet', 'Harpreet_QA Landing pages', 'landing_pages', 'Harpreet Singh'),
    shared('lp-manny', 'Manny', 'landing_pages', 'Manny Ortega'),
    // Content feeds
    mine('cfd-commerce', 'Commerce Feeds', 'content_feeds'),
    mine('cfd-editorial', 'Editorial', 'content_feeds'),
    // Optimise-on-Open image groups
    mine('iog-seasonal', 'Seasonal Swaps', 'image_groups'),
    shared('iog-harpreet', 'Harpreet_QA', 'image_groups', 'Harpreet Singh'),
    // Saved content templates (the gallery's own folder scope)
    mine('lst-newsletters', 'Newsletters', 'lists'),
    mine('lst-customers', 'Customers', 'lists'),
    mine('lst-vip', 'VIP', 'lists', 'lst-customers'),
    mine('lst-events', 'Events & Pop-ups', 'lists'),

    mine('seg-engagement', 'Engagement', 'segments'),
    mine('seg-purchase', 'Purchase behaviour', 'segments'),
    mine('seg-winback', 'Win-back', 'segments', 'seg-purchase'),

    mine('tag-product', 'Product interest', 'tags'),
    mine('tag-source', 'Sign-up source', 'tags'),

    mine('ctg-seasonal', 'Seasonal', 'campaign_tags'),
    mine('ctg-product', 'Product launches', 'campaign_tags'),

    mine('jrn-onboarding', 'Onboarding', 'journeys'),
    mine('jrn-retention', 'Retention', 'journeys'),
    mine('jrn-cart', 'Cart recovery', 'journeys', 'jrn-retention'),

    mine('djr-sync', 'Data syncs', 'data_journeys'),
    mine('djr-imports', 'Imports', 'data_journeys'),

    mine('ctpl-brand', 'Brand Templates', 'content_templates'),
    mine('ctpl-seasonal', 'Seasonal Templates', 'content_templates'),
    shared('ctpl-yash', 'yash', 'content_templates', 'Yash Patel'),
  ]
  const folders = ref<Folder[]>([])
  // Kept in the browser per account, like the campaigns filed in them.
  const { nextId } = keepPerAccount<Folder>('folders', {
    samples: sampleFolders,
    isRow: isFolder,
    read: () => folders.value,
    // New ones after the samples, where they were made. One whose parent is gone is a top-level folder.
    take: (rows) => {
      const samples = new Set(sampleFolders().map(f => f.id))
      const there = new Set(rows.map(f => f.id))
      const placed = rows.map(f => (f.parentId && !there.has(f.parentId) ? { ...f, parentId: null } : f))
      folders.value = [...placed.filter(f => samples.has(f.id)), ...placed.filter(f => !samples.has(f.id))]
    },
  })

  /** A folder you don't own can be renamed, but only its owner may delete it. */
  function canDelete(folder: Folder | undefined): boolean {
    return !!folder && folder.owner === CURRENT_USER
  }

  /** Only the folder owner can set permissions for other users. */
  function canSetPrivacy(folder: Folder | undefined): boolean {
    return !!folder && folder.owner === CURRENT_USER
  }

  function setPrivacy(id: string, privacy: FolderPrivacy) {
    const folder = folders.value.find(f => f.id === id)
    if (folder && canSetPrivacy(folder)) folder.privacy = privacy
  }

  const foldersByScope = (scope: FolderScope): Folder[] => inScope(folders.value, scope)

  /** The folders a scope came with, whatever was added, moved or deleted since. */
  const sampleFoldersByScope = (scope: FolderScope): Folder[] => inScope(sampleFolders(), scope)

  function childrenOf(id: string): Folder[] {
    return folders.value.filter(f => f.parentId === id)
  }

  function getFolder(id: string | null): Folder | undefined {
    return id ? folders.value.find(f => f.id === id) : undefined
  }

  function createFolder(scope: FolderScope, name: string, parentId: string | null = null): Folder {
    // Only one level of nesting: a parent must itself be top-level
    const parent = getFolder(parentId)
    const folder: Folder = {
      // From 1000: a campaign saved before folders were kept can hold a lower number whose folder is gone.
      id: `${scope}-${Math.max(nextId(), 1000)}`,
      name: name.slice(0, FOLDER_NAME_MAX),
      parentId: parent && !parent.parentId ? parent.id : null,
      scope,
      owner: CURRENT_USER,
      privacy: 'shared',
    }
    folders.value.push(folder)
    return folder
  }

  function renameFolder(id: string, name: string) {
    const folder = getFolder(id)
    if (folder) folder.name = name.slice(0, FOLDER_NAME_MAX)
  }

  /** Deletes a folder; its children are promoted to top level. */
  function deleteFolder(id: string) {
    if (!canDelete(getFolder(id))) return
    for (const child of childrenOf(id)) child.parentId = null
    folders.value = folders.value.filter(f => f.id !== id)
  }

  return {
    folders,
    foldersByScope,
    sampleFoldersByScope,
    childrenOf,
    getFolder,
    createFolder,
    renameFolder,
    deleteFolder,
    canDelete,
    canSetPrivacy,
    setPrivacy,
  }
})
