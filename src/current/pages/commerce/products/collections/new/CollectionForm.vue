<script setup lang="ts">
// The collection form, shared by New Collection (manual and automated) and a collection's own page
// (docs/current-app/specs/collection-new.md, collection-detail.md). Eyebrow, title, Cancel and Save
// (back to the list; nothing is stored), then two columns: General Information, SEO Settings and
// Products (manual) or Conditions (automated); Status, Sales channels & templates, Collection Image
// and, on an automated one, Preview.
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpRichTextArea from '@/components/MpRichTextArea.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import { STORE_NAME } from '../../[productId]/data'
import EditSalesChannelsDialog from '../../[productId]/EditSalesChannelsDialog.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import CurTable from '../../../../../kit/CurTable.vue'
import { cur } from '../../../../../paths'
import type { ProductRow } from '../../data'
import AddProductsDialog from './AddProductsDialog.vue'

const props = defineProps<{
  kind: 'static' | 'dynamic'
  title: string
  eyebrow: string
  /** A collection already made: its title, handle and the rule it matches on. */
  existing?: { title: string; handle: string; field: string; operator: string; values: string[] }
}>()

const route = useRoute()
const listPath = cur(`/commerce/${String(route.params.accountId)}/products/collections`)

const FIELDS: string[] = ['Title', 'Category', 'Brand', 'Price', 'Tag', 'Inventory']
const OPERATORS: string[] = ['Is equal to', 'Is not equal to', 'Contains', 'Starts with', 'Ends with']
const CATEGORY_VALUES: string[] = ['Electric Scooters', 'Accessories', 'Helmets', 'Spare Parts']
const PARENTS: string[] = ['Electric Scooters', 'Accessories', 'All Products']
const STATUSES: string[] = ['Active', 'Inactive']
const NONE: string[] = []

const form = reactive({
  title: props.existing?.title ?? '',
  parent: null as string | null,
  description: '',
  seoTitle: '',
  metaDescription: '',
  handle: props.existing?.handle ?? '',
  ogTitle: '',
  ogDescription: '',
  status: 'Active',
  match: 'all',
  salesChannel: null as string | null,
})
const rules = ref([
  {
    id: 1,
    field: props.existing?.field ?? 'Title',
    operator: (props.existing?.operator ?? null) as string | null,
    text: '',
    values: props.existing?.values ?? [],
  },
])
let nextId = 2
const addRule = () => rules.value.push({ id: nextId++, field: 'Title', operator: null, text: '', values: [] })
const removeRule = (id: number) => {
  rules.value = rules.value.filter((rule) => rule.id !== id)
}

const picked = ref<ProductRow[]>([])
const search = ref('')
const shown = computed(() => {
  const q = search.value.trim().toLowerCase()
  return q ? picked.value.filter((row) => row.name.toLowerCase().includes(q) || row.sku.includes(q)) : picked.value
})
const selected = ref<number[]>([])
const productHeaders = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'SKU', key: 'sku', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Action', key: 'action', sortable: false },
]
const dialogs = reactive({ products: false, channels: false })
</script>

