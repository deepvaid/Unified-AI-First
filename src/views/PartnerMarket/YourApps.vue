<script setup lang="ts">
// The apps on the visitor's store and what they cost. The store pays Maropost for them, on the same bill as its
// plan, and Maropost pays the makers.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerInstallDialog from '@/components/partners/PartnerInstallDialog.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import { setPageTitle } from '@/composables/usePageTitle'
import { useToast } from '@/composables/useToast'
import type { PartnerApp } from '@/partners/apps'
import { appSlug, priceText } from '@/partners/apps'
import { VISITOR, planOf } from '@/partners/visitor'
import { usePartnerMarket } from '@/stores/usePartnerMarket'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { calendarDay } from '@/utils/displayDate'
import { formatCurrency } from '@/utils/formatCurrency'

const router = useRouter()
const toast = useToast()
const market = usePartnerMarket()
const network = usePartnerNetwork()
setPageTitle('Your apps')

const rows = computed(() => market.installed.map(({ app, company }) => {
  const install = market.installs[app.id]!
  return {
    app, company, install, plan: planOf(app, install),
    /** In the app store, so it has a page to open. */
    inStore: !app.frozen && !company.suspended,
    /** Maropost stopped everything its maker has in stores. An app stopped by itself says what has to happen to it. */
    stoppedOn: app.held && !app.frozen?.stops ? network.recordOf(company.id).suspended?.on : undefined,
  }
}).sort((a, b) => a.app.name.localeCompare(b.app.name)))

const changing = ref<PartnerApp | null>(null)
const changeOpen = computed({ get: () => !!changing.value, set: (open) => { if (!open) changing.value = null } })
function change(planId: string) {
  const app = changing.value
  if (!app) return
  market.install(app.id, planId)
  toast.success(`${app.name} is on the ${app.plans.find((plan) => plan.id === planId)?.name} plan.`)
}

const removing = ref<PartnerApp | null>(null)
/** It has left the app store since. */
const gone = computed(() => rows.value.some(({ app, inStore }) => app.id === removing.value?.id && !inStore))
const removeOpen = computed({ get: () => !!removing.value, set: (open) => { if (!open) removing.value = null } })
function remove() {
  if (!removing.value) return
  market.remove(removing.value.id)
  toast.success(`${removing.value.name} is off your store.`)
}
</script>

<template>
  <div class="pm-page your-apps">
    <header class="pm-head">
      <h1 class="mp-display-sm">Your apps</h1>
      <p class="pm-head__line">What is on {{ VISITOR.store }}, and what it costs.</p>
    </header>

    <v-card v-if="!rows.length" flat border rounded="lg">
      <MpEmptyState icon="blocks" title="No apps yet" description="Apps you install show here, with their plan and price." action-label="See all apps" @action="router.push({ name: 'PartnerAppStore' })" />
    </v-card>

    <v-card v-else flat border rounded="lg">
      <ul class="your-apps__list">
        <li v-for="{ app, company, install, plan, inStore, stoppedOn } in rows" :key="app.id" class="your-apps__one">
          <PartnerMark :look="app.look" />
          <div class="your-apps__body">
            <RouterLink v-if="inStore" :to="{ name: 'PartnerAppPage', params: { slug: appSlug(app) } }" class="mp-link">{{ app.name }}</RouterLink>
            <span v-else class="font-weight-medium">{{ app.name }}<MpStatusChip v-if="app.held" status="Stopped" type="partner" size="sm" class="ms-2" /></span>
            <div class="your-apps__muted">By {{ company.name }}. Installed {{ calendarDay(install.since) }}</div>
            <p v-if="app.frozen?.stops" class="your-apps__says">Maropost stopped it on {{ calendarDay(app.frozen.on) }}. It works again once {{ company.name }} has fixed it. Questions? <a :href="`mailto:${app.supportEmail}`" class="mp-link">{{ app.supportEmail }}</a></p>
            <p v-else-if="stoppedOn" class="your-apps__says">Maropost stopped it on {{ calendarDay(stoppedOn) }}, and it may come back. Questions? <a :href="`mailto:${app.supportEmail}`" class="mp-link">{{ app.supportEmail }}</a></p>
            <p v-else-if="!inStore" class="your-apps__says">It still works. It is out of the app store for now, so other stores cannot add it.</p>
          </div>
          <div class="your-apps__plan">
            <div class="font-weight-medium">{{ app.held ? 'Not charged' : priceText(plan?.price ?? 0) }}</div>
            <div v-if="plan && (app.held || plan.name !== priceText(plan.price))" class="your-apps__muted">{{ plan.name }}</div>
          </div>
          <MpRowActionsMenu ariaLabel="App actions" :itemLabel="app.name">
            <MpMenuItem v-if="app.plans.length > 1 && !app.held" title="Change plan" icon="arrow-left-right" @click="changing = app" />
            <MpMenuItem v-if="inStore" title="Open its page" icon="arrow-right" :to="{ name: 'PartnerAppPage', params: { slug: appSlug(app) } }" />
            <v-divider v-if="inStore || (app.plans.length > 1 && !app.held)" class="my-1" />
            <MpMenuItem title="Remove" icon="trash-2" danger @click="removing = app" />
          </MpRowActionsMenu>
        </li>
      </ul>
      <div class="your-apps__total">
        <div>
          <div class="font-weight-medium">Your apps, each month</div>
          <div class="your-apps__muted">On your Maropost bill, together with your plan</div>
        </div>
        <span class="mp-kpi-value">{{ formatCurrency(market.charge) }}</span>
      </div>
    </v-card>

    <PartnerInstallDialog v-if="changing" v-model="changeOpen" :app="changing" :current="market.installs[changing.id]?.planId" :charge="market.charge" @choose="change" />
    <MpConfirmDialog
      v-model="removeOpen"
      :title="`Remove ${removing?.name}?`"
      :message="removing?.held ? 'It is stopped now. Once removed, it does not come back by itself.' : `It stops working on ${VISITOR.store} at once, and is no longer on your bill.${gone ? ' It is out of the app store for now, so you cannot add it again until it is back.' : ''}`"
      confirm-label="Remove app"
      danger
      @confirm="remove"
    />
  </div>
</template>

<style scoped lang="scss">
@use './market';

.your-apps {
  max-width: var(--mp-layout-formMaxWidth);
  font-size: var(--mp-fontSize-14);
}

.your-apps__list {
  margin: 0;
  padding: 0 var(--mp-component-card-padding);
  list-style: none;
}

.your-apps__one {
  display: flex;
  align-items: center;
  gap: var(--mp-space-14);
  padding-block: var(--mp-space-16);
}

.your-apps__one + .your-apps__one {
  border-top: 1px solid var(--border-subtle);
}

.your-apps__body {
  flex: 1 1 auto;
  min-width: 0;
}

.your-apps__plan {
  flex: none;
  text-align: end;
}

/* On a phone the price goes under the app's name, which then keeps its words whole. */
@media (max-width: 400px) {
  .your-apps__one {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    row-gap: var(--mp-space-4);
  }

  .your-apps__plan {
    display: flex;
    grid-area: 2 / 2 / auto / -1;
    align-items: baseline;
    gap: var(--mp-space-8);
  }
}

.your-apps__muted {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.your-apps__says {
  margin: var(--mp-space-4) 0 0;
}

.your-apps__total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-16);
  padding: var(--mp-component-card-padding);
  border-top: 1px solid var(--border-default);
}
</style>
