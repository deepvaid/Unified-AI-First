<script setup lang="ts">
// The top of a replica screen, the target app's way (the product owner's ask, 16 Dec 2026): the
// trail as the eyebrow over the title ("Settings · Tags") with the back link to the level above
// beside the title, then the title and actions (MpPageHeader), then tabs, then the page. Live's
// linked breadcrumb is drawn this way, as the design system draws a page's place. `#lead` is the
// control some live pages hang left of the title. `#above-title` holds what a live page puts between
// its trail and its title (the acquisition form builder's step indicator). The title is the live
// title verbatim, its count included ("Contacts (750)").
import { computed } from 'vue'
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

const trail = computed<TrailItem[]>(() =>
  typeof props.breadcrumb === 'string' ? [{ title: props.breadcrumb }] : (props.breadcrumb ?? []),
)
const label = computed(() => props.eyebrow ?? (trail.value.length ? trail.value.map((t) => t.title).join(' · ') : undefined))
const back = computed(() => props.backTo ?? [...trail.value].reverse().find((t) => t.to && !t.disabled)?.to)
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
