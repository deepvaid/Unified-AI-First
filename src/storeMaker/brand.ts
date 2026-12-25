// The brand Da Vinci draws from a brief, and how it changes when the merchant pushes it.
// Everything here works without the AI: its answers (aiAnswers.ts) are laid over the brand
// this makes, so a brand is always whole and always readable. Pure.

import { colorName, colorsNamedIn, hueGap, paletteFrom, paletteFromPhotos, readable, shift } from './colors.ts'
import { cleanName, feelIn } from './idea.ts'
import { FEEL_TEXT, KINDS, looksFor, type Corner, type Feel, type Palette } from './looks.ts'
import type { StoreBrief } from './brief.ts'
import { hexToHsl } from '../utils/brandContrast.ts'

export interface Brand {
  name: string
  tagline: string
  audience: string
  /** The feel in words: "Bold, bright and playful". */
  feel: string
  /** How it talks, in a sentence. */
  voice: string
  /** A line it would say, and one it never would. */
  says: string
  avoids: string
  palette: Palette
  headingFont: string
  bodyFont: string
  corner: Corner
  /** Where the colours come from: the merchant's photos, colours they named, or Da Vinci. */
  source: 'photos' | 'words' | 'davinci'
}

/** The colours of a brand worth naming, in the order the card shows them. */
export const SWATCHES = ['main', 'pop', 'soft', 'ink', 'paper'] as const
export type Swatch = (typeof SWATCHES)[number]

export const swatchesOf = (brand: Brand): { job: Swatch; hex: string; name: string }[] =>
  SWATCHES.map((job) => ({ job, hex: brand.palette[job], name: job === 'paper' ? 'Page' : job === 'ink' ? 'Ink' : colorName(brand.palette[job]) }))

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const TAGLINES: Readonly<Record<Feel, (product: string) => string>> = {
  bold: (product) => `Say hello to ${product}.`,
  warm: (product) => `${capital(product)} for every day.`,
  calm: (product) => `${capital(product)}, and a little quiet.`,
  clean: (product) => `${capital(product)}. Nothing extra.`,
  premium: (product) => `${capital(product)}, well chosen.`,
}

type Known = Pick<StoreBrief, 'name' | 'kind' | 'product' | 'audience' | 'feel' | 'photoColors' | 'ideas'>

/** A new light or a new dark: a colour too pale for a button is a page or a band, not the brand's own. */
const strong = (hex: string) => (hexToHsl(hex)?.[2] ?? 1) < 0.86

/** The palette named colours ask for; null when none of them can carry a brand. */
function paletteFromNames(colors: readonly string[], base: Palette): Palette | null {
  const [main, pop] = colors.filter(strong)
  const pale = colors.find((hex) => !strong(hex))
  if (!main) return pale ? readable({ ...base, soft: pale, paper: shift(pale, { lightness: 0.06 }) }) : null
  const palette = paletteFrom(main, pop)
  return pale ? readable({ ...palette, soft: pale }) : palette
}

/** The brand of a brief: look number `index` for what it sells, on the merchant's own colours when they gave some. */
export function brandFor(known: Known, index = 0, colors: readonly string[] = []): Brand {
  const feel = known.feel ?? KINDS[known.kind].feel
  const looks = looksFor(known.kind, feel)
  const look = looks[index % looks.length]!
  const text = FEEL_TEXT[look.feel]
  const named = paletteFromNames(colors, look.palette)
  const fromPhotos = named ? null : paletteFromPhotos(known.photoColors)
  return {
    name: known.name ?? known.ideas.names[0] ?? KINDS[known.kind].names[0],
    tagline: TAGLINES[look.feel](known.product || KINDS[known.kind].goods),
    audience: known.audience ?? known.ideas.buyers[0] ?? KINDS[known.kind].buyers[0],
    feel: text.words,
    voice: text.voice,
    says: text.says,
    avoids: text.avoids,
    palette: named ?? fromPhotos?.palette ?? readable(look.palette),
    headingFont: look.headingFont,
    bodyFont: look.bodyFont,
    corner: look.corner,
    source: named ? 'words' : fromPhotos ? 'photos' : 'davinci',
  }
}

// ── Changes ──────────────────────────────────────────────────────────────────

/** "Try another look": the merchant wants to see something else, not to change this one. */
export const wantsAnotherLook = (text: string): boolean =>
  /\b(?:(?:another|a different|a new|other|next) (?:look|one|style|direction|option|version)|something (?:else|different)|start again|start over|try again|show me more)\b/i.test(text)

