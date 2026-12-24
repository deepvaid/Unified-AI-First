import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useAccountsStore } from '@/stores/useAccounts'
import { browserStorage, keepInBrowser } from '@/stores/demoKeep'
import { slotAt } from '@/storefront/demoStorage'
import { emptyDesk, emptySale, isDesks } from '@/views/Retail/pos/registerDesk'
import type { ParkedSale, RegisterDesk } from '@/views/Retail/pos/registerDesk'

/**
 * The sale open at the register and the parked ones, kept in the browser per account: leaving the
 * register, a refresh or another tab finds them as they were. The rules are in
 * src/views/Retail/pos/registerDesk.ts; a finished sale is an order (useCommerce).
 */
export const useRegisterStore = defineStore('register', () => {
  const accounts = useAccountsStore()
  const slot = slotAt('mp.retail.register.v1', browserStorage(), isDesks)
  const desks = ref<Record<string, RegisterDesk>>(slot.load() ?? {})
  const setUp = (): void => { desks.value[accounts.activeId] ??= emptyDesk() }
  watch(() => accounts.activeId, setUp, { immediate: true, flush: 'sync' })
  keepInBrowser(slot, () => desks.value, (saved) => {
    desks.value = saved ?? {}
    setUp()
  })

  const desk = computed(() => desks.value[accounts.activeId]!)

  /** Sets the open sale aside and clears the register. `short`: what the store is short of for it (shortUnits). */
  function park(name: string, short: Record<string, number>): ParkedSale {
    const at = new Date()
    const parked: ParkedSale = { id: `P${at.getTime().toString(36)}`, name: name.trim(), at: at.toISOString(), locationId: desk.value.locationId, sale: desk.value.open, short }
    desk.value.parked.unshift(parked)
    desk.value.open = emptySale()
    return parked
  }

  /** Takes a parked sale off the list and hands it over. */
  function takeParked(id: string): ParkedSale | undefined {
    const i = desk.value.parked.findIndex((p) => p.id === id)
    return i === -1 ? undefined : desk.value.parked.splice(i, 1)[0]
  }

  return { desk, park, takeParked }
})
