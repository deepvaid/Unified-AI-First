<script setup lang="ts">
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'

// A module's front door: the module's own work first (the default slot, which the page fills with
// what is happening in it), then one compact list of its pages, each with a fact from the account.

export interface ChildPage {
  icon: string
  title: string
  /** What is in it right now: "42 campaigns, 8 drafts". Never a description of the page. */
  fact: string
  to: string
}

withDefaults(defineProps<{
  title: string
  description?: string
  childPages: ChildPage[]
  /** Heads the list of pages. */
  pagesTitle?: string
}>(), {
  description: undefined,
  pagesTitle: 'Go to',
})

defineSlots<{
  /** What is happening in the module: rows of cards (`mp-landing-row` sets two side by side). */
  default?(): unknown
  /** The page's actions, the primary one last. */
  actions?(): unknown
}>()
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader :title="title" :subtitle="description">
      <template v-if="$slots.actions" #actions><slot name="actions" /></template>
    </MpPageHeader>

    <slot />

    <MpWidgetCard :title="pagesTitle">
      <nav class="module-landing__pages" :aria-label="`${title} pages`">
        <MpListRow v-for="page in childPages" :key="page.title" :to="page.to" :title="page.title" :subtitle="page.fact">
          <template #lead><v-icon size="18" class="text-medium-emphasis">{{ page.icon }}</v-icon></template>
        </MpListRow>
      </nav>
    </MpWidgetCard>
  </div>
</template>

<style scoped>
.module-landing__pages {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, calc(var(--mp-space-80) * 3)), 1fr));
  gap: var(--mp-space-4) var(--mp-space-40);
}

/* Two cards side by side, the first the wider, until the page is too narrow for both. */
:slotted(.mp-landing-row) {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: var(--mp-space-20);
}

@media (max-width: 1100px) {
  :slotted(.mp-landing-row) {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
