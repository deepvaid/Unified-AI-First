<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { PRODUCT_CHANNELS, useCommerceStore, type KitComponent, type ProductDraftInput, type PublishStatus } from '@/stores/useCommerce'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import MpWizardShell from '@/components/MpWizardShell.vue'
import MpWizardStepCard from '@/components/MpWizardStepCard.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { validUnits } from '@/commerce/stocktake'
import { kitSellNotes } from '@/storefront/catalog'
import { productHandle } from '@/storefront/handles'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useProductStores } from '@/composables/useProductStores'
import { usePlgStore } from '@/stores/usePlg'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useWizardSteps } from '@/composables/useWizardSteps'

const route = useRoute()
const router = useRouter()
const store = useCommerceStore()


const accountId = computed(() => {
  const value = route.params.accountId
  return (Array.isArray(value) ? value[0] : value) ?? '2000290'
})
const productsRoute = computed(() => ({ name: 'Products', params: { accountId: accountId.value } }))

const { products } = useAccountRecords(accountId)
const productStores = useProductStores(accountId)

const steps = ['Add Product', 'Kit Setup', 'Settings']
const { step, maxStep, goTo: goStep, next, prev: prevStep } = useWizardSteps(steps.length, {
  canAdvance: (from) => from !== 1 || titleValid.value,
})
const submitted = ref(false)

const stepHint = computed(() => (!titleValid.value ? 'Add a kit title to continue' : undefined))

// ── Step 1 — Add Product ────────────────────────────────────────────────
const title = ref('')
const sku = ref('')
const subtitle = ref('')
/** The kit's address in its store, made from its name. Its handle is edited once it is saved. */
const url = computed(() => (title.value.trim() ? `/products/${productHandle({ id: store.nextProductId(), name: title.value.trim() })}` : ''))
const description = ref('')

const componentSearch = ref('')
const components = ref<KitComponent[]>([])

const searchResults = computed(() => {
  const q = componentSearch.value.trim().toLowerCase()
  const base = products.value.filter(p => p.type !== 'kit')
  const matched = q ? base.filter(p => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)) : base
  return matched.slice(0, 8)
})

function isPicked(productId: number) {
  return components.value.some(c => c.productId === productId)
}

function addComponent(productId: number) {
  if (isPicked(productId)) return
  const product = products.value.find(p => p.id === productId)
  if (!product) return
  components.value.push({
    productId: product.id,
    name: product.name,
    sku: product.sku,
    qty: 1,
    price: product.price,
    inStock: product.inventory,
  })
}

function removeComponent(productId: number) {
  components.value = components.value.filter(c => c.productId !== productId)
}

// ── Step 3 — Settings ───────────────────────────────────────────────────
const ownStore = usePlgStore().signedUp(accountId.value) ? productStores.stores.value[0]?.name : undefined
const salesChannels = ref<string[]>([ownStore ?? 'Online Store'])
const salesChannelOptions = computed(() => [...(ownStore ? [] : PRODUCT_CHANNELS), ...productStores.stores.value.map(s => s.name)])

// ── Derived ─────────────────────────────────────────────────────────────
const titleValid = computed(() => title.value.trim().length > 0)
const kitPrice = computed(() =>
  components.value.reduce((sum, c) => sum + Number(c.price || 0) * c.qty, 0),
)
const buildableUnits = computed(() =>
  components.value.length
    ? Math.min(...components.value.map(c => Math.floor(c.inStock / Math.max(1, c.qty))))
    : 0,
)

/** A kit holds one or more of each component. */
const badQty = (component: KitComponent) => !validUnits(component.qty) || component.qty < 1
/** What a shopper would trip over if this were published now. Shown on the last step. */
const sellWarnings = computed(() =>
  kitSellNotes({ components: components.value.length, price: kitPrice.value, units: buildableUnits.value }))

// ── Unsaved-changes guard (replaces the old always-on Cancel confirm) ────
const isDirty = computed(() =>
  title.value.trim() !== '' || sku.value.trim() !== '' || subtitle.value.trim() !== ''
  || description.value.trim() !== '' || components.value.length > 0,
)
const {
  confirmLeave,
  allowNextLeave,
  discardAndLeave,
  leaveTitle,
  leaveMessage,
  leaveConfirmLabel,
} = useDirtyLeaveGuard(isDirty, {
  title: 'Discard this kit?',
  message: "Your changes won't be saved. This can't be undone.",
  confirmLabel: 'Discard',
})

