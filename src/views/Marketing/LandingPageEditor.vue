<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch, type ComponentPublicInstance } from 'vue'
import { onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'
import { useLandingPagesStore, isDarkPage, defaultLandingBlock, defaultLandingStyle } from '@/stores/useLandingPages'
import type { LandingPageBlock, LandingPageBlockType, LandingPageStyle, BaseFont } from '@/stores/useLandingPages'
import MpBuilderShell from '@/components/MpBuilderShell.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpBuilderPreviewDialog from '@/components/MpBuilderPreviewDialog.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import LandingBlockPalette, { type PaletteItem } from '@/components/marketing/landing/LandingBlockPalette.vue'
import LandingLayersPanel from '@/components/marketing/landing/LandingLayersPanel.vue'
import LandingPageStylePanel from '@/components/marketing/landing/LandingPageStylePanel.vue'
import LandingBlockSettings from '@/components/marketing/landing/LandingBlockSettings.vue'
import LandingBlockView from '@/components/marketing/landing/LandingBlockView.vue'
import LandingInsertionPoint from '@/components/marketing/landing/LandingInsertionPoint.vue'
import { useToast } from '@/composables/useToast'

const route = useRoute()
const router = useRouter()
const lpStore = useLandingPagesStore()

const accountId = computed(() => route.params.accountId as string)
const pageId = computed(() => Number(route.params.id))
const page = computed(() => lpStore.pages.find(p => p.id === pageId.value))
const backTo = computed(() => ({ name: 'LandingPages', params: { accountId: accountId.value } }))

const PALETTE: PaletteItem[] = [
  { type: 'title', label: 'Title', icon: 'heading' },
  { type: 'paragraph', label: 'Paragraph', icon: 'text' },
  { type: 'list', label: 'List', icon: 'list' },
  { type: 'image', label: 'Image', icon: 'image' },
  { type: 'button', label: 'Button', icon: 'square-mouse-pointer' },
  { type: 'divider', label: 'Divider', icon: 'minus' },
  { type: 'spacer', label: 'Spacer', icon: 'move-vertical' },
  { type: 'social', label: 'Social', icon: 'share-2' },
  { type: 'html', label: 'HTML', icon: 'code' },
  { type: 'video', label: 'Video', icon: 'video' },
  { type: 'form', label: 'Form', icon: 'clipboard-list' },
  { type: 'icons', label: 'Icons', icon: 'shapes' },
  { type: 'menu', label: 'Menu', icon: 'menu' },
  { type: 'text', label: 'Text', icon: 'type' },
]

// ─── Working copy of page content (autosaved into the store, see below) ───
const pageName = ref('')
const pageUrl = ref('')
const seo = ref({ description: '', pageTitle: '', redirectAfterExpiry: '', metaKeywords: '', tracking: '' })
const blocks = ref<LandingPageBlock[]>([])
const pageStyle = ref<LandingPageStyle>(defaultLandingStyle())
// The page these edits belong to. The address already names somewhere else by the time the last ones are saved on leaving.
let editedId: number | undefined
function load(id: number) {
  const source = lpStore.pages.find(p => p.id === id)
  editedId = source?.id
  if (!source) return
  pageName.value = source.name
  pageUrl.value = source.url
  seo.value = { ...source.seo }
  blocks.value = source.blocks.map(b => ({ ...b, items: [...b.items], networks: [...b.networks], iconSet: [...b.iconSet], links: b.links.map(l => ({ ...l })) }))
  pageStyle.value = { ...source.style }
}
load(pageId.value)

const selectedId = ref<string | null>(null)
const selected = computed(() => blocks.value.find(b => b.id === selectedId.value) ?? null)

const device = ref<'desktop' | 'mobile'>('desktop')
const showStructure = ref(false)
const leftTab = ref<'blocks' | 'layers'>('blocks')
const settingsOpen = ref(false)
const previewOpen = ref(route.query.preview === '1')
const previewDevice = ref<'desktop' | 'mobile'>('desktop')
const DEVICE_ITEMS = [
  { value: 'desktop', label: 'Desktop view', icon: 'monitor', tooltip: 'Desktop view' },
  { value: 'mobile', label: 'Mobile view', icon: 'smartphone', tooltip: 'Mobile view' },
]

const FONT_STACK: Record<BaseFont, string> = {
  Inter: 'Inter, system-ui, -apple-system, sans-serif',
  Georgia: 'Georgia, "Times New Roman", serif',
  Mono: "'JetBrains Mono', 'Fira Code', monospace",
}
const pageTheme = computed(() => (isDarkPage(pageStyle.value.backgroundColor) ? 'maropostDark' : 'maropostLight'))
const pageThemeClass = computed(() => (pageTheme.value === 'maropostDark' ? 'v-theme--maropostDark' : 'mp-force-light v-theme--maropostLight'))
const styleVars = computed(() => ({
  '--lp-content-width': `${pageStyle.value.contentWidth}px`,
  '--lp-font': FONT_STACK[pageStyle.value.baseFont],
  '--lp-accent': pageStyle.value.accentColor,
  '--lp-radius': `${pageStyle.value.buttonRadius}px`,
}))

function updatePageStyle(patch: Partial<LandingPageStyle>) {
  Object.assign(pageStyle.value, patch)
}

// ─── Block refs (for scroll-into-view from the Layers panel) ─────────────
const blockRefs = new Map<string, HTMLElement>()
function setBlockRef(id: string, el: Element | ComponentPublicInstance | null) {
  if (el instanceof HTMLElement) blockRefs.set(id, el)
  else blockRefs.delete(id)
}
function selectAndScroll(id: string) {
  selectedId.value = id
  nextTick(() => blockRefs.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
}

// ─── Undo (structural edits only — max 20 snapshots) ──────────────────────
interface Snapshot { blocks: LandingPageBlock[]; style: LandingPageStyle }
const undoStack = ref<Snapshot[]>([])
function snapshot() {
  undoStack.value.push({ blocks: JSON.parse(JSON.stringify(blocks.value)), style: { ...pageStyle.value } })
  if (undoStack.value.length > 20) undoStack.value.shift()
}
function undo() {
  const prev = undoStack.value.pop()
  if (!prev) return
  blocks.value = prev.blocks
  pageStyle.value = prev.style
  selectedId.value = null
}

// ─── Flash highlight on newly-added blocks ────────────────────────────────
const flashId = ref<string | null>(null)
function flash(id: string) {
  flashId.value = id
  setTimeout(() => { if (flashId.value === id) flashId.value = null }, 700)
}

// ─── Block mutations ──────────────────────────────────────────────────────
function addBlockAt(index: number, type: LandingPageBlockType) {
  snapshot()
  const block = defaultLandingBlock(type)
  blocks.value.splice(index, 0, block)
  selectedId.value = block.id
  flash(block.id)
}
function addBlock(type: LandingPageBlockType) {
  const idx = selectedId.value ? blocks.value.findIndex(b => b.id === selectedId.value) + 1 : blocks.value.length
  addBlockAt(idx, type)
}
function duplicateBlock(id: string) {
  const idx = blocks.value.findIndex(b => b.id === id)
  if (idx === -1) return
  const source = blocks.value[idx]
  if (!source) return
  snapshot()
  const copy: LandingPageBlock = { ...source, id: `lpb-copy-${Date.now()}-${idx}`, items: [...source.items], networks: [...source.networks], iconSet: [...source.iconSet], links: source.links.map(l => ({ ...l })) }
  blocks.value.splice(idx + 1, 0, copy)
  selectedId.value = copy.id
  flash(copy.id)
}
function removeBlock(id: string) {
  const idx = blocks.value.findIndex(b => b.id === id)
  if (idx === -1) return
  snapshot()
  blocks.value.splice(idx, 1)
  if (selectedId.value === id) selectedId.value = blocks.value[Math.max(0, idx - 1)]?.id ?? null
}
function moveBlock(id: string, dir: -1 | 1) {
  const idx = blocks.value.findIndex(b => b.id === id)
  const next = idx + dir
  if (idx === -1 || next < 0 || next >= blocks.value.length) return
  snapshot()
  const [b] = blocks.value.splice(idx, 1)
  if (b) blocks.value.splice(next, 0, b)
}
function reorderBlocks(fromIndex: number, toIndex: number) {
  if (fromIndex === toIndex) return
  snapshot()
  const [b] = blocks.value.splice(fromIndex, 1)
  if (!b) return
  const adjusted = fromIndex < toIndex ? toIndex - 1 : toIndex
  blocks.value.splice(adjusted, 0, b)
}
function reorderBlockToIndex(id: string, targetIndex: number) {
  const fromIndex = blocks.value.findIndex(b => b.id === id)
  if (fromIndex === -1) return
  reorderBlocks(fromIndex, targetIndex)
}

function insertQuickStart(kind: 'hero' | 'feature' | 'cta') {
  snapshot()
  const group: LandingPageBlock[] =
    kind === 'hero'
      ? [
          { ...defaultLandingBlock('title'), text: 'Say hello to your next big idea', titleSize: 'XL', align: 'center' },
          { ...defaultLandingBlock('paragraph'), text: 'A short, confident subhead that tells visitors exactly what this page is about.', align: 'center' },
          { ...defaultLandingBlock('button'), label: 'Get started', align: 'center' },
        ]
      : kind === 'feature'
        ? [
            { ...defaultLandingBlock('title'), text: 'Why teams choose us', titleSize: 'L', align: 'center' },
            { ...defaultLandingBlock('image'), alt: 'Feature preview' },
            { ...defaultLandingBlock('list'), items: ['Fast to set up', 'Built for scale', 'Loved by 10,000+ merchants'] },
          ]
        : [
            { ...defaultLandingBlock('title'), text: 'Ready when you are', titleSize: 'L', align: 'center' },
            { ...defaultLandingBlock('button'), label: 'Start free trial', align: 'center' },
          ]
  blocks.value.push(...group)
  selectedId.value = group[0]?.id ?? null
}

// ─── Keyboard: Delete removes selected, Esc deselects, Cmd/Ctrl+Z undo ────
function onKeydown(e: KeyboardEvent) {
  if (previewOpen.value || settingsOpen.value) return
  const target = e.target as HTMLElement | null
  const typing = !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
  if (e.key === 'Escape') {
    selectedId.value = null
    return
  }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    undo()
    return
  }
  if (typing) return
  if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId.value) {
    e.preventDefault()
    removeBlock(selectedId.value)
  }
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))

