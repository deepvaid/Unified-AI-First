<script setup lang="ts">
import { computed } from 'vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useCampaignsStore } from '@/stores/useCampaigns'

const props = withDefaults(defineProps<{
  name: string
  subject: string
  audience: string
  audienceSize: number
  sendTime: string
  channel: string
  status?: string
  draftId?: number
  remaining?: string[]
}>(), {
  status: 'Draft',
  draftId: undefined,
  remaining: () => [],
})

const emit = defineEmits<{
  review: []
  change: []
}>()

const campaigns = useCampaignsStore()

/**
 * The campaign as it stands now. Its name, subject, audience and status can be changed in the builder while this
 * card stays in the conversation, and the card kept showing the first ones. `props` are what was drafted: they
 * show for a campaign that is gone, or made in another account.
 */
const shown = computed(() => {
  const live = props.draftId == null ? undefined : campaigns.getCampaign(props.draftId)
  if (!live) return { ...props, isDraft: props.status === 'Draft' }
  const isDraft = live.status === 'Draft'
  return {
    name: live.name,
    subject: live.config?.subject || 'No subject yet',
    audience: live.listName,
    audienceSize: live.listName === props.audience ? props.audienceSize : null,
    sendTime: isDraft ? props.sendTime : (live.sentDate ?? live.status),
    status: live.status,
    remaining: isDraft ? props.remaining : [],
    isDraft,
  }
})
</script>

<template>
  <v-card flat border rounded="lg" class="campaign-card">
    <v-card-text class="pa-4">
      <div class="d-flex align-center ga-2 mb-3">
        <v-avatar size="32" color="primary" variant="tonal">
          <v-icon size="18">file-pen-line</v-icon>
        </v-avatar>
        <div class="campaign-card__title">
          <div class="text-subtitle-2 font-weight-bold">{{ shown.name }}</div>
          <div class="text-caption text-medium-emphasis">{{ shown.isDraft ? 'Editable campaign draft' : 'Email campaign' }}</div>
        </div>
        <v-spacer />
        <MpStatusChip :status="shown.status" type="campaign" size="sm" />
      </div>

      <v-divider class="campaign-card__divider mb-3" />

      <div class="d-flex flex-column ga-2 text-body-2">
        <div class="d-flex align-center ga-2">
          <v-icon size="14" class="text-medium-emphasis">text</v-icon>
          <span class="campaign-card__label text-medium-emphasis">Subject</span>
          <span class="font-weight-medium">{{ shown.subject }}</span>
        </div>
        <div class="d-flex align-center ga-2">
          <v-icon size="14" class="text-medium-emphasis">users</v-icon>
          <span class="campaign-card__label text-medium-emphasis">Audience</span>
          <span class="font-weight-medium">{{ shown.audience }}</span>
          <v-chip v-if="shown.audienceSize != null" size="x-small" variant="tonal" color="primary" class="flex-shrink-0">{{ shown.audienceSize.toLocaleString('en-US') }}</v-chip>
        </div>
        <div class="d-flex align-center ga-2">
          <v-icon size="14" class="text-medium-emphasis">clock</v-icon>
          <span class="campaign-card__label text-medium-emphasis">Send</span>
          <span class="font-weight-medium">{{ shown.sendTime }}</span>
        </div>
        <div class="d-flex align-center ga-2">
          <v-icon size="14" class="text-medium-emphasis">send</v-icon>
          <span class="campaign-card__label text-medium-emphasis">Channel</span>
          <span class="font-weight-medium">{{ channel }}</span>
        </div>
      </div>

      <div v-if="shown.remaining.length" class="campaign-card__remaining d-flex align-start ga-2 pa-3 mt-3">
        <v-icon size="16" color="info">info</v-icon>
        <div class="text-caption">
          <strong>Still to review:</strong> {{ shown.remaining.join(', ') }}
        </div>
      </div>

      <div class="d-flex flex-wrap ga-2 mt-4">
        <v-btn color="primary" variant="flat" size="small" prepend-icon="arrow-up-right" @click="emit('review')">
          {{ shown.isDraft ? 'Review editable draft' : 'Open campaign' }}
        </v-btn>
        <v-btn v-if="shown.isDraft" variant="outlined" size="small" prepend-icon="refresh-cw" @click="emit('change')">
          Change brief
        </v-btn>
      </div>
    </v-card-text>
  </v-card>
</template>

<style scoped>
.campaign-card__divider {
  opacity: 0.4;
}

.campaign-card__title {
  min-width: 0;
}

.campaign-card__label {
  min-width: var(--mp-space-80);
}

.campaign-card__remaining {
  border-radius: var(--mp-radius-12);
  background: rgb(var(--v-theme-surface-variant));
}
</style>