const kitHeaders = [
  { title: 'Name', key: 'name' },
  { title: 'SKU', key: 'sku', hideBelow: 'sm' as const },
  { title: 'In Stock', key: 'inStock', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Price', key: 'price', align: 'end' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 64 },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(kitHeaders)

function nextStep() {
  submitted.value = true
  if (step.value === 1 && !titleValid.value) return
  submitted.value = false
  next()
}

function save(publishStatus: PublishStatus) {
  submitted.value = true
  if (!titleValid.value) {
    step.value = 1
    return
  }
  if (components.value.some(badQty)) {
    step.value = 2
    return
  }
  const channelIds = productStores.channelIds(salesChannels.value)
  const input: ProductDraftInput = {
    ...(channelIds.length ? { channelIds } : {}),
    name: title.value.trim(),
    sku: sku.value.trim(),
    category: 'Kit',
    vendor: '—',
    price: kitPrice.value.toFixed(2),
    inventory: buildableUnits.value,
    variants: 1,
    type: 'kit',
    publishStatus,
    components: components.value.map(c => ({ ...c })),
    detail: {
      subtitle: subtitle.value.trim(),
      url: url.value,
      description: description.value.trim(),
      hasVariants: false,
      options: [],
      variantsList: [],
      taxCategory: '',
      material: '',
      brand: '',
      tag: '',
      collection: '',
      categories: [],
      width: '', length: '', height: '', weight: '',
      midCode: '', hsCode: '', countryOfOrigin: '',
      discountable: true,
      salesChannels: [...salesChannels.value],
    },
  }
  store.createProduct(input)
  allowNextLeave()
  router.push({ ...productsRoute.value, query: { flash: publishStatus === 'Draft' ? 'kit-draft' : 'kit-published' } })
}
</script>

<template>
  <MpWizardShell
    title="New Kit"
    :steps="steps"
    :current="step"
    :max-step="maxStep"
    :back-to="productsRoute"
    measure="md"
    :hint="stepHint"
    @select="goStep"
    @back="prevStep"
  >
    <template #actions>
      <v-btn variant="text" class="text-none text-medium-emphasis" @click="router.push(productsRoute)">Cancel</v-btn>
    </template>

    <div class="d-flex flex-column ga-5">
        <!-- Step 1 — Add Product -->
        <template v-if="step === 1">
          <MpWizardStepCard title="Kit Details" description="A kit bundles existing products together into one purchasable item.">
            <MpFormGrid :cols="2">
              <v-text-field
                v-model="title"
                label="Kit Title *"
                :error="submitted && !titleValid"
                :error-messages="submitted && !titleValid ? ['Title is required'] : []"
              />
              <v-text-field v-model="sku" label="SKU" placeholder="Auto-generated if blank" />
              <v-text-field v-model="subtitle" label="Subtitle" />
              <v-text-field :model-value="url" label="Product URL" placeholder="/products/my-kit" prepend-inner-icon="link" hint="Follows the title." persistent-hint readonly class="mp-field-readonly" />
              <v-textarea v-model="description" label="Description" rows="3" auto-grow class="mp-form-grid__full" />
            </MpFormGrid>
          </MpWizardStepCard>

          <MpWizardStepCard title="Kit Components" description="Search your catalogue and add products to this kit." :heading-level="3">
            <MpFormGrid>
              <v-text-field
                v-model="componentSearch"
                label="Search products"
                placeholder="Name or SKU"
                prepend-inner-icon="search"
                clearable
              />
              <v-table density="comfortable">
                <thead>
                  <tr>
                    <th class="text-left">Name</th>
                    <th class="text-left d-none d-sm-table-cell">SKU</th>
                    <th class="text-right d-none d-sm-table-cell">In Stock</th>
                    <th class="text-right d-none d-sm-table-cell">Price</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="p in searchResults" :key="p.id">
                    <td class="text-body-2 font-weight-medium">
                      {{ p.name }}
                      <!-- A phone has no room for the SKU, In Stock and Price columns. -->
                      <div class="d-sm-none text-caption text-medium-emphasis">{{ p.sku }}<br>{{ p.inventory }} in stock · ${{ p.price }}</div>
                    </td>
                    <td class="text-caption text-medium-emphasis d-none d-sm-table-cell">{{ p.sku }}</td>
                    <td class="text-right d-none d-sm-table-cell">{{ p.inventory }}</td>
                    <td class="text-right d-none d-sm-table-cell">${{ p.price }}</td>
                    <td class="text-right">
                      <v-btn
                        :variant="isPicked(p.id) ? 'text' : 'tonal'"
                        color="primary"
                        size="small"
                        class="text-none"
                        :prepend-icon="isPicked(p.id) ? 'check' : 'plus'"
                        :disabled="isPicked(p.id)"
                        @click="addComponent(p.id)"
                      >{{ isPicked(p.id) ? 'Added' : 'Add' }}</v-btn>
                    </td>
                  </tr>
                  <tr v-if="!searchResults.length">
                    <td colspan="5" class="text-center text-body-2 text-medium-emphasis py-6">
                      <template v-if="products.length">No products match your search.</template>
                      <template v-else>You have no products yet. <RouterLink :to="{ name: 'ProductNew', params: { accountId } }" class="mp-link">Add a product</RouterLink></template>
                    </td>
                  </tr>
                </tbody>
              </v-table>

              <template v-if="components.length">
                <MpFormSection :title="`${components.length} component${components.length === 1 ? '' : 's'} added`" />
                <div class="d-flex flex-wrap gap-2">
                  <v-chip
                    v-for="c in components"
                    :key="c.productId"
                    closable
                    @click:close="removeComponent(c.productId)"
                  >{{ c.name }} × {{ c.qty }}</v-chip>
                </div>
              </template>
            </MpFormGrid>
          </MpWizardStepCard>
        </template>

        <!-- Step 2 — Kit Setup -->
        <template v-else-if="step === 2">
          <MpWizardStepCard title="Kit Setup" description="Set how many of each component belong in one kit.">
            <MpEmptyState
              v-if="!components.length"
              icon="package"
              title="No components yet"
              description="Go back to Add Product to include products in this kit."
            />
            <MpAlert v-if="components.some(badQty)" tone="error" class="mb-4">Enter a quantity of 1 or more for every component.</MpAlert>
            <v-data-table
              v-if="components.length"
              :headers="visibleHeaders"
              :items="components"
              item-value="productId"
              density="comfortable"
              hide-default-footer
              :items-per-page="-1"
            >
              <template #item.name="{ item }">
                <span class="text-body-2 font-weight-medium">{{ item.name }}</span>
                <!-- What has no room for its own column is said here. -->
                <div v-if="!isVisible('sku')" class="text-caption text-medium-emphasis">{{ item.sku }}</div>
                <div v-if="!isVisible('inStock')" class="text-caption text-medium-emphasis">{{ item.inStock }} in stock</div>
              </template>
              <template #item.sku="{ item }"><span class="text-caption text-medium-emphasis">{{ item.sku }}</span></template>
              <template #item.inStock="{ item }">{{ item.inStock }}</template>
              <template #item.price="{ item }">
                <div class="d-flex align-center justify-end gap-2">
                  <!-- Table-cell inline editor (chrome, not a form field): aria-label +
                       `hide-details` + sm density are deliberate, so a component row
                       stays one line tall with no top-label headroom. -->
                  <v-text-field v-model.number="item.qty" aria-label="Qty" type="number" min="1" :error="badQty(item)" density="compact" hide-details class="kw-qty" />
                  <span class="kw-line-total num font-weight-medium text-end">${{ (Number(item.price) * item.qty).toFixed(2) }}</span>
                </div>
              </template>
              <template #item.actions="{ item }">
                <v-tooltip text="Remove component" location="top">
                  <template #activator="{ props: tip }">
                    <v-btn v-bind="tip" icon="trash-2" variant="text" size="small" class="text-medium-emphasis" aria-label="Remove component" @click="removeComponent(item.productId)" />
                  </template>
                </v-tooltip>
              </template>
            </v-data-table>
          </MpWizardStepCard>

          <MpWizardStepCard title="Pricing Summary" :heading-level="3">
            <div class="d-flex justify-space-between py-2 border-b"><span class="text-body-2 text-medium-emphasis">Components</span><span class="font-weight-medium">{{ components.length }}</span></div>
            <div class="d-flex justify-space-between py-2 border-b"><span class="text-body-2 text-medium-emphasis">Buildable units (from stock)</span><span class="font-weight-medium">{{ buildableUnits }}</span></div>
            <div class="d-flex justify-space-between py-2"><span class="text-body-2 font-weight-bold">Kit price</span><span class="text-h6 font-weight-bold">${{ kitPrice.toFixed(2) }}</span></div>
          </MpWizardStepCard>
        </template>

        <!-- Step 3 — Settings -->
        <template v-else>
          <MpAlert v-if="sellWarnings.length" tone="warning" title="Before you publish">
            {{ sellWarnings.join(' ') }}
          </MpAlert>
          <MpWizardStepCard title="Settings" description="Choose where this kit is available. Status is set by the action you take below.">
            <MpFormGrid>
              <v-select v-model="salesChannels" :items="salesChannelOptions" label="Sales Channels" multiple chips closable-chips />
              <MpAlert tone="info" live="off">
                Save as Draft keeps this kit hidden; Publish makes it available on the selected channels.
              </MpAlert>
            </MpFormGrid>
          </MpWizardStepCard>
        </template>
    </div>

    <template #footerStart>
      <div class="d-flex align-center gap-2">
        <v-btn variant="text" class="text-none" @click="router.push(productsRoute)">Cancel</v-btn>
        <v-btn v-if="step > 1" variant="text" class="text-none" prepend-icon="arrow-left" @click="prevStep">Back</v-btn>
      </div>
    </template>
    <template #footer>
      <v-btn variant="outlined" class="text-none" :disabled="!titleValid" @click="save('Draft')">Save as Draft</v-btn>
      <v-btn v-if="step < 3" color="primary" variant="flat" class="text-none" append-icon="arrow-right" :disabled="step === 1 && !titleValid" @click="nextStep">Continue</v-btn>
      <v-btn v-else color="primary" variant="flat" class="text-none" prepend-icon="check" :disabled="!titleValid" @click="save('Published')">Publish</v-btn>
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
/* Table-cell editor widths on the spacing scale — no bare px. */
.kw-qty {
  max-width: var(--mp-space-80);
}

.kw-line-total {
  min-width: var(--mp-space-64);
}
</style>
