<script setup lang="ts">
import { documentTypeLabel, fileSizeLabel } from '@/b2b/applications'
import type { ApplicationDocument } from '@/b2b/applications'
import { documentKindLabel } from '@/b2b/settings'
import { placedOn } from '@/storefront/shopperOrders'
import MpListRow from '@/components/MpListRow.vue'

/** A document, who sent it when that needs saying, and where its file opens from (none: only what the file was is kept). */
export interface TradeDocumentItem {
  document: ApplicationDocument
  sentBy?: string
  url?: string
}

/**
 * The documents a business sent with its business account application: what each is,
 * the file's name, type and size, and when it was sent. A file that can be opened
 * has a View link; one whose bytes were not kept says so instead.
 */
defineProps<{
  items: TradeDocumentItem[]
  /** What to say when there are none. */
  emptyText?: string
}>()

const facts = (item: TradeDocumentItem): string =>
  [item.document.name, documentTypeLabel(item.document.type), fileSizeLabel(item.document.size), `Sent ${placedOn(item.document.addedAt)}${item.sentBy ? ` by ${item.sentBy}` : ''}`].join(' · ')
</script>

<template>
  <div v-if="items.length">
    <MpListRow v-for="item in items" :key="item.document.id" variant="divided" :title="documentKindLabel(item.document.kind)">
      <template #lead><v-icon size="20" class="text-medium-emphasis">file-text</v-icon></template>
      <template #subtitle>
        {{ facts(item) }}
        <span v-if="!item.url" class="d-block">Uploaded in this demo. Only the file’s name and size are kept.</span>
      </template>
      <template v-if="item.url" #trailing>
        <v-btn
          :href="item.url"
          target="_blank"
          rel="noopener"
          variant="text"
          size="small"
          prepend-icon="external-link"
          class="text-none"
          :aria-label="`View ${item.document.name}`"
        >
          View
        </v-btn>
      </template>
    </MpListRow>
  </div>
  <p v-else class="text-body-2 text-medium-emphasis mb-0">{{ emptyText ?? 'No documents were sent.' }}</p>
</template>
