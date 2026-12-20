import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { TradeApplication } from '@/b2b/applications'
import { emptyRecords, type CompanyRecords } from '@/b2b/accounts'
import { torqlineTradeApplications, type ReviewStage } from '@/storefront/torqlineDemo'
import { localDateKey } from '@/maropay/model'

// Rewind the seeded company's application without changing saved trade data or login.
// Each stop also works when entered directly after reload or when a task was skipped.
export const useTradeReplay = defineStore('tradeReplay', () => {
  const apps = ref<TradeApplication[] | null>(null)
  const records = ref<Record<string, CompanyRecords>>({})
  const email = ref<string | null>(null)
  const reviewStage = ref<ReviewStage>()
  const draft = ref<TradeApplication>()
  const channel = 'torqline-demo'

  function show(stage?: ReviewStage) {
    reviewStage.value = stage
    draft.value = undefined
    email.value = null
    records.value = {}
    if (!stage) {
      apps.value = null
      return
    }
    const date = localDateKey(Date.now())
    const sample = torqlineTradeApplications(date, stage)
    if (stage === 'apply' || stage === 'validation' || stage === 'verify') draft.value = torqlineTradeApplications(date, 'pending')[0]
    else if (stage === 'pending' || stage === 'reply' || stage === 'approval' || stage === 'rejected') {
      email.value = sample.find(a => a.number === (stage === 'rejected' ? 4005 : 4004))!.applicant.email
    }
    const previous = apps.value
    apps.value = sample.map(item => {
      const prior = previous?.find(a => a.id === item.id)
      return prior && prior.status === item.status && prior.infoRequests.length === item.infoRequests.length ? prior : item
    })
    records.value = { [channel]: emptyRecords() }
  }
  return { reviewStage, apps, records, draft, email, channel, show }
})
