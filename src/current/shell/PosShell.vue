<script setup lang="ts">
// A POS channel's editor, drawn as a web store's pages are (shell/StoreShell.vue): live's General,
// Associates and Payments as a rail beside the page, with the channel's name and number, live's
// channel switcher (it lists just this channel) and "Switch to main" back to Sales Channels.
import { computed, provide } from 'vue'
import { useRoute } from 'vue-router'
import MpSectionRail from '@/components/MpSectionRail.vue'
import { CURRENT_ACCOUNT_ID, cur } from '../paths'
import { RAIL_ROOT } from '../kit/railShell'
import RailFrame from './RailFrame.vue'

const POS_ROUTE = 'cur:commerce/:accountId/pos/:posId'

const route = useRoute()
const accountId = computed(() => String(route.params.accountId ?? CURRENT_ACCOUNT_ID))
const number = computed(() => String(route.params.posId ?? ''))
const channels = computed(() => cur(`/commerce/${accountId.value}/sales-channel`))
provide(RAIL_ROOT, { title: computed(() => 'Sales Channels'), path: channels })

const groups = computed(() => {
  const base = cur(`/commerce/${accountId.value}/pos/${number.value}`)
  return [
    {
      items: [
        { slug: 'general', label: 'General', icon: 'house', to: `${base}/general`, match: [`${POS_ROUTE}/general`] },
        { slug: 'associates', label: 'Associates', icon: 'users', to: `${base}/associates`, match: [`${POS_ROUTE}/associates`] },
        {
          slug: 'payments',
          label: 'Payments',
          icon: 'credit-card',
          to: `${base}/settings/payments`,
          match: [`${POS_ROUTE}/settings/payments`, `${POS_ROUTE}/settings/payments/manual-payment-method/new`],
        },
      ],
    },
  ]
})
</script>

<template>
  <RailFrame>
    <template #rail>
      <MpSectionRail
        ariaLabel="POS channel"
        :back-to="channels"
        back-label="Switch to main"
        :identity="{ name: 'POS', caption: `#${number}`, icon: 'store' }"
        :switcher-options="[{ id: number, label: 'POS', caption: `#${number}`, icon: 'store' }]"
        switcher-label="Switch sales channel"
        :groups="groups"
      />
    </template>
    <slot />
  </RailFrame>
</template>
