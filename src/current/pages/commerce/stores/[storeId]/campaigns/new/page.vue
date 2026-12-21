<script setup lang="ts">
// Add New Campaign — live /commerce/:accountId/stores/:storeId/campaigns/new (docs/current-app/specs/store-admin.md):
// the campaign's name and lists, then live's timeline: before, during (dates and the templates that
// take over) and after. Create Campaign adds it to the list for the visit.
import { computed, reactive } from 'vue'
import { useRouter } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import { useToast } from '@/composables/useToast'
import { listRows } from '../../../../../accounts/lists/data'
import CurPage from '../../../../../../kit/CurPage.vue'
import { SAMPLE_TODAY, liveDateTime } from '../../../../../../kit/seed'
import { newId } from '../../../../../../kit/storeContent'
import { useStorePage } from '../../../../../../kit/useStorePage'

const { admin, at } = useStorePage()
const router = useRouter()
const { success } = useToast()
const list = at('campaigns')
const LISTS = ['All Contacts', ...listRows.map((row) => row.name)]
const PAGES = ['Home', 'Product', 'Collection', 'Cart', 'Page']
const form = reactive({ name: '', lists: ['All Contacts'], startDate: '', startTime: '', endDate: '', endTime: '', templates: [{ page: null as string | null, template: null as string | null }] })
const ready = computed(() => !!form.name.trim() && !!form.startDate && !!form.startTime && form.templates.every((t) => t.page && t.template))
const when = (date: string, time: string) => (date ? liveDateTime(new Date(`${date}T${time || '00:00'}`)) : '--')
function create() {
  const start = new Date(`${form.startDate}T${form.startTime}`)
  admin.campaigns.unshift({
    id: newId('campaign'), name: form.name.trim(), lists: form.lists.join(', '), template: form.templates.map((t) => t.page).join(', '),
    status: start > SAMPLE_TODAY ? 'Scheduled' : 'Active', from: when(form.startDate, form.startTime), to: when(form.endDate, form.endTime),
  })
  success('Campaign created.')
  router.push(list)
}
</script>

<template>
  <CurPage title="Add New Campaign" eyebrow="Storefront Campaigns · Add New Campaign" :back-to="list">
    <template #actions>
      <v-btn variant="outlined" :to="list">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!ready" @click="create">Create Campaign</v-btn>
    </template>
    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Campaign Details" />
      <MpFormGrid :cols="2">
        <v-text-field v-model="form.name" label="Campaign Name *" />
        <v-select v-model="form.lists" :items="LISTS" label="Select Contact list" multiple chips />
      </MpFormGrid>
    </v-card>
    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Campaign Timeline" />
      <v-timeline side="end" align="start" density="compact" truncate-line="both">
        <v-timeline-item size="x-small" dot-color="surface-variant">
          <h3 class="mp-section-title">Before Campaign</h3>
          <p class="text-body-2 text-medium-emphasis mb-3">Before the scheduled campaign begins, the default page templates will be displayed on each page. The campaign template will automatically replace it once the campaign starts.</p>
          <v-btn variant="outlined" :to="at('campaigns/templates')">Manage Defaults</v-btn>
        </v-timeline-item>
        <v-timeline-item size="x-small" dot-color="primary">
          <h3 class="mp-section-title">During Campaign</h3>
          <p class="text-body-2 text-medium-emphasis mb-4">While the campaign is running, the campaign templates replace the default templates on the selected pages. Once the campaign ends, the default templates will be restored automatically.</p>
          <MpFormGrid :cols="2">
            <v-text-field v-model="form.startDate" type="date" label="Start Date *" />
            <v-text-field v-model="form.startTime" type="time" label="Start Time *" :disabled="!form.startDate" />
          </MpFormGrid>
          <h4 class="text-subtitle-2 mt-6">Templates</h4>
          <p class="text-body-2 text-medium-emphasis mb-4">Templates define the layout and content of each campaign page. They control how the campaign is displayed to customers.</p>
          <MpFormGrid>
            <div v-for="(row, i) in form.templates" :key="i" class="mp-form-grid__trailing">
              <MpFormGrid :cols="2">
                <v-select v-model="row.page" :items="PAGES" label="Page *" />
                <v-select v-model="row.template" :items="['Default']" label="Select Template *" :disabled="!row.page" />
              </MpFormGrid>
              <v-btn icon="trash-2" variant="text" :disabled="form.templates.length === 1" aria-label="Remove template" @click="form.templates.splice(i, 1)" />
            </div>
          </MpFormGrid>
          <v-btn variant="text" prepend-icon="plus" class="mt-2" @click="form.templates.push({ page: null, template: null })">Add New Template</v-btn>
        </v-timeline-item>
        <v-timeline-item size="x-small" dot-color="surface-variant">
          <h3 class="mp-section-title">After Campaign</h3>
          <p class="text-body-2 text-medium-emphasis mb-4">After scheduling campaign end date, the default template for each page is automatically restored.</p>
          <MpFormGrid :cols="2">
            <v-text-field v-model="form.endDate" type="date" label="End Date" />
            <v-text-field v-model="form.endTime" type="time" label="End Time" :disabled="!form.endDate" />
          </MpFormGrid>
        </v-timeline-item>
      </v-timeline>
    </v-card>
  </CurPage>
</template>

<style scoped>
/* Every step's fields reach the card's end, however short its text. */
:deep(.v-timeline-item__body) {
  justify-self: stretch;
  width: 100%;
}
</style>
