// Single source of truth for app-wide stylesheets.
// Imported by both src/main.ts and .storybook/preview.ts so Storybook renders
// identically to the app. Order is significant — keep it stable (cascade matters).
import '../design-tokens/generated/variables.css'
import './dv-tokens.css'
import './dv-orbit.css'
import './mp-theme-aliases.css'
import './source-cloud-colors.css'
import './global.scss'
import './charts.css'
import './settings-form.scss'
import './accent-presets.css'
import './sidebar-dark.css'
import './sidebar-white.css'
import './sidebar-gray.css'
import './shell-variants.css'
import './retail-widgets.scss'
// The short read-only table inside a card (.mp-figure-table)
import './figure-table.scss'
// Shared aura + diffusion-field material for the voice-first Da Vinci flow
import './dv-diffusion.css'
// Per-theme chart hooks — inert unless a theme sets the [data-chart] vars
import './chart-theme-variants.css'
// Shopify admin page + card chrome — only under <html data-chart="shopifyAdmin">
import './shopify-admin-skin.css'
// Bloomreach Engagement page + card + sidebar chrome — only under <html data-chart="bloomreach">
import './bloomreach-skin.css'
// Stripe Dashboard card chrome — only under <html data-chart="stripe">
import './stripe-skin.css'
