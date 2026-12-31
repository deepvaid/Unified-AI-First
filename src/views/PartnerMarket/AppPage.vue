<script setup lang="ts">
// One app in the app store, at an address with its name (/apps/slotwise-delivery): what it does and costs, the
// store data it uses, its reviews, and installing it on the visitor's store. The store pays through Maropost.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import PartnerAppCard from '@/components/partners/PartnerAppCard.vue'
import PartnerAppListing from '@/components/partners/PartnerAppListing.vue'
import PartnerInstallDialog from '@/components/partners/PartnerInstallDialog.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import PartnerRating from '@/components/partners/PartnerRating.vue'
import PartnerReviewDialog from '@/components/partners/PartnerReviewDialog.vue'
import PartnerReviews from '@/components/partners/PartnerReviews.vue'
import { setPageTitle } from '@/composables/usePageTitle'
import { useToast } from '@/composables/useToast'
import { appAt, othersLike } from '@/partners/appStore'
import { appSlug, priceFrom, priceText, storesAt } from '@/partners/apps'
import { listedAgencies } from '@/partners/directory'
import { ratingOf, slugOf } from '@/partners/model'
import { VISITOR, planOf, visitorReview } from '@/partners/visitor'
import { usePartnerMarket } from '@/stores/usePartnerMarket'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const network = usePartnerNetwork()
const market = usePartnerMarket()

const made = computed(() => appAt(network.apps, String(route.params.slug)))
const app = computed(() => made.value?.app)
const company = computed(() => made.value?.company)
setPageTitle(app.value?.name ?? 'App not found')

const rating = computed(() => ratingOf(app.value?.reviews ?? []))
/** The maker's own page, when it is also an agency in the directory. */
const makerPage = computed(() => listedAgencies(network.agencies).some((one) => one.company.id === company.value?.id))
const near = computed(() => (made.value ? othersLike(network.apps, made.value) : []))

const install = computed(() => (app.value ? market.installs[app.value.id] : undefined))
const plan = computed(() => (app.value ? planOf(app.value, install.value) : undefined))
const installing = ref(false)
function choose(planId: string) {
  if (!app.value) return
  const moved = !!install.value
  market.install(app.value.id, planId)
  toast.success(moved ? `${app.value.name} is on the ${plan.value?.name} plan.` : `${app.value.name} is on your store.`, { action: { label: 'See your apps', onClick: () => void router.push({ name: 'PartnerYourApps' }) } })
}

const reviewing = ref(false)
const own = computed(() => visitorReview(app.value?.reviews ?? []))
function review(stars: number, text: string) {
  if (!app.value) return
  const changed = !!own.value
  market.reviewApp(app.value.id, stars, text)
  toast.success(changed ? 'Your review is changed.' : 'Your review is posted.')
}
</script>

