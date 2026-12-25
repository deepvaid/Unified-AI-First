// Where the target app's Chatbots screens link while they are shown in the replica (the product
// owner's ask, 17 Dec 2026: the same Chatbots flow as the target's): the replica's own addresses, so
// nothing leaves /current. "View plans" opens the plans of an account someone signed up for; the live
// accounts have no plans page, so there it opens Settings.
import type { Ref } from 'vue'
import type { ChatbotLinks } from '@/composables/useChatbotLinks'
import { cur } from '../paths'

export function currentChatbotLinks(currentAccount: Readonly<Ref<string>>, signedUp: (accountId: string) => boolean): ChatbotLinks {
  // /davinci/chatbots has no account parameter. Use the account that opened the menu.
  const base = (accountId = currentAccount.value) => cur(`/accounts/${accountId}/chatbot`)
  return {
    list: (accountId) => accountId === '2000290' ? cur('/davinci/chatbots') : base(accountId),
    archived: (accountId) => `${base(accountId)}/archived`,
    conversations: (accountId, id) => `${base(accountId)}/${id}/conversations`,
    builder: (accountId, id, section) => ({ path: `${base(accountId)}/${id}`, query: section ? { section } : undefined }),
    plans: (accountId = currentAccount.value) => cur(`/accounts/${accountId}/${signedUp(accountId) ? 'plans' : 'settings'}`),
  }
}
