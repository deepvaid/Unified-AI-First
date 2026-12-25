<script setup lang="ts">
import { computed, ref } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import { OPERATING_BUCKETS, costOf, draftOf, type BucketKey, type CostsDraft, type OperatingCosts } from '@/profit/inputs'
import { formatCurrency } from '@/utils/formatCurrency'

/**
 * ProfitOperatingCosts — the running costs no order can tell the Profit report: one figure a month for
 * each of six buckets, saved once and repeated every month. Shown beside the whole business's statement.
 */
const props = withDefaults(defineProps<{
  /** What is saved, or null before anything has been. */
  operating: OperatingCosts | null
  /** The accounting software the saved figures came from, by name, if they did. */
  accounting?: string | null
  /** Whether "Fill sample figures" is offered: they are the demo company's. */
  sample?: boolean
}>(), { accounting: null, sample: true })

const emit = defineEmits<{
  save: [operating: OperatingCosts]
  /** "Fill sample figures". */
  fillSample: []
  /** "Clear": these costs only. */
  clear: []
}>()

/** What is typed and not saved yet, or null while the fields show what is saved. The page keeps it, so it outlives this card. */
const draft = defineModel<CostsDraft | null>('draft', { default: null })
const fields = computed(() => draft.value ?? draftOf(props.operating))

const firstField = ref<{ focus: () => void } | null>(null)

const errorFor = (key: BucketKey): string | undefined => (costOf(fields.value[key]) === null ? 'Enter an amount in dollars, like 4,000.' : undefined)
const amounts = computed(() => OPERATING_BUCKETS.map((bucket) => costOf(fields.value[bucket.key])))
const valid = computed(() => amounts.value.every((amount) => amount !== null))
const anyGiven = computed(() => OPERATING_BUCKETS.some((bucket) => fields.value[bucket.key].trim() !== ''))
const total = computed(() => amounts.value.reduce<number>((sum, amount) => sum + (amount ?? 0), 0))

function save() {
  if (!valid.value || !anyGiven.value) return
  emit('save', Object.fromEntries(OPERATING_BUCKETS.map((bucket, i) => [bucket.key, amounts.value[i]!])) as OperatingCosts)
}

/** The statement's "Add" on Operating costs brings the merchant here. */
function focus() {
  firstField.value?.focus()
}
defineExpose({ focus })
</script>

<template>
  <v-card flat border rounded="lg" class="profit-costs mp-card-inset">
    <MpSectionHeader
      title="Monthly operating costs"
      description="One number per bucket; rounded is fine. They repeat every month until you change them."
    />

    <MpAlert v-if="accounting" tone="success" live="off" class="profit-costs__from">
      These figures come from {{ accounting }}. Saving your own replaces them.
    </MpAlert>

    <form class="profit-costs__form" novalidate @submit.prevent="save">
      <!-- One column: the card is a narrow panel beside the statement, and a label is never cut short. -->
      <MpFormGrid :cols="1">
        <v-text-field
          v-for="(bucket, i) in OPERATING_BUCKETS"
          :key="bucket.key"
          :ref="(field) => { if (i === 0) firstField = field as { focus: () => void } | null }"
          :model-value="fields[bucket.key]"
          :label="bucket.label"
          :placeholder="`e.g. ${bucket.example}`"
          prefix="$"
          inputmode="decimal"
          autocomplete="off"
          :error-messages="errorFor(bucket.key)"
          @update:model-value="draft = { ...fields, [bucket.key]: $event }"
        />
      </MpFormGrid>

      <dl class="profit-costs__total">
        <dt>Total per month</dt>
        <dd class="num">{{ formatCurrency(total) }}</dd>
      </dl>

      <v-btn type="submit" color="primary" variant="flat" block :disabled="!valid || !anyGiven">Save, repeats every month</v-btn>
    </form>

    <div class="profit-costs__links">
      <button v-if="sample" type="button" class="mp-link profit-costs__link" @click="emit('fillSample')">Fill sample figures</button>
      <button v-if="operating" type="button" class="mp-link profit-costs__link" @click="emit('clear')">Clear</button>
    </div>
  </v-card>
</template>

<style scoped>
.profit-costs {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
}

.profit-costs__form {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
}

.profit-costs__total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--mp-space-16);
  margin: 0;
  padding-top: var(--mp-space-16);
  border-top: 1px solid var(--border-subtle);
  font-weight: var(--mp-fontWeight-semibold);
}

.profit-costs__total dd {
  margin: 0;
}

.profit-costs__links {
  display: flex;
  justify-content: center;
  gap: var(--mp-space-20);
}

/* Links that are buttons: they change the form, they do not go anywhere. */
.profit-costs__link {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  cursor: pointer;
}
</style>
