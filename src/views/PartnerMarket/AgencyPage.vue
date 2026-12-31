<script setup lang="ts">
// One agency in the directory, at an address with its name (/agencies/larkfield-digital): the version Maropost
// approved, how to reach it, its reviews, and its apps when it makes any.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import PartnerAgencyPage from '@/components/partners/PartnerAgencyPage.vue'
import PartnerAppCard from '@/components/partners/PartnerAppCard.vue'
import PartnerReviewDialog from '@/components/partners/PartnerReviewDialog.vue'
import { setPageTitle } from '@/composables/usePageTitle'
import { useToast } from '@/composables/useToast'
import { inAppStore } from '@/partners/appStore'
import { appSlug } from '@/partners/apps'
import { agencyAt } from '@/partners/directory'
import { mailToAgency, searchBehind, visitorReview } from '@/partners/visitor'
import { usePartnerMarket } from '@/stores/usePartnerMarket'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const network = usePartnerNetwork()
const market = usePartnerMarket()
const back = searchBehind(history.state?.back, '/agencies')

const agency = computed(() => agencyAt(network.agencies, String(route.params.slug)))
setPageTitle(agency.value?.company.name ?? 'Agency not found')
const apps = computed(() => inAppStore(network.apps).filter((made) => made.company.id === agency.value?.company.id))

const reviewing = ref(false)
const own = computed(() => visitorReview(agency.value?.profile.reviews ?? []))
function review(stars: number, text: string) {
  if (!agency.value) return
  const changed = !!own.value
  market.reviewAgency(agency.value.company.id, stars, text)
  toast.success(changed ? 'Your review is changed.' : 'Your review is posted.')
}
</script>

<template>
  <v-card v-if="!agency" flat border rounded="lg">
    <MpEmptyState icon="store" title="This agency is not in the directory" description="Its page may have been taken down, or not be approved yet." action-label="See all agencies" @action="router.push({ name: 'PartnerDirectory' })" />
  </v-card>

  <div v-else class="pm-page">
    <RouterLink :to="back ?? { name: 'PartnerDirectory' }" class="pm-back mp-link"><v-icon size="18" aria-hidden="true">chevron-left</v-icon>{{ back ? 'Back to your search' : 'All agencies' }}</RouterLink>

    <PartnerAgencyPage :company="agency.company" :fields="agency.fields" :reviews="agency.profile.reviews" :heading-level="1">
      <template #actions>
        <v-btn color="primary" variant="flat" size="large" prepend-icon="mail" class="text-none" :href="mailToAgency(agency.company.name, agency.fields.email)">Email the agency</v-btn>
      </template>
      <template #review>
        <v-btn v-if="market.mayReviewAgency(agency.company.id)" variant="outlined" class="text-none" @click="reviewing = true">{{ own ? 'Change your review' : 'Write a review' }}</v-btn>
        <span v-else class="text-caption text-medium-emphasis">Only its customers can write a review</span>
      </template>
    </PartnerAgencyPage>

    <section v-if="apps.length">
      <h2 class="mp-section-title mb-4">Apps by {{ agency.company.name }}</h2>
      <div class="pm-grid">
        <PartnerAppCard v-for="{ app, company } in apps" :key="app.id" :name="app.name" :maker="company.name" :look="app.look" :summary="app.summary" :pictures="app.pictures" :plans="app.plans" :reviews="app.reviews" :installed="app.id in market.installs" :to="{ name: 'PartnerAppPage', params: { slug: appSlug(app) } }" />
      </div>
    </section>

    <PartnerReviewDialog v-model="reviewing" :subject="agency.company.name" :own="own" @send="review" />
  </div>
</template>

<style scoped lang="scss">
@use './market';
</style>
