<script setup lang="ts">
import { computed } from 'vue'
import type { Brand } from '@/storeMaker/brand'
import type { BriefPhoto } from '@/storeMaker/brief'
import { catalogCount, priceText, type CatalogItem } from '@/storeMaker/catalog'
import { pictureOf } from '@/storeMaker/pictures'

/**
 * DvStoreCatalog — the products of a store being made: each with its photo, or a drawing in the
 * brand's colors until it has one, its price and what it still needs. Shown in the conversation
 * each time the catalog changes; the newest one is live and its products can be pressed to change
 * them (`editable`). `size="sm"` is a strip of pictures, for the brief panel.
 */
const props = withDefaults(defineProps<{
  items: CatalogItem[]
  photos: BriefPhoto[]
  brand: Brand
  /** What the prices are in: "USD". */
  currency?: string
  /** 'sm': pictures and a count. 'md': a tile for each product. */
  size?: 'sm' | 'md'
  /** Its products open to be changed, and one can be added. */
  editable?: boolean
}>(), { currency: 'USD', size: 'md', editable: false })

const emit = defineEmits<{
  /** A product was pressed. */
  edit: [id: string]
  add: []
}>()

/** A product is a button only where it can be changed. Typed as any tag: the exact two sent the type checker through every element there is. */
const tag = computed<string>(() => (props.editable ? 'button' : 'div'))

/** Pictures in the strip before "+N". */
const STRIP = 4

const tiles = computed(() => props.items.map((item) => {
  const apart = item.parts?.reduce((sum, id) => sum + (props.items.find((each) => each.id === id)?.price ?? 0), 0) ?? 0
  return {
    item,
    ...pictureOf(item, props.items, props.photos, props.brand.palette),
    price: item.price === null ? null : priceText(item.price, props.currency),
    // What the parts cost one by one, only while the set is the cheaper way.
    instead: item.price !== null && apart > item.price ? priceText(apart, props.currency) : null,
    about: [
      item.option && `${item.option.values.length} ${item.option.name.toLowerCase()}${item.option.values.length === 1 ? '' : 's'}`,
      item.stock !== null && `${item.stock} in stock`,
    ].filter(Boolean).join(' · '),
  }
}))
const strip = computed(() => tiles.value.slice(0, tiles.value.length > STRIP ? STRIP - 1 : STRIP))
const more = computed(() => tiles.value.length - strip.value.length)
const unpriced = computed(() => props.items.filter((item) => item.price === null).length)
</script>

<template>
  <div v-if="size === 'sm'" class="dv-store-catalog dv-store-catalog--sm">
    <ul class="dv-store-catalog__strip" aria-label="Products">
      <li v-for="tile in strip" :key="tile.item.id">
        <component
          :is="tag"
          :type="editable ? 'button' : undefined"
          class="dv-store-catalog__thumb"
          @click="editable && emit('edit', tile.item.id)"
        >
          <img :src="tile.url" :alt="editable ? `Change ${tile.item.name}` : tile.item.name">
        </component>
      </li>
      <li v-if="more" class="dv-store-catalog__more">+{{ more }}</li>
    </ul>
    <p class="dv-store-catalog__count">
      {{ catalogCount(items) }}<template v-if="unpriced">, {{ unpriced }} without a price</template>
    </p>
  </div>

  <div v-else class="dv-store-catalog">
    <ul class="dv-store-catalog__grid" aria-label="Your products">
      <li v-for="tile in tiles" :key="tile.item.id">
        <component
          :is="tag"
          :type="editable ? 'button' : undefined"
          class="dv-store-catalog__tile"
          :aria-label="editable ? `Change ${tile.item.name}, ${tile.price ?? 'no price yet'}` : undefined"
          @click="editable && emit('edit', tile.item.id)"
        >
          <span class="dv-store-catalog__picture">
            <img :src="tile.url" alt="">
            <span v-if="tile.item.parts" class="dv-store-catalog__badge">Set</span>
            <span v-if="editable" class="dv-store-catalog__pen" aria-hidden="true"><v-icon size="14">pencil</v-icon></span>
          </span>
          <span class="dv-store-catalog__name">{{ tile.item.name }}</span>
          <span class="dv-store-catalog__price">
            <template v-if="tile.price">{{ tile.price }} <s v-if="tile.instead"><span class="d-sr-only">instead of </span>{{ tile.instead }}</s></template>
            <span v-else class="dv-store-catalog__needs">Price needed</span>
          </span>
          <span v-if="tile.about" class="dv-store-catalog__about">{{ tile.about }}</span>
        </component>
      </li>
    </ul>
    <v-btn v-if="editable" variant="text" size="small" prepend-icon="plus" class="dv-store-catalog__add" @click="emit('add')">Add a product</v-btn>
  </div>
