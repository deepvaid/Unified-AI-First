<script setup lang="ts">
// The theme builder — live Storefront Admin …/stores/:storeId/themes/:themeId/builder
// (docs/current-app/specs/theme-builder.md), in the target app's builder frame (MpBuilderShell): the
// store and theme with live's theme menu, the page and template pickers, the three device sizes,
// Preview, Save and Publish; Layers or Theme Settings on the left, the store itself on the canvas,
// and the chosen section's settings on the right (live swaps them into the left panel). The canvas
// is the target's own store preview, fed by this theme's draft, so every change shows as it is made.
// Save and Publish keep the draft for the visit; nothing reaches the store.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpBuilderShell from '@/components/MpBuilderShell.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import AddSectionDialog from '@/components/saleschannels/AddSectionDialog.vue'
import StorefrontPreview from '@/components/saleschannels/StorefrontPreview.vue'
import { useStorefrontPreviewProps } from '@/components/saleschannels/storefrontPreview'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import {
  TEMPLATE_TYPES, TEMPLATE_TYPE_LABELS, blocksFor, createBlock, createSection, fieldsFor, getBlockDef, getSectionDef, sectionsFor, storeFacts,
  variantPreset, type TemplateType, type ThemeBlock, type ThemeSection, type ThemeSectionDef, type ThemeStyles,
} from '@/stores/themeBuilderData'
import { useCommerceStore } from '@/stores/useCommerce'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useSizeChartsStore } from '@/stores/useSizeCharts'
import { useSubscriptionsStore } from '@/stores/useSubscriptions'
import { liveDateTime, SAMPLE_TODAY } from '../../../../../../../kit/seed'
import { WEB_STORES, webStore } from '../../../../../../../kit/stores'
import { themeDraft, themeRow, useStoreThemes } from '../../../../../../../kit/storeThemes'
import { cur, storefrontUrl, STOREFRONT_ACCOUNT_ID } from '../../../../../../../paths'
import FieldList from './FieldList.vue'
import LayersPanel from './LayersPanel.vue'
import ThemeSettings from './ThemeSettings.vue'

const route = useRoute()
const router = useRouter()
const { success, info } = useToast()
const accountId = computed(() => String(route.params.accountId))
const store = computed(() => webStore(route.params.storeId))
const row = computed(() => (store.value ? themeRow(store.value, route.params.themeId) : undefined))
const draft = computed(() => (store.value && row.value ? themeDraft(store.value, row.value) : undefined))
const theme = computed(() => draft.value?.theme)
const at = (path: string) => cur(`/commerce/${accountId.value}/stores/${route.params.storeId}/${path}`)

// ── What the store sells, for the canvas and for the settings it is offered ──
const channel = computed(() => (store.value ? useSalesChannelsStore().getChannel(STOREFRONT_ACCOUNT_ID, store.value.channelId) : undefined))
const previewProps = useStorefrontPreviewProps(channel, theme)
const products = computed(() => useCommerceStore().products.filter((p) => p.channelIds?.includes(store.value?.channelId ?? '')))
const facts = computed(() => ({
  ...storeFacts(products.value, useSizeChartsStore().chartsForChannel(store.value?.channelId ?? '')),
  subscriptions: useSubscriptionsStore().plans.some((plan) => plan.channelId === store.value?.channelId),
  facts: products.value.some((p) => !!p.detail?.specs?.length),
}))
const drawing = computed(() => theme.value?.styles.drawing)
const collections = computed(() => [
  { title: 'All products', value: 'all' },
  ...[...new Set(products.value.flatMap((p) => p.collections ?? []))].map((name) => ({ title: name, value: name.toLowerCase().replace(/[^a-z0-9]+/g, '-') })),
])

