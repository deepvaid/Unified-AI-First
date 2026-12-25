<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpWizardShell from '@/components/MpWizardShell.vue'
import MpWizardStepCard from '@/components/MpWizardStepCard.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import { IMPORT_FIELDS, SKIP_COLUMN, guessMapping, mappingProblem, planImport } from '@/commerce/productImport'
import type { ColumnMapping } from '@/commerce/productImport'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useProductStores } from '@/composables/useProductStores'
import { useToast } from '@/composables/useToast'
import { useWizardSteps } from '@/composables/useWizardSteps'
import { useCommerceStore } from '@/stores/useCommerce'
import { useProductImportsStore } from '@/stores/useProductImports'
import { downloadCsv } from '@/utils/exportCsv'
import { parseCsv } from '@/utils/parseCsv'

const route = useRoute()
const router = useRouter()
const commerce = useCommerceStore()
const imports = useProductImportsStore()
const toast = useToast()

const accountId = computed(() => {
  const value = route.params.accountId
  return (Array.isArray(value) ? value[0] : value) ?? '2000290'
})
const { products } = useAccountRecords(accountId)
const productsRoute = computed(() => ({ name: 'Products', params: { accountId: accountId.value } }))

const steps = ['Upload', 'Mapping', 'Import']

// ── Step 1 — Upload ─────────────────────────────────────────────────────
const MAX_MB = 5
const DELIMITERS = [
  { title: 'Comma (,)', value: ',' },
  { title: 'Semicolon (;)', value: ';' },
  { title: 'Tab', value: '\t' },
]
const delimiter = ref(',')
const fileInput = ref<HTMLInputElement | null>(null)
const fileName = ref('')
const fileText = ref('')
const fileError = ref('')
const rows = computed(() => parseCsv(fileText.value, delimiter.value))
const headings = computed(() => rows.value[0] ?? [])
/** Why the file cannot be imported, once there is one. */
const fileProblem = computed(() => {
  if (fileError.value) return fileError.value
  if (!fileName.value) return ''
  if (rows.value.length < 2) return `${fileName.value} has no products under its heading row.`
  return headings.value.length < 2 ? 'Only one column was found. Check the delimiter.' : ''
})
const sourceValid = computed(() => !!fileName.value && !fileProblem.value)

async function readFile(file: File | undefined) {
  if (!file) return
  fileName.value = ''
  fileText.value = ''
  fileError.value = !/\.csv$/i.test(file.name) ? 'Choose a CSV file.' : file.size > MAX_MB * 1024 * 1024 ? `The file is larger than ${MAX_MB} MB.` : ''
  if (fileError.value) return
  fileText.value = await file.text()
  fileName.value = file.name
  readColumns()
}
function onPick(event: Event) {
  const input = event.target as HTMLInputElement
  void readFile(input.files?.[0])
  input.value = '' // choosing the same file again reads it again
}

function downloadSample() {
  downloadCsv('product-import-sample', [
    { name: 'Halocap Urban Helmet - Sage', sku: 'HAL-URB-SAGE', price: '64.99', stock: 40, brand: 'Halocap', category: 'Helmets' },
    { name: 'Halocap Urban Helmet - Sand', sku: 'HAL-URB-SAND', price: '64.99', stock: 25, brand: 'Halocap', category: 'Helmets' },
  ], [
    { title: 'Name', value: 'name' }, { title: 'SKU', value: 'sku' }, { title: 'Price', value: 'price' },
    { title: 'Inventory', value: 'stock' }, { title: 'Brand', value: 'brand' }, { title: 'Category', value: 'category' },
  ])
}

// ── Step 2 — Mapping ────────────────────────────────────────────────────
const fieldItems = [...IMPORT_FIELDS, SKIP_COLUMN]
const mapping = ref<ColumnMapping[]>([])
const mappingIssue = computed(() => mappingProblem(mapping.value))
/** Another file, or another delimiter, has other columns: the later steps start over. */
function readColumns() {
  mapping.value = guessMapping(headings.value)
  maxStep.value = 1
}

