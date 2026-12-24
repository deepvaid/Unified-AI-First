<script setup lang="ts">
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import { CHANGE_NOTES, type ChangeNote } from '@/changeNotes/notes'
import { formatOrderDate } from '@/service/orderSummary'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'

const route = useRoute()
const router = useRouter()
const salesChannels = useSalesChannelsStore()

// Newest first whatever order the file is in; notes of one day keep the order they have there.
const notes = [...CHANGE_NOTES].sort((a, b) => b.date.localeCompare(a.date))

/**
 * Where a note points, in the account being looked at. A note whose page has since been
 * renamed or removed shows as plain text: a link that cannot be resolved would take the row down.
 * So does a note about a store this account does not have (the demo stores are one account's).
 */
function target(note: ChangeNote): RouteLocationRaw | undefined {
  if (!note.to) return undefined
  const channelId = note.to.params?.channelId
  if (channelId && !salesChannels.channelsForAccount(String(route.params.accountId)).some((channel) => channel.id === channelId)) return undefined
  // A page outside an account (the template gallery) takes no account id.
  const inAccount = router.getRoutes().find((page) => page.name === note.to?.name)?.path.includes(':accountId')
  const to = inAccount ? { ...note.to, params: { ...note.to.params, accountId: route.params.accountId } } : note.to
  try {
    router.resolve(to)
    return to
  } catch {
    return undefined
  }
}
</script>

<template>
  <div>
    <MpPageHeader title="What's new" subtitle="Recent changes, newest first" />

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpListRow
        v-for="note in notes"
        :key="note.id"
        variant="divided"
        :eyebrow="note.area"
        :title="note.title"
        :subtitle="note.body"
        :meta="formatOrderDate(note.date)"
        :to="target(note)"
      />
      <MpEmptyState
        v-if="!notes.length"
        icon="megaphone"
        title="No changes listed yet"
        description="Recent changes show up here."
      />
    </v-card>
  </div>
</template>
