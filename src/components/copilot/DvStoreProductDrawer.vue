<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { PRODUCT_IMAGE_TYPES } from '@/components/products/productMedia'
import { makeId } from '@/davinci/conversation'
import { currencyAffix } from '@/storefront/price'
import type { BriefPhoto, StoreBrief } from '@/storeMaker/brief'
import { DESCRIPTION_MAX, MAX_PRICE, MAX_STOCK, PRODUCT_NAME_MAX, listed, optionNamed, priceText, type CatalogItem } from '@/storeMaker/catalog'
import { shapeFor } from '@/storeMaker/productArt'
import { MAX_BRIEF_PHOTOS } from '@/storeMaker/storage'
import { readBriefPhotos, unreadPhotos } from './briefPhotos'

/**
 * DvStoreProductDrawer — one product of a store being made, changed by hand: its name, price,
 * stock, choices, words and photos. What the conversation cannot get at quickly (which photo is of
 * which product) is one press here.
 */
const open = defineModel<boolean>({ default: false })
const props = defineProps<{
  brief: StoreBrief
  /** The product to change; null for a new one. */
  item: CatalogItem | null
}>()
const emit = defineEmits<{
  save: [item: CatalogItem, photos: BriefPhoto[]]
  remove: [item: CatalogItem]
}>()

const name = ref('')
const price = ref('')
const stock = ref('')
const choices = ref<string[]>([])
const description = ref('')
const photoIds = ref<string[]>([])
const added = ref<BriefPhoto[]>([])
const asked = ref(false)
const reading = ref(false)
const photoProblem = ref('')
const picker = ref<HTMLInputElement | null>(null)

watch(open, (isOpen) => {
  if (!isOpen) return
  const item = props.item
  name.value = item?.name ?? ''
  price.value = item?.price == null ? '' : String(item.price)
  stock.value = item?.stock == null ? '' : String(item.stock)
  choices.value = [...(item?.option?.values ?? [])]
  description.value = item?.description ?? ''
  photoIds.value = [...(item?.photoIds ?? [])]
  added.value = []
  asked.value = false
  photoProblem.value = ''
}, { immediate: true })

const isSet = computed(() => !!props.item?.parts)
const parts = computed(() => (props.item?.parts ?? []).map((id) => props.brief.catalog.find((item) => item.id === id)).filter((item): item is CatalogItem => !!item))
const apart = computed(() => parts.value.reduce((sum, item) => sum + (item.price ?? 0), 0))
const affix = computed(() => currencyAffix(props.brief.currency))
const photos = computed(() => [...props.brief.photos, ...added.value])
const room = computed(() => MAX_BRIEF_PHOTOS - photos.value.length)

/** "14,50" as the merchant may write it. */
const amount = (text: string): number | null => (text.trim() ? Number(text.trim().replace(/(\d),(\d{1,2})$/, '$1.$2').replace(/,/g, '')) : null)
const nameError = computed(() => (!name.value.trim() ? 'Give it a name.' : name.value.trim().length > PRODUCT_NAME_MAX ? `Keep it to ${PRODUCT_NAME_MAX} characters or fewer.` : ''))
const priceError = computed(() => {
  const value = amount(price.value)
  return value !== null && (!(value > 0) || value >= MAX_PRICE) ? 'Enter a price above 0, such as 28 or 14.50.' : ''
})
const stockError = computed(() => {
  const value = amount(stock.value)
  return value !== null && (!Number.isInteger(value) || value < 0 || value >= MAX_STOCK) ? 'Enter a whole number, or leave it empty.' : ''
})
const setHint = computed(() => {
  const value = amount(price.value)
  if (!isSet.value) return undefined
  return value !== null && value >= apart.value ? `One by one they cost ${priceText(apart.value, props.brief.currency)}: a set should cost less.` : `One by one they cost ${priceText(apart.value, props.brief.currency)}.`
})

function save() {
  asked.value = true
  if (nameError.value || priceError.value || stockError.value) return
  const title = name.value.trim().replace(/\s+/g, ' ')
  const values = [...new Set(choices.value.map((value) => value.trim()).filter(Boolean))]
  const cents = amount(price.value)
  emit('save', {
    id: props.item?.id ?? makeId('p'),
    art: props.item && title === props.item.name ? props.item.art : isSet.value ? 'set' : shapeFor(title, props.brief.kind),
    ...(props.item?.parts && { parts: props.item.parts }),
    name: title,
    price: cents === null ? null : Math.round(cents * 100) / 100,
    stock: amount(stock.value),
    option: values.length ? { name: props.item?.option?.name ?? optionNamed(values, props.brief.kind), values } : null,
    description: description.value.trim(),
    photoIds: photoIds.value,
  }, added.value.filter((photo) => photoIds.value.includes(photo.id)))
  open.value = false
}

