<script setup lang="ts">
// New Lead Ad — live /accounts/:accountId/social_leads/new (docs/current-app/specs/lead-ads.md).
// Four sections, each a heading, its line and one full-width field; Cancel and Save at the foot.
// The account has no Facebook page connected, so the page and lead ad selects have no options.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)
const listPath = cur(`/accounts/${accountId}/social_leads`)
const crumbs = [{ title: 'My Lead Ads', to: listPath }, { title: 'New Lead Ad' }]

const NONE: string[] = []
const CONTACT_LISTS: string[] = ['Newsletter subscribers', 'Test drive requests', 'VIP riders', 'Spring promo']

const name = ref('')
const page = ref<string | null>(null)
const leadAd = ref<string | null>(null)
const lists = ref<string[]>([])
const canSave = computed(() => !!name.value.trim() && !!page.value && !!leadAd.value && lists.value.length > 0)
</script>

<template>
  <CurPage title="New Lead Ad" subtitle="Enter details of your new lead ad" :breadcrumb="crumbs">
    <div class="cur-new-lead d-flex flex-column ga-6">
      <section>
        <MpSectionHeader title="Lead Ad Name" description="How we'll reference the lead ad in MMC" />
        <v-text-field v-model="name" label="Lead Ad Name*" />
      </section>

      <section>
        <MpSectionHeader title="Facebook Page" description="Select the Facebook Page that will display the Lead Ad">
          <template #actions>
            <v-tooltip location="top" max-width="360">
              <template #activator="{ props: tip }">
                <v-btn v-bind="tip" icon="info" variant="text" size="small" aria-label="About Facebook Page" />
              </template>
              This is the list of your Facebook Pages which are in 'Active' status with the app.
            </v-tooltip>
          </template>
        </MpSectionHeader>
        <v-select v-model="page" :items="NONE" label="Facebook Page*" no-data-text="No data available" />
      </section>

      <section>
        <MpSectionHeader title="Facebook Lead Ad" description="Select the Lead Ad" />
        <v-select v-model="leadAd" :items="NONE" label="Facebook Lead Ad*" :disabled="!page" />
      </section>

      <section>
        <MpSectionHeader title="Contact Lists" description="Select the Contact list(s) that will receive the Lead Ad" />
        <v-select v-model="lists" :items="CONTACT_LISTS" :label="`Contact List * (${lists.length})`" multiple chips />
      </section>

      <div class="d-flex ga-2">
        <v-btn variant="outlined" :to="listPath">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!canSave" :to="listPath">Save</v-btn>
      </div>
    </div>
  </CurPage>
</template>

<style scoped>
/* Live's form sits in a column inset from both sides of the content. */
.cur-new-lead {
  padding-inline: var(--mp-space-80);
}
</style>