// ── Step 3 — Review ─────────────────────────────────────────────────────
const plan = computed(() => planImport(rows.value.slice(1), mapping.value, products.value.map((p) => p.sku)))
/** "SKU is already in your catalog: 2 rows" */
const skippedWhy = computed(() => {
  const counts = new Map<string, number>()
  for (const { problem } of plan.value.skipped) counts.set(problem, (counts.get(problem) ?? 0) + 1)
  return [...counts].map(([problem, count]) => `${problem}: ${count} row${count === 1 ? '' : 's'}`)
})
const productCount = (count: number) => `${count} product${count === 1 ? '' : 's'}`

const { step, maxStep, goTo: goStep, next: nextStep, prev: prevStep } = useWizardSteps(steps.length, {
  canAdvance: (from) => (from === 1 ? sourceValid.value : !mappingIssue.value),
})
const stepHint = computed(() => {
  if (step.value === 1 && !fileName.value) return 'Choose a CSV file to continue'
  return step.value === 2 ? mappingIssue.value ?? undefined : undefined
})

// ── Unsaved-changes guard ───────────────────────────────────────────────
const {
  confirmLeave,
  allowNextLeave,
  discardAndLeave,
  leaveTitle,
  leaveMessage,
  leaveConfirmLabel,
} = useDirtyLeaveGuard(computed(() => !!fileName.value), {
  title: 'Cancel this import?',
  message: "Your import setup won't be saved.",
  confirmLabel: 'Cancel Import',
})

const productStores = useProductStores(accountId)
function finishImport() {
  const { products, skipped } = plan.value
  // Newest first in the list, so the file's first product is added last and leads.
  const channelIds = productStores.channelIds([])
  for (const product of [...products].reverse()) commerce.createProduct({ ...product, variants: 1, type: 'product', publishStatus: 'Draft', channelIds })
  imports.addRun(fileName.value, skipped)
  toast.success(`${productCount(products.length)} imported as drafts`)
  allowNextLeave()
  router.push(productsRoute.value)
}
</script>

