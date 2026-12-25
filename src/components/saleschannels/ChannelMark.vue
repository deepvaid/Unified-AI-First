<script setup lang="ts">
import { computed } from 'vue'
import { TAG_COLORS } from '@/service/model'
import { demoStoreFor } from '@/storefront/demoStores'
import { currentBlueprintId } from '@/storefront/demoStores/install'
import { marketplaceFor } from '@/marketplace/catalog'
import { browserStorage } from '@/stores/demoKeep'
import type { SalesChannel } from '@/stores/useSalesChannels'

// A sales channel at a glance: the top of a web store's home page, a marketplace's own colours, or
// the store's initials when there is no picture of it. Decorative: the name is always beside it.

/** All it reads of a channel, so a store that is no sales channel here (a chatbot's) can show its mark too. */
type MarkedChannel = Pick<SalesChannel, 'id' | 'name' | 'type'> & Partial<Pick<SalesChannel, 'provider' | 'webStore' | 'marketplace'>>

const props = defineProps<{ channel: MarkedChannel }>()

const theme = computed(() => currentBlueprintId(props.channel, browserStorage()))
const brand = computed(() => marketplaceFor(props.channel.marketplace?.marketplaceId)?.brand ?? (props.channel.provider === 'shopify' ? 'shopify' : undefined))
const BRAND_INITIALS = { amazon: 'a', walmart: 'W', ebay: 'eb', tiktok: 'TT', temu: 'T' } as const

const initials = computed(() => props.channel.name.split(/[\s-]+/).filter((word) => /\w/.test(word)).slice(0, 2).map((word) => word[0]!.toUpperCase()).join(''))
/** The same colour for a store every time, from its id. */
const hue = computed(() => TAG_COLORS[[...props.channel.id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % TAG_COLORS.length])
</script>

<template>
  <img v-if="theme" :src="demoStoreFor(theme).card.thumbnail" alt="" class="channel-mark channel-mark--picture">
  <span v-else-if="brand" class="channel-mark" :class="`channel-mark--${brand}`" aria-hidden="true">{{ brand === 'shopify' ? initials : BRAND_INITIALS[brand] }}</span>
  <span v-else class="channel-mark" :style="{ background: `var(--tag-${hue}-container)`, color: `var(--tag-${hue}-on-container)` }" aria-hidden="true">
    <v-icon v-if="channel.type === 'offline_store'" size="18">store</v-icon>
    <template v-else>{{ initials }}</template>
  </span>
</template>

<style scoped lang="scss">
.channel-mark {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: var(--mp-component-channelMark-width);
  height: var(--mp-component-channelMark-height);
  border-radius: var(--mp-component-channelMark-radius);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-bold);
}

.channel-mark--picture {
  object-fit: cover;
  object-position: top;
}

/* A light picture or tile keeps its shape on a white page. */
.channel-mark--picture,
.channel-mark--ebay {
  outline: 1px solid var(--border-default);
  outline-offset: -1px;
}

@each $id in amazon, walmart, ebay, tiktok, temu, shopify {
  .channel-mark--#{$id} {
    background: var(--mp-color-channelMark-#{$id}-tile);
    color: var(--mp-color-channelMark-#{$id}-onTile);
  }
}
</style>
