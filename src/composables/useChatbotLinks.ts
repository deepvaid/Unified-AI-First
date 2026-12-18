// Where the Chatbots screens (the list, the archive, a chatbot's conversations and its builder) send
// someone: one place that says so, so the same screens can sit in another frame. This app links by
// route name. The replica of the current live app (`/current`) shows these screens too and provides
// its own addresses (src/current/kit/chatbotLinks.ts), so a link there stays inside the replica.
import { inject, provide, type InjectionKey } from 'vue'
import type { LocationQueryRaw } from 'vue-router'

/** A link as the router and a page header's back link both take it: an address, a named route or a path with a query. */
export type ChatbotLink =
  | string
  | { name: string; params: Record<string, string>; query?: LocationQueryRaw }
  | { path: string; query?: LocationQueryRaw }

export interface ChatbotLinks {
  list(accountId: string): ChatbotLink
  archived(accountId: string): ChatbotLink
  conversations(accountId: string, id: number): ChatbotLink
  /** A chatbot's builder; `section` opens one of its sections. */
  builder(accountId: string, id: number, section?: string): ChatbotLink
  /** Where the account's plan is changed. */
  plans(accountId: string): ChatbotLink
}

const APP_LINKS: ChatbotLinks = {
  list: (accountId) => ({ name: 'ChatbotList', params: { accountId } }),
  archived: (accountId) => ({ name: 'ChatbotArchived', params: { accountId } }),
  conversations: (accountId, id) => ({ name: 'ChatbotConversations', params: { accountId, id: String(id) } }),
  builder: (accountId, id, section) => ({ name: 'ChatbotBuilder', params: { accountId, id: String(id) }, query: section ? { section } : undefined }),
  plans: (accountId) => ({ name: 'Billing', params: { accountId } }),
}

const CHATBOT_LINKS: InjectionKey<ChatbotLinks> = Symbol('chatbot-links')

/** The Chatbots screens' links: this app's own unless a frame above provides others. */
export const useChatbotLinks = (): ChatbotLinks => inject(CHATBOT_LINKS, APP_LINKS)

/** Give every Chatbots screen below this component other addresses. */
export const provideChatbotLinks = (links: ChatbotLinks): void => provide(CHATBOT_LINKS, links)
