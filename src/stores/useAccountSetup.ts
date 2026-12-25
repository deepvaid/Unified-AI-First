import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { cleanDomain, emptySetup, isAccountSetupBook, startingSetup, withoutSamples } from '@/settings/accountSetup'
import type { AccountSetup, ApiKey, DomainUse, Webhook } from '@/settings/accountSetup'
import { slotAt } from '@/storefront/demoStorage'
import { localDateKey } from '@/utils/localDate'
import { useAccountsStore } from './useAccounts'
import { browserStorage, keepInBrowser } from './demoKeep'
import { useOnboardingStore } from './useOnboarding'

/** An account's API keys, webhooks and domains, kept in this browser (rules: src/settings/accountSetup.ts). */
export const useAccountSetupStore = defineStore('accountSetup', () => {
  const accounts = useAccountsStore()
  const slot = slotAt('mp.account-setup.v1', browserStorage(), isAccountSetupBook)
  const book = ref<Record<string, AccountSetup>>(slot.load() ?? {})
  keepInBrowser(slot, () => book.value, (saved) => { book.value = saved ?? {} })

  const setup = computed(() => {
    const kept = book.value[accounts.activeId]
    return accounts.signedUp ? withoutSamples(kept ?? emptySetup()) : kept ?? startingSetup()
  })
  function update(patch: Partial<AccountSetup>) {
    book.value = { ...book.value, [accounts.activeId]: { ...setup.value, ...patch } }
  }

  function createKey(label: string, environment: ApiKey['environment']): ApiKey {
    const last4 = Math.random().toString(36).slice(2, 6).padEnd(4, '0')
    const key: ApiKey = { id: `key-${Date.now()}`, label, environment, last4, created: localDateKey(new Date()), lastUsed: null }
    update({ apiKeys: [...setup.value.apiKeys, key] })
    return key
  }
  const revokeKey = (id: string) => update({ apiKeys: setup.value.apiKeys.filter((key) => key.id !== id) })

  /** Adds the webhook, or replaces the one with its id. */
  function saveWebhook(webhook: Omit<Webhook, 'id'>, id?: string) {
    const { webhooks } = setup.value
    update({ webhooks: id ? webhooks.map((one) => (one.id === id ? { ...webhook, id } : one)) : [...webhooks, { ...webhook, id: `hook-${Date.now()}` }] })
  }
  const deleteWebhook = (id: string) => update({ webhooks: setup.value.webhooks.filter((one) => one.id !== id) })

  const addDomain = (use: DomainUse, typed: string) => update({ [use]: [...setup.value[use], { domain: cleanDomain(typed), verified: false }] })
  const removeDomain = (use: DomainUse, domain: string) => update({ [use]: setup.value[use].filter((one) => one.domain !== domain) })
  /** A verified domain also ticks its task in the setup guide, and is the default when there is none yet. */
  function verifyDomain(use: DomainUse, domain: string) {
    const first = !setup.value[use].some((one) => one.isDefault)
    update({ [use]: setup.value[use].map((one) => (one.domain === domain ? { ...one, verified: true, ...(first && { isDefault: true }) } : one)) })
    useOnboardingStore().complete(use === 'sending' ? 'sending-domain' : 'link-tracking')
  }

  return { setup, createKey, revokeKey, saveWebhook, deleteWebhook, addDomain, removeDomain, verifyDomain }
})