// ── The open page ────────────────────────────────────────────────────────────
const template = ref<TemplateType>('home')
const templates = TEMPLATE_TYPES.map((value) => ({ title: TEMPLATE_TYPE_LABELS[value], value }))
const sections = computed<ThemeSection[]>(() => theme.value?.templates[template.value] ?? [])
const device = ref<'desktop' | 'tablet' | 'mobile'>('desktop')
const DEVICES = [
  { value: 'mobile', icon: 'smartphone', label: 'Mobile' },
  { value: 'tablet', icon: 'tablet', label: 'Tablet' },
  { value: 'desktop', icon: 'monitor', label: 'Desktop' },
]
const setDevice = (value: string | null) => { if (value) device.value = value as typeof device.value }
const panel = ref<string | null>('layers')
const PANELS = [{ value: 'layers', label: 'Layers' }, { value: 'settings', label: 'Theme Settings' }]

// ── The chosen section or block ──────────────────────────────────────────────
const sectionId = ref<string | null>(null)
const blockId = ref<string | null>(null)
const section = computed(() => sections.value.find((s) => s.id === sectionId.value))
const block = computed(() => section.value?.blocks?.find((b) => b.id === blockId.value))
const def = computed(() => (block.value ? getBlockDef(block.value.kind) : section.value ? getSectionDef(section.value.kind) : undefined))
const fields = computed(() => fieldsFor(def.value?.fields ?? [], drawing.value, template.value, facts.value))
function choose(id: string | null, inner: string | null = null) {
  sectionId.value = id
  blockId.value = inner
}
watch([template, panel, () => route.params.storeId, () => route.params.themeId], () => choose(null))
function setField(key: string, value: string | number | boolean) {
  const target = block.value ?? section.value
  if (target) target.settings[key] = value
}

// ── Changing the page ────────────────────────────────────────────────────────
const blocksOf = (s: ThemeSection) => blocksFor(s.kind, drawing.value, facts.value).filter((b) => !b.unique || !s.blocks?.some((held) => held.kind === b.kind))
function shift<T extends { id: string }>(list: T[], id: string, offset: number) {
  const from = list.findIndex((entry) => entry.id === id)
  const to = from + offset
  if (from < 0 || to < 0 || to >= list.length) return
  list.splice(to, 0, ...list.splice(from, 1))
}
const addOpen = ref(false)
const addable = computed(() => sectionsFor(drawing.value, facts.value, template.value, sections.value))
const taken = (d: ThemeSectionDef) => !!d.unique && sections.value.some((s) => s.kind === d.kind)
function addSection(d: ThemeSectionDef, variantId?: string) {
  const variant = d.variants?.find((v) => v.id === variantId)
  const made = createSection(d.kind, variant ? variantPreset(variant, sections.value) : {})
  const footer = sections.value.findIndex((s) => s.kind === 'footer')
  sections.value.splice(footer < 0 ? sections.value.length : footer, 0, made)
  addOpen.value = false
  choose(made.id)
}
function addBlock(s: ThemeSection, kind: string) {
  const made = createBlock(kind)
  s.blocks = [...(s.blocks ?? []), made]
  choose(s.id, made.id)
}
const removing = ref<{ section: ThemeSection; block?: ThemeBlock } | null>(null)
function remove() {
  const gone = removing.value
  if (!gone) return
  if (gone.block) gone.section.blocks = gone.section.blocks?.filter((b) => b !== gone.block && b.id !== gone.block!.id)
  else sections.value.splice(sections.value.findIndex((s) => s.id === gone.section.id), 1)
  choose(gone.block ? gone.section.id : null)
  removing.value = null
}
function setStyles(patch: Partial<ThemeStyles>) {
  if (theme.value) Object.assign(theme.value.styles, patch)
}

