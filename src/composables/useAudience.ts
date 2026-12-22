import { computed, type Ref } from 'vue'
import { audienceReach, audienceSummary, reachText, type AudienceSource } from '@/marketing/campaignRules'
import { useCampaignsStore } from '@/stores/useCampaigns'
import { useCdpEntitiesStore } from '@/stores/useCdpEntities'
import { useContactsStore } from '@/stores/useContacts'

type Ids = Ref<number[]>

/**
 * The audience of a campaign wizard: what can be picked, what was picked, and how many contacts that
 * comes to once the suppressed ones are left out.
 */
export function useAudience(
  audience: { listIds: Ids; segmentIds: Ids; tableIds?: Ids },
  suppressed: { listIds: Ids; segmentIds: Ids; journeyIds: Ids; secureListIds: Ids },
) {
  const campaigns = useCampaignsStore()
  const cdp = useCdpEntitiesStore()
  const contacts = useContactsStore()

  const sources = computed<Record<AudienceSource['kind'], AudienceSource[]>>(() => ({
    list: cdp.lists.map(({ id, name, count }) => ({ kind: 'list', id, name, count })),
    segment: contacts.segments.map(({ id, name, count }) => ({ kind: 'segment', id, name, count })),
    table: cdp.tables.map(({ id, name, rows }) => ({ kind: 'table', id, name, count: rows })),
    journey: campaigns.journeys.map(({ id, name, enrolled }) => ({ kind: 'journey', id, name, count: enrolled })),
    secure: cdp.secureLists.map(({ id, name, contacts: count }) => ({ kind: 'secure', id, name, count })),
  }))
  const itemsOf = (kind: AudienceSource['kind']) =>
    computed(() => sources.value[kind].map((s) => ({ title: `${s.name} (${s.count.toLocaleString()})`, value: s.id })))
  const pick = (kind: AudienceSource['kind'], ids?: Ids): AudienceSource[] =>
    (ids?.value ?? []).map((id) => sources.value[kind].find((s) => s.id === id) ?? { kind, id, name: `Deleted ${kind}`, count: 0 })

  const chosen = computed(() => [...pick('list', audience.listIds), ...pick('segment', audience.segmentIds), ...pick('table', audience.tableIds)])
  const reach = computed(() => audienceReach(chosen.value, [
    ...pick('list', suppressed.listIds), ...pick('segment', suppressed.segmentIds),
    ...pick('journey', suppressed.journeyIds), ...pick('secure', suppressed.secureListIds),
  ]))

  return {
    listItems: itemsOf('list'),
    segmentItems: itemsOf('segment'),
    tableItems: itemsOf('table'),
    journeyItems: computed(() => campaigns.journeys.map((j) => ({ title: j.name, value: j.id }))),
    secureListItems: itemsOf('secure'),
    chosen,
    reach,
    /** What a campaign keeps of its audience, for the list and its report. */
    describe: () => {
      const names = chosen.value.map((s) => s.name)
      return { audienceSummary: audienceSummary(names), audienceNames: names, audienceContacts: reachText(reach.value) }
    },
    /** The list or segment with this name, as ids to select. */
    sourceIdsNamed: (name: string) => {
      const list = sources.value.list.find((s) => s.name === name)
      const segment = list ? undefined : sources.value.segment.find((s) => s.name === name)
      return { listIds: list ? [list.id] : [], segmentIds: segment ? [segment.id] : [] }
    },
  }
}
