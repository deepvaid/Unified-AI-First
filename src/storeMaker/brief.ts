// The brief: what Da Vinci knows about the store a merchant wants, stage by stage, and what
// it still has to ask. "Your brief" on the page is this, drawn. Pure types and rules; the
// words Da Vinci says are in conversation.ts, the brand itself in brand.ts.

import type { Brand } from './brand.ts'
import type { Feel, ShopKind } from './looks.ts'

/** The three parts of a brief, in order. */
export const STAGES = ['brand', 'catalog', 'store'] as const
export type Stage = (typeof STAGES)[number]
export type StageState = 'done' | 'now' | 'later'

/** What Da Vinci can ask for, in the order it asks. Never two at once. */
export type Question = 'goods' | 'name' | 'audience' | 'look' | 'approve'

export interface BriefPhoto {
  id: string
  /** The file's name, as the merchant knows it. */
  name: string
  /** A small JPEG data URL: photos are shrunk before they are kept. */
  url: string
  /** The colours it is remembered by, strongest first. */
  colors: string[]
}

export interface Turn {
  id: string
  by: 'merchant' | 'davinci'
  text: string
  /** Photos sent with the message. */
  photoIds?: string[]
  /** The brand as it was when Da Vinci showed it here: a later change leaves this card as it was. */
  brand?: Brand
}

export interface StoreBrief {
  id: string
  accountId: string
  createdAt: string
  updatedAt: string
  /** The merchant's first message, as typed. */
  idea: string
  kind: ShopKind
  /** What it sells in a few words: "fizzy energy tablets". Empty until the merchant has said. */
  product: string
  name: string | null
  audience: string | null
  /** The feel the merchant asked for, in words or by a button; null while Da Vinci may choose. */
  feel: Feel | null
  /** What they said about the look, in their own words. The AI reads it; the rules take the feel and colours from it. */
  wish: string
  photos: BriefPhoto[]
  /** The colours found in the photos, strongest first. */
  photoColors: string[]
  /** What Da Vinci offers as answers: names for a shop without one, and who might buy. */
  ideas: { names: string[]; buyers: string[] }
  /** The question waiting for an answer; null while nothing is asked. */
  asking: Question | null
  /** Questions already answered or left to Da Vinci. One is never asked twice. */
  settled: Question[]
  brand: Brand | null
  /** Which look of the list the brand is on, so "Try another look" moves on. */
  lookIndex: number
  done: Stage[]
  turns: Turn[]
}

/** What Da Vinci needs before it can draw a brand. The look is not asked for when photos or words already gave it. */
export function nextQuestion(brief: StoreBrief): Question | null {
  const open = (question: Question) => !brief.settled.includes(question)
  if (!brief.product && open('goods')) return 'goods'
  if (!brief.name && open('name')) return 'name'
  if (!brief.audience && open('audience')) return 'audience'
  if (!brief.brand && !brief.feel && !brief.photoColors.length && open('look')) return 'look'
  return brief.brand && !brief.done.includes('brand') ? 'approve' : null
}

/** Where a stage stands: the first one not done is the one being worked on. */
export function stageState(brief: Pick<StoreBrief, 'done'>, stage: Stage): StageState {
  if (brief.done.includes(stage)) return 'done'
  return STAGES.find((each) => !brief.done.includes(each)) === stage ? 'now' : 'later'
}

/** What the brief is called in a list: the shop's name, or what it sells. */
export function briefTitle(brief: Pick<StoreBrief, 'name' | 'product' | 'idea'>): string {
  if (brief.name) return brief.name
  const words = brief.product || brief.idea
  return words.charAt(0).toUpperCase() + words.slice(1)
}
