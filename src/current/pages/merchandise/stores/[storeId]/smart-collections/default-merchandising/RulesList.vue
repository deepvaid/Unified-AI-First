<script setup lang="ts">
// Default Merchandising's list — live …/smart-collections/default-merchandising and
// …/search/default-merchandising (docs/current-app/specs/merchandising-unified.md). Live's row: the
// tabs Pinning and Merchandising Rules (`?tab=merchandising`), Promo Cards "Coming soon", the search
// and Add New Rule. One page for two things a rule applies to: under Smart Collections a collection,
// under Search a search query (a pinning rule with none reads "Empty query"). Live's store has no
// rules, so the rows' actions (Edit, Delete) are from the app's wording.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import CurPage from '../../../../../../kit/CurPage.vue'
import CurTable from '../../../../../../kit/CurTable.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpExpandableList from '@/components/MpExpandableList.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import { useToast } from '@/composables/useToast'
import InfoTip from '../../../InfoTip.vue'
import { collectionName, useMerchPage, type MerchRule, type RuleScope, type SearchMerchRule } from '../../../merch'

const props = withDefaults(defineProps<{
  /** What the rules apply to: collections, or search queries. */
  scope?: RuleScope
}>(), { scope: 'collections' })

const { route, merch, trail, rulesAt, searchRulesAt } = useMerchPage()
const router = useRouter()
const { success } = useToast()
const forSearch = props.scope === 'search'
const base = forSearch ? searchRulesAt : rulesAt

const TABS = [
  { key: 'pinning', label: 'Pinning' },
  { key: 'merchandising', label: 'Merchandising Rules' },
]
const tab = computed({
  get: () => (route.query.tab === 'merchandising' ? 'merchandising' : 'pinning'),
  set: (key: string) => { router.replace({ query: key === 'merchandising' ? { tab: key } : {} }) },
})

// A row per rule: the rule, and what it applies to by name (a collection's name, or the query itself).
interface PinRow { id: string; name: string; count: number }
interface RuleRow { id: string; rule: MerchRule | SearchMerchRule; names: string[] }

/** The clear button empties the field to null. */
const search = ref<string | null>('')
const named = (names: string[]) => {
  const text = (search.value ?? '').trim().toLowerCase()
  return !text || names.some((name) => name.toLowerCase().includes(text))
}
const pins = computed<PinRow[]>(() => (forSearch
  ? merch.searchPinning.filter((rule) => named([rule.query])).map((rule) => ({ id: rule.id, name: rule.query || 'Empty query', count: rule.pinned.length }))
  : merch.pinning.map((rule) => ({ id: rule.id, name: collectionName(merch, rule.collectionId), count: rule.pinned.length })).filter((row) => named([row.name]))))
const rules = computed<RuleRow[]>(() => (forSearch
  ? merch.searchRules.map((rule) => ({ id: rule.id, rule, names: rule.queries }))
  : merch.rules.map((rule) => ({ id: rule.id, rule, names: rule.collectionIds.map((id) => collectionName(merch, id)) }))
).filter((row) => named(row.names)))

