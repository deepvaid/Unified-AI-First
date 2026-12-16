<script setup lang="ts">
// Manage Contact Lists, as live (docs/current-app/specs/contact-detail.md › Add to Lists): Save under
// the subtitle, the Selected / Unselected tabs, a search, and the selected lists under Subscribed and
// Unsubscribed. Ticking an unselected list moves it to Subscribed; Save closes. Nothing is kept.
import { computed, ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { ACCOUNT_LISTS } from './data'

const open = defineModel<boolean>({ required: true })

const tab = ref('selected')
const search = ref('')
const selected = ref<string[]>([])
const matching = computed(() => ACCOUNT_LISTS.filter((list) => list.toLowerCase().includes(search.value.trim().toLowerCase())))
const subscribed = computed(() => matching.value.filter((list) => selected.value.includes(list)))
const unselected = computed(() => matching.value.filter((list) => !selected.value.includes(list)))
const tabs = computed(() => [
  { key: 'selected', label: `Selected Lists (${subscribed.value.length})` },
  { key: 'unselected', label: `Unselected Lists(${unselected.value.length})` },
])

watch(open, (isOpen) => {
  if (isOpen) return
  tab.value = 'selected'
  search.value = ''
  selected.value = []
})
</script>

<template>
  <MpDrawerWrapper
    v-model="open"
    title="Manage Contact Lists"
    subtitle="Select the check box to add the contact to the list and then use the toggle button to manage contact's Email and SMS subscription."
    size="md"
  >
    <div>
      <v-btn variant="outlined" @click="open = false">Save</v-btn>
    </div>
    <MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Contact lists" />
    <v-text-field v-model="search" prepend-inner-icon="search" placeholder="Search" aria-label="Search lists" />

    <template v-if="tab === 'selected'">
      <MpFormSection :title="`Subscribed (${subscribed.length})`">
        <v-checkbox v-for="list in subscribed" :key="list" v-model="selected" :value="list" :label="list" hide-details density="compact" />
      </MpFormSection>
      <MpFormSection title="Unsubscribed (0)" />
    </template>
    <div v-else>
      <v-checkbox v-for="list in unselected" :key="list" v-model="selected" :value="list" :label="list" hide-details density="compact" />
    </div>
  </MpDrawerWrapper>
</template>