// ─── Autosave (debounced) ──────────────────────────────────────────────────
const dirty = ref(false)
let saveTimer: ReturnType<typeof setTimeout> | null = null
function flushSave() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null }
  if (editedId === undefined) return
  lpStore.update(editedId, {
    name: pageName.value,
    url: pageUrl.value,
    seo: { ...seo.value },
    blocks: blocks.value,
    style: { ...pageStyle.value },
  })
  dirty.value = false
}
function markDirty() {
  dirty.value = true
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(flushSave, 900)
}
watch([blocks, pageStyle, pageName, pageUrl, seo], markDirty, { deep: true })
onUnmounted(() => { if (dirty.value) flushSave() })
// Another page opened from this one: the screen stays, so its last edits are saved and the next page is put in their place.
onBeforeRouteUpdate(async (to) => {
  // Saved before the page is made again for another account, too.
  if (dirty.value) flushSave()
  if (to.params.id === String(editedId)) return
  load(Number(to.params.id))
  selectedId.value = null
  undoStack.value = []
  settingsOpen.value = false
  previewOpen.value = to.query.preview === '1'
  // Loading is not an edit.
  await nextTick()
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null }
  dirty.value = false
})

// ─── Topbar actions ────────────────────────────────────────────────────────
const toast = useToast()
function notify(text: string) { toast.success(text) }