const pinHeaders = [
  { title: forSearch ? 'Query' : 'Collection', key: 'name', sortable: false },
  { title: 'Pinned Products', key: 'pinned', sortable: false, align: 'end' as const },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const ruleHeaders = [
  { title: 'Active', key: 'active', sortable: false },
  { title: 'Rule Title', key: 'name', sortable: false },
  { title: forSearch ? 'Queries' : 'Collections', key: 'names', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const pinAt = (id: string) => `${base}/pinning/${id}/edit`
const ruleAt = (id: string) => `${base}/merch-rule/${id}/edit`

const doomed = ref<{ kind: 'pin' | 'rule'; id: string } | null>(null)
function remove() {
  if (!doomed.value) return
  const { kind, id } = doomed.value
  if (kind === 'pin' && forSearch) merch.searchPinning = merch.searchPinning.filter((rule) => rule.id !== id)
  else if (kind === 'pin') merch.pinning = merch.pinning.filter((rule) => rule.id !== id)
  else if (forSearch) merch.searchRules = merch.searchRules.filter((rule) => rule.id !== id)
  else merch.rules = merch.rules.filter((rule) => rule.id !== id)
  success(kind === 'pin' ? 'Pinning rule successfully deleted' : 'Merchandising rule successfully deleted')
  doomed.value = null
}
</script>

<template>
  <CurPage title="Default Merchandising" :breadcrumb="trail(forSearch ? 'Search' : 'Smart Collections', 'Default Merchandising')">
    <template #tabs>
      <MpFilterTabs v-model="tab" :tabs="TABS" ariaLabel="Rule type" />
      <span class="d-inline-flex align-center ga-2 text-disabled text-body-2 font-weight-medium" aria-disabled="true">
        Promo Cards
        <v-chip size="small" color="success" variant="tonal">{{ forSearch ? 'Coming Soon' : 'Coming soon' }}</v-chip>
      </span>
      <v-spacer />
      <!-- No label and no message line: a search in the tab row, named by its placeholder. -->
      <v-text-field v-model="search" class="rule-search" placeholder="Search rules" aria-label="Search rules" prepend-inner-icon="search" hide-details clearable>
        <template #append-inner>
          <InfoTip :text="forSearch ? 'Type a search query to find all rules applied to it.' : 'Type a collection name to find all rules applied to it.'" about="Search rules" />
        </template>
      </v-text-field>
      <v-btn color="primary" variant="flat" :to="`${base}/create`">Add New Rule</v-btn>
    </template>

    <CurTable v-if="tab === 'pinning'" :headers="pinHeaders" :items="pins" @click:row="(_: Event, { item }: { item: PinRow }) => router.push(pinAt(item.id))">
      <template #item.name="{ item }">
        <router-link class="mp-link font-weight-medium" :to="pinAt(item.id)" @click.stop>{{ item.name }}</router-link>
      </template>
      <template #item.pinned="{ item }">
        <!-- A count chip, as the new UI draws it. -->
        <v-chip size="small" variant="tonal">{{ item.count }}</v-chip>
      </template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Pinning rule actions" :itemLabel="item.name">
          <MpMenuItem title="Edit" icon="pencil" :to="pinAt(item.id)" />
          <v-divider class="my-1" />
          <MpMenuItem title="Delete" icon="trash-2" danger @click="doomed = { kind: 'pin', id: item.id }" />
        </MpRowActionsMenu>
      </template>
    </CurTable>

    <CurTable v-else :headers="ruleHeaders" :items="rules" @click:row="(_: Event, { item }: { item: RuleRow }) => router.push(ruleAt(item.id))">
      <template #item.active="{ item }">
        <v-switch v-model="item.rule.active" color="primary" hide-details inset density="compact" :aria-label="`${item.rule.name} is active`" @click.stop />
      </template>
      <template #item.name="{ item }">
        <router-link class="mp-link font-weight-medium" :to="ruleAt(item.id)" @click.stop>{{ item.rule.name }}</router-link>
      </template>
      <template #item.names="{ item }">
        <MpExpandableList :items="item.names" empty-text="—" />
      </template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Merchandising rule actions" :itemLabel="item.rule.name">
          <MpMenuItem title="Edit" icon="pencil" :to="ruleAt(item.id)" />
          <v-divider class="my-1" />
          <MpMenuItem title="Delete" icon="trash-2" danger @click="doomed = { kind: 'rule', id: item.id }" />
        </MpRowActionsMenu>
      </template>
    </CurTable>

    <MpConfirmDialog
      :model-value="!!doomed"
      title="Are you sure to delete?"
      message="Are you sure you want to delete this? Warning: You cannot undo this action."
      confirm-label="Delete"
      danger
      @update:model-value="doomed = null"
      @confirm="remove"
    />
  </CurPage>
</template>

<style scoped>
.rule-search {
  flex: 0 1 var(--mp-component-toolbar-searchWidth);
  min-width: var(--mp-component-toolbar-searchMinWidth);
}
</style>
