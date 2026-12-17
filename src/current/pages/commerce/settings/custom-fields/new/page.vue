<script setup lang="ts">
// Custom Fields · New — live /commerce/:accountId/settings/custom-fields/new (docs/current-app/specs/settings-custom-fields.md).
// Name, description, level and type on the left; status and availability on the right. Nothing is saved.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)
const listPath = cur(`/commerce/${accountId}/settings/custom-fields`)

const LEVELS: string[] = ['Product', 'Variants', 'Collections', 'Categories', 'Orders']
const TYPES: string[] = ['Short Text (80 char)', 'Text (255 char)', 'Text Area (Long)', 'Date', 'Integer Number', 'Decimal Number', 'True/False', 'Single-Select Dropdown', 'Multi-Select Dropdown', 'HTML Enriched Text']
const STATUSES: string[] = ['Active', 'Inactive']

const name = ref('')
const description = ref('')
const level = ref('Product')
const type = ref('Short Text (80 char)')
const status = ref('Active')
</script>

<template>
  <CurPage title="Add Custom Fields" eyebrow="Settings · Custom Fields · New" :back-to="listPath">
    <template #actions>
      <v-btn variant="outlined" :to="listPath">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :to="listPath">Save</v-btn>
    </template>

    <v-row>
      <v-col cols="12" md="8">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Add New Specific" />
          <MpFormGrid :cols="2">
            <v-text-field v-model="name" label="Name" class="mp-form-grid__full" />
            <v-textarea v-model="description" label="Description" rows="3" class="mp-form-grid__full" />
            <v-select v-model="level" :items="LEVELS" label="Level" />
            <v-select v-model="type" :items="TYPES" label="Field Type" />
            <MpAlert tone="info" live="off" :icon="false" class="mp-form-grid__full">If you're currently importing a product file, newly created custom fields will not appear in the mapping step unless you restart the import process. To include this field in your import, please go back and start the import again after saving.</MpAlert>
          </MpFormGrid>
        </v-card>
      </v-col>
      <v-col cols="12" md="4" class="d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Field Status" />
          <!-- no label: the card heading names it; hide-details: no message line -->
          <v-select v-model="status" :items="STATUSES" aria-label="Field Status" hide-details />
        </v-card>
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Availability" />
          <p class="text-medium-emphasis">No records found</p>
        </v-card>
      </v-col>
    </v-row>
  </CurPage>
</template>
