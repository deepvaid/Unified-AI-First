<script setup lang="ts">
// The list of a store's pages, blogs or policies: live's three tables differ only in their columns
// and in what a row can do (a policy has no picture or publish date and is never deleted).
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { stamp, type StoreEntry } from '../../../../kit/storeContent'

const props = defineProps<{ nameTitle: string; tableTitle: string; noun: string; policy?: boolean; to: (entry: StoreEntry) => string }>()
const entries = defineModel<StoreEntry[]>({ required: true })
const router = useRouter()

const headers = computed(() => [
  ...(props.policy ? [] : [{ title: 'Image', key: 'imageName', sortable: false }]),
  { title: props.nameTitle, key: 'title', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  ...(props.policy ? [] : [{ title: 'Published At', key: 'publishedAt', sortable: false }]),
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
])
function flip(entry: StoreEntry) {
  entry.status = entry.status === 'Active' ? 'Inactive' : 'Active'
  entry.updatedAt = stamp()
  if (entry.status === 'Active' && !entry.publishedAt) entry.publishedAt = entry.updatedAt
}
const deleting = ref<StoreEntry | null>(null)
function remove() {
  entries.value.splice(entries.value.findIndex((e) => e.id === deleting.value?.id), 1)
  deleting.value = null
}
</script>

<template>
  <CurTable :headers="headers" :items="entries" :title="tableTitle" empty-text="No records found" @click:row="(_: unknown, { item }: { item: StoreEntry }) => router.push(to(item))">
    <template #item.imageName>
      <v-avatar rounded="lg" size="32" color="surface-variant"><v-icon icon="image" size="16" aria-label="No image" /></v-avatar>
    </template>
    <template #item.title="{ item }"><router-link class="mp-link" :to="to(item)" @click.stop>{{ item.title }}</router-link></template>
    <template #item.status="{ item }"><MpStatusChip :status="item.status" type="general" size="sm" /></template>
    <template #item.publishedAt="{ item }"><span class="text-no-wrap">{{ item.publishedAt || '--' }}</span></template>
    <template #item.updatedAt="{ item }"><span class="text-no-wrap">{{ item.updatedAt }}</span></template>
    <template #item.actions="{ item }">
      <div class="d-flex justify-end" @click.stop>
        <MpRowActionsMenu :ariaLabel="`${noun} actions`" :itemLabel="item.title">
          <MpMenuItem title="Update Status" icon="toggle-left" @click="flip(item)" />
          <MpMenuItem title="Edit" icon="pencil" :to="to(item)" />
          <template v-if="!policy">
            <v-divider class="my-1" />
            <MpMenuItem title="Delete" icon="trash-2" danger @click="deleting = item" />
          </template>
        </MpRowActionsMenu>
      </div>
    </template>
  </CurTable>
  <MpConfirmDialog :model-value="!!deleting" danger :title="`Delete ${deleting?.title}?`" :message="`The ${noun.toLowerCase()} is removed from this store.`" confirm-label="Delete" @update:model-value="(open: boolean) => { if (!open) deleting = null }" @confirm="remove" />
</template>
