<script setup lang="ts">
// Contact Search (Marketing and Service): By Email or By Phone, the search field whose placeholder
// follows the choice, and under it the account's top seven contacts by lifetime value, or the
// contacts that match what was typed, in a list that scrolls. A row opens the contact.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { cur } from '../../../paths'
import { contactRows } from '../contacts/data'
import { contactDetail } from '../contacts/[contactId]/data'
import DashScroll from './DashScroll.vue'

const route = useRoute()
const accountId = String(route.params.accountId)

const SHOWN = 7
const BY = [
  { value: 'email', label: 'By Email' },
  { value: 'phone', label: 'By Phone' },
]
const by = ref<string | null>('email')
const query = ref('')

/** Contacts with a name, each with the lifetime value their contact page shows. */
const named = contactRows
  .filter((row) => row.name !== '--' && row.name !== 'Guest Customer')
  .map((row) => {
    const detail = contactDetail(row.id)
    return { row, value: Number(detail.lifetimeValue), orders: detail.orders.length }
  })
const top = [...named].sort((a, b) => b.value - a.value || a.row.id - b.row.id).slice(0, SHOWN)

const matches = computed(() => {
  const text = query.value.trim().toLowerCase()
  if (!text) return top
  const field = by.value === 'phone' ? 'phone' : 'email'
  return named.filter((c) => c.row[field].toLowerCase().replace(/\s/g, '').includes(text.replace(/\s/g, ''))).slice(0, SHOWN)
})

const initials = (name: string) => name.split(' ').map((part) => part[0]).join('').slice(0, 2)
const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
</script>

<template>
  <div class="d-flex flex-column flex-grow-1 ga-3 contact-search">
    <MpSegmentedControl v-model="by" :items="BY" size="sm" ariaLabel="Search contacts by" />
    <!-- A search field: placeholder and aria-label, no label, as live. -->
    <v-text-field
      v-model="query"
      prepend-inner-icon="search"
      :placeholder="by === 'email' ? 'Search by Email' : 'Search by Phone'"
      :aria-label="by === 'email' ? 'Search by Email' : 'Search by Phone'"
      hide-details
      class="flex-grow-0"
    />
    <div class="mp-meta-label">{{ query.trim() ? 'Matching contacts' : 'Top contacts' }}</div>
    <DashScroll>
      <div v-if="matches.length" role="list" :aria-label="query.trim() ? 'Matching contacts' : 'Top contacts'">
        <MpListRow
          v-for="c in matches"
          :key="c.row.id"
          role="listitem"
          variant="divided"
          :title="c.row.name"
          :subtitle="by === 'phone' ? c.row.phone : c.row.email"
          :to="cur(`/accounts/${accountId}/contacts/${c.row.id}`)"
        >
          <template #lead>
            <v-avatar size="32" color="primary" variant="tonal" class="text-caption font-weight-medium">{{ initials(c.row.name) }}</v-avatar>
          </template>
          <template #trailing>
            <div class="text-end">
              <div class="text-body-2 font-weight-medium">{{ money(c.value) }}</div>
              <div class="text-caption text-medium-emphasis">{{ c.orders }} {{ c.orders === 1 ? 'order' : 'orders' }}</div>
            </div>
          </template>
        </MpListRow>
      </div>
      <MpEmptyState v-else title="No contacts match" :description="`No contact's ${by === 'phone' ? 'phone' : 'email'} has “${query.trim()}” in it.`" :heading-level="3" />
    </DashScroll>
  </div>
</template>

<style scoped>
/* Gives way to the card's height, so the list inside it can scroll. */
.contact-search {
  min-height: 0;
}
</style>
