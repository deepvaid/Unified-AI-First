// A promo campaign's cards. Pure — tests/merchandising/promoCards.test.ts.
//
// In Findify a promo campaign has a title, the search terms (or collections) it shows for, and one
// or more promo cards, each an image with a link, dropped into the results at a position.

export interface PromoCardItem {
  id: string
  /** What the artwork shows, read out to screen readers. */
  label: string
  imageUrl: string
  linkUrl: string
  /** Where in the results grid the card goes, from 1. */
  position: number
}

/** A campaign's cards; one saved before campaigns had cards reads as one card made from its image label. */
export function promoCardItems(card: { id: string; imageLabel: string; cards?: PromoCardItem[] }): PromoCardItem[] {
  if (card.cards && card.cards.length > 0) return card.cards
  return [{ id: `${card.id}-1`, label: card.imageLabel, imageUrl: '', linkUrl: '', position: 1 }]
}

export function blankPromoItem(id: string, position: number): PromoCardItem {
  return { id, label: '', imageUrl: '', linkUrl: '', position }
}

/** Why the campaign cannot be saved yet, or null. */
export function promoFormError(form: { title: string; cards: PromoCardItem[] }): string | null {
  if (form.title.trim() === '') return 'Give the campaign a title'
  if (form.cards.length === 0) return 'Add a promo card'
  if (form.cards.some((c) => c.label.trim() === '')) return 'Describe the artwork of every card'
  if (form.cards.some((c) => !Number.isInteger(c.position) || c.position < 1)) return 'Positions start at 1'
  return null
}
