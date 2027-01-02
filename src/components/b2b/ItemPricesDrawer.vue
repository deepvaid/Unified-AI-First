<script setup lang="ts">
// One product's own prices in a price list: what it costs from 12, from 48, and the quantities it is sold in. What is
// typed is drawn as it is typed (PriceSteps), and the three pack numbers are said as the quantities they make. It hands
// back the product's prices; the page keeps them and saves. The rules are in src/b2b/quantity.ts.
import { computed, nextTick, ref, watch } from 'vue'
import PriceSteps from './PriceSteps.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { blankItem, formOf, isIdle, isSound, itemKey, itemOf, itemProblems, percentUnder, ruleText, stepNote, wholePacks } from '@/b2b/quantity'
import type { ItemForm, ItemPricing, ItemTerms, OrderRule } from '@/b2b/quantity'
import { currencyAffix } from '@/storefront/price'
import type { Product } from '@/stores/useCommerce'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{
  /** The prices to change; null to choose a product first. */
  item: ItemPricing | null
  items: ItemPricing[]
  /** What the price list's store sells. */
  products: Product[]
  /** What the list takes off everything else; under 0 when it adds. */
  pct: number
  currency: string
  locale?: string
}>()
const emit = defineEmits<{ save: [item: ItemPricing]; remove: [item: ItemPricing] }>()

const ALL = 0
const productId = ref<number | null>(null)
const variantId = ref(ALL)
const form = ref<ItemForm>(formOf(blankItem(0)))
const tried = ref(false)
const panel = ref<HTMLElement>()

const product = computed(() => props.products.find(({ id }) => id === productId.value))
const variants = computed(() => (product.value?.detail?.options.length ? product.value.detail.variantsList : []))
const target = computed(() => ({ productId: productId.value ?? 0, ...(variantId.value !== ALL && { variantId: variantId.value }) }))
/** It has prices already: they are what is being changed. */
const kept = computed(() => props.items.find((one) => itemKey(one) === itemKey(target.value)))

watch(open, (now) => {
  if (!now) return
  productId.value = props.item?.productId ?? null
  variantId.value = props.item?.variantId ?? ALL
  load()
}, { immediate: true })
function load() {
  tried.value = false
  form.value = formOf(kept.value ?? blankItem(target.value.productId))
  if (!form.value.steps.length) form.value.steps.push({ from: '', price: '' })
}
function choose(id: number | null) {
  productId.value = id
  variantId.value = ALL
  load()
}
function chooseVariant(id: number) {
  variantId.value = id
  load()
}

const usual = computed(() => variants.value.find(({ id }) => id === variantId.value)?.price || product.value?.price || '0.00')
/** One set of prices for variants that do not cost the same: said, since the saving then differs. */
const uneven = computed(() => variantId.value === ALL && new Set(variants.value.map(({ price }) => price)).size > 1)
const choices = computed(() => [{ value: ALL, title: `All ${variants.value.length} variants` }, ...variants.value.map(({ id, title }) => ({ value: id, title }))])

const problems = computed(() => itemProblems(form.value))
const sound = computed(() => isSound(problems.value))
/** As far as it is right: a number half typed must not make the drawing jump. */
const draft = computed(() => {
  const { steps, min, pack, max } = form.value
  const { steps: wrong, ...rule } = problems.value
  return itemOf(target.value, {
    steps: steps.filter((_, index) => !wrong[index]!.from && !wrong[index]!.price),
    min: rule.min ? 1 : min, pack: rule.pack ? 1 : pack, max: rule.max || rule.min ? '' : max,
  })
})
const terms = computed<ItemTerms>(() => ({ usual: usual.value, currency: props.currency, offers: [{ title: '', pct: props.pct, item: draft.value }] }))
const rule = computed<OrderRule>(() => draft.value)
const better = computed(() => wholePacks(rule.value))
const affix = computed(() => currencyAffix(props.currency, props.locale))

function hintOf(index: number): string {
  const { from, price } = form.value.steps[index]!
  if (problems.value.steps[index]!.price || !price) return ''
  const under = percentUnder(price, usual.value)
  const before = draft.value.steps.filter((step) => step.from < Number(from)).pop()?.price
  const note = problems.value.steps[index]!.from || from === '' ? '' : stepNote({ from: Number(from), price }, rule.value, before)
  return [under > 0 ? `${under}% off the usual price` : under < 0 ? `${-under}% over the usual price` : 'The usual price', note].filter(Boolean).join('. ')
}

async function addStep() {
  form.value.steps.push({ from: '', price: '' })
  await nextTick()
  panel.value?.querySelectorAll<HTMLInputElement>('.prices__row input').item(form.value.steps.length * 2 - 2)?.focus()
}
function removeStep(index: number) {
  form.value.steps.splice(index, 1)
}

async function done() {
  tried.value = true
  if (!product.value || !sound.value || isIdle(draft.value)) {
    await nextTick()
    panel.value?.querySelector<HTMLInputElement>('.v-input--error input')?.focus()
    return
  }
  emit('save', draft.value)
  open.value = false
}
function remove() {
  if (kept.value) emit('remove', kept.value)
  open.value = false
}
</script>

