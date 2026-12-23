// The shop's header, phone menu and footer as the store's own menus have them
// (store editor › Navigation). A theme brings both: the chrome it draws (with a mega
// menu's panels and the footer's columns, which a flat menu cannot say) and the menus a
// merchant edits. What the merchant changes in a menu is put on the links it stands for;
// every other link stays as the theme has it. Pure: `npm run test:storefront` runs it.

import type { StorefrontChrome, StorefrontLink, StorefrontNavLink } from '../stores/useStorefront.ts'

/** A menu as the shop reads it: what it is called, and its links. */
export interface ShopMenu {
  handle: string
  name: string
  items: { id: string; label: string; href: string }[]
}

type MenuItem = ShopMenu['items'][number]

/**
 * Lists of links with a menu's items as they are now. A link stands for the item it was
 * seeded from (the same words and address): it takes that item's words, address and place
 * among the menu's others, and goes when the item does. An added item goes after the item
 * before it in the menu.
 */
function followMenu<L extends StorefrontNavLink>(lists: readonly L[][], seeded: readonly MenuItem[], now: readonly MenuItem[]): L[][] {
  const itemOf = (link: L) => seeded.find((item) => item.label === link.label && item.href === link.href)
  const owners = lists.map((links) => new Map(links.flatMap((link) => {
    const item = itemOf(link)
    return item ? [[item.id, link] as const] : []
  })))
  let last = Math.max(0, owners.findIndex((own) => own.size > 0))
  const shown: L[][] = lists.map(() => [])
  for (const { id, label, href } of now) {
    if (!seeded.some((item) => item.id === id)) shown[last]?.push({ label, href } as L)
    owners.forEach((own, n) => {
      const link = own.get(id)
      if (!link) return
      // A panel lists what is under its link, so it goes when the link leads somewhere else.
      shown[n]!.push(link.href === href ? { ...link, label } : { label, href } as L)
      last = n
    })
  }
  return lists.map((links, n) => {
    const next = shown[n]!
    const end = links.reduce((found, link, at) => (itemOf(link) ? at : found), -1)
    const placed = links.flatMap((link, at) => (!itemOf(link) ? [link] : at === end ? next.splice(0) : next.splice(0, 1)))
    return [...placed, ...next]
  })
}

/**
 * The chrome a theme brings (`seeded` are the menus it brings with it), with the store's
 * menus as the merchant has them now (`menus`: the active ones). The Main menu is the
 * header's and the phone menu's, the Footer menu the footer's, and any other menu the
 * mega-menu column that carries its name.
 */
export function chromeWithMenus(chrome: StorefrontChrome, seeded: readonly ShopMenu[], menus: readonly ShopMenu[]): StorefrontChrome {
  const pair = (handle: string) => ({ was: seeded.find((m) => m.handle === handle), now: menus.find((m) => m.handle === handle) })
  const changed = (menu: { was?: ShopMenu; now?: ShopMenu }) => JSON.stringify(menu.was) !== JSON.stringify(menu.now)
  const next = { ...chrome }

  const main = pair('main-menu')
  if (changed(main)) {
    const follow = (links: StorefrontNavLink[]) => followMenu([links], main.was?.items ?? [], main.now?.items ?? [])[0]!
    next.nav = follow(chrome.nav)
    next.mobileNav = follow(chrome.mobileNav)
  }

  const footer = pair('footer-menu')
  if (changed(footer)) {
    if (chrome.footerColumns.length) {
      const columns = followMenu<StorefrontLink>([...chrome.footerColumns.map((column) => column.items), chrome.bottomLinks ?? []], footer.was?.items ?? [], footer.now?.items ?? [])
      next.footerColumns = chrome.footerColumns.map((column, n) => ({ ...column, items: columns[n]! })).filter((column) => column.items.length)
      if (chrome.bottomLinks) next.bottomLinks = columns[chrome.footerColumns.length]!
    } else if (footer.now?.items.length) {
      // A store that started blank has no columns to put them in: they make one, under the menu's name.
      next.footerColumns = [{ heading: { label: footer.now.name, href: '/' }, items: footer.now.items.map(({ label, href }) => ({ label, href })) }]
    }
  }

  for (const was of seeded) {
    const now = pair(was.handle).now
    if (was.handle === 'main-menu' || was.handle === 'footer-menu' || !changed({ was, now })) continue
    next.nav = next.nav.map((link) => (!link.menu ? link : {
      ...link,
      menu: {
        ...link.menu,
        columns: link.menu.columns.flatMap((column) => {
          if (column.heading !== was.name) return [column]
          const links = followMenu([column.links], was.items, now?.items ?? [])[0]!
          return links.length ? [{ heading: now?.name ?? was.name, links }] : []
        }),
      },
    }))
  }
  return next
}