<template>
  <CurPage :title="title" :eyebrow="eyebrow">
    <template #actions>
      <v-btn variant="text" :to="listPath">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :to="listPath">Save</v-btn>
    </template>

    <div class="cur-collection">
      <div class="cur-collection__column">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="General Information" />
          <MpFormGrid :cols="2">
            <v-text-field v-model="form.title" label="Title *" />
            <v-select v-if="kind === 'dynamic'" v-model="form.parent" :items="PARENTS" label="Parent Collection" />
            <MpRichTextArea v-model="form.description" label="Primary Description" class="mp-form-grid__full" />
          </MpFormGrid>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="SEO Settings" />
          <MpFormGrid>
            <v-card v-if="existing" flat border rounded="lg" class="mp-card-inset mp-card-inset--compact">
              <div class="d-flex align-center ga-3">
                <v-icon icon="globe" />
                <div>
                  <div class="text-body-2 font-weight-medium">{{ STORE_NAME }}</div>
                  <div class="text-caption text-medium-emphasis">Storefront-Collection-URL/{{ form.handle }}</div>
                  <div class="text-body-1 font-weight-medium text-primary">{{ form.seoTitle || form.title }}</div>
                </div>
              </div>
            </v-card>
            <v-text-field v-model="form.seoTitle" label="Title" />
            <v-text-field v-model="form.metaDescription" label="Meta Description" />
            <v-text-field v-model="form.handle" label="URL handle" prefix="/" />
            <v-text-field v-model="form.ogTitle" label="OG Title" />
            <v-text-field v-model="form.ogDescription" label="OG Description" />
          </MpFormGrid>
        </v-card>

        <v-card v-if="kind === 'static'" flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Products">
            <template #actions>
              <!-- Live's search has no label: placeholder and aria-label, no message line. -->
              <v-text-field v-model="search" placeholder="Search" aria-label="Search products" hide-details class="cur-collection__search" />
              <v-btn variant="outlined" @click="dialogs.products = true">Add Products</v-btn>
            </template>
          </MpSectionHeader>
          <CurTable v-model="selected" :headers="productHeaders" :items="shown" empty-text="No data available" show-select>
            <template #item.name="{ item }"><span class="mp-link">{{ item.name }}</span></template>
            <template #item.action="{ item }">
              <v-btn icon="trash-2" variant="text" size="small" :aria-label="`Remove ${item.name}`" @click="picked = picked.filter((row) => row.id !== item.id)" />
            </template>
          </CurTable>
        </v-card>

        <v-card v-else flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Conditions">
            <template #actions>
              <v-btn variant="outlined" prepend-icon="plus" @click="addRule">Add Rule</v-btn>
            </template>
          </MpSectionHeader>
          <MpFormField label="Products must match:">
            <v-radio-group v-model="form.match" inline hide-details>
              <v-radio label="All conditions" value="all" />
              <v-radio label="Any conditions" value="any" />
            </v-radio-group>
          </MpFormField>
          <v-card v-for="rule in rules" :key="rule.id" flat rounded="lg" color="surface-variant" class="mp-card-inset cur-collection__rule">
            <v-select v-model="rule.field" :items="FIELDS" label="Field" />
            <v-select v-model="rule.operator" :items="OPERATORS" label="Operator" />
            <v-select
              v-if="existing && rule.field === 'Category'"
              v-model="rule.values"
              :items="CATEGORY_VALUES"
              label="Included Values"
              multiple
              chips
              closable-chips
            />
            <v-text-field v-else v-model="rule.text" label="Text" />
            <v-btn icon="trash-2" variant="text" aria-label="Delete rule" @click="removeRule(rule.id)" />
          </v-card>
        </v-card>
      </div>

      <div class="cur-collection__column">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Status" />
          <!-- Live's select has no label of its own and no message line. -->
          <v-select v-model="form.status" :items="STATUSES" aria-label="Status" hide-details />
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Sales channels & templates">
            <template #actions>
              <v-btn icon="plus" variant="text" aria-label="Edit sales channels" @click="dialogs.channels = true" />
            </template>
          </MpSectionHeader>
          <p class="text-body-2 text-medium-emphasis mb-0">No templates assigned. Click edit to assign channels and templates.</p>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Collection Image" />
          <div class="cur-collection__drop">
            <v-icon icon="cloud-upload" color="primary" />
            <span class="text-body-1 font-weight-medium">Drag and drop image here</span>
            <span class="text-body-2">or</span>
            <v-btn color="primary" variant="flat" prepend-icon="upload">Choose file</v-btn>
            <span class="text-caption text-medium-emphasis">JPG, PNG, GIF, WebP up to 20MB each</span>
          </div>
        </v-card>

        <v-card v-if="kind === 'dynamic'" flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Preview" />
          <p class="text-body-2 mb-2">Found 0 Products</p>
          <v-select v-model="form.salesChannel" :items="NONE" placeholder="Select Sales Channel" aria-label="Select Sales Channel" hide-details />
        </v-card>
      </div>
    </div>

    <AddProductsDialog v-model="dialogs.products" v-model:picked="picked" />
    <EditSalesChannelsDialog v-model="dialogs.channels" />
  </CurPage>
</template>

<style scoped lang="scss">
.cur-collection {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  align-items: start;
  gap: var(--mp-space-24);
}

@media (max-width: $mp-layout-breakpointCompact) {
  .cur-collection {
    grid-template-columns: minmax(0, 1fr);
  }
}

.cur-collection__column {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.cur-collection__search {
  min-width: var(--mp-component-toolbar-searchMinWidth);
}

.cur-collection__rule {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.5fr) auto;
  align-items: start;
  gap: var(--mp-space-16);
  margin-top: var(--mp-space-16);
}

.cur-collection__drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-8);
  padding: var(--mp-space-24);
  border: 1px dashed var(--border-default, currentColor);
  border-radius: var(--mp-component-card-radius);
  text-align: center;
}
</style>