// ── Save and Publish ─────────────────────────────────────────────────────────
const dirty = computed(() => !!draft.value && JSON.stringify(draft.value.theme) !== draft.value.saved)
const live = computed(() => !!store.value && useStoreThemes(store.value).current.id === row.value?.id)
/** A saved change still waits for Publish before shoppers see it. */
const unpublished = computed(() => !!draft.value && JSON.stringify(draft.value.theme) !== draft.value.published)
function save() {
  if (!draft.value || !row.value) return
  draft.value.saved = JSON.stringify(draft.value.theme)
  row.value.updatedAt = liveDateTime(SAMPLE_TODAY)
}
const publishing = ref(false)
function publish() {
  save()
  if (draft.value) draft.value.published = draft.value.saved
  if (store.value && row.value && !live.value) {
    const themes = useStoreThemes(store.value)
    const next = row.value
    themes.installed = [themes.current, ...themes.installed.filter((t) => t.id !== next.id)]
    themes.current = next
  }
  success(`${row.value?.name} is published on ${store.value?.title}.`)
}
const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } = useDirtyLeaveGuard(dirty, {
  title: 'Leave the theme builder?', message: 'You have changes that are not saved.', confirmLabel: 'Leave',
})

const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !addOpen.value) choose(null) }
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
const daVinci = () => info('Da Vinci editing is not available here yet.')
</script>

