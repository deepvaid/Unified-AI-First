<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import {
  connectionOf, fieldText, itemChange, returnedFields, searchContent, searchableFields,
  type ContentSource, type ContentSurface,
} from '@/merchandising/contentSearch'

// A content's indexed items, and what a query finds among them: only the searchable fields are
// matched, and each result lists the fields that come back with it.
const open = defineModel<boolean>({ required: true })
const props = defineProps<{ source: ContentSource | null }>()

const surface = ref<ContentSurface>('search')
// `clearable` empties the field to null.
const query = ref<string | null>('')
watch(open, (isOpen) => {
  if (isOpen) query.value = ''
})

const connection = computed(() => (props.source ? connectionOf(props.source.kind) : null))
const results = computed(() => (props.source ? searchContent(props.source, query.value ?? '', surface.value) : []))
const matched = computed(() => (props.source ? searchableFields(props.source.fields, surface.value) : []))
const returned = computed(() => (props.source ? returnedFields(props.source.fields, surface.value) : []))

const subtitle = computed(() => {
  const count = props.source?.items.length ?? 0
  const items = `${count} ${count === 1 ? 'item' : 'items'} indexed`
  return props.source?.lastSync ? `${items} · Last sync ${props.source.lastSync}` : items
})
</script>

<template>
  <MpDrawerWrapper v-model="open" :title="connection?.label ?? 'Content'" :subtitle="subtitle">
    <template v-if="source && source.items.length > 0">
      <MpSegmentedControl
        :model-value="surface"
        :items="[{ value: 'search', label: 'Search results' }, { value: 'autocomplete', label: 'Autocomplete' }]"
        ariaLabel="Where the content is looked up"
        @update:model-value="surface = ($event as ContentSurface)"
      />
      <!-- Chrome search: no label and no message, so `hide-details` keeps it one control tall. -->
      <v-text-field
        v-model="query"
        placeholder="Try what a shopper would type"
        aria-label="Search this content"
        prepend-inner-icon="search"
        clearable
        hide-details
      />
      <p class="text-caption text-medium-emphasis mb-0">
        {{ matched.length > 0 ? `Matched on ${matched.join(', ')}.` : 'No field is searchable here, so nothing typed will match.' }}
        {{ returned.length > 0 ? `Each result returns ${returned.join(', ')}.` : 'No field is returned with a result.' }}
      </p>

      <div class="text-body-2 font-weight-medium" aria-live="polite">
        {{ results.length }} {{ results.length === 1 ? 'result' : 'results' }}
      </div>

      <v-card v-for="item in results" :key="item.id" flat border rounded="lg" class="mp-card-inset mp-card-inset--compact">
        <div class="d-flex align-center justify-space-between ga-3" :class="{ 'mb-3': returned.length > 0 }">
          <span class="text-body-2 font-weight-bold">{{ item.title }}</span>
          <MpStatusChip :status="itemChange(item)" size="sm" />
        </div>
        <dl v-if="returned.length > 0" class="mp-label-value mp-label-value--inline">
          <div v-for="name in returned" :key="name">
            <dt>{{ name }}</dt>
            <dd :class="{ 'text-medium-emphasis': !fieldText(item, name) }">{{ fieldText(item, name) || 'None' }}</dd>
          </div>
        </dl>
      </v-card>

      <MpEmptyState
        v-if="results.length === 0"
        icon="search-x"
        title="No content matches"
        description="Only the searchable fields are matched. Try another word, or make more fields searchable."
      />
    </template>

    <MpEmptyState
      v-else
      icon="file-text"
      title="No items indexed yet"
      description="Items show here after the first sync of this content source."
    />

    <template #footer>
      <v-btn variant="text" class="text-none" @click="open = false">Close</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
