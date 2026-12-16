<script setup lang="ts">
// 301 Redirects — live /commerce/:accountId/settings/301-redirects (docs/current-app/specs/settings-301-redirects.md).
// The create form is inline above the list; Create stores nothing, Cancel clears it.
import { computed, ref } from 'vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'

interface Row { id: number; from: string; to: string }

const TITLE_TIP = 'A 301 redirect sends visitors and search engines from an old URL to a new one, keeping your SEO value intact and avoiding broken links. You can create redirects one by one.'
const FROM_TIP = "Enter the full URL you want to redirect visitors from (eg; https://yourstore.com/old-page). This is the original link that will be replaced. Use this when you've changed a page's URL, removed content, or want to consolidate traffic from older links to a new destination."
const TO_TIP = 'Enter the full URL you want visitors to be sent to (eg; https://yourstore.com/new-page). This is the destination that replaces the old URL for both customers and search engines.'

const rows = ref<Row[]>([])
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)
const from = ref('')
const to = ref('')

const headers = [
  { title: 'Redirect From', key: 'from', sortable: false },
  { title: 'Redirect To', key: 'to', sortable: false, align: 'center' as const },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

function clear() {
  from.value = ''
  to.value = ''
}
</script>

<template>
  <CurPage title="301 Redirects" eyebrow="Settings · 301 Redirects">
    <template #title-append>
      <v-tooltip location="top" max-width="360">
        <template #activator="{ props: tip }">
          <v-btn v-bind="tip" icon="info" variant="text" size="small" aria-label="About 301 Redirects" />
        </template>
        {{ TITLE_TIP }}
      </v-tooltip>
    </template>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Create New URL Redirect" />
      <MpFormGrid :cols="2">
        <div class="d-flex align-center ga-1">
          <v-text-field v-model="from" label="Redirect From *" placeholder="Type URL" />
          <v-tooltip location="top" max-width="360">
            <template #activator="{ props: tip }">
              <v-btn v-bind="tip" icon="info" variant="text" size="small" aria-label="About Redirect From" />
            </template>
            {{ FROM_TIP }}
          </v-tooltip>
        </div>
        <div class="d-flex align-center ga-1">
          <v-text-field v-model="to" label="Redirect To *" placeholder="Type URL" />
          <v-tooltip location="top" max-width="360">
            <template #activator="{ props: tip }">
              <v-btn v-bind="tip" icon="info" variant="text" size="small" aria-label="About Redirect To" />
            </template>
            {{ TO_TIP }}
          </v-tooltip>
        </div>
      </MpFormGrid>
      <div class="d-flex justify-end ga-2 mt-4">
        <v-btn variant="text" @click="clear">Cancel</v-btn>
        <v-btn color="primary" variant="flat">Create</v-btn>
      </div>
    </v-card>

    <MpSectionHeader title="All Page Redirects" />
    <CurTable :headers="headers" :items="rows" title="301 Redirects" :meta="recordsLabel" empty-text="No records found" />
  </CurPage>
</template>