<template>
  <MpBuilderShell v-if="store && row && theme" :title="`#${store.number} ${store.title}`" :back-to="at('themes')" back-label="Back to Themes" :dirty="dirty" :left-width="300" :right-width="320">
    <template #title>
      <div class="builder-title">
        <h1 class="builder-title__store text-truncate">#{{ store.number }} {{ store.title }}</h1>
        <div class="text-caption text-medium-emphasis text-truncate">Theme: {{ row.name }}</div>
      </div>
      <v-menu location="bottom start">
        <template #activator="{ props: activator }">
          <v-btn v-bind="activator" icon="chevron-down" variant="text" size="small" aria-label="Switch store" aria-haspopup="menu" />
        </template>
        <v-list density="compact" role="menu" aria-label="Stores">
          <MpMenuItem v-for="s in WEB_STORES" :key="s.key" :title="`#${s.number} ${s.title}`" :active="s.key === store.key" color="primary" @click="router.push(cur(`/commerce/${accountId}/stores/${s.number}/themes/${s.key}/builder`))" />
        </v-list>
      </v-menu>
      <MpRowActionsMenu ariaLabel="Theme actions">
        <MpMenuItem title="Edit Code" icon="code" :to="at(`themes/${row.id}/code`)" />
        <MpMenuItem title="View Live store" icon="globe" :href="storefrontUrl(store.channelId)" target="_blank" rel="noopener" />
      </MpRowActionsMenu>
    </template>

    <template #toolbar-center>
      <!-- Toolbar controls: no label and no message line, so they sit flush in the bar. -->
      <v-select v-model="template" :items="templates" aria-label="Page" hide-details class="builder-page" />
      <MpSegmentedControl :model-value="device" :items="DEVICES" ariaLabel="Preview size" class="builder-devices" @update:model-value="setDevice" />
    </template>

    <template #actions>
      <v-btn variant="text" :href="storefrontUrl(store.channelId)" target="_blank" rel="noopener">Preview</v-btn>
      <v-btn variant="outlined" :disabled="!dirty" @click="save(); success('Theme saved.')">Save</v-btn>
      <v-btn color="primary" variant="flat" :disabled="live && !unpublished" @click="publishing = true">Publish</v-btn>
    </template>

    <template #left>
      <div class="builder-panel">
        <MpSegmentedControl v-model="panel" :items="PANELS" size="sm" ariaLabel="Builder panel" />
        <LayersPanel
          v-if="panel === 'layers'"
          :sections="sections"
          :selected-section="sectionId"
          :selected-block="blockId"
          :blocks-of="blocksOf"
          @add="addOpen = true"
          @select="choose($event)"
          @select-block="choose"
          @hide="$event.hidden = !$event.hidden"
          @move="(id, offset) => shift(sections, id, offset)"
          @remove="removing = { section: $event }"
          @add-block="addBlock"
          @move-block="(s, id, offset) => shift(s.blocks ?? [], id, offset)"
          @remove-block="(s, b) => (removing = { section: s, block: b })"
        />
        <ThemeSettings v-else :styles="theme.styles" @change="setStyles" />
      </div>
    </template>

    <div class="builder-stage" :class="`builder-stage--${device}`">
      <StorefrontPreview
        v-bind="previewProps"
        :sections="sections"
        :styles="theme.styles"
        :template="template"
        :device="device"
        interactive
        :selected-id="sectionId"
        :selected-block-id="blockId"
        @select="choose"
        @select-block="choose"
      />
    </div>

    <template v-if="section && def" #right>
      <div class="builder-panel">
        <div class="d-flex align-center ga-2">
          <v-icon size="18" class="text-medium-emphasis" aria-hidden="true">{{ def.icon }}</v-icon>
          <h2 class="builder-panel__title text-truncate">{{ block ? def.title : section.label }}</h2>
          <v-btn icon="x" variant="text" size="small" class="ms-auto" aria-label="Close settings" @click="choose(null)" />
        </div>
        <MpFormGrid>
          <template v-if="!block">
            <v-text-field v-model="section.label" label="Section Name" />
            <v-btn variant="tonal" color="primary" prepend-icon="sparkles" @click="daVinci">Edit with Da Vinci</v-btn>
          </template>
          <FieldList :key="block?.id ?? section.id" :fields="fields" :settings="(block ?? section).settings" :collections="collections" @change="setField" />
        </MpFormGrid>
      </div>
    </template>
  </MpBuilderShell>

  <v-card v-else flat border rounded="lg">
    <MpEmptyState icon="palette" title="Theme not found" description="This store has no theme with that address." action-label="Themes" :heading-level="1" @action="router.push(at('themes'))" />
  </v-card>

  <AddSectionDialog v-model="addOpen" :sections="addable" :is-kind-disabled="taken" @add="addSection($event)" @add-variant="addSection" @generate="daVinci" />
  <MpConfirmDialog
    :model-value="!!removing"
    danger
    :title="removing?.block ? 'Remove this block?' : 'Remove this section?'"
    :message="removing?.block ? 'It is removed from its section. Add it again at any time.' : `“${removing?.section.label}” is removed from the ${TEMPLATE_TYPE_LABELS[template]} page. Add it again at any time.`"
    confirm-label="Remove"
    @update:model-value="(open: boolean) => { if (!open) removing = null }"
    @confirm="remove"
  />
  <MpConfirmDialog v-model="publishing" :title="`Publish ${row?.name}?`" :message="live ? `Your changes go live on ${store?.title}.` : `${row?.name} replaces the current theme of ${store?.title}.`" confirm-label="Publish" @confirm="publish" />
  <MpConfirmDialog v-model="confirmLeave" danger :title="leaveTitle" :message="leaveMessage" :confirm-label="leaveConfirmLabel" @confirm="discardAndLeave" />
</template>

<style scoped lang="scss">
.builder-title {
  min-width: 0;
}

.builder-title__store {
  margin: 0;
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-bold);
  line-height: var(--mp-lineHeight-compact);
}

.builder-page {
  width: var(--mp-component-toolbar-titleMinWidth);
}

/* A phone is its own preview size: the sizes go, and the page picker takes a line under the store. */
@media (max-width: $mp-layout-breakpointCompact) {
  .builder-devices {
    display: none;
  }

  .builder-page {
    width: 100%;
  }

  :deep(.mp-builder__center) {
    flex: 1 0 100%;
    order: 1;
    padding-inline: var(--mp-space-16);
  }

  :deep(.mp-builder__actions) {
    order: 2;
  }
}

.builder-panel {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
  padding: var(--mp-space-16);
}

.builder-panel__title {
  margin: 0;
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
}

.builder-stage {
  margin-inline: auto;
  padding: var(--mp-space-24);
}

.builder-stage--tablet {
  max-width: calc(var(--mp-space-80) * 10);
}

.builder-stage--mobile {
  max-width: calc(var(--mp-space-80) * 5.5);
}
</style>
