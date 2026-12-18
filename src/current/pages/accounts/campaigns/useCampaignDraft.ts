// What both campaign wizards do with a campaign: Save keeps it in Email Campaigns as a draft, sending
// or scheduling keeps it as that, and leaving with unsaved changes asks first. It lasts for the visit.
import { computed, ref } from 'vue'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import { SAMPLE_TODAY, liveDateTime } from '../../../kit/seed'
import { campaignRows, type CampaignRow, type CampaignStatus } from './data'

export function useCampaignDraft(form: { name: string }, facts: () => Pick<CampaignRow, 'kind' | 'contacts'>) {
  const { success } = useToast()
  let row: CampaignRow | null = null
  const saved = ref('')
  const dirty = computed(() => !!form.name.trim() && JSON.stringify(form) !== saved.value)

  function keep(status: CampaignStatus) {
    const now = liveDateTime(SAMPLE_TODAY)
    const name = form.name.trim()
    if (!row) {
      row = { id: Math.max(...campaignRows.map((r) => r.id)) + 1, name, contacts: 0, status, kind: 'regular', sentAt: '--', updatedAt: now, age: 0 }
      campaignRows.unshift(row)
    }
    Object.assign(row, { ...facts(), name, status, sentAt: status === 'Sent' ? now : '--', updatedAt: now })
    saved.value = JSON.stringify(form)
    // A draft's confirmation is the footer's caption: a toast would sit on the footer's buttons.
    if (status !== 'Draft') success(`${name} is ${status.toLowerCase()}.`)
  }
  const savedNote = computed(() => (saved.value && !dirty.value ? 'Saved as a draft' : undefined))
  const guard = useDirtyLeaveGuard(dirty, {
    title: 'Leave this campaign?', message: 'What you entered since the last save is lost.', confirmLabel: 'Leave',
  })
  return { dirty, keep, save: () => keep('Draft'), savedNote, guard }
}