function verifyDomainAction() {
  if (!page.value) return
  lpStore.verifyDomain(page.value.id)
  notify('Domain verified')
}
function saveAsTemplateAction() {
  if (!page.value) return
  if (dirty.value) flushSave()
  lpStore.saveAsTemplate(page.value.id)
  notify('Saved as template')
}
function duplicatePageAction() {
  if (!page.value) return
  if (dirty.value) flushSave()
  lpStore.duplicate(page.value.id)
  notify('Page duplicated')
}

const urlPattern = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(\/[\w-]*)*\/?$/i
const urlValid = computed(() => urlPattern.test(pageUrl.value.trim()))
const canPublish = computed(() => urlValid.value && pageUrl.value.trim().length > 0)

// The URL is what a published page is served from, so it says what is wrong with it: always for a
// published page, after the field has been touched for a draft (an empty draft URL is not an error on arrival).
const isPublished = computed(() => page.value?.publishStatus === 'published')
const urlTouched = ref(false)
const urlError = computed(() => {
  if (!urlTouched.value && !isPublished.value) return ''
  if (!pageUrl.value.trim()) return 'Add a page URL — a page cannot be published without one'
  return urlValid.value ? '' : 'Enter a valid URL, for example promo.mystore.com/spring'
})

// The page saves itself, and these fields write straight onto it, so Cancel puts back what the drawer opened with.
let settingsAtOpen = { url: '', seo: { ...seo.value } }
watch(settingsOpen, (open) => {
  if (!open) return
  urlTouched.value = false
  settingsAtOpen = { url: pageUrl.value, seo: { ...seo.value } }
})
function cancelSettings() {
  pageUrl.value = settingsAtOpen.url
  seo.value = { ...settingsAtOpen.seo }
  settingsOpen.value = false
}

