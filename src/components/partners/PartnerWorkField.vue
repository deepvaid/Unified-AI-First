<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { PRODUCT_IMAGE_TYPES, prepareProductImage } from '@/components/products/productMedia'
import { useToast } from '@/composables/useToast'
import { pictureSrc } from '@/partners/appArt'
import type { AgencyWork } from '@/partners/profile'
import { WORK_MAX } from '@/partners/profile'
import type { TagColor } from '@/service/model'

// The stores an agency built, on its profile form: a picture, the store and what was done for it, up to three.

const props = defineProps<{
  /** The agency's own colour: a store without a picture is drawn in it. */
  hue: TagColor
  disabled?: boolean
}>()
const work = defineModel<AgencyWork[]>({ required: true })
const toast = useToast()

const change = (at: number, patch: Partial<AgencyWork>) => { work.value = work.value.map((one, index) => (index === at ? { ...one, ...patch } : one)) }
const root = ref<HTMLElement | null>(null)
async function add() {
  work.value = [...work.value, { store: '', what: '', picture: 'art:storefront', hue: props.hue }]
  await nextTick()
  root.value?.querySelector<HTMLInputElement>('.work-field__one:last-of-type input[type="text"]')?.focus()
}

const picker = ref<HTMLInputElement | null>(null)
let picking = 0
function choose(at: number) {
  picking = at
  picker.value?.click()
}
async function picked(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (!PRODUCT_IMAGE_TYPES.includes(file.type)) {
    toast.warning('Choose a PNG, JPG or WEBP picture.')
    return
  }
  try {
    change(picking, { picture: await prepareProductImage(file) })
  } catch {
    toast.warning(`${file.name} could not be read.`)
  }
}
</script>

<template>
  <div ref="root" class="work-field">
    <div v-for="(one, at) in work" :key="at" class="work-field__one">
      <button type="button" class="work-field__picture" :disabled="disabled" :aria-label="`Change the picture of ${one.store || 'this store'}`" @click="choose(at)">
        <img :src="pictureSrc(one.picture, one.hue)" alt="">
        <v-icon size="16" class="work-field__pencil" aria-hidden="true">pencil</v-icon>
      </button>
      <div class="work-field__words">
        <v-text-field :model-value="one.store" aria-label="Store" placeholder="Harbour Lane Books" hide-details @update:model-value="(store: string) => change(at, { store })" />
        <v-text-field :model-value="one.what" aria-label="What you did" placeholder="14,000 titles moved over a weekend" maxlength="70" hide-details @update:model-value="(what: string) => change(at, { what })" />
      </div>
      <v-btn icon="x" variant="text" size="small" :disabled="disabled" :aria-label="`Remove ${one.store || 'this store'}`" @click="work = work.filter((_, index) => index !== at)" />
    </div>
    <v-btn v-if="work.length < WORK_MAX" variant="outlined" prepend-icon="plus" class="text-none align-self-start" :disabled="disabled" @click="add">Add a store you built</v-btn>
    <input ref="picker" type="file" hidden :accept="PRODUCT_IMAGE_TYPES.join(',')" @change="picked">
  </div>
</template>

<style scoped>
.work-field {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
}

.work-field__one {
  display: flex;
  align-items: center;
  gap: var(--mp-space-12);
}

.work-field__picture {
  position: relative;
  flex: none;
  width: 128px;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--border-default);
  border-radius: var(--mp-radius-10);
  background: none;
  line-height: 0;
  cursor: pointer;
}

.work-field__picture:disabled {
  cursor: default;
}

.work-field__picture:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.work-field__picture img {
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
}

.work-field__pencil {
  position: absolute;
  right: var(--mp-space-6);
  bottom: var(--mp-space-6);
  box-sizing: content-box;
  padding: var(--mp-space-4);
  border-radius: var(--mp-radius-full);
  background: var(--surface-primary);
  color: var(--on-surface);
}

.work-field__words {
  display: grid;
  flex: 1;
  gap: var(--mp-space-8);
  min-width: 0;
}

/* On a phone the words get a line of their own. */
@media (max-width: 600px) {
  .work-field__one {
    flex-wrap: wrap;
    justify-content: space-between;
  }

  .work-field__words {
    flex: 1 0 100%;
    order: 1;
  }
}
</style>
