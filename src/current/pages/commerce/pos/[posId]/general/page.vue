<script setup lang="ts">
// POS channel editor › General — live /commerce/:accountId/pos/:id/general (docs/current-app/specs/sales-channel-edit.md).
// Eyebrow, back link to Sales Channels, title, Cancel and Save; the form card (Name, type, Location
// multi-select, Internal Note) and the Status card beside it, tops aligned.
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'
import PosEditorShell from '../PosEditorShell.vue'

const route = useRoute()
const router = useRouter()
const listPath = cur(`/commerce/${String(route.params.accountId)}/sales-channel`)

const LOCATIONS: string[] = ['Adelaide', 'Melbourne', 'Sydney', 'Brisbane']
const STATUSES: string[] = ['Draft', 'Published']
const TYPES: string[] = ['POS']

const name = ref('POS')
const type = ref('POS')
const locations = ref<string[]>(['Brisbane', 'Adelaide', 'Melbourne', 'Sydney'])
const note = ref('Retail Cloud Point of Sale sales channel for in-store sales')
const status = ref('Published')
</script>

<template>
  <PosEditorShell>
    <CurPage title="General" eyebrow="Sales Channels · POS · General" :back-to="listPath">
      <template #actions>
        <v-btn variant="outlined" :to="listPath">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="router.push(listPath)">Save</v-btn>
      </template>

      <div class="cur-general">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpFormGrid :cols="1">
            <v-text-field v-model="name" label="Name *" />
            <v-select v-model="type" :items="TYPES" label="Sales Channel Type *" />
            <v-select v-model="locations" :items="LOCATIONS" label="Location" multiple clearable>
              <template #selection="{ item, index }">
                <v-chip v-if="index === 0" size="small" closable @click:close="locations = locations.filter((l) => l !== item.value)">{{ item.title }}</v-chip>
                <span v-else-if="index === 1" class="text-body-2 ms-2">+{{ locations.length - 1 }} others</span>
              </template>
            </v-select>
            <v-textarea v-model="note" label="Internal Note" rows="3" />
          </MpFormGrid>
        </v-card>
        <v-card flat border rounded="lg" class="mp-card-inset cur-general__status">
          <h2 class="mp-section-title mb-4">Status</h2>
          <v-select v-model="status" :items="STATUSES" aria-label="Status" hide-details />
        </v-card>
      </div>
    </CurPage>
  </PosEditorShell>
</template>

<style scoped>
.cur-general {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: var(--mp-space-24);
  align-items: start;
}
</style>