const confirmPublishOpen = ref(false)
const confirmUnpublishOpen = ref(false)
function requestPublishToggle() {
  if (!page.value) return
  if (page.value.publishStatus === 'published') {
    confirmUnpublishOpen.value = true
    return
  }
  if (!canPublish.value) {
    settingsOpen.value = true
    notify('Set a valid page URL before publishing')
    return
  }
  confirmPublishOpen.value = true
}
function confirmPublish() {
  if (!page.value) return
  flushSave()
  lpStore.publish(page.value.id)
  notify('Page published')
}
function confirmUnpublish() {
  if (!page.value) return
  lpStore.unpublish(page.value.id)
  notify('Page unpublished')
}

function openPreview() {
  previewDevice.value = device.value
  previewOpen.value = true
}

function saveAndClose() {
  flushSave()
  router.push(backTo.value)
}
</script>

<template>
  <MpBuilderShell
    v-if="page"
    :back-to="backTo"
    back-label="Back to Landing Pages"
    :title="pageName"
    :dirty="dirty"
    persistence-mode="autosave"
    :left-width="264"
    :right-width="320"
  >
    <template #title>
      <!-- The name is an editable field, so the page heading is screen-reader only (W-18). -->
      <h1 class="d-sr-only">{{ pageName }}</h1>
      <!-- Toolbar chrome, not a form: plain/compact/hide-details are deliberate here. -->
      <v-text-field
        v-model="pageName"
        variant="plain"
        density="compact"
        hide-details
        class="lpe-name"
        aria-label="Page name"
      />
      <v-chip
        size="x-small"
        variant="outlined"
        class="lpe-url-chip text-truncate"
        :class="{ 'lpe-url-chip--error': !canPublish }"
        @click="settingsOpen = true"
      >{{ pageUrl || 'Set a URL' }}</v-chip>
      <MpStatusChip :status="page.publishStatus === 'published' ? 'Published' : 'Draft'" type="general" size="sm" class="lpe-status" />
    </template>

    <template #toolbar-center>
      <MpSegmentedControl
        :model-value="device"
        :items="DEVICE_ITEMS"
        size="sm"
        ariaLabel="Canvas device"
        @update:model-value="v => device = v as typeof device"
      />
      <v-tooltip text="Outline every block" location="bottom">
        <template #activator="{ props }">
          <v-btn v-bind="props" :variant="showStructure ? 'tonal' : 'text'" :color="showStructure ? 'primary' : undefined" icon="square-dashed" size="small" aria-label="Outline every block" :aria-pressed="showStructure" @click="showStructure = !showStructure" />
        </template>
      </v-tooltip>
    </template>

    <template #actions>
      <v-tooltip text="Undo (⌘Z)" location="bottom">
        <template #activator="{ props }">
          <v-btn
            v-bind="props"
            variant="text"
            icon="undo-2"
            size="small"
            aria-label="Undo"
            :disabled="!undoStack.length"
            @click="undo"
          />
        </template>
      </v-tooltip>
      <v-btn variant="text" icon="eye" size="small" aria-label="Preview page" @click="openPreview" />
      <v-btn variant="text" icon="settings" size="small" aria-label="Page settings" @click="settingsOpen = true" />
      <MpRowActionsMenu ariaLabel="More page actions">
        <MpMenuItem title="Verify Domain" icon="shield-check" :disabled="page.status === 'Verified'" @click="verifyDomainAction" />
        <MpMenuItem title="Save as Template" icon="copy-plus" @click="saveAsTemplateAction" />
        <MpMenuItem title="Duplicate Page" icon="copy" @click="duplicatePageAction" />
        <!-- Taking a live page down is rare, and not something to press by mistake beside Save. -->
        <template v-if="page.publishStatus === 'published'">
          <v-divider class="my-1" />
          <MpMenuItem title="Unpublish" icon="circle-slash" danger @click="requestPublishToggle" />
        </template>
      </MpRowActionsMenu>
      <v-btn :variant="isPublished ? 'flat' : 'outlined'" :color="isPublished ? 'primary' : undefined" class="text-none" prepend-icon="check" @click="saveAndClose">Save and Close</v-btn>
      <v-tooltip v-if="!isPublished" text="Set a valid page URL before publishing" :disabled="canPublish" location="bottom">
        <template #activator="{ props }">
          <!-- The wrapper takes the pointer: a disabled button gives its tooltip none. -->
          <span v-bind="props">
            <v-btn variant="flat" color="primary" class="text-none" prepend-icon="rocket" :disabled="!canPublish" @click="requestPublishToggle">Publish</v-btn>
          </span>
        </template>
      </v-tooltip>
    </template>

    <!-- left: Blocks / Layers -->
    <template #left>
      <div class="lpe-left">
        <div class="lpe-left__tabs" role="tablist" aria-label="Editor panels">
          <button
            type="button"
            role="tab"
            class="lpe-tab"
            :class="{ 'lpe-tab--active': leftTab === 'blocks' }"
            :aria-selected="leftTab === 'blocks'"
            @click="leftTab = 'blocks'"
          >Blocks</button>
          <button
            type="button"
            role="tab"
            class="lpe-tab"
            :class="{ 'lpe-tab--active': leftTab === 'layers' }"
            :aria-selected="leftTab === 'layers'"
            @click="leftTab = 'layers'"
          >Layers</button>
        </div>
        <div class="lpe-left__body pa-3">
          <LandingBlockPalette v-if="leftTab === 'blocks'" :palette="PALETTE" @add="addBlock" />
          <LandingLayersPanel
            v-else
            :blocks="blocks"
            :selected-id="selectedId"
            :palette="PALETTE"
            @select="selectAndScroll"
            @duplicate="duplicateBlock"
            @remove="removeBlock"
            @move="moveBlock"
            @reorder="reorderBlocks"
          />
        </div>
      </div>
    </template>

    <!-- right: block settings or page style -->
    <template #right>
      <div class="pa-4">
        <LandingBlockSettings v-if="selected" :block="selected" @remove="removeBlock" @replace="snapshot" />
        <LandingPageStylePanel v-else :style="pageStyle" @update="updatePageStyle" />
      </div>
    </template>

      <!-- center: canvas -->
      <!-- A div, not <main>: v-main is already the page's main landmark (WCAG W-18). -->
      <div class="lpe-canvas" @click.self="selectedId = null">
        <!-- The page is the merchant's own, on its own background: its text is dark on a light page and light on a dark one, whatever the app is set to. -->
        <v-theme-provider :theme="pageTheme">
        <div class="lpe-sheet" :class="[`lpe-sheet--${device}`, pageThemeClass]" :style="{ background: pageStyle.backgroundColor, ...styleVars }" @click.self="selectedId = null">
          <div class="lpe-content" @click.self="selectedId = null">
            <div v-if="!blocks.length" class="lpe-empty text-center py-16 px-6">
              <v-icon size="34" color="primary" class="mb-3">layout-template</v-icon>
              <h2 class="mp-section-title mb-1">Start with a section</h2>
              <div class="text-body-2 text-medium-emphasis mb-6">Add a ready-made block group, or drag one in from the Blocks palette.</div>
              <div class="d-flex justify-center ga-3 flex-wrap">
                <v-btn variant="tonal" color="primary" prepend-icon="sparkles" class="text-none" @click="insertQuickStart('hero')">Hero</v-btn>
                <v-btn variant="tonal" color="primary" prepend-icon="layout-grid" class="text-none" @click="insertQuickStart('feature')">Feature</v-btn>
                <v-btn variant="tonal" color="primary" prepend-icon="megaphone" class="text-none" @click="insertQuickStart('cta')">CTA</v-btn>
              </div>
            </div>
            <template v-else>
              <template v-for="(block, index) in blocks" :key="block.id">
                <LandingInsertionPoint :palette="PALETTE" @insert="type => addBlockAt(index, type)" @reorder="id => reorderBlockToIndex(id, index)" />
                <div :ref="el => setBlockRef(block.id, el)">
                  <LandingBlockView
                    :block="block"
                    editable
                    :selected="block.id === selectedId"
                    :show-structure="showStructure"
                    :first="index === 0"
                    :last="index === blocks.length - 1"
                    :palette="PALETTE"
                    :class="{ 'lp-flash': flashId === block.id }"
                    @select="selectedId = block.id"
                    @duplicate="duplicateBlock(block.id)"
                    @remove="removeBlock(block.id)"
                    @move="dir => moveBlock(block.id, dir)"
                  />
                </div>
              </template>
              <LandingInsertionPoint :palette="PALETTE" @insert="type => addBlockAt(blocks.length, type)" @reorder="id => reorderBlockToIndex(id, blocks.length)" />
            </template>
          </div>
        </div>
        </v-theme-provider>
      </div>

      <!-- Page settings drawer -->
      <MpDrawerWrapper v-model="settingsOpen" title="Page Settings" subtitle="SEO, URL, and tracking for this page">
        <MpFormSection title="URL">
          <MpFormGrid>
            <v-text-field
              v-model="pageUrl"
              label="Page URL *"
              :error="urlError !== ''"
              :error-messages="urlError ? [urlError] : []"
              @blur="urlTouched = true"
            />
            <v-text-field v-model="seo.redirectAfterExpiry" label="Redirect after expiry" placeholder="https://mystore.com" />
          </MpFormGrid>
        </MpFormSection>
        <MpFormSection title="SEO">
          <MpFormGrid>
            <v-text-field v-model="seo.pageTitle" label="Page Title" />
            <v-textarea v-model="seo.description" label="Description" rows="3" />
            <v-text-field v-model="seo.metaKeywords" label="Meta Keywords" />
          </MpFormGrid>
        </MpFormSection>
        <MpFormSection title="Tracking">
          <MpFormGrid>
            <v-textarea v-model="seo.tracking" label="Page Tracking" placeholder="Paste analytics / pixel tracking code" rows="3" />
          </MpFormGrid>
        </MpFormSection>
        <template #footer>
          <v-btn variant="text" class="text-none" @click="cancelSettings">Cancel</v-btn>
          <v-btn
            color="primary"
            variant="flat"
            class="text-none"
            :disabled="isPublished && !canPublish"
            @click="settingsOpen = false"
          >Done</v-btn>
        </template>
      </MpDrawerWrapper>

      <MpBuilderPreviewDialog v-model="previewOpen" :title="pageName || 'Preview'">
        <template #toolbar>
          <MpSegmentedControl
            :model-value="previewDevice"
            :items="DEVICE_ITEMS"
            size="sm"
            ariaLabel="Preview device"
            @update:model-value="v => previewDevice = v as typeof previewDevice"
          />
        </template>
        <v-theme-provider :theme="pageTheme">
        <div class="lpe-sheet" :class="[`lpe-sheet--${previewDevice}`, pageThemeClass]" :style="{ background: pageStyle.backgroundColor, ...styleVars }">
          <div class="lpe-content">
            <LandingBlockView v-for="block in blocks" :key="block.id" :block="block" :palette="PALETTE" />
          </div>
        </div>
        </v-theme-provider>
      </MpBuilderPreviewDialog>

      <MpConfirmDialog
        v-model="confirmPublishOpen"
        title="Publish this page?"
        message="This makes the page publicly live at its published URL."
        confirm-label="Publish"
        @confirm="confirmPublish"
      />
      <MpConfirmDialog
        v-model="confirmUnpublishOpen"
        title="Unpublish this page?"
        message="Visitors will no longer be able to view this page until it's published again."
        confirm-label="Unpublish"
        danger
        @confirm="confirmUnpublish"
      />
  </MpBuilderShell>

  <div v-else class="lpe-missing d-flex align-center justify-center">
    <MpEmptyState
      emphasis="prominent"
      illustration="not-found"
      title="Landing page not found"
      description="This landing page doesn’t exist."
      action-label="Back to Landing Pages"
      action-icon="arrow-left"
      @action="$router.push(backTo)"
    />
  </div>
