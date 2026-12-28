import { toRaw } from 'vue'
import type { Audience } from '@/davinci/jobs/card'
import { isoDate } from '@/segments/describedDates'
import { demoMembers, fitting, listMembers, segmentMembers } from '@/segments/members'
import { addDays, startOfDay } from '@/stores/dashboards/period'
import { useCdpEntitiesStore } from '@/stores/useCdpEntities'
import { useContactsStore } from '@/stores/useContacts'
import type { useAccountRecords } from '@/composables/useAccountRecords'

// Who is in a list, a segment, or a group that was described: for a tag, for a file from Da Vinci and for the Lists page's own
// export, so that each of them holds the same people.

/** How many days of orders are on record one by one (src/business/orders.ts); older ones are counted. */
const RECENT_DAYS = 60

/** Tells one set of contacts from another, whatever their order. */
export function printOf(ids: readonly number[]): string {
  let [a, b] = [ids.length, 0]
  for (const id of ids) {
    const mixed = Math.imul(id + 0x9e3779b9, 0x85ebca6b)
    a = (a + mixed) | 0
    b ^= Math.imul(mixed ^ (mixed >>> 15), 0xc2b2ae35)
  }
  return `${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`
}

export function useAudienceMembers(records: Pick<ReturnType<typeof useAccountRecords>, 'own' | 'contacts' | 'orders'>) {
  const contacts = useContactsStore()
  const cdp = useCdpEntitiesStore()

  /** The account's contacts, to read. Past Vue, which has no need to follow 54,000 of them one by one. */
  const everyone = () => toRaw(records.contacts.value).map(toRaw)

  /** The demo company's contacts with their orders, as they came: a tag put on today moves nobody from one list to another. */
  function members() {
    const since = isoDate(addDays(startOfDay(new Date()), -RECENT_DAYS))
    const recent = new Map<string, Array<{ date: string; total: number }>>()
    for (const { customer, date, total } of records.orders.value) {
      if (date.slice(0, 10) < since || !customer.email) continue
      const email = customer.email.toLowerCase()
      recent.set(email, [...(recent.get(email) ?? []), { date: date.slice(0, 10), total: parseFloat(total) }])
    }
    return demoMembers(everyone(), recent, since, contacts.tagsAtFirst)
  }

  /** Those who ordered in the store a list is for ("Torqline customers"): they are on it, whoever else is. */
  function shoppersOf(brand: string): Set<number> {
    const emails = new Set(records.orders.value.filter(({ salesChannel, customer }) => customer.email && salesChannel?.startsWith(brand)).map(({ customer }) => customer.email.toLowerCase()))
    return emails.size ? new Set(everyone().filter(({ email }) => emails.has(email.toLowerCase())).map(({ id }) => id)) : new Set()
  }

  /** The numbers of its contacts, as they are now. */
  function idsOf(who: Audience): number[] {
    const today = isoDate(new Date())
    switch (who.of) {
      case 'all': return everyone().map(({ id }) => id)
      case 'buyers': return everyone().filter(({ orders }) => orders > 0).map(({ id }) => id)
      case 'Subscribed': case 'Unsubscribed': case 'Bounced': case 'Spam': return everyone().filter(({ status }) => status === who.of).map(({ id }) => id)
      case 'tag': return everyone().filter(({ tags }) => tags.includes(who.tag)).map(({ id }) => id)
      case 'person': return everyone().some(({ id }) => id === who.id) ? [who.id] : []
      case 'any': return [...new Set(who.all.flatMap(idsOf))]
      case 'both': return who.all.map(idsOf).reduce((kept, ids) => { const also = new Set(ids); return kept.filter((id) => also.has(id)) })
      case 'but': {
        const [from, ...not] = who.all.map(idsOf)
        const left = new Set(not.flat())
        return (from ?? []).filter((id) => !left.has(id))
      }
      case 'rules': {
        // A segment that was just drafted holds subscribed contacts, as many as its card says.
        const model = toRaw(who.model)
        const asSegment = { matchLogic: 'all' as const, nextGen: model }
        if (records.own.value) return who.estimate === undefined ? contacts.whoFitsHere(model) : contacts.idsHere(asSegment)
        return who.estimate === undefined ? fitting(model, members(), today) : segmentMembers({ ...asSegment, count: who.estimate }, members(), today)
      }
      case 'segment': {
        const segment = toRaw(contacts.segments.find(({ id }) => id === who.id))
        return !segment ? [] : records.own.value ? contacts.idsHere(segment) : segmentMembers(segment, members(), today)
      }
      case 'list': {
        if (records.own.value) return everyone().filter(({ listId }) => listId === who.id).map(({ id }) => id)
        const list = cdp.lists.find(({ id }) => id === who.id)
        return list ? listMembers(list, members(), today, /\b(?:customers|buyers)$/i.test(list.name) && list.brand ? shoppersOf(list.brand) : undefined) : []
      }
    }
  }

  return { idsOf, everyone }
}
