<script setup lang="ts">
import { computed } from 'vue'
import EmailThumb from '@/components/marketing/EmailThumb.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useCampaignsStore } from '@/stores/useCampaigns'
import { useContentStore } from '@/stores/useContent'
import { calendarDay } from '@/utils/displayDate'
import DvAnswerCard from './DvAnswerCard.vue'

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
const content = useContentStore()

const live = computed(() => (props.draftId == null ? undefined : campaigns.getCampaign(props.draftId)))
/** The email it sends, once one was chosen in the builder. A new draft has none, and says so. */
const email = computed(() => live.value && content.emailsOf(live.value)[0]?.blocks)

/** "Email to VIP Customer Circle · 312 contacts" */
const to = (audience: string, size: number | null) => [`${props.channel} to ${audience}`, size == null ? '' : `${size.toLocaleString('en-US')} contacts`].filter(Boolean).join(' · ')

/**
 * The campaign as it stands now. Its name, subject, audience and status can be changed in the builder while this
 * card stays in the conversation, and the card kept showing the first ones. `props` are what was drafted: they
 * show for a campaign that is gone, or made in another account.
 */
const shown = computed(() => {
  const now = live.value
  if (!now) return { ...props, to: to(props.audience, props.audienceSize), isDraft: props.status === 'Draft' }
  const isDraft = now.status === 'Draft'
  return {
    name: now.name,
    subject: now.config?.subject || 'No subject yet',
    to: to(now.listName, now.listName === props.audience ? props.audienceSize : null),
    sendTime: isDraft ? props.sendTime : (now.sentDate ? calendarDay(now.sentDate) : now.status),
    status: now.status,
    remaining: isDraft ? props.remaining : [],
    isDraft,
  }
})

/** "sending domain, email content": what the draft still lacks, less what the rows above say already. */
const left = computed(() => shown.value.remaining
  .filter((item) => item !== 'Send time' && !(email.value && item === 'Email content'))
  .map((item) => item.charAt(0).toLowerCase() + item.slice(1)).join(', '))
</script>

<template>
  <DvAnswerCard :title="shown.name" :meta="shown.to">
    <template #title-append><MpStatusChip :status="shown.status" type="campaign" size="sm" /></template>

    <EmailThumb v-if="email" :blocks="email" class="campaign-card__email" />
    <dl class="mp-label-value mp-label-value--inline">
      <div><dt>Subject</dt><dd>{{ shown.subject }}</dd></div>
      <div><dt>Send time</dt><dd>{{ shown.sendTime }}</dd></div>
    </dl>
    <p v-if="left" class="campaign-card__left">Still to review: {{ left }}</p>

    <template #actions>
      <v-btn color="primary" variant="flat" size="small" @click="emit('review')">
        {{ shown.isDraft ? 'Review editable draft' : 'Open campaign' }}
      </v-btn>
      <v-btn v-if="shown.isDraft" variant="text" size="small" class="px-2 ms-n2" @click="emit('change')">Change brief</v-btn>
    </template>
  </DvAnswerCard>
</template>

<style scoped>
.mp-label-value dd {
  font-weight: var(--mp-fontWeight-regular);
}

.campaign-card__email {
  margin-bottom: var(--mp-space-14);
}

.campaign-card__left {
  margin: var(--mp-space-12) 0 0;
  font-size: var(--mp-fontSize-13);
  line-height: var(--mp-lineHeight-snug);
  color: var(--on-surface-muted);
}
</style>
