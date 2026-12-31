<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import type { PartnerApp } from '@/partners/apps'
import { ACCESS_AREAS, priceText } from '@/partners/apps'
import { formatCurrency } from '@/utils/formatCurrency'

// Installing an app, or moving it to another plan: which plan, what it may do with the store's data, and what it
// adds to the Maropost bill. The store pays Maropost, never the partner, so no payment details are asked for.

const model = defineModel<boolean>({ default: false })
const props = defineProps<{
  app: PartnerApp
  /** The plan the store is on now; absent when the app is not installed. */
  current?: string
  /** What the store pays a month for all its apps today. */
  charge: number
}>()
const emit = defineEmits<{ choose: [planId: string] }>()

const planId = ref('')
watch(model, (open) => {
  if (open) planId.value = props.current ?? props.app.plans[0]?.id ?? ''
}, { immediate: true })

const price = (id?: string) => props.app.plans.find((plan) => plan.id === id)?.price ?? 0
const next = computed(() => props.charge - price(props.current) + price(planId.value))
const bill = computed(() => (next.value === props.charge
  ? `Your apps stay at ${formatCurrency(props.charge)} a month.`
  : `Your apps go from ${formatCurrency(props.charge)} to ${formatCurrency(next.value)} a month, on your Maropost bill.`))
const access = computed(() => ACCESS_AREAS.filter((area) => props.app.access[area.id] !== 'none')
  .map((area) => `${props.app.access[area.id] === 'edit' ? 'View and edit' : 'View'} ${area.label.toLowerCase()}`))

function choose() {
  emit('choose', planId.value)
  model.value = false
}
</script>

<template>
  <MpDialog v-model="model" :title="current ? `Change the plan of ${app.name}` : `Install ${app.name}`" size="sm">
    <div class="install__plans" role="group" aria-label="Plan">
      <MpOptionCard v-for="plan in app.plans" :key="plan.id" :title="plan.name" :description="plan.includes" :selected="plan.id === planId" @click="planId = plan.id">
        <template #title-append><span class="install__price">{{ priceText(plan.price) }}</span></template>
      </MpOptionCard>
    </div>
    <div v-if="!current">
      <h3 class="mp-section-title mb-2">It will be able to</h3>
      <ul class="install__access">
        <li v-for="line in access" :key="line"><v-icon size="16" class="text-medium-emphasis" aria-hidden="true">shield-check</v-icon>{{ line }}</li>
        <li v-if="!access.length">Work without any of your store’s data</li>
      </ul>
    </div>
    <p class="install__bill">{{ bill }} You can remove the app at any time.</p>
    <template #footer>
      <v-btn variant="text" class="text-none" @click="model = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" class="text-none" :disabled="planId === current" @click="choose">{{ current ? 'Change plan' : 'Install' }}</v-btn>
    </template>
  </MpDialog>
</template>

<style scoped>
.install__plans {
  display: grid;
  gap: var(--mp-space-8);
}

.install__price {
  margin-inline-start: auto;
  font-size: var(--mp-fontSize-13);
  white-space: nowrap;
}

.install__access {
  display: grid;
  gap: var(--mp-space-8);
  margin: 0;
  padding: 0;
  font-size: var(--mp-fontSize-14);
  list-style: none;
}

.install__access li {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
}

.install__bill {
  margin: 0;
  padding: var(--mp-space-12) var(--mp-space-14);
  border-radius: var(--mp-radius-12);
  background: var(--surface-secondary);
  color: var(--on-surface);
  font-size: var(--mp-fontSize-14);
}
</style>
