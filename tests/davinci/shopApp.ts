// The app with Da Vinci in it, for goodsApp.test.ts and draftsApp.test.ts: say something, read the whole answer, press its card's button.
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
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useCopilotStore } = await import('@/stores/useCopilot')
const { useMarketplacesStore } = await import('@/stores/useMarketplaces')
const { useRbacStore } = await import('@/stores/useRbac')
const { useSalesChannelsStore } = await import('@/stores/useSalesChannels')
const { useDaVinciContext } = await import('@/composables/useDaVinciContext')
const { useDaVinciResponder } = await import('@/composables/useDaVinciResponder')
type JobCardProps = import('../../src/davinci/jobs/card.ts').JobCardProps

/** The app as it starts. `keep`: with what the browser has kept, as after a reload. */
export async function open({ account = '2000290', keep = false }: { account?: string; keep?: boolean } = {}) {
  if (!keep) memory.clear()
  const app = createApp({})
  app.use(createPinia()).use(router)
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
    /** Everything a job here can change. */
    const all = () => JSON.stringify([commerce.products, commerce.draftOrders, commerce.stocktakes, commerce.stockHistory])
    return { say, press, commerce, copilot, product, stock, all, rbac: useRbacStore(), channels: useSalesChannelsStore(), marketplaces: useMarketplacesStore(), context: useDaVinciContext() }
  })
}
export type App = Awaited<ReturnType<typeof open>>
/** Somebody with one role. */
export function as({ rbac }: App, roleId: string, name = 'Cara Counter') {
  rbac.users.push({ ...rbac.users[1]!, id: 'user-test', name, email: 'cara@example.com', roleIds: [roleId], status: 'active' } as never)
  rbac.currentUserId = 'user-test'
}
export const GLIDE = 1003
