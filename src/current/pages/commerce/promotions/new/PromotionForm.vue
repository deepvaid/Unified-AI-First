<script setup lang="ts">
// The promotion form, as live (docs/current-app/specs/promotion-new.md, promotion-edit.md): the back
// link to Promotions, then two columns, the general fields and the discount branches in one card on
// the left, Discount Status, Sales Channels and Details cards on the right. Create Promotion and Edit Promotion are this one form; edit passes the
// promotion it fills from. Nothing is saved: Save and Cancel go back to Promotions.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'
import type { PromotionRow } from '../data'
import SalesChannelsDialog from './SalesChannelsDialog.vue'

const props = defineProps<{ promotion?: PromotionRow }>()

const route = useRoute()
const accountId = String(route.params.accountId)
const listPath = cur(`/commerce/${accountId}/promotions`)
const editing = computed(() => !!props.promotion)

const PLACEHOLDER = 'Select Discount Method'
const METHODS: string[] = [PLACEHOLDER, 'Order Based Discount', 'Product Based Discount']
const ORDER_TYPES: string[] = ['Amount off Order', '% off Order', 'Free Shipping', 'Free Gift']
const PRODUCT_TYPES: string[] = ['Amount Off Products', '% Off Products', 'Multibuy Discount']
const ATTRIBUTES: string[] = ['Products', 'Collections', 'Tags']
const OPERATORS: string[] = ['Equal']
const CONTACT_ATTRIBUTES: string[] = ['Contact List']
const NONE: string[] = []
const STATUSES: string[] = ['Active', 'Inactive']
const APPLICATION_MODES = [{ value: 'automatic', label: 'Automatic Discount' }, { value: 'code', label: 'Create Code' }]
const DISCOUNT_TYPES: string[] = ['$ off', '% off']

const seed = props.promotion
const isProduct = seed?.method === 'Product based discount'
const title = ref(seed?.name ?? '')
const description = ref(seed ? `Sample ${seed.method.toLowerCase()} for the ${seed.channels.join(', ')} channel.` : '')
const method = ref(seed ? (isProduct ? 'Product Based Discount' : 'Order Based Discount') : PLACEHOLDER)
const discountType = ref(seed ? (isProduct ? '% Off Products' : '% off Order') : '')
const amount = ref(seed ? '15.00' : '')
const mode = ref<string | null>(seed ? (seed.code ? 'code' : 'automatic') : 'automatic')
const code = ref(seed?.code ?? '')
const codeTouched = ref(false)
const contactAttribute = ref('Contact List')
const contactValue = ref<string | null>(null)
const attribute = ref<string | null>(seed && isProduct ? 'Products' : null)
const search = ref('')
const items = ref<string[]>(seed && isProduct ? ['Sample Wireless Earbuds'] : [])
const tiers = ref([{ buy: '', get: '', type: '$ off' }])
const minimum = ref('')
const maxUsage = ref('')
const redemptions = ref('1')
const oncePerContact = ref(false)
const startDate = ref(seed ? formatDate(seed.start) : '')
const startTime = ref(seed ? formatTime(seed.start) : '')
const endDate = ref(seed ? formatDate(seed.end) : '')
const endTime = ref(seed ? formatTime(seed.end) : '')
const status = ref(seed?.status ?? 'Active')
const channels = ref<string[]>(seed ? [...seed.channels] : [])
const channelsOpen = ref(false)

