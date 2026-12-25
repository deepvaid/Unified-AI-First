// What Da Vinci says aloud with a card, where it is not the words in the bubble. Plain, calm and direct: the
// personality lives in the voice performance, not in the wording. Each line keeps the meaning of the bubble
// and claims only what Da Vinci does (it drafts and guides; it does not send).
export const productSpeech = (title: string) => `Here's a product description draft for ${title}.`
export const segmentSpeech = (name: string, estimatedSize: number) =>
  `Your ${name} segment is ready — about ${estimatedSize.toLocaleString('en-US')} contacts.`
export const fallbackSpeech =
  'I can help you run campaigns, draft product copy, report on revenue, or build segments. What do you need?'
