// Where in the world an app's stores are, and what is used most in one country: some apps are at home in one region, such
// as one that knows its carriers or its tax rules (MEI-581). Pure, see model.ts.

import { everyApp, findApps } from './appStore.ts'
import type { PartnerApp } from './apps.ts'
import { storesAt } from './apps.ts'
import type { MadeApp } from './maropost.ts'

/** The countries the app store has figures for. */
export const STORE_COUNTRIES = ['Australia', 'Canada', 'France', 'Germany', 'India', 'New Zealand', 'Spain', 'United Kingdom', 'United States'] as const
export type StoreCountry = (typeof STORE_COUNTRIES)[number]

/** The sample apps' stores by country, in percent; the rest are elsewhere. In the order of STORE_COUNTRIES. */
const SHARES: Record<string, readonly number[]> = {
  1011: [18, 13, 2, 4, 1, 4, 2, 14, 38],
  1012: [20, 14, 3, 3, 2, 5, 2, 12, 36],
  1018: [14, 10, 8, 14, 2, 3, 9, 16, 20],
  1021: [46, 10, 0, 0, 0, 18, 0, 14, 6],
  1026: [14, 20, 3, 6, 0, 3, 3, 12, 36],
  1030: [22, 12, 4, 4, 2, 6, 3, 14, 30],
  1035: [16, 14, 4, 5, 2, 3, 3, 10, 40],
  1037: [4, 24, 0, 0, 0, 0, 0, 12, 58],
  1042: [4, 12, 18, 8, 0, 0, 20, 30, 6],
  1043: [14, 16, 6, 4, 2, 4, 5, 18, 28],
}

/** Stores in a country that use an app now. */
export const storesIn = (app: PartnerApp, country: StoreCountry): number =>
  Math.round((storesAt(app) * (SHARES[app.id]?.[STORE_COUNTRIES.indexOf(country)] ?? 0)) / 100)

export interface AppReach extends MadeApp {
  stores: number
}
/** The apps most stores of a country use, the most first. An app nobody there has is not among them. */
export const topAppsIn = (all: readonly MadeApp[], country: StoreCountry, count = 6): AppReach[] =>
  findApps(all, everyApp()).map((made) => ({ ...made, stores: storesIn(made.app, country) })).filter((one) => one.stores).sort((a, b) => b.stores - a.stores).slice(0, count)

/** Time zones say where somebody is without asking. */
const ZONES: [RegExp, StoreCountry][] = [
  [/^Australia\//, 'Australia'],
  [/^America\/(Toronto|Vancouver|Montreal|Edmonton|Calgary|Winnipeg|Halifax|Regina|St_Johns|Moncton)$|^Canada\//, 'Canada'],
  [/^Europe\/Paris$/, 'France'],
  [/^Europe\/(Berlin|Busingen)$/, 'Germany'],
  [/^Asia\/(Kolkata|Calcutta)$/, 'India'],
  [/^Pacific\/(Auckland|Chatham)$/, 'New Zealand'],
  [/^Europe\/Madrid$|^Atlantic\/Canary$|^Africa\/Ceuta$/, 'Spain'],
  [/^Europe\/(London|Belfast)$/, 'United Kingdom'],
]
/** The country a visitor is in, by the browser's time zone; the United States where the app store has no figures for it. */
export const countryOf = (timeZone: string): StoreCountry => ZONES.find(([zone]) => zone.test(timeZone))?.[1] ?? 'United States'
