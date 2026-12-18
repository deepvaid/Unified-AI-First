// Where the target app's Chatbots screens link while they are shown in the replica (the product
// owner's ask, 17 Dec 2026: the same Chatbots flow as the target's): the replica's own addresses, so
// nothing leaves /current. The replica has no plans page, so "View plans" opens Settings.
import type { ChatbotLinks } from '@/composables/useChatbotLinks'
import { cur } from '../paths'

export const CURRENT_CHATBOT_LINKS: ChatbotLinks = {
  list: (accountId) => accountId === '2000290' ? cur('/davinci/chatbots') : cur(`/accounts/${accountId}/chatbot`),
  archived: (accountId) => cur(`/accounts/${accountId}/chatbot/archived`),
  conversations: (accountId, id) => cur(`/accounts/${accountId}/chatbot/${id}/conversations`),
  builder: (accountId, id, section) => ({ path: cur(`/accounts/${accountId}/chatbot/${id}`), query: section ? { section } : undefined }),
  plans: (accountId) => cur(`/accounts/${accountId}/settings`),
}
