import { lastSyncs, type SyncState } from '../merchandising/syncHealth.ts'
import type {
  MerchandisingConnectionHealth,
  MerchandisingConnectionStatus,
  SalesChannel,
  SalesChannelProvider,
} from '@/stores/useSalesChannels'

export const MERCHANDISING_PROVIDER_LABELS: Record<SalesChannelProvider, string> = {
  maropost_store_builder: 'Maropost Web Store',
  shopify: 'Shopify',
  bigcommerce: 'BigCommerce',
  magento: 'Magento',
  cresco: 'Marketplace Maximizer',
  other: 'Commerce integration',
}
export const MERCHANDISING_STATUS_LABELS: Record<MerchandisingConnectionStatus, string> = {
  connected: 'Connected',
  setup_required: 'Setup required',
  sync_issue: 'Sync issue',
  unsupported: 'Not available',
}

export const MERCHANDISING_HEALTH_LABELS: Record<MerchandisingConnectionHealth, string> = {
  healthy: 'Healthy',
  warning: 'Needs attention',
  error: 'Action required',
  syncing: 'Syncing',
}

/** How a store's sync is doing, in a few words: "Healthy", "7 products missing". */
export function syncWords(state: SyncState, missing: readonly { leftOut: boolean }[]): string {
  const count = missing.filter(({ leftOut }) => !leftOut).length
  switch (state) {
    case 'failed': return 'Action required'
    case 'late': return 'Late'
    case 'missing': return `${count} ${count === 1 ? 'product' : 'products'} missing`
    default: return 'Healthy'
  }
}

export function providerLabel(channel: SalesChannel): string {
  return MERCHANDISING_PROVIDER_LABELS[channel.provider]
}

export function channelDomain(channel: SalesChannel): string {
  return channel.webStore?.domain ?? 'Online channel'
}

/** A store's last sync and last full sync, as ISO times. */
export function syncsOf(channel: SalesChannel, now = Date.now()): { last?: string; full?: string } {
  const works = merchandisingStatus(channel) === 'connected'
  // A store made connected had its first sync as it was made.
  return lastSyncs({ channelId: channel.id, works, recordedAt: channel.merchandising?.lastSyncAt ?? (works ? channel.createdAt : undefined) }, now)
}

/** When a channel last synced, the one way every Merchandising page writes it: "May 26, 2026 at 6:45 AM". */
export function formatSyncTime(iso: string): string {
  const at = new Date(iso)
  const date = at.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  return `${date} at ${at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
}

export function merchandisingStatus(channel: SalesChannel): MerchandisingConnectionStatus {
  if (channel.type !== 'web_store') return 'unsupported'
  if (channel.merchandising?.status) return channel.merchandising.status
  if (channel.webStore?.merchandiseConnected) {
    return channel.status === 'sync_issue' ? 'sync_issue' : 'connected'
  }
  return 'setup_required'
}

export function merchandisingHealth(channel: SalesChannel): MerchandisingConnectionHealth {
  if (channel.merchandising?.health) return channel.merchandising.health
  if (merchandisingStatus(channel) === 'sync_issue') return 'error'
  if (merchandisingStatus(channel) === 'connected') return 'healthy'
  return 'warning'
}

export function isMerchandisingChannel(channel: SalesChannel): boolean {
  return channel.type === 'web_store' && merchandisingStatus(channel) !== 'unsupported'
}

export function merchandisingChannels(channels: SalesChannel[], accountId: string): SalesChannel[] {
  return channels.filter((channel) => channel.accountId === accountId && isMerchandisingChannel(channel))
}
