// What every page of a web store's admin starts from: the store its address names, what that store
// holds (kit/storeContent.ts) and the store's own addresses. The shell (shell/StoreShell.vue) draws a
// page only for a store that exists and starts it afresh for another store, so nothing here waits.
import { useRoute } from 'vue-router'
import { cur } from '../paths'
import { useStoreAdmin } from './storeContent'
import { WEB_STORES, webStore } from './stores'

export function useStorePage() {
  const route = useRoute()
  const store = webStore(route.params.storeId) ?? WEB_STORES[0]!
  const at = (path: string) => cur(`/commerce/${String(route.params.accountId)}/stores/${store.number}/${path}`)
  return { route, store, admin: useStoreAdmin(store), at }
}
