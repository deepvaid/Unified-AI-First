import { computed, type ComputedRef } from 'vue'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCdpEntitiesStore } from '@/stores/useCdpEntities'
import { useContactsStore } from '@/stores/useContacts'

export interface TextAudience { name: string; count: number }

/** Who a text message can go to, and how many contacts each holds: for the SMS page and for the drafts Da Vinci makes. */
export function useTextAudiences(accountId: () => string): ComputedRef<TextAudience[]> {
  const accounts = useAccountsStore()
  const contacts = useContactsStore()
  const cdp = useCdpEntitiesStore()
  const { contacts: everyone } = useAccountRecords(accountId)
  return computed(() => {
    const segments = contacts.segments.map(({ name }) => name)
    // In an account someone signed up for, those a text can be sent to are counted one by one.
    if (accounts.signedUp) return [...new Set(['All contacts', ...segments, ...contacts.lists.map(({ name }) => name)])].map((name) => ({ name, count: contacts.textsHere(name) }))
    const sizes = new Map<string, number>()
    const add = (name: string, count: number) => { if (!sizes.has(name)) sizes.set(name, count) }
    // Those who agreed to texts come first.
    for (const { name, count } of contacts.segments) if (name === 'SMS Opted-In') add(name, count)
    for (const { name, subscribers } of contacts.lists) if (name === 'SMS Marketing List') add(name, subscribers)
    add('All contacts', everyone.value.length)
    for (const { name, count } of contacts.segments) add(name, count)
    for (const { name, count, type } of cdp.lists) if (type === 'Normal') add(name, count)
    return [...sizes].map(([name, count]) => ({ name, count }))
  })
}
