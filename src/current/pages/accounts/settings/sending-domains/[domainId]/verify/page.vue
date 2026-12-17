<script setup lang="ts">
// Domain Verification — live /accounts/:accountId/settings/sending-domains/:domainId/verify
// (docs/current-app/specs/settings-sending-domains.md). One card per record, SPF open. Verify does
// nothing; Done returns to the list.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpProgressCard from '@/components/MpProgressCard.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../../../kit/CurPage.vue'
import { cur } from '../../../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)
const domain = 'mail.example.com'

const records = [
  { key: 'SPF', status: 'Verified', type: 'TXT', host: domain, value: 'v=spf1 include:spf.example.com -all', verify: 'Verify TXT', blurb: 'To use this domain for SPF, connect your domain by setting the required DNS record(s) and verifying the connection.' },
  { key: 'DKIM(TXT)', status: 'Verified' },
  { key: 'DKIM(CNAME)', status: 'Pending' },
  { key: 'DMARC', status: 'Verified' },
  { key: 'Google Postmaster Tools', status: 'Unverified', note: '(Recommended)' },
  { key: 'Custom Return Path', status: 'Verified', toggle: true },
]
const open = ref<string[]>(['SPF'])
const returnPath = ref(true)
</script>

<template>
  <CurPage :title="domain" eyebrow="Settings · Sending Domains · Domain Verification" :back-to="cur(`/accounts/${accountId}/settings/sending-domains`)">
    <MpProgressCard :done="7" :total="16" title="Onboarding: Set up your sending domain" caption="You're completing this task as part of Connect with Your Customers onboarding process" actionLabel="View all tasks" :to="cur(`/accounts/${accountId}/onboarding`)" />
    <div class="d-flex flex-column ga-4">
      <MpSectionHeader title="Domain Verification" description="Please verify each record in order to complete setup for your domain." />
      <v-expansion-panels v-model="open" multiple variant="accordion" class="d-flex flex-column ga-3">
        <v-expansion-panel v-for="r in records" :key="r.key" :value="r.key" :readonly="!r.blurb" rounded="lg" class="border">
          <v-expansion-panel-title>
            <div class="d-flex align-center ga-2 flex-grow-1">
              <span>{{ r.key }}</span>
              <span v-if="r.note" class="text-medium-emphasis">{{ r.note }}</span>
              <v-switch v-if="r.toggle" v-model="returnPath" aria-label="Custom Return Path" hide-details class="flex-grow-0" @click.stop />
            </div>
            <MpStatusChip :status="r.status" type="general" size="sm" variant="outlined" />
          </v-expansion-panel-title>
          <v-expansion-panel-text v-if="r.blurb">
            <div class="d-flex flex-column ga-4">
              <p>{{ r.blurb }}</p>
              <dl class="mp-label-value mp-label-value--inline cur-records">
                <div><dt>Type</dt><dd class="d-flex align-center ga-1">{{ r.type }}<v-btn icon="copy" variant="text" size="small" aria-label="Copy" /></dd></div>
                <div><dt>Hostname</dt><dd class="d-flex align-center ga-1">{{ r.host }}<v-btn icon="copy" variant="text" size="small" aria-label="Copy" /></dd></div>
                <div><dt>Value</dt><dd class="d-flex align-center ga-1">{{ r.value }}<v-btn icon="copy" variant="text" size="small" aria-label="Copy" /></dd></div>
              </dl>
              <div><v-btn variant="outlined">{{ r.verify }}</v-btn></div>
            </div>
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>
      <div><v-btn color="primary" variant="flat" :to="cur(`/accounts/${accountId}/settings/sending-domains`)">Done</v-btn></div>
    </div>
  </CurPage>
</template>

<style scoped>
/* A record's label sits on its value's line, which the copy button makes taller. */
.cur-records {
  align-items: center;
}
</style>