<template>
  <MpDrawerWrapper v-model="open" :title="item ? product?.name ?? 'Product' : 'Add a product'" :subtitle="item ? product?.sku : 'Its own prices by quantity, or the packs it is sold in.'">
    <div ref="panel" class="prices">
      <v-autocomplete
        v-if="!item"
        :model-value="productId"
        :items="products"
        item-title="name"
        item-value="id"
        label="Product *"
        placeholder="Search by name"
        :error-messages="tried && !product ? ['Choose a product'] : []"
        @update:model-value="choose"
      />
      <template v-if="product">
        <v-select v-if="variants.length > 1" :model-value="variantId" :items="choices" label="These prices are for" @update:model-value="chooseVariant" />
        <p v-if="!item && kept" class="prices__note">It has prices on this list already. You are changing them.</p>
        <p v-if="uneven" class="prices__note">The variants do not cost the same. These prices are for each of them.</p>

        <PriceSteps :terms="terms" :locale="locale" class="prices__drawing" />

        <MpFormSection title="Price by quantity" description="The more somebody buys, the less each one costs. Leave it empty to keep the price list’s own price." />
        <div v-for="(step, index) in form.steps" :key="index" class="prices__row" :class="{ 'prices__row--first': index === 0 }">
          <v-text-field
            v-model="step.from"
            type="number"
            min="1"
            inputmode="numeric"
            :label="index ? undefined : 'From this many'"
            :aria-label="index ? `From this many, price ${index + 1}` : undefined"
            placeholder="12"
            :error-messages="tried && problems.steps[index]!.from ? [problems.steps[index]!.from] : []"
          />
          <v-text-field
            v-model="step.price"
            inputmode="decimal"
            :prefix="affix.prefix"
            :suffix="affix.suffix"
            :label="index ? undefined : 'Price for each'"
            :aria-label="index ? `Price for each, price ${index + 1}` : undefined"
            :error-messages="tried && problems.steps[index]!.price ? [problems.steps[index]!.price] : []"
            :hint="hintOf(index)"
            persistent-hint
          />
          <v-btn icon="x" variant="text" density="comfortable" :aria-label="`Remove price ${index + 1}`" class="prices__remove" @click="removeStep(index)" />
        </div>
        <v-btn variant="outlined" prepend-icon="plus" class="align-self-start" @click="addStep">Add a quantity</v-btn>

        <MpFormSection title="Pack sizes" description="What can be ordered, for cases, cartons and smallest orders." />
        <div class="prices__packs">
          <v-text-field v-model="form.min" type="number" min="1" inputmode="numeric" label="Smallest order" :error-messages="tried && problems.min ? [problems.min] : []" />
          <v-text-field v-model="form.pack" type="number" min="1" inputmode="numeric" label="In packs of" :error-messages="tried && problems.pack ? [problems.pack] : []" />
          <v-text-field v-model="form.max" type="number" min="1" inputmode="numeric" label="Largest order" placeholder="No limit" :error-messages="tried && problems.max ? [problems.max] : []" />
        </div>
        <p class="prices__can" role="status"><span>They can order</span> <strong>{{ ruleText(rule).charAt(0).toLowerCase() + ruleText(rule).slice(1) }}</strong></p>
        <MpAlert v-if="better" tone="info" live="off">
          {{ rule.min }} is not a whole number of packs of {{ rule.pack }}.
          <template #actions><v-btn variant="outlined" size="small" @click="form.min = better">Make it {{ better }}</v-btn></template>
        </MpAlert>
        <MpAlert v-if="tried && sound && isIdle(draft)" tone="error">Set a price by quantity or a pack size first.</MpAlert>
      </template>
    </div>

    <template v-if="kept" #footerStart><v-btn variant="text" color="error" @click="remove">Remove</v-btn></template>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="done">{{ kept ? 'Done' : 'Add product' }}</v-btn>
    </template>
  </MpDrawerWrapper>
</template>

<style scoped lang="scss">
.prices {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-field-groupGap);
}

.prices__drawing {
  padding-block: var(--mp-space-4) var(--mp-space-12);
  background: var(--surface-overlay);
}

/* Where there is room, the drawing stays in view while the numbers under it change. */
@media (min-height: 760px) {
  .prices__drawing {
    position: sticky;
    z-index: 1;
    top: calc(-1 * var(--mp-component-dialog-padding));
  }
}

.prices__note {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}

.prices__row {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr) var(--mp-component-control-height);
  align-items: start;
  gap: var(--mp-space-12);
}

/* The first row's fields have their labels over them. */
.prices__row--first .prices__remove {
  margin-top: calc(var(--mp-component-field-labelHeight) + var(--mp-component-field-labelGap));
}

.prices__packs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: start;
  gap: var(--mp-space-12);
}

.prices__can {
  margin: 0;
  font-size: var(--mp-fontSize-14);
  font-variant-numeric: tabular-nums;

  span {
    color: var(--text-muted);
  }
}
</style>
