<script setup lang="ts">
// Contact detail — live /accounts/:accountId/contacts/:contactId (docs/current-app/specs/contact-detail.md).
// The trail as the eyebrow with a back link to Contacts, the contact's name as the page title (the
// profile card repeats it, as the target app's contact page does), a column of cards on the left and
// the tabbed dashboard on the right.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpSourceCloudChip from '@/components/MpSourceCloudChip.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'
import EngagementFilters from './EngagementFilters.vue'
import ManageListsDrawer from './ManageListsDrawer.vue'
import ManageTagsDrawer from './ManageTagsDrawer.vue'
import { AVERAGE_LIFETIME_VALUE, AVERAGE_ORDERS, ENGAGEMENT_RANGES, contactDetail } from './data'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const contactsPath = cur(`/accounts/${accountId}/contacts`)

const detail = computed(() => contactDetail(Number(route.params.contactId)))
const contact = computed(() => detail.value.row)
const crumbs = computed(() => [{ title: 'Contacts', to: contactsPath }, { title: contact.value.name }])

const tab = ref('overview')
const tabs = computed(() => [
  { key: 'overview', label: 'Overview' },
  { key: 'campaigns', label: 'Campaigns' },
  { key: 'tickets', label: 'Tickets' },
  { key: 'orders', label: `Orders (${detail.value.orders.length})` },
  { key: 'carts', label: 'Abandoned Cart List' },
])
const campaignTab = ref('email')
const CAMPAIGN_TABS = [
  { key: 'email', label: 'Email Campaigns(0)' },
  { key: 'sms', label: 'SMS Campaigns(0)' },
]

const doNotEmail = ref(detail.value.doNotEmail)
const doNotSms = ref(detail.value.doNotSms)
const tagsOpen = ref(false)
const listsOpen = ref(false)
const engagementRange = ref(ENGAGEMENT_RANGES[0]!)

// The empty tables hide their headers, as live does while it has no rows.
const NAME_HEADERS = [{ title: 'Name', key: 'name', sortable: false }]
const ORDER_HEADERS = [
  { title: 'Order', key: 'number', sortable: false },
  { title: 'Store', key: 'store', sortable: false },
  { title: 'Date', key: 'placedAt', sortable: false, align: 'end' as const },
]
const TICKET_TILES = [
  { label: 'Total Tickets', icon: 'ticket', color: 'primary' },
  { label: 'Open Tickets', icon: 'ticket-check', color: 'info' },
  { label: 'Solved Tickets', icon: 'badge-check', color: 'success' },
  { label: 'On-hold Tickets', icon: 'hand', color: 'error' },
]

// Live's confirmation was not captured; the contact goes and the list opens.
function deleteContact() {
  void router.push(contactsPath)
}
</script>

