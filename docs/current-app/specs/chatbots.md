# Chatbots

18 Dec 2026, `2000290`, read-only accessibility inspection. DaVinci AI → Chatbots opened
`/davinci/chatbots`. The list had Filter set to All, Create New Chatbot, and columns
Store, Store URL, Status, Created On, Last Modified, Actions. No create action or status
change was tested. Customer rows and store URLs are not evidence to reproduce.

**Prototype override, 18 Dec:** The owner requested the future prototype’s full Chatbots
flow. Both list addresses mount [ChatbotList](../../../src/views/Service/ChatbotList.vue)
with its own demo data, plan limits, status tabs, search, conversations, archive and creation
drawer. This replaces the six-column replica. The following steps are local, not UAT evidence:

1. Choose **Create New Chatbot**. A store name is required; whitespace alone does not count.
   Store URL is optional. Cancel adds nothing and reopening clears the form.
2. **Create & customize** adds an Inactive chatbot with zero conversations. The shared
   [builder](../../../src/views/Service/ChatbotBuilder.vue) opens on **Appearance** with a
   live preview. **Publish Chatbot** shows installation instructions; the prototype does
   not install anything.
3. **Back to Chatbots** returns to the originating account’s list. Open a row or choose
   Edit for **Knowledge base** when entitled. The conversation count opens the conversation
   list. Archived chatbots can be restored. New standalone demo chatbots reset on reload.

For `2002172`, the 15 Dec menu had no Chatbots. The owner-requested 17 Dec entry to
`/accounts/2002172/chatbot` remains, as do the archive, conversation and builder deep links
for both accounts. ID-less routes inherit the last account in this visit. Entering an
ID-less URL in a fresh tab still uses the replica default, `2002172`.
