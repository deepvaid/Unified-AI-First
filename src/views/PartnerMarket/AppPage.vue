<script setup lang="ts">
// One app in the app store, at an address with its name (/apps/slotwise-delivery): what it does and costs, the
// store data it uses, its reviews, and installing it on the visitor's store. The store pays through Maropost.
import { computed, nextTick, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import PartnerAppListing from '@/components/partners/PartnerAppListing.vue'
import PartnerAppTile from '@/components/partners/PartnerAppTile.vue'
import PartnerInstallDialog from '@/components/partners/PartnerInstallDialog.vue'
import PartnerPageHead from '@/components/partners/PartnerPageHead.vue'
import PartnerRating from '@/components/partners/PartnerRating.vue'
import PartnerReviewDialog from '@/components/partners/PartnerReviewDialog.vue'
import PartnerReviews from '@/components/partners/PartnerReviews.vue'
import { setPageTitle } from '@/composables/usePageTitle'
import { useToast } from '@/composables/useToast'
import BackToList from './BackToList.vue'
import { appAt, bareAddress, othersLike } from '@/partners/appStore'
import { appSlug, priceFrom, storesAt } from '@/partners/apps'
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
const near = computed(() => (made.value ? othersLike(network.apps, made.value, market.installs) : []))

const install = computed(() => (app.value ? market.installs[app.value.id] : undefined))
const plan = computed(() => (app.value ? planOf(app.value, install.value) : undefined))
const installing = ref(false)
async function choose(planId: string) {
  if (!app.value) return
  const moved = !!install.value
  market.install(app.value.id, planId)
  toast.success(moved ? `${app.value.name} is on the ${plan.value?.name} plan.` : `${app.value.name} is on your store. Set it up next.`)
  if (moved) return
  // What to do next is in the card, and the page can scroll again once the dialog is closed.
  await nextTick()
  const card = document.querySelector<HTMLElement>('.listing__card')
  card?.focus({ preventScroll: true })
  card?.scrollIntoView({ behavior: 'smooth' })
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

  <div v-else class="pm-page pm-page--one">
    <BackToList list="/apps" all="All apps" />

    <PartnerPageHead :look="app.look" :name="app.name" :line="app.summary">
      <template #facts>
        <PartnerRating v-if="rating" :average="rating.average" :count="rating.count" />
        <span>By <RouterLink v-if="makerPage" :to="{ name: 'PartnerAgency', params: { slug: slugOf(company.name) } }" class="mp-link">{{ company.name }}</RouterLink><template v-else>{{ company.name }}</template></span>
        <span>{{ app.category }}</span>
        <span v-if="storesAt(app)">{{ storesAt(app).toLocaleString('en-US') }} {{ storesAt(app) === 1 ? 'store uses' : 'stores use' }} it</span>
      </template>
      <template #actions>
        <template v-if="install">
          <span class="app-on"><v-icon size="18" color="success" aria-hidden="true">circle-check</v-icon>On your store{{ plan ? `, ${plan.name} plan` : '' }}</span>
          <v-btn v-if="app.plans.length > 1" variant="outlined" @click="installing = true">Change plan</v-btn>
        </template>
        <template v-else>
          <v-btn color="primary" size="large" @click="installing = true">Install</v-btn>
          <span class="pm-note">{{ priceFrom(app.plans) }}</span>
        </template>
      </template>
    </PartnerPageHead>

    <PartnerAppListing :app="app" :plan="plan?.id">
      <section>
        <h2 class="pm-title">Reviews</h2>
        <PartnerReviews :reviews="app.reviews" :subject="app.name" readonly>
          <template #action>
            <v-btn v-if="market.mayReviewApp(app.id)" variant="outlined" @click="reviewing = true">{{ own ? 'Change your review' : 'Write a review' }}</v-btn>
            <span v-else class="pm-note">Install it to write a review</span>
          </template>
        </PartnerReviews>
      </section>
      <template #side>
        <div v-if="plan" class="app-yours">
          <h2 class="mp-section-title">On {{ VISITOR.store }}</h2>
          <p>To set it up, follow the guide: <strong>{{ bareAddress(app.docsUrl) }}</strong></p>
          <p>Stuck? <a :href="`mailto:${app.supportEmail}`" class="mp-link">{{ app.supportEmail }}</a></p>
          <RouterLink :to="{ name: 'PartnerYourApps' }" class="mp-link">See your apps</RouterLink>
        </div>
        <div v-else>
          <v-btn color="primary" size="large" block @click="installing = true">Install</v-btn>
          <p class="pm-note app-bill">On your Maropost bill. Remove it whenever you like.</p>
        </div>
      </template>
    </PartnerAppListing>

    <section v-if="near.length">
      <h2 class="pm-title">You may also like</h2>
      <ul class="pm-tiles">
        <li v-for="one in near" :key="one.app.id"><PartnerAppTile :app="one.app" density="compact" :installed="one.app.id in market.installs" :to="{ name: 'PartnerAppPage', params: { slug: appSlug(one.app) } }" /></li>
      </ul>
    </section>

    <PartnerInstallDialog v-model="installing" :app="app" :current="install?.planId" :charge="market.charge" @choose="choose" />
    <PartnerReviewDialog v-model="reviewing" :subject="app.name" :own="own" @send="review" />
  </div>
</template>

<style scoped lang="scss">
@use './market';

.app-on {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  min-height: var(--mp-component-control-height);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
}

.app-bill {
  margin: var(--mp-space-10) 0 0;
  text-align: center;
  text-wrap: balance;
}

/* What to do next, once the app is on the store. */
.app-yours {
  display: grid;
  gap: var(--mp-space-10);
  padding-bottom: var(--mp-space-16);
  border-bottom: 1px solid var(--border-subtle);
  overflow-wrap: anywhere;

  p {
    margin: 0;
  }

  strong {
    font-weight: var(--mp-fontWeight-medium);
  }
}
</style>
