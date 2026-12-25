<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from '@/composables/useToast'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { downloadCsv } from '@/utils/exportCsv'
import { useProductImportsStore } from '@/stores/useProductImports'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import type { ProductImport } from '@/stores/useProductImports'

/**
 * Import logs — every product import run and its per-job outcome.
 * Rebuilt from UAT `/commerce/:id/products/import`; see docs/rebuild/products-list/.
 */
const route = useRoute()
const router = useRouter()
const toast = useToast()

const accountId = computed(() => {
  const value = route.params.accountId
  return (Array.isArray(value) ? value[0] : value) ?? '2000290'
})
const listRoute = computed(() => ({ name: 'Products', params: { accountId: accountId.value } }))

const imports = useProductImportsStore()

const headers = [
  { title: 'ID', key: 'id', sortable: true, width: 72, hideBelow: 'sm' as const },
  { title: 'File reference', key: 'fileReference', sortable: true, minWidth: '240px' },
  { title: 'Status', key: 'status', sortable: true, hideBelow: 'sm' as const },
  { title: 'Total jobs', key: 'totalJobs', align: 'end' as const, hideBelow: 'lg' as const },
  { title: 'Completed jobs', key: 'completedJobs', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Created at', key: 'createdAt', sortable: true, nowrap: true, hideBelow: 'md' as const },
  { title: 'Error report', key: 'report', sortable: false, align: 'end' as const },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

function downloadReport(log: ProductImport) {
  downloadCsv(`import-${log.id}-errors`, log.problems, [{ title: 'row', value: 'row' }, { title: 'problem', value: 'problem' }])
  toast.success('Error report downloaded')
}

function newImport() {
  router.push({ name: 'ProductImportCsv', params: { accountId: accountId.value } })
}
</script>

<template>
  <div class="h-100 d-flex flex-column ga-5">
    <MpPageHeader
      eyebrow="Commerce · Products"
      title="Import logs"
      subtitle="Every product import run and how its jobs finished."
      :back-to="listRoute"
    >
      <template #actions>
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="plus" @click="newImport">New import</v-btn>
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <v-data-table
        :headers="visibleHeaders"
        :items="imports.runs"
        :hide-default-header="!imports.runs.length"
        :hide-default-footer="!imports.runs.length"
        :items-per-page="10"
        hover
        density="comfortable"
        fixed-header
        class="flex-grow-1"
      >
        <template #item.fileReference="{ item }">
          <span class="log-mono text-body-2" :class="{ 'text-break': !isVisible('status') }">{{ item.fileReference }}</span>
          <!-- What has no room for its own column is said here. -->
          <div v-if="!isVisible('createdAt')" class="text-caption text-medium-emphasis">{{ item.createdAt }}</div>
          <div v-if="!isVisible('completedJobs')" class="text-caption text-medium-emphasis">{{ item.completedJobs }} of {{ item.totalJobs }} jobs completed</div>
          <MpStatusChip v-if="!isVisible('status')" :status="item.status" type="general" size="sm" class="mt-1" />
        </template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" type="general" size="sm" />
        </template>
        <template #item.completedJobs="{ item }">
          <span class="text-body-2" :class="item.completedJobs < item.totalJobs ? 'text-warning' : ''">
            {{ item.completedJobs }} / {{ item.totalJobs }}
          </span>
        </template>
        <template #item.createdAt="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ item.createdAt }}</span>
        </template>
        <template #item.report="{ item }">
          <v-btn
            icon="download"
            size="small"
            variant="text"
            :aria-label="`Download error report for import ${item.id}`"
            :disabled="item.status === 'Completed'"
            @click="downloadReport(item)"
          />
        </template>
        <template #no-data>
          <MpEmptyState
            emphasis="prominent"
            illustration="empty-products"
            title="No imports yet"
            description="Runs appear here as soon as you import products from a file."
            action-label="New import"
            action-icon="plus"
            class="py-10"
            @action="newImport"
          />
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>

<style scoped>
.log-mono {
  font-family: var(--mp-fontFamily-mono);
}
</style>
