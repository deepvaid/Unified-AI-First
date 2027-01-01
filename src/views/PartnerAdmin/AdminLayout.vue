<script setup lang="ts">
// Maropost's side of the partner portal (/partner-admin): what partners send, waiting for an answer. In the frame
// the partner's side uses, with a menu of its own that counts what waits.
import { computed } from 'vue'
import MpBanner from '@/components/MpBanner.vue'
import PortalFrame from '@/views/PartnerPortal/PortalFrame.vue'
import { COLLEAGUES } from '@/partners/approvals'
import { adminMenu } from '@/partners/menu'
import { adminIndex } from '@/partners/search'
import { pageKey } from '@/router/pageKey'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'

const admin = usePartnerAdmin()
const network = usePartnerNetwork()
const menu = computed(() => adminMenu(admin.waiting))
const index = computed(() => adminIndex(network))
</script>

<template>
  <PortalFrame :menu="menu" :index="index" place="Maropost partner team">
    <template #start>
      <v-icon size="20" class="text-medium-emphasis" aria-hidden="true">shield-check</v-icon>
      <span class="admin-name">Partner admin</span>
    </template>
    <template v-if="admin.acting === 'odile'" #strip>
      <MpBanner icon="user-cog">
        You are <strong>{{ COLLEAGUES.odile }}</strong> now, a made-up colleague.
        <template #actions><v-btn variant="outlined" size="small" class="text-none" @click="admin.actAs('you')">Back to yourself</v-btn></template>
      </MpBanner>
    </template>
    <router-view :key="pageKey" />
  </PortalFrame>
</template>

<style scoped>
.admin-name {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  white-space: nowrap;
}
</style>