function togglePhoto(id: string) {
  photoIds.value = photoIds.value.includes(id) ? photoIds.value.filter((each) => each !== id) : [...photoIds.value, id]
}

async function addPhotos(event: Event) {
  const input = event.target as HTMLInputElement
  const files = [...(input.files ?? [])]
  input.value = ''
  if (!files.length) return
  photoProblem.value = ''
  reading.value = true
  const { read, unread } = await readBriefPhotos(files.slice(0, room.value))
  added.value.push(...read)
  photoIds.value.push(...read.map((photo) => photo.id))
  reading.value = false
  if (unread) photoProblem.value = unreadPhotos(unread)
  else if (files.length > read.length) photoProblem.value = `This store has room for ${MAX_BRIEF_PHOTOS} photos.`
}
</script>

<template>
  <MpDrawerWrapper v-model="open" :title="item ? item.name : 'New product'" :subtitle="isSet ? listed(parts.map((part) => part.name)) : undefined">
    <form id="dv-store-product" novalidate @submit.prevent="save">
      <MpFormGrid :cols="2">
        <v-text-field v-model="name" label="Name *" placeholder="Morning Mug" class="mp-form-grid__full" :error-messages="asked && nameError ? [nameError] : []" />
        <v-text-field v-model="price" label="Price" placeholder="28" inputmode="decimal" :prefix="affix.prefix" :suffix="affix.suffix" :hint="setHint" :persistent-hint="isSet" :error-messages="priceError ? [priceError] : []" />
        <v-text-field v-model="stock" label="In stock" placeholder="40" inputmode="numeric" hint="Empty: you don’t count them." persistent-hint :error-messages="stockError ? [stockError] : []" />
        <v-combobox v-if="!isSet" v-model="choices" :label="item?.option ? `${item.option.name} choices` : 'Choices'" placeholder="Sand" multiple chips closable-chips :items="[]" hide-no-data hint="Sizes, colors or flavors. Press Enter after each." persistent-hint class="mp-form-grid__full" />
        <v-textarea v-model="description" label="Description" placeholder="What it is, and what it is good for" rows="3" :counter="DESCRIPTION_MAX" :maxlength="DESCRIPTION_MAX" class="mp-form-grid__full" />

        <MpFormField label="Photos" :hint="photoIds.length ? 'The first one you choose is the main picture.' : 'Without a photo it keeps its drawing.'" class="mp-form-grid__full">
          <template #default="{ labelId, descriptionId }">
            <div class="dv-product__photos" role="group" :aria-labelledby="labelId" :aria-describedby="descriptionId">
              <button
                v-for="photo in photos"
                :key="photo.id"
                type="button"
                class="dv-product__photo"
                :class="{ 'dv-product__photo--on': photoIds.includes(photo.id) }"
                :aria-pressed="photoIds.includes(photo.id)"
                @click="togglePhoto(photo.id)"
              >
                <img :src="photo.url" :alt="photo.name">
                <span v-if="photoIds.includes(photo.id)" class="dv-product__order" aria-hidden="true">{{ photoIds.indexOf(photo.id) + 1 }}</span>
              </button>
              <input ref="picker" type="file" multiple :accept="PRODUCT_IMAGE_TYPES.join(',')" class="d-none" tabindex="-1" aria-hidden="true" @change="addPhotos">
              <v-btn variant="outlined" prepend-icon="image-plus" :loading="reading" :disabled="room <= 0" @click="picker?.click()">Add photos</v-btn>
            </div>
          </template>
        </MpFormField>
        <MpAlert v-if="photoProblem" tone="error" class="mp-form-grid__full">{{ photoProblem }}</MpAlert>
      </MpFormGrid>
    </form>

    <template v-if="item" #footerStart>
      <v-btn variant="text" color="error" @click="emit('remove', item), open = false">Remove</v-btn>
    </template>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn type="submit" form="dv-store-product" color="primary" variant="flat">{{ item ? 'Save' : 'Add product' }}</v-btn>
    </template>
  </MpDrawerWrapper>
</template>

<style scoped>
.dv-product__photos {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8);
}

.dv-product__photo {
  position: relative;
  overflow: hidden;
  width: var(--mp-space-80);
  height: var(--mp-space-80);
  padding: 0;
  border: 2px solid transparent;
  border-radius: var(--mp-radius-12);
  background: var(--surface-secondary);
  cursor: pointer;
}

.dv-product__photo img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.dv-product__photo--on {
  border-color: var(--accent-default);
}

.dv-product__photo:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.dv-product__order {
  position: absolute;
  right: var(--mp-space-4);
  bottom: var(--mp-space-4);
  display: grid;
  place-items: center;
  min-width: var(--mp-space-20);
  height: var(--mp-space-20);
  border-radius: var(--mp-radius-full);
  background: var(--accent-default);
  color: var(--accent-on);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-semibold);
}
</style>
