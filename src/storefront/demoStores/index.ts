// The demo stores, each also a theme in the library. Pure, so Node tests every one.
// Append a new store here (never insert: the order is the library's, and the home
// channels follow the seeded stores so Atlas stays Maropay's first store).

import type { SalesChannel } from '../../stores/useSalesChannels.ts'
import type { BlueprintId, DemoStoreBlueprint, ThemeIndustry } from './types.ts'
import { blueprintOfMade, isMadeId } from '../../storeMaker/madeStores.ts'
import { AURORA_BLUEPRINT } from './aurora.ts'
import { HALLONVIK_BLUEPRINT } from './hallonvik.ts'
import { LUMOS_BLUEPRINT } from './lumos.ts'
import { DAYBLOOM_BLUEPRINT } from './daybloom.ts'
import { NORTHFOLD_BLUEPRINT } from './northfold.ts'
import { TORQLINE_BLUEPRINT } from './torqline.ts'
import { VITAHEAL_BLUEPRINT } from './vitaheal.ts'

export type {
  AdminFacts, AssistantProfileId, BlueprintId, DemoStoreBlueprint, DemoStoreId, InstallContext, MadeStoreId, SizeChart, SnapshotCheckout, SnapshotCollection,
  StoreBlueprintRef, StoreCapabilities, StoreHistory, StoreSnapshot, ThemeCard, ThemeIndustry,
} from './types.ts'

export const DEMO_STORES: readonly DemoStoreBlueprint[] = [VITAHEAL_BLUEPRINT, NORTHFOLD_BLUEPRINT, TORQLINE_BLUEPRINT, LUMOS_BLUEPRINT, AURORA_BLUEPRINT, DAYBLOOM_BLUEPRINT, HALLONVIK_BLUEPRINT]

/** Each industry as the theme library's filter names it, in the order its tabs follow. */
export const THEME_INDUSTRY_LABELS: Readonly<Record<ThemeIndustry, string>> = {
  health: 'Health and wellness',
  apparel: 'Clothing',
  automotive: 'Auto parts',
  home: 'Home and furniture',
  outdoor: 'Outdoor',
  food: 'Food and drink',
}

/** The industries the given themes are filed under, in THEME_INDUSTRY_LABELS order, each with how many themes it has. */
export function industriesOf(blueprints: readonly Pick<DemoStoreBlueprint, 'industry'>[]): { industry: ThemeIndustry; label: string; count: number }[] {
  return (Object.keys(THEME_INDUSTRY_LABELS) as ThemeIndustry[])
    .map((industry) => ({ industry, label: THEME_INDUSTRY_LABELS[industry], count: blueprints.filter((b) => b.industry === industry).length }))
    .filter((entry) => entry.count > 0)
}

/** A blueprint id this build knows (one read from the browser may name a store that no longer exists). */
export function isDemoStoreId(id: unknown): id is BlueprintId {
  return DEMO_STORES.some((blueprint) => blueprint.id === id) || (isMadeId(id) && blueprintOfMade(id) !== undefined)
}

/** A demo store's blueprint, or that of a store Da Vinci made here (never in DEMO_STORES, so never in the theme library). */
export function demoStoreFor(id: BlueprintId): DemoStoreBlueprint {
  const blueprint = isMadeId(id) ? blueprintOfMade(id) : DEMO_STORES.find((entry) => entry.id === id)
  if (!blueprint) throw new Error(`No demo store "${id}"`)
  return blueprint
}

/** The blueprint seeded on this channel: its own store, whatever theme it runs now. */
export function homeBlueprintOf(channelId: string): DemoStoreBlueprint | undefined {
  return DEMO_STORES.find((blueprint) => blueprint.homeChannel.id === channelId)
}

/** One of the seeded demo stores' own channels. */
export function isDemoChannelId(channelId: string): boolean {
  return homeBlueprintOf(channelId) !== undefined
}

/** Whether a theme from the library can be applied to the store: exactly the stores with `webStore.blueprint`. */
export function canApplyTheme(channel: Pick<SalesChannel, 'webStore'> | null | undefined): boolean {
  return !!channel?.webStore?.blueprint
}