const NEW_NAME = /\b(?:(?:call|name) (?:it|us|the (?:shop|store|brand))|(?:change|set) (?:the |our |its )?name to|rename (?:it |us |the (?:shop|store|brand) )?(?:to|as)?|(?:the |our |its )?name (?:is|should be))\s+["“']?([^"”.!?\n]+?)["”']?(?=\s+(?:instead|please|and (?:make|use|change)|but)\b|[.!?\n]|$)/i

/** Reads like a request about the brand, said while the talk is of products: "make the colors bolder", "call the shop Oddfire". */
export const aboutBrand = (text: string): boolean =>
  /\b(looks?|colou?rs?|brand(?:ing)?|logo|fonts?|lettering|letters|tagline|slogan|vibe|palette|corners?|headings?)\b/i.test(text)
  || /^\W*(?:can you |could you |please )*(?:make (?:it|everything)(?: (?:a bit|a little|much))? )?(?:bolder|calmer|brighter|darker|lighter|warmer|cooler|punchier|softer|more (?:playful|premium|modern|natural|colou?rful))\b/i.test(text)
  || (/\b(?:make|turn|paint|do) (?:it|everything|the (?:shop|store|page|site))\b/i.test(text) && colorsNamedIn(text).length > 0)
  || wantsAnotherLook(text) || NEW_NAME.test(text)

const MOVES: readonly { word: RegExp; said: string; by: { saturation?: number; lightness?: number } }[] = [
  { word: /\b(punch(?:y|ier)|bright(?:er)?|bold(?:er)?|loud(?:er)?|vivid|stronger|pop(?:s|pier)? more|more (?:pop|colou?r|energy|punch|vibrant|vivid))\b/i, said: 'punchier', by: { saturation: 0.22 } },
  { word: /\b(calm(?:er)?|soft(?:er)?|quiet(?:er)?|muted|subtler?|less (?:loud|bright|bold|colou?r(?:ful)?)|toned? (?:it )?down|gentler?)\b/i, said: 'calmer', by: { saturation: -0.24, lightness: 0.02 } },
  { word: /\b(dark(?:er)?|deep(?:er)?|richer)\b/i, said: 'deeper', by: { lightness: -0.12, saturation: 0.04 } },
  { word: /\b(light(?:er)?|paler?|fresher)\b/i, said: 'lighter', by: { lightness: 0.12 } },
]

/** Turns a hue part of the way to another, the short way round. */
function lean(hex: string, toward: number): string {
  const hue = (hexToHsl(hex)?.[0] ?? 0) * 360
  const way = ((toward - hue + 540) % 360) - 180
  return shift(hex, { hue: Math.sign(way) * Math.min(Math.abs(way), Math.max(18, Math.abs(way) * 0.3)) })
}

const hueOf = (hex: string): number => (hexToHsl(hex)?.[0] ?? 0) * 360
const isWarm = (hex: string): boolean => hueOf(hex) < 75 || hueOf(hex) > 325
const isCool = (hex: string): boolean => hueOf(hex) > 160 && hueOf(hex) < 265

/**
 * The two leading colours, warmer or cooler. A colour of the other camp is not turned towards it: from
 * orange to blue the short way goes through pink. The brand's own accent leads when it is what was asked
 * for; otherwise the main colour takes a hue that is.
 */
function temper(main: string, pop: string, warm: boolean): [string, string] {
  const toward = warm ? 22 : 210
  if (!(warm ? isCool(main) : isWarm(main))) return [lean(main, toward), pop]
  return (warm ? isWarm(pop) : isCool(pop)) ? [pop, main] : [shift(main, { hue: toward - hueOf(main) }), pop]
}

const SERIFS = ['Fraunces', 'Source Serif 4', 'Instrument Serif', 'Georgia']

/** What the merchant asked to change, done; null when nothing in the message could be followed. */
export function changeBrand(brand: Brand, text: string): { brand: Brand; said: string } | null {
  const said: string[] = []
  let next = brand
  let words = text

  const name = cleanName(NEW_NAME.exec(text)?.[1])
  if (name && name !== brand.name) {
    next = { ...next, name }
    // The name may hold a colour ("call it Blue Door"): it is not an order for blue.
    words = words.replace(NEW_NAME, ' ')
    said.push(`the name is ${name} now`)
  }

  const colors = colorsNamedIn(words)
  const move = MOVES.find(({ word }) => word.test(words))
  const jobs = ['main', 'pop'] as const
  /** The brand's own colour the merchant means by "the pink": near in hue, and only when they ask to move it. */
  const meant = move && colors.length === 1 ? jobs.filter((job) => hueGap(next.palette[job], colors[0]!.hex) < 32).sort((a, b) => hueGap(next.palette[a], colors[0]!.hex) - hueGap(next.palette[b], colors[0]!.hex))[0] : undefined
  if (move && meant) {
    next = { ...next, palette: readable({ ...next.palette, [meant]: shift(next.palette[meant], move.by) }) }
    said.push(`the ${colors[0]!.name.toLowerCase()} is ${move.said}`)
  } else if (colors.length && /\b(?:no|not|without|less|drop|remove|avoid|lose)\b[^.]*$/i.test(words.slice(0, words.toLowerCase().indexOf(colors[0]!.name.toLowerCase())))) {
    // "No blue": the colours turn away from it.
    const away = (hex: string, turn: number) => (hueGap(hex, colors[0]!.hex) < 50 ? shift(hex, { hue: turn }) : hex)
    const palette = paletteFrom(away(next.palette.main, 150), away(next.palette.pop, 150))
    // The second colour may have been worked out from the first, and landed near it again.
    next = { ...next, palette: readable({ ...palette, pop: away(palette.pop, 110) }), source: 'words' }
    said.push(`the ${colors[0]!.name.toLowerCase()} is gone`)
  } else if (colors.length) {
    const only = colors.length === 1 && /\b(accent|badge|second colou?r|highlight)\b/i.test(words)
    const palette = only ? readable({ ...next.palette, pop: colors[0]!.hex }) : paletteFromNames(colors.map((color) => color.hex), next.palette)
    if (palette) {
      next = { ...next, palette, source: 'words' }
      said.push(only ? `the accent is ${colors[0]!.name.toLowerCase()}` : `it is built on ${colors.map((color) => color.name.toLowerCase()).slice(0, 3).join(' and ')} now`)
    }
  } else if (move && !/\bcorners?\b/i.test(words)) {
    const { main, pop } = next.palette
    const palette = paletteFrom(shift(main, move.by), shift(pop, move.by))
    // A band and a page keep their own hue; only their strength follows.
    next = { ...next, palette: readable({ ...palette, ink: next.palette.ink }) }
    if (move.said === 'punchier' && !SERIFS.includes(next.headingFont)) next = { ...next, headingFont: 'Bricolage Grotesque' }
    if (move.said === 'punchier') next = { ...next, feel: FEEL_TEXT.bold.words, voice: FEEL_TEXT.bold.voice, says: FEEL_TEXT.bold.says, avoids: FEEL_TEXT.bold.avoids }
    if (move.said === 'calmer') next = { ...next, feel: FEEL_TEXT.calm.words, voice: FEEL_TEXT.calm.voice, says: FEEL_TEXT.calm.says, avoids: FEEL_TEXT.calm.avoids }
    said.push(`the colors are ${move.said}`)
  } else if (/\b(warmer|cooler|colder)\b/i.test(words)) {
    const warm = /\bwarmer\b/i.test(words)
    const { main, pop } = next.palette
    next = { ...next, palette: paletteFrom(...temper(main, pop, warm)) }
    said.push(`the colors are ${warm ? 'warmer' : 'cooler'}`)
  } else {
    const feel = feelIn(words)
    if (feel && FEEL_TEXT[feel].words !== next.feel) {
      const look = looksFor('general', feel)[0]!
      const { words: feelWords, voice, says, avoids } = FEEL_TEXT[feel]
      next = {
        ...next, feel: feelWords, voice, says, avoids, headingFont: look.headingFont, bodyFont: look.bodyFont, corner: look.corner,
        // The merchant's own colours stay; Da Vinci's follow the feel.
        palette: next.source === 'davinci' ? readable(look.palette) : next.palette,
      }
      said.push(`it feels ${FEEL_TEXT[feel].button.toLowerCase()}`)
    }
  }

  if (/\b(?:sans|sans-serif|no serifs?|without serifs?)\b/i.test(words)) {
    next = { ...next, headingFont: SERIFS.includes(next.headingFont) ? 'Bricolage Grotesque' : next.headingFont === 'Space Grotesk' ? 'Inter' : 'Space Grotesk' }
    said.push('the headings have no serifs')
  } else if (/\bserifs?\b/i.test(words)) {
    next = { ...next, headingFont: next.headingFont === 'Fraunces' ? 'Source Serif 4' : 'Fraunces' }
    said.push('the headings are in a serif')
  } else if (/\b(?:round(?:er|ed)?|bubbl(?:y|ier)) (?:font|type|letters|lettering|headings?)\b/i.test(words)) {
    next = { ...next, headingFont: 'Fredoka' }
    said.push('the headings are rounder')
  } else if (/\b(?:another|different|new|change the) (?:font|type(?:face)?)\b/i.test(words)) {
    const order = ['Bricolage Grotesque', 'Fraunces', 'Space Grotesk', 'Fredoka', 'Source Serif 4', 'Barlow Condensed', 'Instrument Serif']
    next = { ...next, headingFont: order[(order.indexOf(next.headingFont) + 1) % order.length]! }
    said.push(`the headings are in ${next.headingFont}`)
  }

  const corner: Corner | null = /\b(?:round(?:er|ed)? (?:corners?|buttons?)|corners? (?:round(?:er)?|soft(?:er)?)|soft(?:er)? corners?)\b/i.test(words) ? 'round'
    : /\b(?:sharp(?:er)?|square(?:r)?|straight) (?:corners?|buttons?|edges?)\b/i.test(words) ? 'sharp' : null
  if (corner && corner !== next.corner) {
    next = { ...next, corner }
    said.push(corner === 'round' ? 'the corners are round' : 'the corners are sharp')
  }

  if (!said.length || JSON.stringify(next) === JSON.stringify(brand)) return null
  const list = said.length > 1 ? `${said.slice(0, -1).join(', ')} and ${said[said.length - 1]}` : said[0]!
  return { brand: next, said: `Done: ${list}.` }
}
