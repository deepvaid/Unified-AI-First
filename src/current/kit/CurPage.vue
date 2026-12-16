<script setup lang="ts">
// The top of a replica screen, in the live order: the breadcrumb (a folder or parent name above the
// title, on the older pages), then the eyebrow, title and actions (MpPageHeader), then tabs, then
// the page. `#lead` is the control some live pages hang left of the title (Email Campaigns' folder
// button). `#above-title` holds what a live page puts between its breadcrumb and its title (the
// acquisition form builder's step indicator). The title is the live title verbatim, its count
// included ("Contacts (750)").
import { computed } from 'vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpBreadcrumb, { type BreadcrumbItem } from '@/components/transitional/MpBreadcrumb.vue'

const props = defineProps<{
  title: string
  /** The line under the title, where the live page has one. */
  subtitle?: string
  /** The line above the title on the older pages: one plain name, or levels with links. */
  breadcrumb?: string | BreadcrumbItem[]
  /** The small uppercase label above the title on the newer pages ("Sales Orders"). */
  eyebrow?: string
}>()

const crumbs = computed<BreadcrumbItem[]>(() =>
  typeof props.breadcrumb === 'string' ? [{ title: props.breadcrumb }] : (props.breadcrumb ?? []),
)
</script>

<template>
  <div class="cur-page">
    <div class="cur-page__head">
      <div v-if="$slots.lead" class="cur-page__lead"><slot name="lead" /></div>
      <div class="cur-page__heading">
        <MpBreadcrumb v-if="crumbs.length" :items="crumbs" class="cur-page__crumbs" />
        <div v-if="$slots['above-title']" class="cur-page__above"><slot name="above-title" /></div>
        <MpPageHeader :title="title" :subtitle="subtitle" :eyebrow="eyebrow">
          <template v-if="$slots['title-append']" #title-append><slot name="title-append" /></template>
          <template v-if="$slots.actions" #actions><slot name="actions" /></template>
        </MpPageHeader>
      </div>
    </div>
    <slot name="tabs" />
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

.cur-page__crumbs {
  margin-bottom: var(--mp-space-4);
}

.cur-page__above {
  margin-block: var(--mp-space-16);
}
</style>
