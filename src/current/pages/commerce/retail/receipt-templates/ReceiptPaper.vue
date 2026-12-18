<script setup lang="ts">
// A receipt preview: a card printing the sample sale in plain text rows, one block per section, in
// the order given. `size="sm"` is the cropped preview on a template card; `md` is the editor's paper,
// where the selected section is outlined.
import { SAMPLE_SALE as S, type PaperWidth, type SectionKey } from './data'

withDefaults(defineProps<{
  sections: SectionKey[]
  width?: PaperWidth
  size?: 'sm' | 'md'
  selected?: SectionKey | null
  storeAddress?: boolean
  storePhone?: boolean
  compact?: boolean
}>(), {
  width: '80 mm',
  size: 'md',
  selected: null,
  storeAddress: true,
  storePhone: false,
  compact: false,
})
</script>

<template>
  <v-card
    flat
    border
    rounded="lg"
    class="cur-paper"
    :class="[`cur-paper--${size}`, { 'cur-paper--narrow': width === '58 mm', 'cur-paper--compact': compact }]"
  >
    <div v-for="key in sections" :key="key" class="cur-paper__block" :class="{ 'cur-paper__block--selected': selected === key }">
      <div v-if="key === 'logo'" class="cur-paper__center">
        <v-icon icon="image" :size="size === 'sm' ? 'x-small' : 'small'" class="text-medium-emphasis" />
      </div>

      <div v-else-if="key === 'store'" class="cur-paper__center">
        <div class="cur-paper__title">TAX INVOICE</div>
        <div class="cur-paper__title">{{ S.store.name }}</div>
        <template v-if="storeAddress">
          <div>{{ S.store.street }}</div>
          <div>{{ S.store.city }}</div>
        </template>
        <div v-if="storePhone">{{ S.store.phone }}</div>
        <div>{{ S.store.taxNumber }}</div>
      </div>

      <div v-else-if="key === 'info'">
        <div>{{ S.order }}</div>
        <div>{{ S.date }}</div>
        <div>{{ S.register }}</div>
        <div>{{ S.staff }}</div>
      </div>

      <div v-else-if="key === 'customer'">
        <div class="cur-paper__pair"><span>Customer</span><span>{{ S.customer }}</span></div>
        <div class="cur-paper__pair"><span>Points balance</span><span>{{ S.points }}</span></div>
      </div>

      <div v-else-if="key === 'items'">
        <div class="cur-paper__pair"><span>{{ S.item.name }}</span><span>{{ S.item.price }}</span></div>
        <div class="text-medium-emphasis">1 × <s>{{ S.item.was }}</s> {{ S.item.price }}</div>
        <div class="cur-paper__pair text-success"><span>Discount</span><span>{{ S.item.discount }}</span></div>
      </div>

      <div v-else-if="key === 'totals'" class="cur-paper__totals">
        <div class="cur-paper__pair"><span>Subtotal</span><span>{{ S.subtotal }}</span></div>
        <div class="cur-paper__pair"><span>Discount</span><span>{{ S.discount }}</span></div>
        <div class="cur-paper__pair"><span>Tax included</span><span>{{ S.tax }}</span></div>
        <div class="cur-paper__pair cur-paper__total"><span>TOTAL</span><span>{{ S.total }}</span></div>
      </div>

      <div v-else-if="key === 'payment'">
        <div class="cur-paper__pair"><span>{{ S.tender }}</span><span>{{ S.total }}</span></div>
        <div class="cur-paper__pair"><span>Change</span><span>{{ S.change }}</span></div>
      </div>

      <div v-else-if="key === 'footer'" class="cur-paper__center">{{ S.thanks }}</div>
    </div>
  </v-card>
</template>

<style scoped>
.cur-paper {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  line-height: var(--mp-lineHeight-snug);
}

.cur-paper--md {
  width: calc(var(--mp-space-80) * 4);
  gap: var(--mp-space-16);
  padding: var(--mp-space-24) var(--mp-space-16);
  font-size: var(--mp-fontSize-14);
}

.cur-paper--md.cur-paper--narrow {
  width: calc(var(--mp-space-80) * 3);
}

.cur-paper--sm {
  width: calc(var(--mp-space-80) * 2);
  gap: var(--mp-space-8);
  padding: var(--mp-space-12) var(--mp-space-10);
  font-size: var(--mp-fontSize-10);
}

.cur-paper--sm.cur-paper--narrow {
  width: calc(var(--mp-space-40) * 3);
}

.cur-paper--md.cur-paper--compact {
  gap: var(--mp-space-8);
}

.cur-paper--sm.cur-paper--compact {
  gap: var(--mp-space-4);
}

.cur-paper__block {
  border-radius: var(--mp-radius-4);
}

/* The section chosen in the editor, as live outlines it on the paper. */
.cur-paper__block--selected {
  outline: 2px solid var(--accent-default);
  outline-offset: var(--mp-space-4);
}

.cur-paper__center {
  text-align: center;
}

.cur-paper__title {
  font-weight: var(--mp-fontWeight-bold);
}

.cur-paper--md .cur-paper__title {
  font-size: var(--mp-fontSize-18);
}

.cur-paper--sm .cur-paper__title {
  font-size: var(--mp-fontSize-11);
}

.cur-paper__pair {
  display: flex;
  justify-content: space-between;
  gap: var(--mp-space-8);
}

.cur-paper__totals {
  padding-top: var(--mp-space-8);
  border-top: 1px solid var(--border-default);
}

.cur-paper__total {
  font-weight: var(--mp-fontWeight-bold);
}

.cur-paper--md .cur-paper__total {
  font-size: var(--mp-fontSize-16);
}
</style>