function pad(n: number) {
  return String(n).padStart(2, '0')
}
function formatDate(d: Date) {
  return `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()}`
}
function formatTime(d: Date) {
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
}
function longStamp(date: string, time: string) {
  const at = new Date(`${date} ${time}`)
  if (!date || !time || Number.isNaN(at.getTime())) return ''
  const day = at.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  return `${day} ${at.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
}

const isOrder = computed(() => method.value === 'Order Based Discount')
const isProductBranch = computed(() => method.value === 'Product Based Discount')
const isMultibuy = computed(() => discountType.value === 'Multibuy Discount')
const isPercent = computed(() => discountType.value.startsWith('%'))
const needsAmount = computed(() => !isMultibuy.value && discountType.value !== 'Free Shipping' && discountType.value !== 'Free Gift')
const codeRequired = computed(() => isOrder.value || mode.value === 'code')
const methodHelper = computed(() =>
  isOrder.value
    ? 'For Order based discounts, the discount will be deducted from the Order total only.'
    : isProductBranch.value ? 'For Product based discounts, the discount will be applied to specific products only.' : '',
)
const typeItems = computed(() => (isOrder.value ? ORDER_TYPES : PRODUCT_TYPES))
// Live writes the chosen type's casing differently from the list's ("Amount off Products").
const typeShown = computed(() => discountType.value.replace('Off Products', 'off Products'))
const lastTierFilled = computed(() => {
  const last = tiers.value[tiers.value.length - 1]
  return !!last && !!last.buy && !!last.get
})
const activeFrom = computed(() => longStamp(startDate.value, startTime.value))
const activeTo = computed(() => longStamp(endDate.value, endTime.value))
const details = computed(() => {
  const rows: { label: string, value: string }[] = []
  if (isOrder.value || isProductBranch.value) {
    rows.push({ label: 'Discount Method', value: method.value })
    if (discountType.value) rows.push({ label: 'Discount Type', value: typeShown.value })
    if (isProductBranch.value) rows.push({ label: 'Promotion application', value: mode.value === 'code' ? 'Code' : 'Automatic' })
  }
  if (activeFrom.value) rows.push({ label: 'Active from', value: activeFrom.value })
  if (activeTo.value) rows.push({ label: 'Active to', value: activeTo.value })
  return rows
})

function onMethod(value: string) {
  discountType.value = value === 'Order Based Discount' ? ORDER_TYPES[0]! : value === 'Product Based Discount' ? PRODUCT_TYPES[0]! : ''
}

function clearConditions() {
  attribute.value = null
  search.value = ''
  items.value = []
}

function addTier() {
  tiers.value = [...tiers.value, { buy: '', get: '', type: '$ off' }]
}

const pageTitle = computed(() => (seed ? `Edit Promotion (${seed.code ?? seed.name})` : 'Create Promotion'))
const eyebrow = seed ? 'Promotions · Promotion Details' : 'Promotions · New'
</script>

<template>
  <CurPage :title="pageTitle" :eyebrow="eyebrow" :back-to="listPath">
    <template #actions>
      <v-btn variant="text" :to="listPath">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :to="listPath">Save</v-btn>
    </template>

    <v-row>
      <v-col cols="12" md="8">
        <!-- The form in one card, so the two columns open on the same line, as the target's editors do. -->
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <section class="d-flex flex-column ga-4">
            <MpFormSection title="General" />
            <v-text-field v-model="title" label="Title *" />
            <v-text-field v-model="description" label="Description" />
          </section>

          <section class="d-flex flex-column ga-4">
            <MpFormSection title="Choose Discount Method" />
            <v-select v-model="method" :items="METHODS" label="Discount Method *" :hint="methodHelper" :persistent-hint="!!methodHelper" @update:model-value="onMethod" />
          </section>

          <template v-if="isOrder || isProductBranch">
            <v-divider />
            <section class="d-flex flex-column ga-4">
              <MpFormSection title="Choose Discount Type" />
              <v-select v-model="discountType" :items="typeItems" label="Discount Type *">
                <template #selection>{{ typeShown }}</template>
              </v-select>
              <v-text-field v-if="needsAmount && isPercent" v-model="amount" :label="'Discount Percentage *'" prefix="%" />
              <v-text-field v-else-if="needsAmount" v-model="amount" label="Discount Amount *" prefix="$" />
            </section>
          </template>

          <section v-if="isProductBranch" class="d-flex flex-column ga-4">
            <MpFormSection title="Automatic Discount or Create Code?" />
            <div><MpSegmentedControl v-model="mode" :items="APPLICATION_MODES" ariaLabel="Automatic Discount or Create Code" /></div>
            <p v-if="mode === 'automatic'" class="text-body-2 text-medium-emphasis">
              This discount will be automatically applied for the end user on checkout page when the contents of the cart matches criteria of this promotion.
            </p>
          </section>

          <section v-if="codeRequired" class="d-flex flex-column ga-4">
            <MpFormSection title="Create Code" description="The end user has to use this code to avail the promotion." />
            <v-text-field
              v-model="code"
              label="Promotion Code *"
              append-inner-icon="copy"
              :error-messages="codeTouched && !code ? 'Code is required.' : ''"
              @blur="codeTouched = true"
            />
          </section>

          <template v-if="isOrder || isProductBranch">
            <v-divider />
            <section class="d-flex flex-column ga-4">
              <MpFormSection title="Eligibility - Who can use this code?" description="Which Contact List is allowed to use this promotion? If left empty, this Promotion can be used by all Contacts." />
              <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
                <MpFormGrid :cols="2">
                  <v-select v-model="contactAttribute" :items="CONTACT_ATTRIBUTES" label="Select Attribute" />
                  <v-select model-value="Equal" :items="OPERATORS" label="Select Operator" />
                  <v-select v-model="contactValue" :items="NONE" label="Select Value" class="mp-form-grid__full" />
                </MpFormGrid>
              </v-card>
            </section>
          </template>

          <template v-if="isProductBranch">
            <v-divider />
            <section class="d-flex flex-column ga-4">
              <MpFormSection title="What products will the promotion be applied to? *" description="The promotion will be applied to items that match the following conditions." />
              <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
                <MpFormGrid :cols="2">
                  <v-select v-model="attribute" :items="ATTRIBUTES" label="Select Attribute" />
                  <v-select model-value="Equal" :items="OPERATORS" label="Select Operator" />
                </MpFormGrid>
                <div class="d-flex align-center ga-3">
                  <v-text-field v-model="search" placeholder="Search" aria-label="Search" prepend-inner-icon="search" class="flex-grow-1" />
                  <v-btn :color="attribute ? 'primary' : undefined" :variant="attribute ? 'flat' : 'tonal'" :disabled="!attribute">Browse</v-btn>
                  <v-btn icon="trash-2" variant="text" aria-label="Remove condition" @click="clearConditions" />
                </div>
              </v-card>
              <div class="d-flex align-center ga-2">
                <v-btn variant="outlined" disabled>Add Condition</v-btn>
                <v-btn variant="text" @click="clearConditions">Clear</v-btn>
              </div>
              <p v-if="!items.length" class="text-body-2 text-error">At least one product, collection, or tag is required.</p>
              <div v-else class="d-flex flex-column">
                <MpListRow v-for="item in items" :key="item" :title="item">
                  <template #lead><v-avatar rounded="lg" size="40" color="surface-variant"><v-icon icon="package" /></v-avatar></template>
                  <template #trailing><v-btn icon="x" variant="text" size="small" :aria-label="`Remove ${item}`" @click="items = items.filter((i) => i !== item)" /></template>
                </MpListRow>
              </div>
            </section>
          </template>

          <template v-if="isProductBranch && isMultibuy">
            <v-divider />
            <section class="d-flex flex-column ga-4">
              <MpFormSection title="Choose Quantity Tier(s) for Discount *" description="Define the minimum quantity for which you would like to specify the discount. If you require more quantity tiers, add and define the discount for each tier." />
              <v-card v-for="(tier, index) in tiers" :key="index" flat border rounded="lg" class="mp-card-inset">
                <MpFormGrid :cols="2">
                  <v-text-field v-model="tier.buy" label="Buy" hint="Buy at least this many items" persistent-hint />
                  <v-text-field v-model="tier.get" label="Get" hint="Discount the customer receives" persistent-hint />
                  <v-select v-model="tier.type" :items="DISCOUNT_TYPES" label="Discount Type" />
                </MpFormGrid>
              </v-card>
              <div><v-btn variant="outlined" prepend-icon="plus" :disabled="!lastTierFilled" @click="addTier">Add more quantity tiers</v-btn></div>
            </section>
          </template>

          <template v-if="isOrder || isProductBranch">
            <v-divider />
            <section class="d-flex flex-column ga-4">
              <MpFormSection title="Minimum Purchase Requirement" description="Minimum order value of items this promotion applies to" />
              <v-text-field v-model="minimum" label="Minimum order value" prefix="$" hint="Leave this field empty if you want this promotion to be applicable for all orders." persistent-hint />
            </section>

            <v-divider />
            <section class="d-flex flex-column ga-4">
              <MpFormSection title="Max Usage" />
              <v-text-field v-model="maxUsage" label="Total times it can be used?" hint="Leave this field empty if you want this promotion to have unlimited usage." persistent-hint />
              <v-text-field v-if="editing" v-model="redemptions" label="Redemption Count" />
              <v-checkbox v-model="oncePerContact" label="Once per Contact." hint="If selected, each contact can only use this promotion once." persistent-hint />
            </section>

            <v-divider />
            <section class="d-flex flex-column ga-4">
              <MpFormSection title="Activate Dates/Time *" description="Schedule date & time for the promotion to be active." />
              <MpFormGrid :cols="2">
                <v-text-field v-model="startDate" label="Start Date *" placeholder="MM/DD/YYYY" append-inner-icon="calendar" />
                <v-text-field v-model="startTime" label="Select Time *" placeholder="hh:mm AM" append-inner-icon="clock" />
                <v-text-field v-model="endDate" label="End Date *" placeholder="MM/DD/YYYY" append-inner-icon="calendar" />
                <v-text-field v-model="endTime" label="Select Time *" placeholder="hh:mm AM" append-inner-icon="clock" />
              </MpFormGrid>
            </section>

            <MpAlert tone="warning" icon="info" live="off">
              <strong>Note:</strong> Customers can apply only one discount code per order at checkout - multiple codes cannot be combined. If you want discounts to apply together, use automatic product discounts instead or combine both codes &amp; automatic discounts. Each product can receive a max of only one automatic discount at a time
            </MpAlert>
          </template>
        </v-card>
      </v-col>

      <v-col cols="12" md="4">
        <div class="d-flex flex-column ga-4">
          <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
            <MpFormSection title="Discount Status" />
            <v-select v-model="status" :items="STATUSES" aria-label="Discount Status" />
          </v-card>

          <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-3">
            <div class="d-flex justify-space-between align-center">
              <MpFormSection title="Sales Channels *" />
              <v-btn :icon="editing ? 'pencil' : 'plus'" variant="outlined" size="small" aria-label="Select sales channels" @click="channelsOpen = true" />
            </div>
            <p class="text-body-2 text-medium-emphasis">
              Define which sales channels this promotion is applicable for. This promotion will be applicable only for those sales channels.
            </p>
            <ul v-if="channels.length" class="pf-channels">
              <li v-for="channel in channels" :key="channel" class="d-flex align-center ga-2">
                <span class="pf-dot pf-dot--on" aria-hidden="true" />{{ channel }}
              </li>
            </ul>
            <p v-else class="text-body-2 text-error">At least one sales channel is required.</p>
          </v-card>

          <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-3">
            <MpFormSection title="Details" />
            <ul class="pf-channels">
              <li v-for="row in details" :key="row.label" class="d-flex align-center ga-2">
                <span class="pf-dot" aria-hidden="true" />
                <span><strong>{{ row.label }}</strong> {{ row.value }}</span>
              </li>
            </ul>
          </v-card>
        </div>
      </v-col>
    </v-row>

    <SalesChannelsDialog v-model="channelsOpen" v-model:channels="channels" />
  </CurPage>
</template>

<style scoped>
.pf-channels {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  margin: 0;
  padding: 0;
  list-style: none;
}

.pf-dot {
  width: var(--mp-space-8);
  height: var(--mp-space-8);
  border-radius: var(--mp-radius-full);
  background: rgb(var(--v-theme-on-surface-variant));
}

.pf-dot--on {
  background: rgb(var(--v-theme-success));
}
</style>
