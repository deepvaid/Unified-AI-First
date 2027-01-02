<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { taxName } from '@/b2b/tax'
import type { StoreTax } from '@/b2b/tax'
import { formatStorePrice } from '@/storefront/price'
import { money } from '@/maropay/money'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'

/** A store's tax: what it is called, how much, and whether its prices have it in them. */
const props = defineProps<{ store: string; tax?: StoreTax; currency: string; locale?: string }>()
const open = defineModel<boolean>({ required: true })
const emit = defineEmits<{ save: [tax: StoreTax | null] }>()

type How = 'included' | 'added' | 'none'
const how = ref<How>('included')
const label = ref<string | null>('GST')
const rate = ref('10')
const tried = ref(false)
watch(open, (now) => {
  if (!now) return
  tried.value = false
  how.value = props.tax ? (props.tax.included ? 'included' : 'added') : 'none'
  label.value = props.tax?.label ?? 'GST'
  rate.value = String(props.tax?.ratePct ?? 10)
}, { immediate: true })

const pct = computed(() => Number(rate.value))
const rateIsFine = computed(() => pct.value > 0 && pct.value < 100)
const errors = computed(() => (!tried.value || how.value === 'none' ? {} : {
  ...(!label.value?.trim() && { label: 'Give it the name shoppers know, such as GST.' }),
  ...(!rateIsFine.value && { rate: 'Enter a rate above 0 and under 100.' }),
}))
/** A price of 100 before tax, either way. */
const example = computed(() => {
  const share = rateIsFine.value ? pct.value : 10
  const say = (amount: number) => formatStorePrice(money(Math.round(amount * 100), props.currency), props.locale)
  const name = taxName({ label: label.value?.trim() || 'tax' })
  return {
    included: `A ${say(100 + share)} price has ${say(share)} ${name} in it.`,
    added: `A ${say(100)} price comes to ${say(100 + share)} with ${say(share)} ${name}.`,
  }
})

function save() {
  tried.value = true
  if (Object.keys(errors.value).length) return
  emit('save', how.value === 'none' ? null : { label: label.value!.trim(), ratePct: pct.value, ...(how.value === 'included' && { included: true as const }) })
  open.value = false
}
</script>

<template>
  <MpDrawerWrapper v-model="open" title="The store’s tax" :subtitle="store" size="sm">
    <MpFormGrid :cols="2">
      <MpFormField class="mp-form-grid__full" label="Where it is">
        <template #default="{ labelId }">
          <v-radio-group v-model="how" :aria-labelledby="labelId" hide-details class="std__where">
            <v-radio value="included"><template #label><span><span class="d-block">In the prices</span><span class="std__example">{{ example.included }}</span></span></template></v-radio>
            <v-radio value="added"><template #label><span><span class="d-block">Added at checkout</span><span class="std__example">{{ example.added }}</span></span></template></v-radio>
            <v-radio value="none" label="No tax" />
          </v-radio-group>
        </template>
      </MpFormField>
      <template v-if="how !== 'none'">
        <v-combobox v-model="label" label="Name *" :items="['GST', 'VAT', 'Sales tax']" :error-messages="errors.label" />
        <v-text-field v-model="rate" label="Rate *" suffix="%" inputmode="decimal" :error-messages="errors.rate" />
      </template>
    </MpFormGrid>
    <p class="text-body-2 text-medium-emphasis mb-0">From the next order. The prices you typed stay as they are.</p>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
    </template>
  </MpDrawerWrapper>
</template>

<style scoped>
/* Each choice is two lines: they stand apart, and the mark is beside the first. */
.std__where :deep(.v-selection-control-group) {
  gap: var(--mp-space-12);
}

.std__where :deep(.v-selection-control) {
  align-items: flex-start;
}

.std__where :deep(.v-label) {
  padding-block-start: var(--mp-space-8);
}

.std__example {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}
</style>
