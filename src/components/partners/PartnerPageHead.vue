<script setup lang="ts">
import PartnerMark from './PartnerMark.vue'
import type { PartnerLook } from '@/partners/model'

// The head of an app's page and of an agency's: its logo, name, one line, the facts a merchant compares, and the one
// thing to do about it.

withDefaults(defineProps<{
  look: PartnerLook
  /** One that was uploaded: it goes before the look's own. */
  logo?: string
  name: string
  line: string
  /** 1 where it is the page itself, 2 as a preview on another. */
  headingLevel?: 1 | 2
}>(), {
  headingLevel: 1,
})
defineSlots<{
  /** Beside the name: the tier. */
  'title-append'?(): unknown
  /** Each fact a `<span>`; the price, where it stands here, a `<strong>`. */
  facts?(): unknown
  actions?(): unknown
}>()
</script>

<template>
  <header class="partner-head">
    <PartnerMark :look="look" :src="logo" size="lg" />
    <div class="partner-head__who">
      <div class="partner-head__title">
        <component :is="`h${headingLevel}`" class="partner-head__name" :class="headingLevel === 1 ? 'mp-display-sm' : 'partner-head__name--under'">{{ name }}</component>
        <slot name="title-append" />
      </div>
      <p>{{ line }}</p>
      <div class="partner-head__facts"><slot name="facts" /></div>
    </div>
    <div v-if="$slots.actions" class="partner-head__actions"><slot name="actions" /></div>
  </header>
</template>

<style scoped>
.partner-head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-16) var(--mp-space-20);
}

.partner-head__who {
  flex: 1 1 200px;
  min-width: 0;
}

.partner-head__who p {
  margin: var(--mp-space-4) 0 0;
  font-size: var(--mp-fontSize-16);
  text-wrap: pretty;
}

.partner-head__title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-4) var(--mp-space-12);
}

.partner-head__name {
  overflow-wrap: anywhere;
}

/* On a preview, under the page's own title. */
.partner-head__name--under {
  margin: 0;
  font-size: var(--mp-fontSize-24);
  font-weight: var(--mp-fontWeight-semibold);
  letter-spacing: var(--mp-letterSpacing-tight);
  line-height: 1.25;
}

.partner-head__facts {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-4) var(--mp-space-20);
  margin-top: var(--mp-space-10);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-14);
}

.partner-head__facts :deep(.partner-rating) {
  font-size: inherit;
}

/* The one a merchant compares first. */
.partner-head__facts :slotted(strong) {
  color: var(--on-surface);
  font-weight: var(--mp-fontWeight-medium);
}

.partner-head__actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--mp-space-8);
}

/* On a phone the name stands beside the logo, and everything else under both, from one edge to the other. */
@media (max-width: 600px) {
  .partner-head {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: var(--mp-space-12) var(--mp-space-16);
  }

  .partner-head__who {
    display: contents;
  }

  .partner-head__who p,
  .partner-head__facts,
  .partner-head__actions {
    grid-column: 1 / -1;
    margin: 0;
  }

  .partner-head__actions {
    flex-direction: row;
    align-items: center;
  }
}
</style>
