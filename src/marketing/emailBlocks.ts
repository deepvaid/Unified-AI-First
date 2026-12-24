// The blocks an email content is made of: what a new block says, and what an email starts with.
// Pure, so node:test runs it (tests/marketing/).

export const EMAIL_BLOCK_TYPES = ['title', 'paragraph', 'list', 'image', 'button', 'divider', 'spacer', 'social', 'html'] as const
export type EmailBlockType = (typeof EMAIL_BLOCK_TYPES)[number]

export interface EmailBlock {
  id: string
  type: EmailBlockType
  text: string
  items: string[]
  alt: string
  label: string
  url: string
  height: number
  align: 'left' | 'center' | 'right'
}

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

/** A headline, a paragraph and a button: with the words given, else the ones a new block has. */
export function startingBlocks(words: { headline?: string; text?: string; button?: string } = {}): EmailBlock[] {
  const title = newBlock('title', [])
  const paragraph = newBlock('paragraph', [title])
  const button = newBlock('button', [title, paragraph])
  return [
    { ...title, text: words.headline ?? title.text },
    { ...paragraph, text: words.text ?? paragraph.text },
    { ...button, label: words.button ?? button.label },
  ]
}
