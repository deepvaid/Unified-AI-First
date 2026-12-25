<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useBookingsStore } from '@/stores/useBookings'
import { useSalesChannelsStore, type SalesChannel } from '@/stores/useSalesChannels'
import { STORE_EDITOR_ITEMS, sectionRootForRoute } from './storeEditorMenu'
import MpSectionRail, { type MpSectionRailGroup, type MpSectionRailSwitchOption } from '@/components/MpSectionRail.vue'

// Store editor rail — entity flavor of MpSectionRail: store identity + switcher
// above the section links from storeEditorMenu.ts.

const props = defineProps<{
  channel: SalesChannel
}>()

const route = useRoute()
const router = useRouter()
const salesChannelsStore = useSalesChannelsStore()
const bookingsStore = useBookingsStore()

const accountId = computed(() => {
  const id = Array.isArray(route.params.accountId) ? route.params.accountId[0] : route.params.accountId
  return id ?? '2000290'
})

function toItem(item: (typeof STORE_EDITOR_ITEMS)[number]) {
  return {
    slug: item.slug,
    label: item.label,
    icon: item.icon,
    to: { name: item.routeName, params: { accountId: accountId.value, channelId: props.channel.id } },
    match: item.match,
  }
}

/** Only a store that takes bookings, or still has some, lists them. */
const takesBookings = computed(() => !!bookingsStore.setupFor(props.channel.id) || bookingsStore.bookingsFor(props.channel.id).length > 0)

// Theme is the primary storefront job — surface it under Customize first, with the checkout's look and layout;
// Payments, the Chatbot, Business accounts and Bookings are how the store sells, so they share a Selling group.
const groups = computed<MpSectionRailGroup[]>(() => {
  const overview = STORE_EDITOR_ITEMS.find((i) => i.slug === 'overview')
  const theme = STORE_EDITOR_ITEMS.find((i) => i.slug === 'themes')
  const checkout = STORE_EDITOR_ITEMS.find((i) => i.slug === 'checkout')
  const customize = [theme, checkout].filter((i) => !!i)
  const payments = STORE_EDITOR_ITEMS.find((i) => i.slug === 'payments')
  const chatbot = STORE_EDITOR_ITEMS.find((i) => i.slug === 'chatbot')
  const trade = STORE_EDITOR_ITEMS.find((i) => i.slug === 'trade')
  const bookings = takesBookings.value ? STORE_EDITOR_ITEMS.find((i) => i.slug === 'bookings') : undefined
  const selling = [payments, chatbot, trade, bookings].filter((i) => !!i)
  const rest = STORE_EDITOR_ITEMS.filter((i) => !['overview', 'themes', 'checkout', 'payments', 'chatbot', 'trade', 'bookings'].includes(i.slug))
  return [
    ...(overview ? [{ items: [toItem(overview)] }] : []),
    ...(customize.length ? [{ title: 'Customize', items: customize.map(toItem) }] : []),
    ...(selling.length ? [{ title: 'Selling', items: selling.map(toItem) }] : []),
    { title: 'Store content', items: rest.map(toItem) },
  ]
})

/** "#9 Neelam-Store" for stores with an admin number, as the store switcher shows them. */
function storeLabel(channel: SalesChannel): string {
  return channel.storeNumber ? `#${channel.storeNumber} ${channel.name}` : channel.name
}

const switcherOptions = computed<MpSectionRailSwitchOption[]>(() =>
  salesChannelsStore
    .webStoreChannels(accountId.value)
    .filter((channel) => channel.id !== props.channel.id)
    .map((channel) => ({ id: channel.id, label: storeLabel(channel), caption: channel.webStore?.domain, icon: 'globe' })),
)

// Maropost-built stores have a storefront to open (the admin's eye icon); Shopify stores check out elsewhere.
const storefrontHref = computed(() =>
  props.channel.provider === 'maropost_store_builder'
    ? router.resolve({ name: 'StorefrontHome', params: { accountId: accountId.value, channelId: props.channel.id } }).href
    : null,
)

// Switch stores but stay on the same section (editors land on their section root).
function onSwitch(channelId: string) {
  const sectionRoot = sectionRootForRoute(typeof route.name === 'string' ? route.name : undefined)
  router.push({ name: sectionRoot, params: { accountId: accountId.value, channelId } })
}
</script>

<template>
  <MpSectionRail
    ariaLabel="Store editor navigation"
    :back-to="{ name: 'SalesChannels', params: { accountId } }"
    back-label="All sales channels"
    :identity="{ name: storeLabel(channel), caption: channel.webStore?.domain || 'Web store', icon: 'globe' }"
    :switcher-options="switcherOptions"
    switcher-label="Switch store"
    :groups="groups"
    @switch="onSwitch"
  >
    <template v-if="storefrontHref" #footer>
      <v-btn
        variant="outlined"
        color="primary"
        size="small"
        block
        class="text-none"
        prepend-icon="eye"
        :href="storefrontHref"
        target="_blank"
        rel="noopener"
      >
        View store
      </v-btn>
    </template>
  </MpSectionRail>
</template>
