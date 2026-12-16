<script setup lang="ts">
// The POS channel editor's frame — live /commerce/:accountId/pos/:id/*: an in-content rail (the channel
// switcher, then General / Associates / Payments) beside the tab's page.
import { useRoute } from 'vue-router'
import MpSectionRail from '@/components/MpSectionRail.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const base = cur(`/commerce/${String(route.params.accountId)}/pos/${String(route.params.posId)}`)

const groups = [
  {
    items: [
      { slug: 'general', label: 'General', icon: 'house', to: `${base}/general` },
      { slug: 'associates', label: 'Associates', icon: 'users', to: `${base}/associates` },
      { slug: 'payments', label: 'Payments', icon: 'credit-card', to: `${base}/settings/payments` },
    ],
  },
]
// The switcher lists just this channel, as live.
const channels = [{ id: String(route.params.posId), label: '#2 POS' }]
</script>

<template>
  <div class="cur-pos-editor">
    <MpSectionRail
      ariaLabel="POS channel"
      :groups="groups"
      :identity="{ name: '#2 POS', icon: 'store' }"
      :switcherOptions="channels"
      switcherLabel="Switch sales channel"
    />
    <div class="cur-pos-editor__page"><slot /></div>
  </div>
</template>

<style scoped>
.cur-pos-editor {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-24);
}
.cur-pos-editor__page {
  flex: 1 1 auto;
  min-width: 0;
}
</style>