</template>

<style scoped>
.lpe-missing {
  min-height: 60vh;
}
.lpe-name {
  max-width: 220px;
  font-weight: 700;
}
/* A plain field keeps room for a label above its text: here there is none, so the name sits on the
   toolbar's line with the chips beside it. */
.lpe-name :deep(.v-field__input) {
  align-items: center;
  padding-block: 0;
}
.lpe-url-chip {
  max-width: 220px;
  cursor: pointer;
  flex-shrink: 1;
}
.lpe-url-chip--error {
  color: rgb(var(--v-theme-error));
  border-color: rgba(var(--v-theme-error), 0.5);
}

/* The tabs stay while the list under them scrolls. */
.lpe-left {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.lpe-left__tabs {
  display: flex;
  flex-shrink: 0;
  border-bottom: 1px solid var(--border-subtle);
}
.lpe-tab {
  flex: 1;
  padding: 10px 0;
  border: none;
  background: transparent;
  font-size: var(--mp-text-label-fontSize);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--on-surface-muted);
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: color 100ms ease, border-color 100ms ease;
}
.lpe-tab:hover {
  color: rgb(var(--v-theme-on-surface));
}
.lpe-tab:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
}
.lpe-tab--active {
  color: rgb(var(--v-theme-primary));
  border-bottom-color: rgb(var(--v-theme-primary));
}
.lpe-left__body {
  overflow-y: auto;
  flex-grow: 1;
}