</template>

<style scoped>
/* ── Tiles ── */
.dv-store-catalog__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--mp-component-brandBoard-chipWidth), 1fr));
  gap: var(--mp-space-16);
  margin: 0;
  padding: 0;
  list-style: none;
}

.dv-store-catalog__add {
  margin: var(--mp-space-8) 0 0 calc(-1 * var(--mp-space-8));
}

.dv-store-catalog__tile {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-2);
  width: 100%;
  padding: 0;
  border: 0;
  border-radius: var(--mp-radius-12);
  background: none;
  color: var(--on-surface);
  font: inherit;
  text-align: start;
}

button.dv-store-catalog__tile {
  cursor: pointer;
}

button.dv-store-catalog__tile:focus-visible,
button.dv-store-catalog__thumb:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 3px;
}

.dv-store-catalog__picture {
  position: relative;
  display: block;
  overflow: hidden;
  aspect-ratio: 1;
  margin-bottom: var(--mp-space-6);
  border-radius: var(--mp-radius-12);
  background: var(--surface-secondary);
}

.dv-store-catalog__picture img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--dur-base) var(--ease);
}

button.dv-store-catalog__tile:hover img {
  transform: scale(1.03);
}

.dv-store-catalog__badge {
  position: absolute;
  top: var(--mp-space-8);
  left: var(--mp-space-8);
  padding: var(--mp-space-2) var(--mp-space-8);
  border-radius: var(--mp-component-chip-radius);
  background: var(--surface-primary);
  color: var(--on-surface);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-semibold);
}

/* That a product can be changed is seen before it is tried; a phone has no hover to show it on. */
.dv-store-catalog__pen {
  position: absolute;
  top: var(--mp-space-8);
  right: var(--mp-space-8);
  display: grid;
  place-items: center;
  width: var(--mp-space-28);
  height: var(--mp-space-28);
  border-radius: var(--mp-radius-full);
  background: var(--surface-primary);
  color: var(--on-surface);
}

.dv-store-catalog__name {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.dv-store-catalog__price {
  font-size: var(--mp-fontSize-14);
  font-variant-numeric: tabular-nums;
}

.dv-store-catalog__price s,
.dv-store-catalog__about {
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}

.dv-store-catalog__needs {
  display: inline-block;
  padding: var(--mp-space-2) var(--mp-space-8);
  border-radius: var(--mp-component-chip-radius);
  background: var(--warn-soft);
  color: var(--warn-ink);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-medium);
}

/* ── The strip, in the brief panel ── */
.dv-store-catalog__strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--mp-space-6);
  margin: 0;
  padding: 0;
  list-style: none;
}

.dv-store-catalog__thumb {
  display: block;
  overflow: hidden;
  width: 100%;
  aspect-ratio: 1;
  padding: 0;
  border: 0;
  border-radius: var(--mp-radius-10);
  background: none;
}

button.dv-store-catalog__thumb {
  cursor: pointer;
}

.dv-store-catalog__thumb img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.dv-store-catalog__more {
  display: grid;
  place-items: center;
  border-radius: var(--mp-radius-10);
  background: var(--surface-secondary);
  color: var(--on-surface);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-semibold);
}

.dv-store-catalog__count {
  margin: var(--mp-space-8) 0 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}

@media (prefers-reduced-motion: reduce) {
  .dv-store-catalog__picture img {
    transition: none;
  }
}
</style>
