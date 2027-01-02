<script setup lang="ts">
// One agency in the directory, at an address with its name (/agencies/larkfield-digital): the version Maropost
// approved, how to reach it, its reviews, and its apps when it makes any.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import PartnerAgencyPage from '@/components/partners/PartnerAgencyPage.vue'
import PartnerAppTile from '@/components/partners/PartnerAppTile.vue'
import PartnerReviewDialog from '@/components/partners/PartnerReviewDialog.vue'
import { setPageTitle } from '@/composables/usePageTitle'
import { useToast } from '@/composables/useToast'
import BackToList from './BackToList.vue'
import { inAppStore } from '@/partners/appStore'
import { appSlug } from '@/partners/apps'
import { agencyAt } from '@/partners/directory'
import { mailToAgency, visitorReview } from '@/partners/visitor'
import { usePartnerMarket } from '@/stores/usePartnerMarket'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const network = usePartnerNetwork()
const market = usePartnerMarket()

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

  <div v-else class="pm-page pm-page--one">
    <BackToList list="/agencies" all="All agencies" />

    <PartnerAgencyPage :company="agency.company" :fields="agency.fields" :reviews="agency.profile.reviews" :heading-level="1">
      <template #actions>
        <v-btn color="primary" variant="flat" size="large" prepend-icon="mail" :href="mailToAgency(agency.company.name, agency.fields.email)">Email the agency</v-btn>
      </template>
      <template #review>
        <v-btn v-if="market.mayReviewAgency(agency.company.id)" variant="outlined" @click="reviewing = true">{{ own ? 'Change your review' : 'Write a review' }}</v-btn>
        <span v-else class="pm-note">Only its customers can write a review</span>
      </template>
    </PartnerAgencyPage>

    <section v-if="apps.length">
      <h2 class="pm-title">Apps by {{ agency.company.name }}</h2>
      <ul class="pm-tiles">
        <li v-for="{ app } in apps" :key="app.id"><PartnerAppTile :app="app" density="compact" :installed="app.id in market.installs" :to="{ name: 'PartnerAppPage', params: { slug: appSlug(app) } }" /></li>
      </ul>
    </section>

    <PartnerReviewDialog v-model="reviewing" :subject="agency.company.name" :own="own" @send="review" />
  </div>
</template>

<style scoped lang="scss">
@use './market';
</style>
