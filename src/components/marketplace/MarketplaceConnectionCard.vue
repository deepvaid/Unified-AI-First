<script setup lang="ts">
import { computed } from 'vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { CONNECTOR, type Marketplace } from '@/marketplace/catalog'
import { CONNECTION_STATE_LABELS, type ConnectionState, type MarketplaceConnection } from '@/marketplace/connection'

/** A marketplace channel's connection at a glance (PRD "Connection"): account, status, last sync, sync health. */
const props = defineProps<{
  marketplace: Marketplace
  connection: MarketplaceConnection
  state: ConnectionState
  /** "Healthy", "3 listings need attention". */
  health: string
  now: number
}>()

const dateTime = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

const lastSync = computed(() => {
  const diff = props.now - Date.parse(props.connection.lastSyncAt)
  if (props.state === 'syncing') return 'First sync in progress'
  if (diff < 60_000) return 'Just now'
  if (diff < 3_600_000) return `${Math.round(diff / 60_000)} minutes ago`
  return dateTime.format(new Date(props.connection.lastSyncAt))
})

const prices = computed(() => {
  const rule = props.connection.priceRule
  if (rule.kind === 'same') return 'Same as Maropost'
  return `${rule.percent > 0 ? '+' : ''}${rule.percent}% on Maropost prices`
})
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset">
    <MpSectionHeader icon="plug" title="Connection" :heading-level="2" />
    <dl class="mp-label-value mp-label-value--inline">
      <div>
        <dt>Status</dt>
        <dd><MpStatusChip :status="CONNECTION_STATE_LABELS[state]" type="connection" size="sm" show-icon /></dd>
      </div>
      <div>
        <dt>Marketplace</dt>
        <dd>{{ marketplace.label }}</dd>
      </div>
      <div>
        <dt>Connected account</dt>
        <dd>{{ connection.sellerAccount }}</dd>
      </div>
      <div>
        <dt>Seller ID</dt>
        <dd>{{ connection.sellerId }}</dd>
      </div>
      <div>
        <dt>Last successful sync</dt>
        <dd :title="dateTime.format(new Date(connection.lastSyncAt))">{{ lastSync }}</dd>
      </div>
      <div>
        <dt>Sync health</dt>
        <dd>{{ health }}</dd>
      </div>
      <div>
        <dt>Prices</dt>
        <dd>{{ prices }}</dd>
      </div>
      <div>
        <dt>Connected through</dt>
        <dd>{{ CONNECTOR.name }} ({{ CONNECTOR.by }}) on {{ date.format(new Date(connection.connectedAt)) }}</dd>
      </div>
    </dl>
  </v-card>
</template>
