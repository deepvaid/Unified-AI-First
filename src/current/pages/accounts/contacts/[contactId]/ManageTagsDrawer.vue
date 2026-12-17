<script setup lang="ts">
// Manage Contact Tags, as live (docs/current-app/specs/contact-detail.md › Add Contact Tags): Save
// under the subtitle, a search, then the selected and unselected tags. Ticking a tag moves it up;
// Save closes. Nothing is kept.
import { computed, ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { ACCOUNT_TAGS } from './data'

const open = defineModel<boolean>({ required: true })

const search = ref('')
const selected = ref<string[]>([])
const matching = computed(() => ACCOUNT_TAGS.filter((tag) => tag.toLowerCase().includes(search.value.trim().toLowerCase())))
const chosen = computed(() => matching.value.filter((tag) => selected.value.includes(tag)))
const unchosen = computed(() => matching.value.filter((tag) => !selected.value.includes(tag)))

watch(open, (isOpen) => {
  if (isOpen) return
  search.value = ''
  selected.value = []
})
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Manage Contact Tags" subtitle="Select the available tags to associate the customer with that tag." size="md">
    <div>
      <v-btn variant="outlined" @click="open = false">Save</v-btn>
    </div>
    <v-text-field v-model="search" prepend-inner-icon="search" placeholder="Search" aria-label="Search tags" />

    <MpFormSection :title="`Selected Tags (${chosen.length})`">
      <div v-if="!chosen.length" class="text-body-2">No Selections</div>
      <v-checkbox v-for="tag in chosen" :key="tag" v-model="selected" :value="tag" :label="tag" hide-details density="compact" />
    </MpFormSection>
    <MpFormSection :title="`Unselected Tags (${unchosen.length})`">
      <v-checkbox v-for="tag in unchosen" :key="tag" v-model="selected" :value="tag" :label="tag" hide-details density="compact" />
    </MpFormSection>
  </MpDrawerWrapper>
</template>
