import { ref } from 'vue'
import type { RouteLocationNormalized, Router } from 'vue-router'

/** The queries that say which record a page shows. Any other query is a view of it: a tab, a filter, a step. */
const RECORD_QUERIES = ['id', 'formId', 'template']

const recordOf = (route: RouteLocationNormalized) =>
  JSON.stringify([route.name, route.params, RECORD_QUERIES.map((key) => route.query[key] ?? null)])

/** Whether going from one address to the other opens another record, or the same one in another account. */
export const opensAnotherRecord = (to: RouteLocationNormalized, from: RouteLocationNormalized) => recordOf(to) !== recordOf(from)

/**
 * The `:key` of a page's router-view. Vue keeps a page whose route or component stays the same, and a
 * form that was filled for one record or account would then be saved over another: a new key starts it afresh.
 */
export const pageKey = ref(0)

/**
 * Counts a new page for each record that is opened. A page that puts another address in the place of
 * its own (`router.replace`: a wizard naming the draft it has just saved) is still the same page.
 */
export function countPages(router: Router) {
  let place: unknown
  router.afterEach((to, from, failure) => {
    if (failure) return
    const { position } = router.options.history.state
    if (position !== place && !to.meta.samePage && opensAnotherRecord(to, from)) pageKey.value++
    place = position
  })
}
