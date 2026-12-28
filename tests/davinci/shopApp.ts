// The app with Da Vinci in it, for goodsApp, draftsApp and exactApp.test.ts: say something, read the whole answer, press its card's button.
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)
register('../support/bareRouter.mjs', import.meta.url)

/** What the browser keeps. */
export const memory = new Map<string, string>()
const localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, String(value)) },
  removeItem: (key: string) => { memory.delete(key) },
  key: (index: number) => [...memory.keys()][index] ?? null,
  get length() { return memory.size },
  clear: () => memory.clear(),
}
Object.assign(globalThis, { localStorage, sessionStorage: localStorage, window: Object.assign(new EventTarget(), { localStorage, sessionStorage: localStorage }), fetch: async () => { throw new Error('no network') } })

export const { createApp, nextTick } = await import('vue')
const { createPinia } = await import('pinia')
const { default: router } = await import('@/router')
const { useCampaignsStore } = await import('@/stores/useCampaigns')
const { useCdpEntitiesStore } = await import('@/stores/useCdpEntities')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useContactsStore } = await import('@/stores/useContacts')
const { useCopilotStore } = await import('@/stores/useCopilot')
const { useMarketplacesStore } = await import('@/stores/useMarketplaces')
const { useRbacStore } = await import('@/stores/useRbac')
const { useSalesChannelsStore } = await import('@/stores/useSalesChannels')
const { useSmsStore } = await import('@/stores/useSms')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { usePlgStore } = await import('@/stores/usePlg')
const { useSubscriptionsStore } = await import('@/stores/useSubscriptions')
const { useTradeAccountsStore } = await import('@/stores/useTradeAccounts')
const { useDaVinciContext } = await import('@/composables/useDaVinciContext')
const { useDaVinciResponder } = await import('@/composables/useDaVinciResponder')
type JobCardProps = import('../../src/davinci/jobs/card.ts').JobCardProps

/** The app as it starts. `keep`: with what the browser has kept, as after a reload. */
export async function open({ account = '2000290', keep = false, trial = false }: { account?: string; keep?: boolean; /** A free trial with a store, and nothing in it. */ trial?: boolean } = {}) {
  if (!keep) memory.clear()
  const app = createApp({})
  app.use(createPinia()).use(router)
  if (trial) {
    account = usePlgStore().createTrialAccount({ firstName: '', lastName: '', email: 'sam@example.com', companyName: 'Birch Supply', ownerName: null })
    useAccountsStore().switchTo(account)
    useDemoStores().createTrialStore(account, 'Birch Supply')
  }
  await router.push({ name: 'Products', params: { accountId: account } })
  return app.runWithContext(() => {
    const responder = useDaVinciResponder()
    const copilot = useCopilotStore()
    copilot.messages.splice(0)
    /** A message as somebody sends it, and the whole answer. */
    async function say(text: string) {
      copilot.messages.push({ id: `u${copilot.messages.length}`, role: 'user', text } as never)
      const plan = responder.plan(text)
      const { message, speech } = await responder.reply(plan, text, {})
      copilot.messages.push(message)
      const parts = (message.componentData ?? []).flatMap((part) => (part.type === 'intentCards' ? [part.props as { cards?: Array<{ type: string; props: JobCardProps }>; quickReplies?: Array<{ label: string; value: string }> }] : []))
      const card = parts.flatMap(({ cards = [] }) => cards).find(({ type }) => type === 'job')
      return { lane: plan.lane, text: message.text, speech, about: message.about, card: card?.props as JobCardProps, held: card, chips: parts.flatMap(({ quickReplies = [] }) => quickReplies) }
    }
    const press = (answer: { held?: unknown }, action: 'confirm' | 'undo' = 'confirm') => responder.intents.performCardAction(answer.held as never, action)
    const commerce = useCommerceStore()
    const product = (id: number) => commerce.products.find((entry) => entry.id === id)!
    const stock = (id: number) => commerce.productStock(product(id))
    /** The same app, in another account. */
    const goTo = (id: string) => { useAccountsStore().switchTo(id); return router.push({ name: 'Products', params: { accountId: id } }) }
    /** Everything a job here can change. */
    const all = () => JSON.stringify([commerce.products, commerce.draftOrders, commerce.stocktakes, commerce.stockHistory])
    /** What a page asks of the plan: the router of a test has the pages without it. */
    const asks = (page: string, cloud?: string) => { router.getRoutes().find(({ name }) => name === page)!.meta.requires = cloud as never }
    const marketing = { campaigns: useCampaignsStore(), sms: useSmsStore(), contacts: useContactsStore(), cdp: useCdpEntitiesStore() }
    return { say, press, goTo, ...marketing, asks, plan: responder.plan, trade: useTradeAccountsStore(), subscriptions: useSubscriptionsStore(), commerce, copilot, product, stock, all, rbac: useRbacStore(), channels: useSalesChannelsStore(), marketplaces: useMarketplacesStore(), context: useDaVinciContext() }
  })
}
export type App = Awaited<ReturnType<typeof open>>
/** Somebody with one role. */
export function as({ rbac }: App, roleId: string, name = 'Cara Counter') {
  const id = name === 'Cara Counter' ? 'user-test' : `user-${name}`
  rbac.users.push({ ...rbac.users[1]!, id, name, email: `${id.replace(/\W/g, '')}@example.com`, roleIds: [roleId], status: 'active' } as never)
  rbac.currentUserId = id
}
export const GLIDE = 1003