<template>
  <CurPage :title="contact.name" :breadcrumb="crumbs">
    <div class="cur-contact__columns">
      <div class="cur-contact__cards">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <div class="d-flex align-start ga-4">
            <v-avatar color="error" variant="tonal" size="64" icon="user-round" />
            <div class="cur-contact__identity">
              <div class="cur-contact__name mp-section-title text-truncate">{{ contact.name }}</div>
              <a class="mp-link cur-contact__email" :href="`mailto:${contact.email}`">{{ contact.email }}</a>
            </div>
            <MpRowActionsMenu ariaLabel="Contact actions" :itemLabel="contact.name">
              <MpMenuItem title="Edit Contact Fields" icon="pencil" />
              <MpMenuItem title="Delete Contact" icon="trash-2" danger @click="deleteContact" />
            </MpRowActionsMenu>
          </div>
          <dl class="mp-label-value mp-label-value--inline mt-5">
            <div>
              <dt>UID</dt>
              <dd class="text-truncate">{{ detail.uid }}</dd>
            </div>
            <div>
              <dt>Customer Created</dt>
              <dd>{{ detail.createdOn }}</dd>
            </div>
          </dl>
          <v-divider class="mt-5" />
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Contact Tags (0)" />
          <p class="text-body-2 mb-4">No contact tags to show.</p>
          <v-btn variant="outlined" @click="tagsOpen = true">Add Contact Tags</v-btn>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Contact Lists (0)" />
          <h3 class="text-subtitle-2">Email Subscription (0)</h3>
          <v-divider class="my-3" />
          <h3 class="text-subtitle-2">SMS Subscription (0)</h3>
          <p class="text-body-2 mt-3 mb-4">No Lists to show.<br />Add the customer to lists to send emails and sms.</p>
          <v-btn variant="outlined" @click="listsOpen = true">Add to Lists</v-btn>
          <div class="mt-4">
            <v-switch v-model="doNotEmail" label="Add to Do Not Email List" hide-details />
            <v-switch v-model="doNotSms" label="Add to Do Not SMS List" hide-details />
          </div>
          <v-divider class="my-3" />
          <div class="d-flex ga-4">
            <MpStatusChip status="Subscribed" type="contact" size="sm" />
            <MpStatusChip status="Unsubscribed" type="contact" size="sm" variant="outlined" />
          </div>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Brands (0)" />
          <p class="text-body-2">No Brands to show.<br />Add the customer to a Branded List to send emails.</p>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="eRFM (Customer Group)" />
          <dl class="mp-label-value mp-label-value--inline">
            <div>
              <dt>RFM Group</dt>
              <dd class="d-flex align-center ga-2"><v-icon size="small" color="primary">shield-check</v-icon>{{ detail.rfmGroup }}</dd>
            </div>
            <div>
              <dt>Engagement Level</dt>
              <dd>{{ detail.engagementLevel }}</dd>
            </div>
          </dl>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Most Engaging Keywords (0)" />
        </v-card>
      </div>

      <div class="cur-contact__dashboard">
        <MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Contact dashboard" />

        <template v-if="tab === 'overview'">
          <div class="cur-contact__tiles">
            <MpKpiCard label="Response Rate" value="0.0%" icon="mail-open" color="warning">
              <template #value>
                <div class="cur-contact__pair">
                  <div><span class="mp-kpi-value">0.0%</span><div class="text-caption text-medium-emphasis">Email</div></div>
                  <v-divider />
                  <div><span class="mp-kpi-value">0.0%</span><div class="text-caption text-medium-emphasis">SMS</div></div>
                </div>
              </template>
            </MpKpiCard>
            <MpKpiCard label="Ideal Response Time" value="--" icon="clock" color="analytics">
              <template #value>
                <div class="cur-contact__pair">
                  <div><span class="mp-kpi-value">--</span><div class="text-caption text-medium-emphasis">Best Day</div></div>
                  <v-divider />
                  <div><span class="mp-kpi-value">--</span><div class="text-caption text-medium-emphasis">Best Time</div></div>
                </div>
              </template>
            </MpKpiCard>
            <MpKpiCard
              label="Lifetime Value"
              :value="detail.lifetimeValue"
              icon="dollar-sign"
              color="success"
              :sub-stat="`vs. average ${AVERAGE_LIFETIME_VALUE}`"
            />
            <MpKpiCard
              label="Number of Orders"
              :value="detail.orders.length"
              icon="shopping-cart"
              color="commerce"
              :sub-stat="`vs. average ${AVERAGE_ORDERS} Orders`"
            >
              <template #value>
                <button type="button" class="mp-link mp-kpi-value" @click="tab = 'orders'">{{ detail.orders.length }}</button>
              </template>
            </MpKpiCard>
            <MpKpiCard v-for="tile in TICKET_TILES" :key="tile.label" :label="tile.label" value="--" :icon="tile.icon" :color="tile.color" />
          </div>

          <v-card flat border rounded="lg" class="mp-card-inset">
            <MpSectionHeader :title="`Customer Engagement (${engagementRange})`">
              <template #actions>
                <EngagementFilters v-model="engagementRange" />
              </template>
            </MpSectionHeader>
            <MpEmptyState title="No Activity Found" emphasis="prominent" illustration="empty-generic" :heading-level="3" />
          </v-card>
        </template>

        <CurTable v-else-if="tab === 'campaigns'" :headers="NAME_HEADERS" :items="[]" hide-default-header>
          <template #filters>
            <MpFilterTabs v-model="campaignTab" :tabs="CAMPAIGN_TABS" aria-label="Campaigns" />
          </template>
        </CurTable>

        <CurTable v-else-if="tab === 'tickets'" title="All Tickets (0)" :headers="NAME_HEADERS" :items="[]" hide-default-header />

        <CurTable
          v-else-if="tab === 'orders'"
         
          :title="`All Orders (${detail.orders.length})`"
          :headers="ORDER_HEADERS"
          :items="detail.orders"
          hide-default-header
        >
          <template #item.number="{ item }">
            <div class="d-flex align-start ga-3 py-3">
              <v-icon color="error">shopping-cart</v-icon>
              <div class="d-flex flex-column align-start ga-2">
                <span class="font-weight-bold">Order #{{ item.number }}</span>
                <span class="text-body-2">Grand Total - <span class="text-success">{{ item.total }}</span></span>
                <MpStatusChip :status="item.status" type="order" size="sm" variant="outlined" />
              </div>
            </div>
          </template>
          <template #item.store="{ item }">
            <div class="d-flex flex-column align-start ga-2 py-3">
              <MpSourceCloudChip data-source="commerce" size="sm" />
              <span class="d-flex align-center ga-2 text-body-2"><v-icon size="small" color="primary">store</v-icon>{{ item.store }}</span>
            </div>
          </template>
          <template #item.placedAt="{ item }">
            <div class="d-flex flex-column align-end ga-2 py-3">
              <span class="text-body-2 text-no-wrap">{{ item.placedAt }}</span>
              <v-btn variant="outlined" :to="cur(`/commerce/${accountId}/orders/${item.id}`)">More Info</v-btn>
            </div>
          </template>
        </CurTable>

        <CurTable v-else title="All Abandoned Carts (0)" :headers="NAME_HEADERS" :items="[]" hide-default-header />
      </div>
    </div>

    <ManageTagsDrawer v-model="tagsOpen" />
    <ManageListsDrawer v-model="listsOpen" />
  </CurPage>
</template>

<style scoped lang="scss">
.cur-contact__columns {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: var(--mp-space-24);
  align-items: start;
}

.cur-contact__cards {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-20);
}

.cur-contact__identity {
  flex: 1 1 auto;
  min-width: 0;
}

.cur-contact__name {
  color: var(--on-surface);
}

.cur-contact__email {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cur-contact__tiles {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--mp-space-16);
  margin-bottom: var(--mp-space-24);
}

.cur-contact__pair {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
}

/* No room for two columns: the contact's cards go above its dashboard, the figures two to a row. */
@media (max-width: $mp-layout-breakpointSplit - 1px) {
  .cur-contact__columns {
    grid-template-columns: minmax(0, 1fr);
  }

  .cur-contact__tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
