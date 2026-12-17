<script setup lang="ts">
// Merchandising › Default Merchandising — live …/smart-collections/default-merchandising
// (docs/current-app/specs/merchandising-unified.md). Live's row: the tabs Pinning and Merchandising
// Rules (`?tab=merchandising`), Promo Cards "Coming soon", the search by collection name and Add New
// Rule. Live's store has no rules, so the rows' actions (Edit, Delete) are from the app's wording.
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
import { collectionName, useMerchPage, type MerchRule, type PinRule } from '../../../merch'

const { route, merch, trail, rulesAt } = useMerchPage()
const router = useRouter()
const { success } = useToast()

const TABS = [
  { key: 'pinning', label: 'Pinning' },
  { key: 'merchandising', label: 'Merchandising Rules' },
]
const tab = computed({
  get: () => (route.query.tab === 'merchandising' ? 'merchandising' : 'pinning'),
  set: (key: string) => { router.replace({ query: key === 'merchandising' ? { tab: key } : {} }) },
})

const search = ref('')
const named = (ids: string[]) => {
  const text = search.value.trim().toLowerCase()
  return !text || ids.some((id) => collectionName(merch, id).toLowerCase().includes(text))
}
const pins = computed(() => merch.pinning.filter((rule) => named([rule.collectionId])))
const rules = computed(() => merch.rules.filter((rule) => named(rule.collectionIds)))

const pinHeaders = [
  { title: 'Collection', key: 'collection', sortable: false },
  { title: 'Pinned Products', key: 'pinned', sortable: false, align: 'end' as const },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const ruleHeaders = [
  { title: 'Active', key: 'active', sortable: false },
  { title: 'Rule Title', key: 'name', sortable: false },
  { title: 'Collections', key: 'collections', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const pinAt = (rule: PinRule) => `${rulesAt}/pinning/${rule.id}/edit`
const ruleAt = (rule: MerchRule) => `${rulesAt}/merch-rule/${rule.id}/edit`

const doomed = ref<{ kind: 'pin' | 'rule'; id: string } | null>(null)
function remove() {
  if (!doomed.value) return
  const { kind, id } = doomed.value
  if (kind === 'pin') merch.pinning = merch.pinning.filter((rule) => rule.id !== id)
  else merch.rules = merch.rules.filter((rule) => rule.id !== id)
  success(kind === 'pin' ? 'Pinning rule successfully deleted' : 'Merchandising rule successfully deleted')
  doomed.value = null
}
</script>

<template>
  <CurPage title="Default Merchandising" :breadcrumb="trail('Smart Collections', 'Default Merchandising')">
    <template #tabs>
      <MpFilterTabs v-model="tab" :tabs="TABS" ariaLabel="Rule type" />
      <span class="d-inline-flex align-center ga-2 text-disabled text-body-2 font-weight-medium" aria-disabled="true">
        Promo Cards
        <v-chip size="small" color="success" variant="tonal">Coming soon</v-chip>
      </span>
      <v-spacer />
      <!-- No label and no message line: a search in the tab row, named by its placeholder. -->
      <v-text-field v-model="search" class="rule-search" placeholder="Search rules" aria-label="Search rules" prepend-inner-icon="search" hide-details clearable>
        <template #append-inner><InfoTip text="Type a collection name to find all rules applied to it." about="Search rules" /></template>
      </v-text-field>
      <v-btn color="primary" variant="flat" :to="`${rulesAt}/create`">Add New Rule</v-btn>
    </template>

    <CurTable v-if="tab === 'pinning'" :headers="pinHeaders" :items="pins" @click:row="(_: Event, { item }: { item: PinRule }) => router.push(pinAt(item))">
      <template #item.collection="{ item }">
        <router-link class="mp-link font-weight-medium" :to="pinAt(item)" @click.stop>{{ collectionName(merch, item.collectionId) }}</router-link>
      </template>
      <template #item.pinned="{ item }">{{ item.pinned.length }}</template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Pinning rule actions" :itemLabel="collectionName(merch, item.collectionId)">
          <MpMenuItem title="Edit" icon="pencil" :to="pinAt(item)" />
          <v-divider class="my-1" />
          <MpMenuItem title="Delete" icon="trash-2" danger @click="doomed = { kind: 'pin', id: item.id }" />
        </MpRowActionsMenu>
      </template>
    </CurTable>

    <CurTable v-else :headers="ruleHeaders" :items="rules" @click:row="(_: Event, { item }: { item: MerchRule }) => router.push(ruleAt(item))">
      <template #item.active="{ item }">
        <v-switch v-model="item.active" color="primary" hide-details inset density="compact" :aria-label="`${item.name} is active`" @click.stop />
      </template>
      <template #item.name="{ item }">
        <router-link class="mp-link font-weight-medium" :to="ruleAt(item)" @click.stop>{{ item.name }}</router-link>
      </template>
      <template #item.collections="{ item }">
        <MpExpandableList :items="item.collectionIds.map((id: string) => collectionName(merch, id))" empty-text="—" />
      </template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Merchandising rule actions" :itemLabel="item.name">
          <MpMenuItem title="Edit" icon="pencil" :to="ruleAt(item)" />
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
