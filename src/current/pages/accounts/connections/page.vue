<script setup lang="ts">
// Connections — live /accounts/:accountId/connections (docs/current-app/specs/connections.md).
// A legacy API reference with three tabs and no page title: REST API, GraphQL API, Infusionsoft.
// Every key is a visible placeholder. "Add Settings" does nothing, as it creates a connection.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import { API_SECTIONS, CONTACT_IMPORT_STEPS, INFUSIONSOFT_FEATURES, SAMPLE_PAYLOAD } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const base = 'https://api-sandbox.maropost.com'

const tab = ref('rest')
const tabs = [
  { label: 'REST API', key: 'rest' },
  { label: 'GraphQL API', key: 'graphql' },
  { label: 'Infusionsoft', key: 'infusionsoft' },
]
const activeSection = ref(API_SECTIONS[0])
</script>

<template>
  <div class="d-flex flex-column ga-4">
    <!-- Live has no visible title: the heading is for assistive technology only. -->
    <h1 class="d-sr-only">Connections</h1>
    <MpFilterTabs v-model="tab" :tabs="tabs" ariaLabel="Connections" class="mb-0" />

    <template v-if="tab === 'rest'">
      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader :title="`Account ID: ${accountId}`" />
        <p>JSON API URL: {{ base }}/accounts/{{ accountId }}/lists.json</p>
        <p>XML API URL: {{ base }}/accounts/{{ accountId }}/lists.xml</p>
      </v-card>
      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader title="Required Headers JSON/XML" />
        <p>Authorization: ApiKey your_api_key</p>
        <p>(Example, Authorization: ApiKey &lt;key&gt;)</p>
        <p>Content-Type: application/json</p>
        <p>Accept: application/json</p>
        <p>OR</p>
        <p>Content-Type: application/xml</p>
        <p>Accept: application/xml</p>
      </v-card>
      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader title="Datatype Information" />
        <p>String: Maximum 255 characters</p>
        <p>Accept: application/json</p>
        <p>OR</p>
        <p>Content-Type: application/xml</p>
        <p>Accept: application/xml</p>
      </v-card>

      <div class="connections__reference">
        <nav aria-label="API reference" class="connections__nav">
          <MpListRow
            v-for="s in API_SECTIONS" :key="s" :title="s" variant="divided" clickable
            :emphasis="s === activeSection ? 'prominent' : 'default'" @click="activeSection = s"
          />
        </nav>
        <div class="d-flex flex-column ga-4">
          <v-card flat border rounded="lg" class="mp-card-inset">
            <MpSectionHeader title="Growth and Attrition Reports API" />
            <MpListRow variant="boxed" :title="`GET ${base}/v2/${accountId}/analytics/custom_reports/:id(.:format)`" subtitle="(To get report and its data.)">
              <template #trailing><span class="text-medium-emphasis">custom_reports#show</span></template>
            </MpListRow>
            <MpListRow variant="boxed" :title="`POST ${base}/v2/${accountId}/analytics/custom_reports(.:format)`">
              <template #trailing><span class="text-medium-emphasis">custom_reports#create</span></template>
            </MpListRow>
            <p>To generate a Growth and Attrition report, you would make a HTTP POST request using this JSON payload.</p>
            <pre class="connections__code"><code>{{ SAMPLE_PAYLOAD }}</code></pre>
          </v-card>
          <v-card flat border rounded="lg" class="mp-card-inset">
            <MpSectionHeader title="Reports API" />
            <MpListRow variant="boxed" :title="`GET ${base}/accounts/${accountId}/reports/opens(.:format)`">
              <template #trailing><span class="text-medium-emphasis">reports#opens</span></template>
            </MpListRow>
          </v-card>
        </div>
      </div>
    </template>

    <template v-else-if="tab === 'graphql'">
      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader :title="`Account ID: ${accountId}`" />
        <p>GRAPHQL API URL: {{ base }}/accounts/{{ accountId }}/graphql.json</p>
      </v-card>
      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader title="Required Headers" />
        <p>Authorization: ApiKey your_api_key</p>
        <p>(Example, Authorization: ApiKey &lt;key&gt;)</p>
        <p>Content-Type: application/json</p>
        <p>Accept: application/json</p>
      </v-card>
      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader title="Datatype Information" />
        <p>String: Maximum 255 characters</p>
        <p>String: Maximum 255 characters</p>
        <p>DateTime Format: YYYY-MM-DDTHH:MM:SS-05:00</p>
        <p>Maximum Float Precision: Upto 2 decimal places</p>
      </v-card>
      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader title="Optional Parameters" />
        <p>page (by default there are 200 records on each page, use this to fetch records for a specific page)</p>
      </v-card>
    </template>

    <div v-else class="connections__infusionsoft">
      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader title="Infusionsoft">
          <template #actions><v-btn color="primary" variant="flat">Add Settings</v-btn></template>
        </MpSectionHeader>
      </v-card>
      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader title="How to use?" />
        <p>We have added the following features as part of the integration between Infusionsoft and Maropost:</p>
        <p>I. Contact Import ( to import contacts in bulk ).</p>
        <p>II. Product contact import ( it doesn't matter whether purchase is successful or not, it will import the contact for sure ).</p>
        <p>III. Product revenue ( those contacts which have completed the purchase and also the product revenues ).</p>
        <v-expansion-panels variant="accordion" class="mt-4">
          <v-expansion-panel v-for="f in INFUSIONSOFT_FEATURES" :key="f" :title="f">
            <v-expansion-panel-text v-if="f === 'Contact Import'">
              <p>Now this feature will let you import contacts from infusionsoft into a particular list in Maropost.</p>
              <ol class="connections__steps">
                <li v-for="(s, i) in CONTACT_IMPORT_STEPS" :key="s">
                  {{ s }}
                  <p v-if="i === 2" class="font-weight-bold mt-2">
                    Login to your infusionsoft account. Then under main menu, click on Profile section &gt;&gt; then API Settings &gt;&gt; then scroll down and you will see Legacy API Key. This is the API key you need to copy and paste into the required field in Maropost.
                  </p>
                </li>
              </ol>
            </v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>
      </v-card>
    </div>
  </div>
</template>

<style scoped>
.connections__reference {
  display: grid;
  grid-template-columns: 1fr 3fr;
  gap: var(--mp-space-16);
  align-items: start;
}
.connections__nav {
  display: flex;
  flex-direction: column;
}
.connections__infusionsoft {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--mp-space-16);
  align-items: start;
}
.connections__code {
  overflow: auto;
  max-height: 60vh;
  padding: var(--mp-space-16);
  border-radius: var(--mp-radius-8);
  background: var(--surface-secondary);
  color: var(--on-surface);
  font-family: monospace;
  font-size: var(--mp-fontSize-12);
}
.connections__steps {
  padding-inline-start: var(--mp-space-20);
}
</style>
