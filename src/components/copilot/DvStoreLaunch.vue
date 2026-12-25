<script setup lang="ts">
import { computed } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpListRow from '@/components/MpListRow.vue'
import type { StoreBrief } from '@/storeMaker/brief'
import { catalogCount, listed } from '@/storeMaker/catalog'
import { featureLines } from '@/storeMaker/featureReplies'
import type { Feature } from '@/storeMaker/features'

/**
 * DvStoreLaunch — the last look before a store Da Vinci made opens to shoppers: its address, what
 * it sells, how shoppers pay, what delivery costs, and the pages nobody has read yet. Every line
 * says what is true now; the pages can be read from here.
 */
const model = defineModel<boolean>({ default: false })

const props = defineProps<{
  brief: StoreBrief
  /** The store's address, without a scheme. */
  domain: string
  /** The ways to pay it takes ("Cards", "Apple Pay"). Empty: no one can check out yet. */
  payments: string[]
}>()

const emit = defineEmits<{
  /** "Open the store". */
  launch: []
  /** A page to read first, by its handle. */
  read: [handle: string]
}>()

const FEATURE_CHECKS: Readonly<Record<Feature, { icon: string; title: string }>> = {
  booking: { icon: 'calendar-check', title: 'People can book' }, subscribe: { icon: 'repeat', title: 'Shoppers can subscribe' }, trade: { icon: 'briefcase-business', title: 'Businesses can ask for an account' },
}
const PAGES = [{ handle: 'about', label: 'About' }, { handle: 'terms-of-service', label: 'Terms' }, { handle: 'privacy-policy', label: 'Privacy' }]

const uncounted = computed(() => props.brief.catalog.filter((item) => item.stock === null && !item.parts).length)
const checks = computed(() => [
  { icon: 'globe', title: props.domain, about: 'The store’s address. You can connect your own later.' },
  { icon: 'package', title: catalogCount(props.brief.catalog).replace(/^./, (first) => first.toUpperCase()), about: uncounted.value ? 'Each has a price. Stock isn’t counted for all of them, so those never sell out.' : 'Each has a price and a stock count.' },
  props.payments.length
    ? { icon: 'credit-card', title: 'Shoppers can pay', about: `By ${listed(props.payments.map((method) => method.replace(/^Credit/, 'credit')))}.` }
    : { icon: 'credit-card', title: 'Shoppers can’t pay yet', about: 'Set up payments on the store’s page before you share the address.' },
  { icon: 'truck', title: 'Delivery is free', about: 'It takes 3 to 5 business days, and the checkout says so.' },
  ...featureLines(props.brief.features, props.brief.catalog, props.brief.currency).map(({ feature, value }) => ({ ...FEATURE_CHECKS[feature], about: `${value}.` })),
])

function read(handle: string) {
  model.value = false
  emit('read', handle)
}
function launch() {
  model.value = false
  emit('launch')
}
</script>

<template>
  <MpDialog v-model="model" :title="`Open ${brief.brand?.name ?? 'the store'}?`" subtitle="From then on, anyone with the address can look around and order.">
    <div class="dv-store-launch">
      <MpListRow v-for="check in checks" :key="check.icon" variant="divided" :title="check.title" :subtitle="check.about">
        <template #lead><v-icon size="20" aria-hidden="true">{{ check.icon }}</v-icon></template>
      </MpListRow>
      <MpListRow variant="divided" title="Three pages I wrote for you" subtitle="Read them first: they speak for your shop.">
        <template #lead><v-icon size="20" aria-hidden="true">file-text</v-icon></template>
      </MpListRow>
      <div class="dv-store-launch__pages" role="group" aria-label="Pages to read">
        <v-btn v-for="page in PAGES" :key="page.handle" variant="outlined" size="small" @click="read(page.handle)">Read {{ page.label }}</v-btn>
      </div>
    </div>
    <template #footer>
      <v-btn variant="outlined" @click="model = false">Not yet</v-btn>
      <v-btn color="primary" variant="flat" prepend-icon="rocket" @click="launch">Open the store</v-btn>
    </template>
  </MpDialog>
</template>

<style scoped>
.dv-store-launch__pages {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
  /* In line with the rows' words, past their icons. */
  padding-left: var(--mp-space-32);
}
</style>
