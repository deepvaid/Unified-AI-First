<script setup lang="ts">
// Retail › Receipt Templates — live /commerce/:accountId/retail/receipt-templates
// (docs/current-app/specs/receipt-templates.md). The newer layout with live's doubled eyebrow (the
// frame's line, then "Retail / Receipts"), "Create template", the Ready-made / My templates tabs and a
// grid of template cards. Create template opens the editor in place, as live: the address does not
// change. Preview, Customise, Publish / Unpublish keep their look (live did not press them).
import { computed, ref } from 'vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import ReceiptEditor from './ReceiptEditor.vue'
import ReceiptPaper from './ReceiptPaper.vue'
import { templates } from './data'

const editing = ref(false)
const tab = ref('ready')
const readyMade = templates.filter((t) => t.readyMade)
const mine = templates.filter((t) => !t.readyMade)
const tabs = [
  { key: 'ready', label: 'Ready-made', count: readyMade.length },
  { key: 'mine', label: 'My templates', count: mine.length },
]
const shown = computed(() => (tab.value === 'ready' ? readyMade : mine))
</script>

<template>
  <ReceiptEditor v-if="editing" @close="editing = false" />

  <CurPage
    v-else
    title="Receipt Templates"
    breadcrumb="Retail · Receipt Templates"
    eyebrow="Retail / Receipts"
    subtitle="Save your receipt designs, then publish them for selection in POS printer settings."
  >
    <template #actions>
      <v-btn color="primary" variant="flat" prepend-icon="plus" @click="editing = true">Create template</v-btn>
    </template>

    <template #tabs>
      <MpFilterTabs v-model="tab" :tabs="tabs" ariaLabel="Template groups" />
    </template>

    <div class="cur-templates">
      <v-card v-for="template in shown" :key="template.id" flat border rounded="lg" class="cur-template">
        <div class="cur-template__media">
          <ReceiptPaper
            :sections="template.sections"
            :width="template.width"
            :store-phone="template.storePhone"
            :compact="template.compact"
            size="sm"
          />
          <v-btn variant="flat" color="surface" border prepend-icon="eye" class="cur-template__preview">Preview</v-btn>
        </div>
        <div class="mp-card-inset d-flex flex-column ga-1">
          <div class="d-flex align-center flex-wrap ga-2">
            <h2 class="cur-template__name">{{ template.name }}</h2>
            <MpStatusChip :status="template.published ? 'Published to POS' : 'Not published'" size="sm" />
          </div>
          <div class="text-body-2 text-medium-emphasis">{{ template.width }} · {{ template.origin }}</div>
          <div class="text-body-2">{{ template.description }}</div>
          <div class="d-flex align-center ga-2 mt-3">
            <v-btn variant="outlined" class="flex-grow-1">Customise</v-btn>
            <v-btn variant="text" color="primary" class="flex-grow-1">{{ template.published ? 'Unpublish' : 'Publish' }}</v-btn>
            <v-btn v-if="!template.readyMade" variant="text" class="flex-grow-1" :disabled="template.published">Delete</v-btn>
          </div>
        </div>
      </v-card>
    </div>

    <div v-if="tab === 'mine'" class="d-flex align-center ga-2 text-body-2 text-medium-emphasis">
      <v-icon icon="info" size="small" />
      Each printer uses its selected published template. Select templates in POS printer settings.
    </div>
  </CurPage>
</template>

<style scoped>
.cur-templates {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mp-component-card-gap);
}

/* The grey top of a card: the receipt preview, cropped and fading out, with Preview over it. */
.cur-template__media {
  position: relative;
  display: flex;
  justify-content: center;
  height: calc(var(--mp-space-80) * 2);
  padding-top: var(--mp-space-16);
  overflow: hidden;
  background: var(--surface-secondary);
  color: var(--on-surface);
}

.cur-template__media::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: var(--mp-space-48);
  background: linear-gradient(to bottom, transparent, var(--surface-secondary));
  pointer-events: none;
}

.cur-template__preview {
  position: absolute;
  bottom: var(--mp-space-12);
  left: 50%;
  z-index: 1;
  transform: translateX(-50%);
}

.cur-template__name {
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-bold);
  color: var(--text-primary);
}
</style>
