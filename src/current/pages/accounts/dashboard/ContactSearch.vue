<script setup lang="ts">
// Contact Search (Marketing and Service), with what UAT shows and no more (product owner, 28 Dec
// 2026): By Email or By Phone, and the search field whose placeholder follows the choice and which
// says when an email is not complete. On Service the account's top contacts are listed under it.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpListRow from '@/components/MpListRow.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { cur } from '../../../paths'
import { contactRows } from '../contacts/data'
import { contactDetail } from '../contacts/[contactId]/data'
import DashScroll from './DashScroll.vue'

const props = defineProps<{
  /** Lists the account's top contacts under the field, as Service does. */
  topContacts?: boolean
}>()

const accountId = String(useRoute().params.accountId)

const BY = [
  { value: 'email', label: 'By Email' },
  { value: 'phone', label: 'By Phone' },
]
const by = ref<string | null>('email')
const query = ref('')
const placeholder = computed(() => (by.value === 'phone' ? 'Search by Phone Number' : 'Search by Email'))
const error = computed(() => {
  const text = query.value.trim()
  return by.value === 'email' && text && !/^\S+@\S+\.\S+$/.test(text) ? 'Invalid email.' : ''
})

/** The seven named contacts with the highest lifetime value. */
const top = props.topContacts
  ? contactRows
      .filter((row) => row.name !== '--' && row.name !== 'Guest Customer')
      .map((row) => ({ row, value: Number(contactDetail(row.id).lifetimeValue) }))
      .sort((a, b) => b.value - a.value || a.row.id - b.row.id)
      .slice(0, 7)
      .map(({ row }) => row)
  : []

const initials = (name: string) => name.split(' ').map((part) => part[0]).join('').slice(0, 2)
</script>

<template>
  <div class="d-flex flex-column flex-grow-1 ga-3 contact-search">
    <MpSegmentedControl v-model="by" :items="BY" size="sm" ariaLabel="Search contacts by" />
    <!-- A search field: placeholder and aria-label, no label, as live. -->
    <v-text-field
      v-model="query"
      prepend-inner-icon="search"
      :placeholder="placeholder"
      :aria-label="placeholder"
      :error-messages="error"
      class="flex-grow-0"
    />
    <template v-if="topContacts">
      <div class="mp-meta-label">Top contacts</div>
      <DashScroll>
        <div role="list" aria-label="Top contacts">
          <MpListRow
            v-for="contact in top"
            :key="contact.id"
            role="listitem"
            variant="divided"
            :title="contact.name"
            :subtitle="contact.email"
            :to="cur(`/accounts/${accountId}/contacts/${contact.id}`)"
          >
            <template #lead>
              <v-avatar size="32" color="primary" variant="tonal" class="text-caption font-weight-medium">{{ initials(contact.name) }}</v-avatar>
            </template>
          </MpListRow>
        </div>
      </DashScroll>
    </template>
  </div>
</template>

<style scoped>
/* Gives way to the card's height, so the list inside it can scroll. */
.contact-search {
  min-height: 0;
}
</style>