<template>
  <MpWizardShell
    title="Import Products — CSV"
    :steps="steps"
    :current="step"
    :max-step="maxStep"
    :back-to="productsRoute"
    :hint="stepHint"
    @select="goStep"
    @back="prevStep"
  >
    <template #actions>
      <v-btn variant="text" class="text-none text-medium-emphasis" @click="router.push(productsRoute)">Cancel</v-btn>
    </template>

        <!-- Step 1 — Upload -->
        <MpWizardStepCard v-if="step === 1" title="Upload your CSV" description="The first row should contain column headers.">
          <div class="iw-dropzone mb-4" @dragover.prevent @drop.prevent="readFile($event.dataTransfer?.files[0])">
            <v-icon size="44" color="primary" class="mb-2">{{ fileName ? 'file-text' : 'cloud-upload' }}</v-icon>
            <div class="text-body-1 font-weight-medium mb-1">{{ fileName || 'Drag and Drop your file here' }}</div>
            <div class="text-caption text-medium-emphasis mb-3">
              {{ sourceValid ? `${rows.length - 1} rows, ${headings.length} columns` : `max ${MAX_MB} MB — CSV only` }}
            </div>
            <input ref="fileInput" type="file" accept=".csv" class="d-none" @change="onPick">
            <v-btn variant="flat" color="primary" size="small" class="text-none" prepend-icon="folder-open" @click="fileInput?.click()">
              {{ fileName ? 'Choose another file' : 'Browse File' }}
            </v-btn>
          </div>
          <MpAlert v-if="fileProblem" tone="error" class="mb-4">{{ fileProblem }}</MpAlert>
          <div class="d-flex align-center justify-space-between flex-wrap ga-3">
            <v-select v-model="delimiter" :items="DELIMITERS" label="Delimiter" class="iw-delimiter" @update:model-value="readColumns" />
            <v-btn variant="text" color="primary" class="text-none" prepend-icon="download" @click="downloadSample">Download sample template</v-btn>
          </div>
        </MpWizardStepCard>

        <!-- Step 2 — Mapping -->
        <MpWizardStepCard v-else-if="step === 2" title="Map columns to product fields" :description="`${fileName} has ${headings.length} columns. Adjust the mappings if needed.`">
          <v-table density="comfortable">
            <thead>
              <tr><th class="text-left">File Column</th><th class="text-left">Sample</th><th class="text-left">Maps To</th></tr>
            </thead>
            <tbody>
              <tr v-for="(heading, i) in headings" :key="i">
                <td class="text-body-2 font-weight-medium">{{ heading }}</td>
                <td class="text-caption text-medium-emphasis">{{ rows[1]?.[i] }}</td>
                <td>
                  <!-- Table-cell inline editor: compact + `hide-details` are
                       deliberate, so a mapping row stays one line tall. -->
                  <v-select
                    v-model="mapping[i]"
                    :items="fieldItems"
                    :aria-label="`Maps ${heading} to`"
                    hide-details
                    class="iw-mapping-select"
                  />
                </td>
              </tr>
            </tbody>
          </v-table>
        </MpWizardStepCard>

        <!-- Step 3 — Import -->
        <MpWizardStepCard v-else title="Review before importing">
          <v-row dense class="mb-4">
            <v-col cols="4"><v-card variant="tonal" color="primary" rounded="lg" class="pa-4 text-center"><div class="text-h5 font-weight-bold">{{ rows.length - 1 }}</div><div class="text-caption">Rows detected</div></v-card></v-col>
            <v-col cols="4"><v-card variant="tonal" color="success" rounded="lg" class="pa-4 text-center"><div class="text-h5 font-weight-bold">{{ plan.products.length }}</div><div class="text-caption">Valid products</div></v-card></v-col>
            <v-col cols="4"><v-card variant="tonal" color="warning" rounded="lg" class="pa-4 text-center"><div class="text-h5 font-weight-bold">{{ plan.skipped.length }}</div><div class="text-caption">Skipped</div></v-card></v-col>
          </v-row>
          <MpAlert v-if="skippedWhy.length" tone="warning" live="off" title="Rows that will be skipped" class="mb-4">
            <div v-for="line in skippedWhy" :key="line">{{ line }}</div>
          </MpAlert>
          <MpAlert tone="info" live="off">
            New products are added as <strong>drafts</strong>, so shoppers do not see them until you publish them.
          </MpAlert>
        </MpWizardStepCard>

    <template #footerStart>
      <div class="d-flex align-center gap-2">
        <v-btn variant="text" class="text-none" @click="router.push(productsRoute)">Cancel</v-btn>
        <v-btn v-if="step > 1" variant="text" class="text-none" prepend-icon="arrow-left" @click="prevStep">Back</v-btn>
      </div>
    </template>
    <template #footer>
      <v-btn v-if="step < 3" color="primary" variant="flat" class="text-none" append-icon="arrow-right" :disabled="step === 1 ? !sourceValid : !!mappingIssue" @click="nextStep">Continue</v-btn>
      <v-btn v-else color="primary" variant="flat" class="text-none" prepend-icon="upload" :disabled="!plan.products.length" @click="finishImport">Import {{ productCount(plan.products.length) }}</v-btn>
    </template>
  </MpWizardShell>

  <MpConfirmDialog
    v-model="confirmLeave"
    danger
    :title="leaveTitle"
    :message="leaveMessage"
    :confirm-label="leaveConfirmLabel"
    @confirm="discardAndLeave"
  />
</template>

<style scoped>
.iw-dropzone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: var(--mp-space-40) var(--mp-space-16);
  border: 1px dashed var(--border-strong);
  border-radius: var(--mp-radius-12);
}

/* Short control and table-cell editor widths from the token scale — no bare px. */
.iw-delimiter {
  max-width: var(--mp-component-toolbar-searchMinWidth);
}

.iw-mapping-select {
  min-width: var(--mp-component-menu-minWidth);
}
</style>
