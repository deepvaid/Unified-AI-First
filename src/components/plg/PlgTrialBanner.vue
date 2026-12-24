<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpBanner from '@/components/MpBanner.vue'
import { useBannerOffset } from '@/composables/useBannerOffset'
import { usePlgLinks } from '@/composables/usePlgLinks'
import { usePlgStore } from '@/stores/usePlg'
import { useAccountsStore } from '@/stores/useAccounts'
import { CLOUD_NAMES } from '@/router/access'
import { listed } from '@/plg/plan'
import PlgTalkToSalesDialog from './PlgTalkToSalesDialog.vue'

// Module-scoped so a dismissal survives this component being unmounted and
// remounted elsewhere in the shell, but resets on a fresh page load.
const dismissedThisSession = ref(false)

const plg = usePlgStore()
const accounts = useAccountsStore()
const router = useRouter()
const links = usePlgLinks()
const route = useRoute()

const salesDialogOpen = ref(false)

// Pages that fill the viewport below the app bar subtract the banner's height (see useBannerOffset).
const banner = ref<InstanceType<typeof MpBanner> | null>(null)
useBannerOffset(computed(() => (banner.value?.$el as HTMLElement | undefined) ?? null))

const visible = computed(() =>
  (plg.isExpiring && !dismissedThisSession.value) || (plg.isExpired && !route.path.endsWith('/trial-ended')),
)

const icon = computed(() => (plg.isExpired ? 'circle-alert' : 'clock-alert'))

const ends = computed(() => (plg.daysLeft === 1 ? 'in 1 day' : `in ${plg.daysLeft} days`))
const message = computed(() =>
  plg.isExpired
    ? 'Your free trial has ended. What you made is kept: choose a plan to carry on.'
    : plg.isTrial
      ? `Your free trial ends ${ends.value} — keep your momentum going.`
      // One cloud was bought early: the ones that close.
      : `Your free trial of ${listed(plg.trialClouds.map((cloud) => CLOUD_NAMES[cloud]))} ends ${ends.value}. Choose a plan to keep ${plg.trialClouds.length > 1 ? 'them' : 'it'} open.`,
)

function goToUpgrade() {
  router.push(links.plans(accounts.activeId))
}

function dismiss() {
  dismissedThisSession.value = true
}
</script>

<template>
  <MpBanner
    v-if="visible"
    ref="banner"
    :tone="plg.isExpired ? 'error' : 'warning'"
    :icon="icon"
    :message="message"
    :dismissible="plg.isExpiring"
    dismiss-label="Dismiss for this session"
    @dismiss="dismiss"
  >
    <template #actions>
      <v-btn size="small" color="primary" variant="flat" class="text-none" @click="goToUpgrade">
        {{ plg.isExpired ? 'Choose a plan' : 'Upgrade' }}
      </v-btn>
      <v-btn v-if="plg.isExpired" size="small" variant="text" class="text-none" :to="links.trialEnded(accounts.activeId)">
        See what is kept
      </v-btn>
      <v-btn v-else size="small" variant="text" class="text-none" @click="salesDialogOpen = true">
        Talk to sales
      </v-btn>
    </template>
  </MpBanner>

  <PlgTalkToSalesDialog v-model="salesDialogOpen" />
</template>
