# Theme builder

- **Live path:** a separate site, Storefront Admin, opened by Themes › Customize. The replica's address is `/commerce/:accountId/stores/:storeId/themes/:themeId/builder`.
- **Read:** 2026-12-17 on account 2000290, store #192, theme Aurora. Read only: nothing was saved or published. No screenshots kept.

## Top bar
- Back · store name with a store switcher · "Theme: Aurora" · ⋮ (Edit Code, View Live store)
- Page picker, 24 page types (Home, Product, Search, Collection, Blogs, Blog Post, Page, Policy, Cart, Wishlist, Order Confirmation, Orders, Order, Order History, Addresses, Edit Profile, Account, Signup, Login, Forgot / Reset / Change Password, 404, 500), then a template picker
- Mobile, tablet, desktop · Preview · Save · Publish

## Left
- Layers: "Add Section", the page's sections, each with its blocks
- Theme Settings: colours, type, shape

## Canvas and section settings
- The store's page; choosing a section outlines it and opens its settings: Section Name, "Edit with Da Vinci", the section's own fields, Style Settings

## Deviations
- **The target look** (product owner's ask, 17 Dec 2026): `MpBuilderShell` inside the app's frame, as the target's builder is; live's is a page of its own.
- The canvas is the target's `StorefrontPreview` of the demo store, and the sections and their fields are that store's (`AddSectionDialog`, the store theme's schema), not Aurora's live list.
- Four page types (Home, Product, Collection, Cart), the ones the preview draws; no template picker.
- Edit with Da Vinci and Add Section's "Generate with AI" say they are not available here yet. Edit Code is "Not rebuilt yet". Evidence review, 18 Dec: only the Edit entry was captured on `2000290`. Generate comes from the shared `AddSectionDialog`, not a second live observation. Neither result is verified; leave both placeholders and show only the Edit entry during review.
- Save and Publish keep the draft for the visit. Publish stays on after Save until the saved change is published; publishing an installed theme makes it the store's current one.
- Leaving with unsaved changes asks first (live's own warning was not seen). On a phone the panels are hidden and the preview sizes go.
