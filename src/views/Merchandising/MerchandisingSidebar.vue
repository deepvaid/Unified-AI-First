<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpSectionRail, { type MpSectionRailSwitchOption } from '@/components/MpSectionRail.vue'
import type { SalesChannel } from '@/stores/useSalesChannels'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { channelDomain, merchandisingChannels, providerLabel } from '@/utils/merchandisingChannels'
import { includes, PAGE_FEATURES } from '@/plg/merchandising'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import { merchandisingMenu } from './merchandisingMenu'

const props = defineProps<{ accountId: string; channel: SalesChannel }>()
const route = useRoute()
const router = useRouter()
const salesChannels = useSalesChannelsStore()

const merchandising = useMerchandisingStore()
const groups = computed(() => {
  const plan = merchandising.planFor(props.channel.id)
  return merchandisingMenu(props.accountId, props.channel.id, props.channel.webStore?.demo === true).map((group) => ({
    ...group,
    items: group.items.map((item) => {
      const feature = PAGE_FEATURES[item.match?.[0] ?? '']
      return { ...item, locked: !!feature && !includes(plan, feature) }
    }),
  }))
})
const switcherOptions = computed<MpSectionRailSwitchOption[]>(() =>
  merchandisingChannels(salesChannels.channels, props.accountId).map((channel) => ({
    id: channel.id,
    label: channel.name,
    caption: `${providerLabel(channel)} · ${channelDomain(channel)}`,
    icon: channel.provider === 'shopify' ? 'shopping-bag' : 'globe',
  })),
)

// Switch channels but stay on the same section; an editor (rule, pin, engine, collection,
// campaign) falls back to the Overview, since its record belongs to the old channel.
const ENTITY_PARAMS = ['ruleId', 'pinId', 'engineId', 'collectionId', 'campaignId']
function switchChannel(channelId: string) {
  if (channelId === props.channel.id) return
  const name = typeof route.name === 'string' ? route.name : ''
  const isEntityRoute = ENTITY_PARAMS.some((param) => param in route.params)
  router.push({
    name: !name || isEntityRoute ? 'MerchandisingChannelOverview' : name,
    params: isEntityRoute ? { accountId: props.accountId, channelId } : { ...route.params, accountId: props.accountId, channelId },
  })
}

// A Maropost web store's storefront is in this app, where its search rules and engines run;
// a Shopify store's is on its own domain.
const storefront = computed(() =>
  props.channel.provider === 'maropost_store_builder'
    ? { href: router.resolve({ name: 'StorefrontHome', params: { accountId: props.accountId, channelId: props.channel.id } }).href }
    : { href: `https://${channelDomain(props.channel)}`, rel: 'noopener' },
)
</script>

<template>
  <MpSectionRail
    ariaLabel="Merchandising sections"
    :groups="groups"
    :identity="{ name: channel.name, caption: `${providerLabel(channel)} · ${channelDomain(channel)}`, icon: channel.provider === 'shopify' ? 'shopping-bag' : 'globe' }"
    :switcher-options="switcherOptions"
    switcher-label="Switch sales channel"
    :back-to="{ name: 'MerchandisingHome', params: { accountId } }"
    back-label="All sales channels"
    @switch="switchChannel"
  >
    <template #footer>
      <v-btn
        variant="outlined"
        color="primary"
        size="small"
        block
        class="text-none"
        prepend-icon="external-link"
        v-bind="storefront"
        target="_blank"
      >
        View storefront
      </v-btn>
    </template>
  </MpSectionRail>
</template>