<template>
  <v-card v-if="!app || !company" flat border rounded="lg">
    <MpEmptyState icon="blocks" title="This app is not in the app store" description="It may have been taken down, or not be live yet." action-label="See all apps" @action="router.push({ name: 'PartnerAppStore' })" />
  </v-card>

  <div v-else class="pm-page">
    <RouterLink :to="{ name: 'PartnerAppStore' }" class="pm-back mp-link"><v-icon size="18" aria-hidden="true">chevron-left</v-icon>All apps</RouterLink>

    <header class="app-head">
      <PartnerMark :look="app.look" size="lg" />
      <div class="app-head__body">
        <h1 class="mp-display-sm">{{ app.name }}</h1>
        <p class="app-head__line">{{ app.summary }}</p>
        <div class="app-head__facts">
          <span>By <RouterLink v-if="makerPage" :to="{ name: 'PartnerAgency', params: { slug: slugOf(company.name) } }" class="mp-link">{{ company.name }}</RouterLink><template v-else>{{ company.name }}</template></span>
          <PartnerRating v-if="rating" :average="rating.average" :count="rating.count" />
          <span>{{ app.category }}</span>
          <span>{{ storesAt(app).toLocaleString('en-US') }} {{ storesAt(app) === 1 ? 'store uses' : 'stores use' }} it</span>
        </div>
      </div>
      <div class="app-head__actions">
        <template v-if="install">
          <span class="app-head__on"><v-icon size="18" color="success" aria-hidden="true">circle-check</v-icon>On your store{{ plan ? `, ${plan.name}` : '' }}</span>
          <v-btn v-if="app.plans.length > 1" variant="outlined" class="text-none" @click="installing = true">Change plan</v-btn>
        </template>
        <template v-else>
          <v-btn color="primary" variant="flat" size="large" class="text-none" @click="installing = true">Install</v-btn>
          <span class="app-head__price">{{ priceFrom(app.plans) }}</span>
        </template>
      </div>
    </header>

    <PartnerAppListing :app="app">
      <section>
        <h2 class="mp-section-title mb-4">Reviews</h2>
        <PartnerReviews :reviews="app.reviews" :subject="app.name" readonly>
          <template #action>
            <v-btn v-if="market.mayReviewApp(app.id)" variant="outlined" class="text-none" @click="reviewing = true">{{ own ? 'Change your review' : 'Write a review' }}</v-btn>
            <span v-else class="app-head__price">Install it to write a review</span>
          </template>
        </PartnerReviews>
      </section>
      <template #side>
        <v-card flat border rounded="lg" class="mp-card-inset app-buy" :class="{ 'is-installed': install }">
          <template v-if="plan && install">
            <h2 class="mp-section-title mb-1">On {{ VISITOR.store }}</h2>
            <p class="text-body-2 mb-0">{{ plan.name }}, {{ priceText(plan.price).toLowerCase() }}{{ plan.price ? ', on your Maropost bill' : '' }}. <RouterLink :to="{ name: 'PartnerYourApps' }" class="mp-link">See your apps</RouterLink></p>
            <v-btn v-if="app.plans.length > 1" variant="outlined" block class="text-none mt-4 app-buy__button" @click="installing = true">Change plan</v-btn>
          </template>
          <template v-else>
            <h2 class="mp-section-title">{{ priceFrom(app.plans) }}</h2>
            <p class="app-head__price mb-4">On your Maropost bill. Remove it whenever you like.</p>
            <v-btn color="primary" variant="flat" size="large" block class="text-none app-buy__button" @click="installing = true">Install</v-btn>
          </template>
        </v-card>
      </template>
    </PartnerAppListing>

    <section v-if="near.length">
      <h2 class="mp-section-title mb-4">You may also like</h2>
      <div class="pm-grid">
        <PartnerAppCard v-for="one in near" :key="one.app.id" :name="one.app.name" :maker="one.company.name" :look="one.app.look" :summary="one.app.summary" :pictures="one.app.pictures" :plans="one.app.plans" :reviews="one.app.reviews" :installed="one.app.id in market.installs" :to="{ name: 'PartnerAppPage', params: { slug: appSlug(one.app) } }" />
      </div>
    </section>

    <PartnerInstallDialog v-model="installing" :app="app" :current="install?.planId" :charge="market.charge" @choose="choose" />
    <PartnerReviewDialog v-model="reviewing" :subject="app.name" :own="own" @send="review" />
  </div>
</template>

<style scoped lang="scss">
@use './market';

.app-head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-16) var(--mp-space-20);
}

.app-head__body {
  flex: 1 1 320px;
  min-width: 0;
}

.app-head__line {
  margin: var(--mp-space-4) 0 0;
  font-size: var(--mp-fontSize-16);
}

.app-head__facts {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-4) var(--mp-space-20);
  margin-top: var(--mp-space-10);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-14);
}

.app-head__actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--mp-space-8);
}

.app-head__on {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  min-height: var(--mp-component-control-height);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
}

.app-head__price {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

/* Beside the listing, the way to get the app stays in view while the reviews are read. */
.app-buy {
  position: sticky;
  top: var(--mp-space-80);
}

@media (max-width: 900px) {
  .app-buy {
    position: static;
  }

  .app-buy:not(.is-installed),
  .app-buy__button {
    display: none;
  }
}

@media (max-width: 600px) {
  .app-head__actions {
    flex-direction: row;
    align-items: center;
  }
}
</style>