/* canvas */
.lpe-canvas {
  min-height: 100%;
  padding: 40px 24px;
  display: flex;
  justify-content: center;
}
.lpe-sheet {
  border-radius: 12px;
  color: rgb(var(--v-theme-on-surface));
  box-shadow: 0 12px 32px -16px rgba(var(--v-theme-on-surface), 0.28), 0 1px 2px rgba(var(--v-theme-on-surface), 0.08);
  transition: width 0.25s ease, max-width 0.25s ease;
  min-height: 520px;
  align-self: flex-start;
  overflow: hidden;
}
.lpe-sheet--desktop {
  width: 100%;
  max-width: 960px;
}
.lpe-sheet--mobile {
  width: 390px;
  max-width: 390px;
}
.lpe-content {
  max-width: min(var(--lp-content-width, 720px), 100%);
  margin: 0 auto;
  padding: 40px 32px;
  font-family: var(--lp-font, inherit);
  display: flex;
  flex-direction: column;
}
.lpe-empty {
  border: 1.5px dashed rgba(var(--v-theme-on-surface), 0.16);
  border-radius: 12px;
  margin: 20px 0;
}

/* flash highlight on newly added blocks */
@keyframes lp-flash-pulse {
  0% { background: rgba(var(--v-theme-primary), 0.16); }
  100% { background: transparent; }
}
.lp-flash {
  animation: lp-flash-pulse 700ms ease-out;
}

/* preview dialog */
.lpe-preview-bar {
  height: 52px;
  flex-shrink: 0;
  border-bottom: 1px solid var(--border-subtle);
}
.lpe-preview-stage {
  overflow-y: auto;
  background: rgb(var(--v-theme-background));
  padding: 40px 24px;
  display: flex;
  justify-content: center;
}

/* The one-line header has no room for the chips beside the name: Page settings has the address,
   and the Publish / Unpublish button says which it is. An address that stops Publish stays: it is the reason. */
@media (min-width: 744px) and (max-width: 1200px) {
  .lpe-url-chip:not(.lpe-url-chip--error),
  .lpe-status { display: none; }
}
@media (max-width: 743px) {
  /* Where the shell's header wraps, a real floor: the name's flex basis is the ~20px an empty plain
     input measures, so beside the two chips the row "fit" at 375 and the name collapsed instead of
     the chips wrapping. */
  .lpe-name {
    min-width: min(calc(var(--mp-space-80) * 2), 100%);
    flex-shrink: 0;
  }
}
</style>
