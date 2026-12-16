<script setup lang="ts">
// Tags — live /service/:accountId/tags (docs/current-app/specs/settings-ticket-tags.md). Empty on the account.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpTagChip from '@/components/MpTagChip.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)

interface Swatch { hue: 'sky' | 'green' | 'slate' | 'amber' | 'violet' | 'blue' | 'orange' | 'red'; hex: string }
const SWATCHES: Swatch[] = [
  { hue: 'sky', hex: '#4C9AFF' },
  { hue: 'green', hex: '#1F8A3B' },
  { hue: 'slate', hex: '#D3DAE8' },
  { hue: 'amber', hex: '#FFC400' },
  { hue: 'violet', hex: '#6554C0' },
  { hue: 'blue', hex: '#0052CC' },
  { hue: 'orange', hex: '#FF8B00' },
  { hue: 'red', hex: '#DE350B' },
]

const open = ref(false)
const name = ref('')
const picked = ref(0)
const swatch = computed(() => SWATCHES[picked.value]!)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false, align: 'center' as const },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const rows: { id: number }[] = []

function save() {
  open.value = false
  name.value = ''
  picked.value = 0
}
</script>

<template>
  <CurPage
    title="Tags"
    :breadcrumb="[{ title: 'Settings', to: cur(`/accounts/${accountId}/settings`) }, { title: 'Tags' }]"
  >
    <template #actions>
      <v-btn color="primary" variant="flat" @click="open = true">New Tag</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" empty-text="No records found" />

    <MpDrawerWrapper v-model="open" title="New Tag" size="md">
      <div class="text-body-2 text-medium-emphasis">Create tags so that you can mark tickets.</div>
      <v-text-field v-model="name" label="Tag Name" />
      <MpFormField label="Tag Color">
        <div class="d-flex ga-2" role="radiogroup" aria-label="Tag Color">
          <v-btn
            v-for="(s, i) in SWATCHES"
            :key="s.hex"
            icon
            size="small"
            variant="flat"
            role="radio"
            :aria-checked="picked === i"
            :aria-label="s.hex"
            :class="['swatch', { 'swatch--on': picked === i }]"
            :style="{ background: s.hex }"
            @click="picked = i"
          >
            <v-icon v-if="picked === i" size="16">check</v-icon>
          </v-btn>
        </div>
      </MpFormField>
      <v-text-field :model-value="swatch.hex" label="Use Custom Color" readonly class="mp-field-readonly" />
      <div><MpTagChip :name="name || 'Tag preview'" :color="swatch.hue" size="sm" /></div>
      <template #footer>
        <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!name.trim()" @click="save">Save</v-btn>
      </template>
    </MpDrawerWrapper>
  </CurPage>
</template>

<style scoped>
.swatch {
  border-radius: var(--mp-radius-4);
  color: var(--on-surface);
}
.swatch--on {
  outline: 2px solid var(--accent-default);
  outline-offset: 2px;
}
</style>
