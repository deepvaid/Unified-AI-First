// The blocks an email content is made of: what a new block says, and what an email starts with.
// Pure, so node:test runs it (tests/marketing/).

export const EMAIL_BLOCK_TYPES = ['title', 'paragraph', 'list', 'image', 'button', 'products', 'divider', 'spacer', 'social', 'html'] as const
export type EmailBlockType = (typeof EMAIL_BLOCK_TYPES)[number]

export interface EmailBlock {
  id: string
  type: EmailBlockType
  text: string
  /** A list's lines, or the ids of the products a products block shows. */
  items: string[]
  alt: string
  label: string
  url: string
  height: number
  align: 'left' | 'center' | 'right'
  /** The picture an image block shows. None until one is chosen. */
  src?: string
}

/** The most products one row of an email has room for. */
export const MAX_EMAIL_PRODUCTS = 3

/** A new block for an email that has these ones: its id is none of theirs. */
export function newBlock(type: EmailBlockType, others: readonly EmailBlock[]): EmailBlock {
  const id = `b${1 + Math.max(0, ...others.map((block) => Number(block.id.slice(1)) || 0))}`
  const base: EmailBlock = { id, type, text: '', items: [], alt: '', label: '', url: '', height: 24, align: 'left' }
  switch (type) {
    case 'title': return { ...base, text: 'Your headline here', align: 'center' }
    case 'paragraph': return { ...base, text: 'Write a short, friendly paragraph to introduce this email.' }
    case 'list': return { ...base, items: ['First point', 'Second point', 'Third point'] }
    case 'image': return { ...base, alt: 'Hero image' }
    case 'button': return { ...base, label: 'Shop now', url: 'https://', align: 'center' }
    case 'html': return { ...base, text: '<!-- custom HTML -->' }
    default: return base
  }
}

/**
 * A headline, a paragraph and a button: with the words given, else the ones a new block has. A picture
 * leads it and products follow it when they are given.
 */
export function startingBlocks(words: { headline?: string; text?: string; button?: string; image?: string; imageAlt?: string; products?: string[] } = {}): EmailBlock[] {
  const blocks: EmailBlock[] = []
  const add = (type: EmailBlockType, own: Partial<EmailBlock> = {}) => { blocks.push({ ...newBlock(type, blocks), ...own }) }
  if (words.image) add('image', { src: words.image, alt: words.imageAlt ?? '' })
  add('title', words.headline ? { text: words.headline } : {})
  add('paragraph', words.text ? { text: words.text } : {})
  add('button', words.button ? { label: words.button } : {})
  if (words.products?.length) add('products', { items: words.products })
  return blocks
}
