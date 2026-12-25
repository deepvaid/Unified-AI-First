<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import { useAccountsStore } from '@/stores/useAccounts'
import { visitsBetween } from '@/business/traffic'
import { useAnalyticsStore } from '@/stores/useAnalytics'
import { useToast } from '@/composables/useToast'
import { formatNumber } from '@/utils/formatNumber'

const route = useRoute()
const accountId = computed(() => String(route.params.accountId))
const settings = computed(() => ({ name: 'SettingsDnsSetup', params: { accountId: accountId.value } }))
const reports = computed(() => ({ name: 'WebsiteReports', params: { accountId: accountId.value } }))

// Where the script loads from. DNS Setup's tracking domains are another thing: they are for links in emails.
const domain = 'track.maropost.com'

// An account someone signed up for has its own number in it, and has recorded nothing yet.
const own = useAccountsStore().signedUp
const script = `<script src="https://${domain}/js/track.js"><\/script>
<script>mp.init('${own ? accountId.value : '12345-ABCD'}');<\/script>`

const toast = useToast()

async function copyScript() {
  try {
    await navigator.clipboard.writeText(script)
    toast.success('Tracking script copied to clipboard')
  } catch {
    toast.error('Could not copy. Select the script and copy it yourself.')
  }
}

// What tracking has recorded: the dashboards' visits, and Website Reports' most viewed pages.
const visits = visitsBetween(0, 30)
const { websiteReports } = storeToRefs(useAnalyticsStore())
const topPages = computed(() => own ? [] : [...websiteReports.value].sort((a, b) => b.views - a.views).slice(0, 5))
const mostViews = computed(() => topPages.value[0]?.views ?? 1)
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Web Tracking"
      subtitle="Embed the tracking script to capture website activity from your contacts."
    />

    <div class="wt-grid">
      <v-card variant="flat" border rounded="lg" class="mp-card-inset wt-install">
        <h2 class="mp-section-title">Install the tracking script</h2>
        <ol class="wt-steps">
          <li>
            <p class="mb-3">Copy the script.</p>
            <div class="wt-code">
              <pre><code>{{ script }}</code></pre>
              <v-btn color="primary" variant="flat" prepend-icon="copy" class="text-none" @click="copyScript">Copy script</v-btn>
            </div>
          </li>
          <li>
            <p class="mb-0">
              Paste it in the <code>&lt;head&gt;</code> of your website, on every page you want to track. If your pages share one header template, paste it there once.
            </p>
          </li>
          <li>
            <p class="mb-0">
              Open your website. The pages people view are counted in
              <RouterLink class="mp-link" :to="reports">Website Reports</RouterLink>,
              and segments can use them under Site Visits.
            </p>
          </li>
        </ol>
      </v-card>

      <v-card variant="flat" border rounded="lg" class="mp-card-inset wt-domain">
        <h2 class="mp-section-title">Primary tracking domain</h2>
        <div class="d-flex align-center flex-wrap ga-2">
          <span class="wt-domain__name">{{ domain }}</span>
          <MpStatusChip status="Verified" type="general" size="sm" />
        </div>
        <RouterLink class="mp-link text-body-2" :to="settings">Domains for email links, in DNS Setup</RouterLink>
      </v-card>
    </div>

    <MpWidgetCard
      title="Recorded in the last 30 days"
      :value="topPages.length ? formatNumber(visits) : undefined"
      value-caption="visits"
    >
      <template #actions>
        <v-btn variant="text" color="primary" size="small" :to="reports">Website Reports</v-btn>
      </template>
      <table v-if="topPages.length" class="mp-figure-table">
        <caption class="d-sr-only">The five most viewed pages</caption>
        <thead>
          <tr>
            <th scope="col">Most viewed pages</th>
            <th scope="col" class="mp-figure-table__bar-cell"><span class="d-sr-only">Pageviews, drawn</span></th>
            <th scope="col" class="mp-figure-table__num">Pageviews</th>
            <th scope="col" class="mp-figure-table__num mp-figure-table__extra">Unique visitors</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="page in topPages" :key="page.id">
            <th scope="row"><span class="mp-figure-table__name wt-path">{{ page.path }}</span></th>
            <td class="mp-figure-table__bar-cell" aria-hidden="true"><span class="mp-figure-table__bar" :style="{ width: `${(page.views / mostViews) * 100}%` }" /></td>
            <td class="mp-figure-table__num"><strong>{{ formatNumber(page.views) }}</strong></td>
            <td class="mp-figure-table__num mp-figure-table__extra">{{ formatNumber(page.visitors) }}</td>
          </tr>
        </tbody>
      </table>
      <MpEmptyState v-else icon="globe" title="No visits yet" description="Pages show here once the script is on your website." />
    </MpWidgetCard>
  </div>
</template>

<style scoped lang="scss">
.wt-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) var(--mp-layout-detailSidebarWidth);
  align-items: start;
  gap: var(--mp-space-20);
}

.wt-install,
.wt-domain {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
}

.wt-domain {
  gap: var(--mp-space-10);
}

.wt-domain__name {
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-semibold);
  overflow-wrap: anywhere;
}

.wt-steps {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-20);
  margin: 0;
  padding-inline-start: var(--mp-space-20);
  font-size: var(--mp-fontSize-14);
  line-height: var(--mp-lineHeight-normal);
}

.wt-steps li::marker {
  font-weight: var(--mp-fontWeight-semibold);
}

/* A soft fill alone sets the script apart, with no hairline on top of a background. */
.wt-code {
  display: flex;
  align-items: center;
  gap: var(--mp-space-16);
  padding: var(--mp-space-16);
  border-radius: var(--mp-radius-12);
  background: var(--surface-secondary);
  color: var(--on-surface);
}

.wt-code pre {
  flex: 1;
  min-width: 0;
  margin: 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  font-family: var(--mp-fontFamily-mono);
  font-size: var(--mp-fontSize-13);
  line-height: var(--mp-lineHeight-loose);
}

.wt-code code {
  font-family: inherit;
}

.wt-path {
  overflow-wrap: anywhere;
}

@media (max-width: ($mp-layout-breakpointSplit - 0.02px)) {
  .wt-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: ($mp-layout-breakpointCompact - 0.02px)) {
  .wt-code {
    flex-direction: column;
    align-items: stretch;
  }

  .wt-code pre {
    flex: none;
  }
}
</style>
