# Get Started with Maropost (onboarding)

- **Live path:** `/accounts/2002172/onboarding`
- **Reached from:** the "Get Started" pill at the top of the left sidebar (shows "7/16" and a thin progress bar)
- **Captured:** 2026-12-16 · window 1728×887 (screenshots 1528×784) · screenshots: onboarding.jpg, onboarding--steps-open.jpg, onboarding--2.jpg, onboarding--3.jpg
- **Older record:** none
- **Generation:** new layout, narrow centred column (~780px)

## Top of page
- Title: "Get Started with Maropost" (h1, bold)
- Sub: "Complete the steps below to get started with setting up your account."
- Progress card (grey-blue fill, rounded): ring "44%" at left, "7 of 16 completed" (bold), thin blue progress bar across the rest.
- Sidebar pill: "Get Started" with a rocket icon, "7/16", and a blue bar underneath.

## Notices
At page foot: " Need help? Visit our Help Center" (link text "Help Center"). No other notices.

## Tabs and filters
none

## Main content
Five groups, each: small uppercase eyebrow (group), then one or more sections; a section is a bold title with a count "n/m" at the right, over a card of step rows. Each row: circle (empty = to do, green check = done), step title, chevron at right. A to-do row opens inline (accordion): a lighter inset box with a line of text, optional link "Setup guide" (external-link icon) and one blue pill button. Done rows are muted-text and do not expand. The first to-do step of each section is open on load.
1. **GET YOUR EMAIL READY** — "Email Domain Setup" 0/2
   - "Set up your sending domain": "Authenticate a sending domain to enable reliable email delivery." · link "Setup guide" · button "SET UP DOMAIN" (painted uppercase)
   - "Configure link tracking": "Enable link tracking so you can measure campaign engagement." · "Setup guide" · button "CONFIGURE TRACKING"
2. **LAUNCH YOUR STORE**
   - "Product & Inventory Setup" 2/2: "Set your location" (done), "Add your first product" (done)
   - "Store Customization" 1/2: "Set your store name and logo": "Customize your store branding." · button "Upload Logo" (mixed case); "Choose a theme" (done)
   - "Shipping & Tax" 1/2: "Set up shipping options": "Define shipping zones, rates, and delivery times." · "Configure shipping"; "Configure tax settings" (done)
   - "Launch Preparation" 1/2: "Configure payment gateway" (done); "Connect your domain": "Add a custom domain to your store." · "Connect domain"
3. **CONNECT WITH YOUR CUSTOMERS**
   - "Audience Setup & Management" 2/2: "Create a list" (done), "Create contacts" (done)
   - "Campaign Creation & Launch" 0/2: "Create an email": "Design an email using the editor or available templates." · "CREATE EMAIL" (uppercase); "Send your first campaign" (collapsed, to do)
4. **SUPPORT YOUR CUSTOMERS**
   - "Set up your Inbox" 0/2: "Set up your Inbox": "Set up your Inbox and verify support emails to receive customer enquiries." · "Setup guide" · button "Set up inbox"; "Create a ticket" (collapsed, to do)
Counts: 16 steps, 7 done (2 Product & Inventory, 1 Store Customization, 1 Shipping & Tax, 1 Launch Preparation, 2 Audience).

## Row actions
Clicking a to-do row toggles it open/closed (several can be open at once). Action buttons were not pressed. The text of "Send your first campaign" and "Create a ticket" was not opened.

## Footer and pagination
none

## Empty and loading
n/a

## What opens on this page
Only the inline step bodies above. Action buttons navigate away (not followed). Screenshot onboarding--steps-open.jpg shows two steps open.

## Odd things
- Button case is mixed: "SET UP DOMAIN", "CONFIGURE TRACKING", "CREATE EMAIL" painted uppercase, while "Upload Logo", "Configure shipping", "Connect domain", "Set up inbox" are mixed case.
- Section eyebrows are painted uppercase; titles sentence/title case.
- Done steps look muted and carry no body.

## Deviations
- Groups: the spec says five groups but lists four (Get your email ready, Launch your store, Connect with your customers, Support your customers). Those four hold all 16 steps (7 done, matching the sidebar's 7/16), so four are built.
- Open steps: `MpChecklist` opens one step at a time, so each section is its own checklist (each section's first to-do step is open on load, as live), but within a section opening a step closes the other. Live lets several open at once, so the replica's `steps-open` shot shows "Configure link tracking" open and "Set up your sending domain" closed.
- Finished sections: `MpChecklist` puts 🎉 after a complete section's title (Product & Inventory Setup, Audience Setup & Management). Live shows none.
- Done steps keep their chevron, as live, and clicking one does nothing, since they have no body.
- "Send your first campaign" and "Create a ticket": their bodies were not captured, so they open on the design system's empty state ("Not rebuilt yet").
- The step buttons, the "Setup guide" links and the "Help Center" link do nothing, because where they lead was not captured. "Setup guide" and "Help Center" are buttons styled as links (`mp-link`).
- Button case: "SET UP DOMAIN", "CONFIGURE TRACKING" and "CREATE EMAIL" (painted uppercase) become "Set Up Domain", "Configure Tracking" and "Create Email".
- Help Center line: its alignment and the icon its leading space suggests were not captured. It is drawn as a centred, muted line with no icon.
- Progress card: `MpProgressCard`, with live's "7 of 16 completed" as its title.
