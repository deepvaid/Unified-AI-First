import { onColor } from '@/storeMaker/colors'
import type { Brand } from '@/storeMaker/brand'
import { THEME_FONT_META, fontStack } from '@/storefront/themeSections'

const CORNERS = { sharp: 'var(--mp-radius-4)', soft: 'var(--mp-radius-10)', round: 'var(--mp-radius-20)' } as const

/**
 * A brand as CSS variables, for the surfaces drawn in it (the brand card, the brand book, the
 * page behind the conversation). Every fill comes with the ink that reads on it: `--bk-main` with
 * `--bk-on-main`, `--bk-pop` with `--bk-on-pop`, and `--bk-soft` / `--bk-paper` with `--bk-ink`.
 */
export function brandVars(brand: Brand): Record<string, string> {
  const { palette } = brand
  return {
    '--bk-main': palette.main,
    '--bk-on-main': onColor(palette.main),
    '--bk-pop': palette.pop,
    '--bk-on-pop': onColor(palette.pop),
    '--bk-soft': palette.soft,
    '--bk-paper': palette.paper,
    '--bk-ink': palette.ink,
    '--bk-on-ink': onColor(palette.ink),
    '--bk-heading': fontStack(brand.headingFont),
    '--bk-heading-weight': String(THEME_FONT_META[brand.headingFont]?.headingWeight ?? 700),
    '--bk-body': fontStack(brand.bodyFont),
    '--bk-corner': CORNERS[brand.corner],
  }
}
