<script setup lang="ts">
// The top of a replica screen, the target app's way (the product owner's ask, 16 Dec 2026): the
// trail as the eyebrow over the title ("Settings · Tags") with the back link to the level above
// beside the title, then the title and actions (MpPageHeader), then tabs, then the page. Live's
// linked breadcrumb is drawn this way, as the design system draws a page's place. `#lead` is the
// control some live pages hang left of the title. `#above-title` holds what a live page puts between
// its trail and its title (the acquisition form builder's step indicator). The title is the live
// title verbatim, its count included ("Contacts (750)"). Beside a rail (Settings, a web store:
// kit/railShell.ts) a section's own page has neither, as the target's has not: the rail says where
// you are. A page below a section keeps the section as its eyebrow and its back link.
import { computed, inject } from 'vue'
import { RAIL_ROOT } from './railShell'
import MpPageHeader from '@/components/MpPageHeader.vue'

interface TrailItem {
  title: string
  to?: string
  href?: string
  disabled?: boolean
}

const props = defineProps<{
  title: string
  /** The line under the title, where the live page has one. */
  subtitle?: string
  /** Where the page sits: one plain name, or levels with links (live's breadcrumb). */
  breadcrumb?: string | TrailItem[]
  /** The small uppercase label above the title ("Sales Orders"); wins over the trail. */
  eyebrow?: string
  /** The page one level up, for the back link; by default the trail's last linked level. */
  backTo?: string
}>()

const railRoot = inject(RAIL_ROOT, null)
const trail = computed<TrailItem[]>(() =>
  typeof props.breadcrumb === 'string' ? [{ title: props.breadcrumb }] : (props.breadcrumb ?? []),
)
const fullBack = computed(() => props.backTo ?? [...trail.value].reverse().find((t) => t.to && !t.disabled)?.to)
/** The path alone: a back link may carry a query. */
const atRoot = computed(() => !!railRoot && fullBack.value?.split('?')[0] === railRoot.path.value)
const back = computed(() => (atRoot.value ? undefined : fullBack.value))
const label = computed(() => {
  const full = props.eyebrow ?? (trail.value.length ? trail.value.map((t) => t.title).join(' · ') : undefined)
  // A place that only says the title again ("Sales Channels" over "Sales Channels") says nothing.
  if (full?.toLowerCase() === props.title.toLowerCase()) return undefined
  if (!railRoot || !full) return full
  // "Settings · Sending Domains · New" beside the Settings rail: the section the page is under.
  const levels = full.split(' · ')
  if (levels[0] === railRoot.title.value) levels.shift()
  if (atRoot.value) return undefined
  return levels.slice(0, -1).join(' · ') || levels[0]
})
</script>

<template>
  <div class="cur-page">
    <div class="cur-page__head">
      <div v-if="$slots.lead" class="cur-page__lead"><slot name="lead" /></div>
      <div class="cur-page__heading">
        <div v-if="$slots['above-title']" class="cur-page__above"><slot name="above-title" /></div>
        <MpPageHeader :title="title" :subtitle="subtitle" :eyebrow="label" :back-to="back">
          <template v-if="$slots['title-append']" #title-append><slot name="title-append" /></template>
          <template v-if="$slots.actions" #actions><slot name="actions" /></template>
        </MpPageHeader>
      </div>
    </div>
    <div v-if="$slots.tabs" class="cur-page__tabs"><slot name="tabs" /></div>
    <slot />
  </div>
</template>

<style scoped>
.cur-page {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.cur-page__head {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-12);
}

.cur-page__heading {
  flex: 1 1 auto;
  min-width: 0;
}

.cur-page__above {
  margin-bottom: var(--mp-space-16);
}

/* Tabs and what sits beside them ("Add filter") share one row and one centre line: the tabs'
   own space below goes, the page's gap spaces the row from what follows. */
.cur-page__tabs {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  min-width: 0;
}

.cur-page__tabs :deep(.mp-filter-tabs) {
  flex: 0 1 auto;
  min-width: 0;
  margin-bottom: 0 !important;
}
</style>
