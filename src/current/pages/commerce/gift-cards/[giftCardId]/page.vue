<script setup lang="ts">
// Gift Card detail, live /commerce/:accountId/gift-cards/:id (docs/current-app/specs/gift-card-detail.md).
// Eyebrow with the back link to Gift Cards; Balance (with the expiry pencil), Transaction History, then
// the status, sales channels and contact cards on the right. The card is the Gift Cards list's sample row whose id is in the address.
// Save stays off until something changes. Nothing sends or saves.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpListRow from '@/components/MpListRow.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { money, person } from '../../../../kit/seed'
import { cur } from '../../../../paths'
import { giftCardRows } from '../data'
import ExpiryDialog from '../create/ExpiryDialog.vue'
import SalesChannelsDialog from '../create/SalesChannelsDialog.vue'
import SendDialog from './SendDialog.vue'

const route = useRoute()
const accountId = String(route.params.accountId)
const card = computed(() => giftCardRows.find((r) => String(r.id) === String(route.params.giftCardId)) ?? giftCardRows[0]!)
const contact = computed(() => person(card.value.contactId - 5000))
const contactEmail = computed(() => card.value.contact ?? contact.value.email)

const STATUSES: string[] = ['Published', 'Draft']
const status = ref('Published')
const expires = ref('')
const channels = ref<string[]>(['POS'])
const note = ref('')
const open = ref({ expiry: false, channels: false, send: false })
const changed = computed(
  () => status.value !== 'Published' || expires.value !== '' || channels.value.length !== 1 || note.value !== '',
)

interface Entry {
  order: number
  verb: string
  amount: number
  balance: number
}

// Newest first: what was spent, in two redemptions, ending at the current balance.
const history = computed<Entry[]>(() => {
  const { initial, current, id } = card.value
  const spent = initial - current
  if (spent <= 0) return []
  const first = Math.round(spent * 0.1 * 100) / 100
  const base = 900 + (id % 90)
  const rows: Entry[] = [{ order: base + 2, verb: 'Redeemed', amount: Math.round((spent - first) * 100) / 100, balance: current }]
  rows.push({ order: base, verb: 'Redeemed', amount: first, balance: initial - first })
  return rows
})
const dollars = (n: number) => `$${n.toFixed(2)}`
</script>

<template>
  <CurPage :title="card.code" eyebrow="Gift Cards · Custom Gift Card Details" :back-to="cur(`/commerce/${accountId}/gift-cards`)">
    <template #title-append><MpStatusChip :status="status" type="general" size="sm" variant="outlined" /></template>
    <template #actions>
      <v-btn variant="outlined" @click="open.send = true">Send Gift Card</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!changed">Save</v-btn>
    </template>

    <div class="cur-gc">
      <div class="d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Balance">
            <template #actions>
              <v-btn icon="pencil" variant="text" aria-label="Edit expiration date" @click="open.expiry = true" />
            </template>
          </MpSectionHeader>
          <dl class="mp-label-value cur-gc__facts">
            <div><dt>Current Balance</dt><dd>{{ money(card.current) }}</dd></div>
            <div><dt>Initial Balance</dt><dd>{{ money(card.initial) }}</dd></div>
            <div><dt>Expires</dt><dd>{{ expires || "Doesn't expire" }}</dd></div>
            <div><dt>Gift Card Message</dt><dd>Happy birthday!</dd></div>
          </dl>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Transaction History" />
          <!-- A composer: no label of its own, no message line, as live. -->
          <v-text-field v-model="note" placeholder="Write Internal Notes" aria-label="Write Internal Notes" append-inner-icon="send" hide-details />
          <v-divider class="my-4" />
          <MpListRow v-for="entry in history" :key="entry.order" variant="divided" eyebrow="System · 1 day ago">
            <template #lead><v-icon icon="user" size="small" /></template>
            <template #title>
              {{ entry.verb }} {{ dollars(entry.amount) }} on
              <router-link class="mp-link" :to="cur(`/commerce/${accountId}/orders/${entry.order}`)">Order #{{ entry.order }}</router-link>.
              Current balance is {{ dollars(entry.balance) }}.
            </template>
          </MpListRow>
        </v-card>
      </div>

      <div class="d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Gift Card Status" />
          <v-select v-model="status" :items="STATUSES" aria-label="Gift Card Status" hide-details />
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Sales Channels">
            <template #actions>
              <v-btn icon="pencil" variant="text" aria-label="Edit sales channels" @click="open.channels = true" />
            </template>
          </MpSectionHeader>
          <p class="text-body-2 text-medium-emphasis">This gift card can be redeemed only on these sales channels.</p>
          <MpListRow v-for="channel in channels" :key="channel" :title="channel">
            <template #lead><v-icon icon="circle" color="success" size="x-small" /></template>
          </MpListRow>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Contact" />
          <div>{{ contactEmail }}</div>
          <div>{{ contact.name }}</div>
        </v-card>
      </div>
    </div>

    <ExpiryDialog v-model="open.expiry" v-model:value="expires" title="Edit Expiration Date" />
    <SalesChannelsDialog v-model="open.channels" v-model:channels="channels" />
    <SendDialog
      v-model="open.send"
      :to="contactEmail"
      from="Scooter Village <store@example.com>"
      :code="card.code"
      store="Scooter Village"
    />
  </CurPage>
</template>

<style scoped lang="scss">
.cur-gc {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  align-items: start;
  gap: var(--mp-space-24);
}

@media (max-width: $mp-layout-breakpointCompact) {
  .cur-gc {
    grid-template-columns: minmax(0, 1fr);
  }
}

.cur-gc__facts {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
</style>
