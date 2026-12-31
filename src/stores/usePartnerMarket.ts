import { defineStore } from 'pinia'
import { computed } from 'vue'
import type { Installs } from '@/partners/visitor'
import { VISITOR, monthlyCharge, startingInstalls, withStore, withVisitorReview } from '@/partners/visitor'
import { usePartnerNetwork } from './usePartnerNetwork'

/** The merchant's side of the partner portal: the apps its store has, and the reviews it writes (rules: src/partners/visitor.ts). */
export const usePartnerMarket = defineStore('partnerMarket', () => {
  const network = usePartnerNetwork()

  const installs = computed<Installs>(() => network.book.installs ?? startingInstalls(network.now))
  const installed = computed(() => network.apps.filter(({ app }) => installs.value[app.id]))
  const charge = computed(() => monthlyCharge(installed.value.map(({ app }) => app), installs.value))
  const keep = (next: Installs) => { network.book = { ...network.book, installs: next } }

  /** Installs an app on a plan, or moves it to another one. The maker sees one store more on that plan. */
  function install(appId: string, planId: string) {
    const before = installs.value[appId]
    if (before?.planId === planId) return
    network.changeApp(appId, (app) => withStore(before ? withStore(app, before.planId, -1) : app, planId, 1))
    keep({ ...installs.value, [appId]: { planId, since: before?.since ?? network.today() } })
  }
  function remove(appId: string) {
    const before = installs.value[appId]
    if (!before) return
    network.changeApp(appId, (app) => withStore(app, before.planId, -1))
    const { [appId]: _removed, ...rest } = installs.value
    keep(rest)
  }

  const mayReviewApp = (appId: string) => !!installs.value[appId]
  const mayReviewAgency = (companyId: string) => (VISITOR.agencies as readonly string[]).includes(companyId)
  const reviewApp = (appId: string, rating: number, text: string) =>
    network.changeApp(appId, (app) => ({ ...app, reviews: withVisitorReview(app.reviews, rating, text, network.today()) }))
  const reviewAgency = (companyId: string, rating: number, text: string) =>
    network.changeProfile(companyId, (profile) => ({ ...profile, reviews: withVisitorReview(profile.reviews, rating, text, network.today()) }))

  return { installs, installed, charge, install, remove, mayReviewApp, mayReviewAgency, reviewApp, reviewAgency }
})
