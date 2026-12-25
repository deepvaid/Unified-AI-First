/**
 * LiquidSky ↔ Marobase component map, and the spec contract for each pair.
 *
 * LiquidSky (`@maropost-ui/liquidsky-ui`) implements this design system for production. There is
 * no Figma file, so this file is the reference: which story here stands for each LiquidSky
 * component, and which parts and CSS properties are checked. LiquidSky names its components `Mp*`
 * as this repo does (they were `App*` / `The*` until December 2026), so a name can be the same on
 * both sides and still be two components; where the names differ, this file is the bridge.
 *
 * `scripts/qa-export.mjs` reads it, measures every part in the built Storybook and writes
 * `public/qa-reference/`. `scripts/qa-compare.mjs` then measures the LiquidSky build against
 * those values. `QaReference.stories.ts` renders the same data.
 *
 * It is also the name bridge for LiquidSky developers: the "For LiquidSky developers" page
 * (`src/stories/LiquidSky.mdx`) lists every entry, and `liquidskyDocs()` in `storyTemplate.ts`
 * prints the LiquidSky names on each reference component's docs page. A story with `parts: []`
 * is a link and a screenshot only, nothing is measured on it. An entry with `liquidsky: []` is a
 * reference that no LiquidSky component uses yet. An entry with `coveredBy` is made of other
 * entries' parts and has no values of its own.
 *
 * Pure data, no imports — Node loads this file directly with type stripping.
 */

export type QaStatus = 'matched' | 'partial' | 'no-reference'

export interface QaPart {
  /** Part name — the key liquidskyPairs.ts maps to the same part in the LiquidSky build. */
  part: string
  /** Playwright selector inside the reference story; the first match is measured. */
  selector: string
  /** Pointer state applied before measuring. */
  state?: 'hover' | 'focus'
  /** Element that receives the state when it is not the measured one (Vuetify paints hover on an overlay child). */
  stateTarget?: string
  /** Computed CSS properties that make up the contract for this part. */
  props: string[]
  /** CSS property → design token (dotted path in tokens.json) that owns the value. */
  tokens?: Record<string, string>
}

export interface QaStory {
  /** Storybook story id in this repo. */
  id: string
  label: string
  parts: QaPart[]
}

export interface QaComponent {
  /** File name of the exported spec. */
  key: string
  /** LiquidSky component names covered by this entry. */
  liquidsky: string[]
  status: QaStatus
  /** The Marobase reference, in words. */
  reference: string
  /** Why the status is not `matched`, or anything a reviewer must know. */
  note?: string
  /**
   * Parts of the reference that LiquidSky is not asked to build in this phase, each with what is
   * fine in its place. Scope agreed with the LiquidSky team, so a design review does not raise them.
   */
  notRequired?: string[]
  /**
   * Set when the current live app needs a component that future Maropost does not use. Its design
   * is under Storybook's Transitional bucket (`src/components/transitional/`); the entry's
   * `transitional-…` stories are that design, and any other story is what future Maropost has instead.
   */
  transitional?: { why: string; retireWhen: string }
  /**
   * Keys of the entries that measure this one's parts. Set on a composition (the app shell, a list
   * page) whose stories are measured nowhere themselves, so the Spec Contract says where to look.
   */
  coveredBy?: string[]
  stories: QaStory[]
}

const TEXT = ['font-size', 'font-weight', 'line-height', 'color']
const SURFACE = ['background-color', 'border-radius']
/** A heading set in small capitals: a rail's group title, a form section's title. */
const OVERLINE = [...TEXT, 'letter-spacing', 'text-transform']
const BUTTON_TOKENS = { height: 'component.control.height', 'border-radius': 'component.button.radius' }

/** `notRequired` line shared by the field entries. */
const LABEL_ABOVE_FIELD = 'The label above the field. A floating label inside the field is fine.'

const dialogShell = (root: string): QaPart[] => [
  { part: 'card', selector: `${root} .v-card`, props: ['width', ...SURFACE], tokens: { 'border-radius': 'component.dialog.radius' } },
  { part: 'header', selector: '.mp-dialog__header', props: ['padding', 'height'], tokens: { padding: 'component.dialog.padding' } },
  { part: 'title', selector: '.mp-dialog__title', props: TEXT },
  { part: 'body', selector: '.mp-dialog__body', props: ['padding', 'row-gap', 'color', 'font-size'], tokens: { 'row-gap': 'component.dialog.gap' } },
  { part: 'footer', selector: '.mp-dialog__footer', props: ['padding', 'column-gap'], tokens: { padding: 'component.dialog.padding', 'column-gap': 'component.dialog.footerGap' } },
  { part: 'secondary button', selector: '.mp-dialog__footer .v-btn--variant-text', props: ['height', 'border-radius', 'color', 'font-size', 'font-weight'], tokens: { height: 'component.control.height' } },
  { part: 'primary button', selector: '.mp-dialog__footer .v-btn--variant-flat', props: ['height', 'border-radius', 'background-color', 'color', 'font-size', 'font-weight'], tokens: { height: 'component.control.height' } },
  { part: 'close button', selector: '.mp-dialog__header-actions .v-btn', props: ['width', 'height', 'color'] },
]

const toastParts: QaPart[] = [
  { part: 'toast', selector: '.mp-toast .v-card', props: ['padding', 'min-height', 'border-top-color', 'box-shadow', ...SURFACE] },
  { part: 'icon', selector: '.mp-toast__icon', props: ['width', 'height', 'color'] },
  { part: 'message', selector: '.mp-toast__message', props: TEXT },
]

export const QA_COMPONENTS: QaComponent[] = [
  {
    key: 'unified-navigation',
    liquidsky: ['MpUnifiedNavigation', 'TheAppSidebar', 'MarobaseSidebar'],
    status: 'matched',
    reference: 'AppSidebar (Patterns › App Shell)',
    stories: [
      {
        id: 'patterns-app-shell-appsidebar--expanded',
        label: 'Expanded',
        parts: [
          { part: 'rail', selector: 'nav.mp-sidebar', props: ['width', 'background-color'], tokens: { width: 'layout.sidebarWidth' } },
          { part: 'item', selector: '.mp-sidebar .v-list-item:not(.v-list-item--active)', props: ['min-height', 'padding', 'border-radius', 'color'], tokens: { 'min-height': 'component.listItem.minHeight', 'border-radius': 'component.nav.itemRadius' } },
          { part: 'item label', selector: '.mp-sidebar .v-list-item:not(.v-list-item--active) .v-list-item-title', props: TEXT },
          { part: 'item (hover)', selector: '.mp-sidebar .v-list-item:not(.v-list-item--active)', state: 'hover', props: ['background-color', 'color'] },
          { part: 'active item', selector: '.mp-sidebar .v-list-item--active', props: ['background-color', 'color', 'border-radius'] },
          { part: 'active item label', selector: '.mp-sidebar .v-list-item--active .v-list-item-title', props: TEXT },
        ],
      },
      {
        id: 'patterns-app-shell-appsidebar--collapsed-rail',
        label: 'Collapsed rail',
        parts: [
          { part: 'rail', selector: 'nav.mp-sidebar', props: ['width', 'background-color'], tokens: { width: 'layout.sidebarRailWidth' } },
        ],
      },
    ],
  },
  {
    key: 'header',
    liquidsky: ['MpHeader'],
    status: 'matched',
    reference: 'MpHeader (Patterns › App Shell); AppBar is this app\'s composition of it',
    note: 'MpHeader is the frame: the bar, its height and insets, and three places for parts (start, actions, end). AppBar fills them with MpSearchBar, quick create, MpNotificationsMenu, Settings, the Da Vinci menu and MpUserDropdown. The measured parts are taken on AppBar, where the frame has its real parts.',
    stories: [
      { id: 'patterns-app-shell-mpheader--default', label: 'The frame, with stand-ins', parts: [] },
      { id: 'patterns-app-shell-mpheader--places', label: 'The frame with fewer parts', parts: [] },
      {
        id: 'patterns-app-shell-appbar--default',
        label: 'Default',
        parts: [
          { part: 'bar', selector: 'header.v-toolbar', props: ['height', 'background-color'] },
          { part: 'search field', selector: '.mp-appbar-shell .v-field', props: ['height', 'border-radius', 'background-color'] },
          { part: 'icon button', selector: '.mp-appbar-shell .v-btn--icon', props: ['width', 'height', 'border-radius', 'color'] },
          { part: 'icon button (hover)', selector: '.mp-appbar-shell .v-btn--icon', state: 'hover', props: ['background-color', 'color'] },
        ],
      },
    ],
  },
  {
    key: 'page-title',
    liquidsky: ['MpPageTitle'],
    status: 'matched',
    reference: 'MpPageHeader, with no `eyebrow` and no `backTo`',
    note: 'There is no separate page-title component: MpPageTitle is MpPageHeader showing a title, a subtitle and actions. Where a page of the current app has a breadcrumb, the trail sits directly above the title (Transitional › MpBreadcrumb › Page top). The back link is for future Maropost only.',
    stories: [
      {
        id: 'molecules-mppageheader--default',
        label: 'Title + subtitle',
        parts: [
          { part: 'title', selector: '.mp-page-header__title', props: [...TEXT, 'letter-spacing'] },
          { part: 'subtitle', selector: '.mp-page-header__subtitle', props: [...TEXT, 'margin-top'] },
        ],
      },
      {
        id: 'molecules-mppageheader--with-back-link',
        label: 'Detail page with back link',
        parts: [
          { part: 'back link', selector: '.mp-page-header__back', props: [...TEXT, 'column-gap'] },
          { part: 'title', selector: '.mp-page-header__title', props: TEXT },
        ],
      },
      { id: 'transitional-recipes-sticky-page-title--default', label: 'Pinned while the page scrolls (current app)', parts: [] },
    ],
  },
  {
    key: 'breadcrumb',
    liquidsky: ['MpBreadcrumb'],
    status: 'matched',
    reference: 'MpBreadcrumb (Transitional)',
    note: 'A trail of links above the page title, in the type of the eyebrow: small, uppercase and muted, with a chevron between levels. The last level is the current page and is plain text. There are no class props: one trail is not styled differently from another.',
    transitional: {
      why: 'Future Maropost has no trail of links. It names where a page sits with the plain-text eyebrow of MpPageHeader, and a detail page has one back link.',
      retireWhen: 'No page of the current app shows a breadcrumb trail.',
    },
    stories: [
      {
        id: 'transitional-mpbreadcrumb--default',
        label: 'Trail of three levels',
        parts: [
          { part: 'trail', selector: '.mp-breadcrumb__list', props: ['column-gap', 'letter-spacing', 'text-transform'], tokens: { 'column-gap': 'component.breadcrumb.gap' } },
          { part: 'link', selector: '.mp-breadcrumb__link', props: TEXT, tokens: { 'font-size': 'text.metaLabel.fontSize', 'font-weight': 'text.metaLabel.fontWeight' } },
          { part: 'link (hover)', selector: '.mp-breadcrumb__link', state: 'hover', props: ['color', 'text-decoration-line'] },
          { part: 'separator', selector: '.mp-breadcrumb__separator', props: ['width', 'height', 'color'], tokens: { width: 'component.breadcrumb.separatorSize' } },
          { part: 'current page', selector: '.mp-breadcrumb__label--current', props: TEXT },
        ],
      },
      { id: 'transitional-mpbreadcrumb--states', label: 'Disabled level, level with no link', parts: [] },
      { id: 'transitional-mpbreadcrumb--ellipsis', label: 'Long levels cut with an ellipsis', parts: [] },
      { id: 'transitional-mpbreadcrumb--without-ellipsis', label: 'Current page wraps', parts: [] },
      { id: 'transitional-mpbreadcrumb--page-top', label: 'Above the page title', parts: [] },
    ],
  },
  {
    key: 'tooltip',
    liquidsky: ['MpTooltip', 'MpVTooltip'],
    status: 'matched',
    reference: 'v-tooltip on the global baseline (Foundations › Tooltips)',
    stories: [
      {
        id: 'foundations-tooltips--placements',
        label: 'Placements',
        parts: [
          { part: 'tooltip', selector: '.v-tooltip > .v-overlay__content', props: ['padding', 'max-width', ...SURFACE, ...TEXT] },
        ],
      },
    ],
  },
  {
    key: 'data-table',
    liquidsky: ['MpDataTable', 'MpVDataTable', 'MpVDataTableServer', 'MpVDataTableVirtual', 'MpVPagination'],
    status: 'matched',
    reference: 'Data Table pattern: MpFilterTabs + MpDataTableToolbar + v-data-table + MpFloatingBulkBar',
    note: 'Cell content (chips, switches) follows its own component; this contract covers the table frame only.',
    notRequired: [
      'Skeleton loading. A loading indicator is fine.',
      'The empty state with an icon, a title and an action. A one-line empty message is fine.',
    ],
    stories: [
      {
        id: 'patterns-data-table--default',
        label: 'Default',
        parts: [
          { part: 'card', selector: '.mp-story-canvas .v-card', props: ['border-radius', 'border-top-color', 'border-top-width', 'box-shadow', 'background-color'], tokens: { 'border-radius': 'component.card.radius' } },
          { part: 'toolbar row', selector: '.mp-toolbar-row', props: ['min-height', 'padding', 'column-gap'], tokens: { 'min-height': 'component.toolbar.minHeight' } },
          { part: 'search field', selector: '.mp-toolbar-search .v-field', props: ['height', 'border-radius'], tokens: { height: 'component.control.height' } },
          { part: 'header cell', selector: '.v-table thead th:not(.v-data-table-column--no-padding)', props: ['padding-top', 'padding-left', 'background-color', ...TEXT], tokens: { 'padding-top': 'component.table.headerPaddingBlock', 'padding-left': 'component.table.cellPaddingInline' } },
          { part: 'body cell', selector: '.v-table tbody td:not(.v-data-table-column--no-padding)', props: ['padding-top', 'padding-left', 'border-bottom-color', ...TEXT], tokens: { 'padding-top': 'component.table.cellPaddingBlock', 'padding-left': 'component.table.cellPaddingInline' } },
          { part: 'body cell (row hover)', selector: '.v-table tbody td:not(.v-data-table-column--no-padding)', state: 'hover', props: ['background-color'] },
          { part: 'footer', selector: '.v-data-table-footer', props: ['padding', ...TEXT] },
        ],
      },
      {
        id: 'patterns-data-table--with-selection',
        label: 'Rows selected (bulk bar)',
        parts: [
          { part: 'bulk bar', selector: '.mp-floating-bulk-bar', props: ['min-height', 'padding', 'column-gap', 'box-shadow', 'color', ...SURFACE] },
          { part: 'bulk count', selector: '.mp-fbb__count', props: TEXT },
          { part: 'bulk action', selector: '.mp-floating-bulk-bar .v-btn--variant-text:not(.mp-fbb__muted-btn)', props: ['height', 'color', 'font-size', 'font-weight'] },
        ],
      },
      { id: 'patterns-data-table--empty', label: 'Empty', parts: [] },
      { id: 'patterns-data-table--loading', label: 'Loading', parts: [] },
      {
        id: 'patterns-data-table--with-folders',
        label: 'With folders',
        parts: [
          { part: 'folder select', selector: '.mp-folder-select__activator', props: ['height', 'border-radius', 'font-size', 'font-weight', 'color'], tokens: { height: 'component.control.height' } },
        ],
      },
    ],
  },
  {
    key: 'table-actions',
    liquidsky: ['MpRowActionsMenu', 'MpMenuItem', 'MpVMenu', 'MpVList', 'MpVListItem'],
    status: 'matched',
    reference: 'MpRowActionsMenu + MpMenuItem',
    stories: [
      {
        id: 'molecules-mprowactionsmenu--open-menu',
        label: 'Row actions menu open',
        parts: [
          { part: 'trigger', selector: '.mp-story-canvas .v-btn--icon', props: ['width', 'height', 'border-radius', 'color'] },
          { part: 'panel', selector: '.mp-row-actions__list', props: ['min-width', 'padding', 'box-shadow', ...SURFACE], tokens: { 'min-width': 'component.menu.minWidth', 'border-radius': 'component.menu.radius' } },
          { part: 'item', selector: '.mp-row-actions__list .v-list-item', props: ['min-height', 'padding', 'border-radius', 'color'], tokens: { 'min-height': 'component.menu.itemHeight' } },
          { part: 'item label', selector: '.mp-row-actions__list .v-list-item-title', props: TEXT },
        ],
      },
      { id: 'atoms-mpmenuitem--default', label: 'A menu item on its own', parts: [] },
    ],
  },
  {
    key: 'filter-button',
    liquidsky: ['MpFilterButton'],
    status: 'matched',
    reference: 'MpFilterButton',
    note: 'An outlined button at the control height with a count of what is applied. MpDataTableToolbar composes it; the drawer it opens is MpDrawerWrapper.',
    stories: [
      {
        id: 'atoms-mpfilterbutton--default',
        label: 'Filter button',
        parts: [
          { part: 'filter button', selector: '.mp-filter-button__btn', props: ['height', 'padding', 'border-radius', 'border-top-color', 'color', 'font-size', 'font-weight'], tokens: { height: 'component.control.height' } },
          { part: 'filter button (hover)', selector: '.mp-filter-button__btn', state: 'hover', props: ['background-color', 'border-top-color'] },
        ],
      },
      { id: 'atoms-mpfilterbutton--states', label: 'With a count', parts: [] },
      { id: 'atoms-mpfilterbutton--with-filters', label: 'With the drawer it opens', parts: [] },
      { id: 'molecules-mpdatatabletoolbar--with-single-filter', label: 'In a table toolbar', parts: [] },
    ],
  },
  {
    key: 'split-button',
    liquidsky: ['MpSplitButton'],
    status: 'matched',
    reference: 'MpSplitButton',
    note: 'A button with a chevron that opens a short list of actions. The whole button opens the list. `emphasis="prominent"` is LiquidSky\'s Default and `emphasis="default"` is its Secondary.',
    stories: [
      {
        id: 'molecules-mpsplitbutton--default',
        label: 'Primary',
        parts: [
          { part: 'button', selector: '.mp-split-button', props: ['height', 'padding', 'border-radius', 'background-color', 'color', 'font-size', 'font-weight'], tokens: BUTTON_TOKENS },
          { part: 'leading icon', selector: '.mp-split-button .v-btn__prepend .v-icon', props: ['width', 'height', 'color'] },
          { part: 'chevron', selector: '.mp-split-button .v-btn__append .v-icon', props: ['width', 'height', 'color'] },
        ],
      },
      {
        id: 'molecules-mpsplitbutton--variants',
        label: 'Primary and secondary',
        parts: [
          { part: 'secondary button', selector: '.mp-split-button.v-btn--variant-outlined', props: ['height', 'border-radius', 'border-top-width', 'border-top-color', 'background-color', 'color'], tokens: BUTTON_TOKENS },
        ],
      },
      { id: 'molecules-mpsplitbutton--states', label: 'Disabled, no items, a disabled item', parts: [] },
      {
        id: 'molecules-mpsplitbutton--menu-open',
        label: 'List open',
        parts: [
          { part: 'list', selector: '.v-menu > .v-overlay__content > .v-list', props: ['padding', 'box-shadow', ...SURFACE], tokens: { 'border-radius': 'component.menu.radius' } },
          { part: 'item', selector: '.v-menu .mp-menu-item', props: ['min-height', 'padding', 'color'] },
          { part: 'item icon', selector: '.v-menu .mp-menu-item .v-list-item__prepend .v-icon', props: ['width', 'height', 'color'] },
          { part: 'item title', selector: '.v-menu .mp-menu-item .v-list-item-title', props: TEXT },
          { part: 'item second line', selector: '.v-menu .mp-menu-item .v-list-item-subtitle', props: [...TEXT, 'opacity'] },
        ],
      },
    ],
  },
  {
    key: 'expandable-list',
    liquidsky: ['MpExpandableList'],
    status: 'matched',
    reference: 'MpExpandableList',
    note: 'The first value as a chip, then "+N more" that opens the rest in a panel, one value to a line, on hover, click or Enter. The panel is at most 320px wide and eight and a half rows tall, and scrolls past that.',
    stories: [
      {
        id: 'molecules-mpexpandablelist--default',
        label: 'First value and "+N more"',
        parts: [
          { part: 'first value', selector: '.mp-expandable-list .v-chip.v-chip--variant-tonal', props: ['height', 'border-radius', 'padding-left', ...TEXT] },
          { part: '+N more trigger', selector: '.mp-expandable-list .v-chip.v-chip--variant-text', props: ['height', ...TEXT] },
        ],
      },
      { id: 'molecules-mpexpandablelist--states', label: 'Ten, three, one and no values', parts: [] },
      {
        id: 'molecules-mpexpandablelist--open',
        label: 'The rest shown',
        parts: [
          { part: 'panel', selector: '.mp-expandable-list__panel', props: ['max-width', 'max-height', 'padding', 'box-shadow', ...SURFACE], tokens: { 'max-width': 'component.expandableList.panelMaxWidth', 'max-height': 'component.expandableList.panelMaxHeight', 'border-radius': 'component.menu.radius' } },
          { part: 'value', selector: '.mp-expandable-list__value', props: ['min-height', 'padding'], tokens: { 'min-height': 'component.menu.itemHeight' } },
          { part: 'value text', selector: '.mp-expandable-list__value .v-list-item-title', props: TEXT },
        ],
      },
      { id: 'molecules-mpexpandablelist--many-values', label: 'Thirty values: same panel, scrolls', parts: [] },
      { id: 'patterns-data-table--overflow-cell', label: 'In a table cell', parts: [] },
    ],
  },
  {
    key: 'dialogs',
    liquidsky: ['MpDialogWrapper', 'MpConfirmationDialog', 'MpDrawerWrapper', 'MpVDialog', 'MpVNavigationDrawer'],
    status: 'matched',
    reference: 'MpDialog, MpConfirmDialog, MpDrawerWrapper',
    stories: [
      { id: 'molecules-mpdialog--default', label: 'Dialog', parts: dialogShell('.mp-dialog') },
      {
        id: 'molecules-mpconfirmdialog--default',
        label: 'Confirm dialog',
        parts: [
          ...dialogShell('.mp-dialog'),
          { part: 'message', selector: '.mp-confirm__message', props: TEXT },
        ],
      },
      {
        id: 'molecules-mpdrawerwrapper--filter-drawer',
        label: 'Drawer',
        parts: [
          { part: 'drawer', selector: '.v-navigation-drawer', props: ['width', 'background-color'], tokens: { width: 'component.drawer.width.md' } },
          { part: 'header', selector: '.mp-drawer-wrapper__header', props: ['padding', 'height'], tokens: { padding: 'component.dialog.padding' } },
          { part: 'title', selector: '.mp-drawer-wrapper__title', props: TEXT },
          { part: 'subtitle', selector: '.mp-drawer-wrapper__subtitle', props: TEXT },
          { part: 'body', selector: '.mp-drawer-wrapper__body', props: ['padding', 'row-gap'], tokens: { 'row-gap': 'component.dialog.gap' } },
          { part: 'footer', selector: '.mp-drawer-wrapper__footer', props: ['padding', 'column-gap', 'border-top-color'], tokens: { padding: 'component.dialog.padding' } },
          { part: 'primary button', selector: '.mp-drawer-wrapper__footer .v-btn--variant-flat', props: ['height', 'border-radius', 'background-color', 'color'], tokens: { height: 'component.control.height' } },
          { part: 'scrim', selector: '.v-navigation-drawer__scrim', props: ['background-color', 'opacity'] },
        ],
      },
    ],
  },
  {
    key: 'alert-modal',
    liquidsky: ['MpAlertModal'],
    status: 'matched',
    reference: 'MpAlertModal (Transitional)',
    note: 'The dialog card (MpDialog) at its small size, with an icon in the tone\'s colour, a title, a line under it, a message and a call to action beside Dismiss. It sits in a corner with the page usable behind it, or in the centre over a scrim.',
    transitional: {
      why: 'Future Maropost says these things with MpAlert in the page, MpBanner across it, a toast, or MpConfirmDialog when a decision cannot wait.',
      retireWhen: 'No screen of the current app raises a notice with a call to action.',
    },
    stories: [
      {
        id: 'transitional-mpalertmodal--default',
        label: 'In the bottom corner',
        parts: [
          { part: 'card', selector: '.mp-alert-modal .v-card', props: ['width', ...SURFACE], tokens: { 'border-radius': 'component.dialog.radius' } },
          { part: 'lead icon', selector: '.mp-alert-modal .mp-dialog__lead .v-icon', props: ['width', 'height', 'color'] },
          { part: 'title', selector: '.mp-alert-modal .mp-dialog__title', props: TEXT },
          { part: 'subtitle', selector: '.mp-alert-modal .mp-dialog__subtitle', props: TEXT },
          { part: 'message', selector: '.mp-alert-modal__description', props: TEXT },
          { part: 'primary button', selector: '.mp-alert-modal .mp-dialog__footer .v-btn--variant-flat', props: ['height', 'border-radius', 'background-color', 'color', 'font-size', 'font-weight'], tokens: { height: 'component.control.height' } },
        ],
      },
      { id: 'transitional-mpalertmodal--variants', label: 'Tones', parts: [] },
      { id: 'transitional-mpalertmodal--centered', label: 'In the centre, over a scrim', parts: [] },
      { id: 'transitional-mpalertmodal--position-top-end', label: 'In the top corner', parts: [] },
      { id: 'transitional-mpalertmodal--states', label: 'Dismiss only; close button only', parts: [] },
    ],
  },
  {
    key: 'snackbar',
    liquidsky: ['MpSnackbar', 'MpVSnackbar'],
    status: 'matched',
    reference: 'MpToastStack (driven by useToast)',
    stories: [
      { id: 'molecules-mptoaststack--success', label: 'Success', parts: toastParts },
      { id: 'molecules-mptoaststack--persistent-error', label: 'Error', parts: toastParts },
      { id: 'molecules-mptoaststack--warning', label: 'Warning', parts: toastParts },
      { id: 'molecules-mptoaststack--info', label: 'Info', parts: toastParts },
      { id: 'molecules-mptoaststack--with-action', label: 'With action', parts: [] },
    ],
  },
  {
    key: 'stepper',
    liquidsky: ['MpStepper', 'MpVStepper'],
    status: 'matched',
    reference: 'MpWizardShell (Patterns › Wizard Shell); the steps alone are MpWizardSteps',
    note: 'MpStepper is steps, the content of the current step and the actions. That whole is MpWizardShell: the steps in its header, the content in its body, Back and Continue in its footer. Use its `standalone` form for a stepper inside a page.',
    stories: [
      { id: 'patterns-wizard-shell-mpwizardshell--default', label: 'Steps, content and actions', parts: [] },
      {
        id: 'atoms-mpwizardsteps--four-steps-mid-progress',
        label: 'Four steps, mid progress',
        parts: [
          { part: 'done step', selector: '.mp-wizard-step--done', props: ['column-gap', ...TEXT] },
          { part: 'done marker', selector: '.mp-wizard-step--done .mp-wizard-step__num', props: ['width', 'height', 'color', ...SURFACE] },
          { part: 'active step', selector: '.mp-wizard-step--active', props: TEXT },
          { part: 'active marker', selector: '.mp-wizard-step--active .mp-wizard-step__num', props: ['width', 'height', 'color', ...SURFACE] },
          { part: 'upcoming step', selector: '.mp-wizard-step:not(.mp-wizard-step--done):not(.mp-wizard-step--active)', props: TEXT },
          { part: 'upcoming marker', selector: '.mp-wizard-step:not(.mp-wizard-step--done):not(.mp-wizard-step--active) .mp-wizard-step__num', props: ['width', 'height', 'color', ...SURFACE] },
          { part: 'connector', selector: '.mp-wizard-step__rail', props: ['width', 'height', 'background-color'] },
        ],
      },
    ],
  },
  {
    key: 'date-picker',
    liquidsky: ['MpDatePicker', 'MpVDatePicker'],
    status: 'matched',
    reference: 'The single-date field (Patterns › Form Fields): a field that opens a calendar and takes one date',
    stories: [
      {
        id: 'patterns-form-fields--date-field',
        label: 'Date field',
        parts: [
          { part: 'field', selector: '.mp-story-canvas .v-field', props: ['height', 'border-radius', 'background-color'], tokens: { height: 'component.field.height.md', 'border-radius': 'component.input.radius' } },
          { part: 'label', selector: '.mp-story-canvas .v-field-label--floating', props: TEXT },
          { part: 'value', selector: '.mp-story-canvas .v-field__input', props: TEXT },
          { part: 'calendar icon', selector: '.mp-story-canvas .v-field__append-inner .v-icon', props: ['width', 'height', 'color'] },
        ],
      },
      {
        id: 'patterns-form-fields--date-field-open',
        label: 'Calendar open',
        parts: [
          { part: 'calendar panel', selector: '.v-menu > .v-overlay__content > .v-date-picker', props: ['border-radius', 'background-color', 'box-shadow'] },
          { part: 'weekday', selector: '.v-date-picker-month__weekday', props: TEXT },
          { part: 'day', selector: '.v-date-picker-month__day-btn', props: ['width', 'height', ...TEXT] },
          { part: 'selected day', selector: '.v-date-picker-month__day--selected .v-date-picker-month__day-btn', props: ['background-color', 'color', 'border-radius'] },
        ],
      },
    ],
  },
  {
    key: 'date-range',
    liquidsky: ['MpDateRangeSelect'],
    status: 'matched',
    reference: 'MpDateRangeSelect',
    note: 'This is the design for picking a date range (presets and custom range fields), as used on reports and dashboards. One date is the date-picker entry.',
    stories: [
      {
        id: 'molecules-mpdaterangeselect--menu-open',
        label: 'Preset menu open',
        parts: [
          { part: 'trigger', selector: '.mp-range-trigger', props: ['height', 'padding', 'border-radius', 'border-top-color', 'background-color', ...TEXT], tokens: { height: 'component.control.height' } },
          { part: 'panel', selector: '.v-menu > .v-overlay__content .v-card', props: ['min-width', 'padding', 'box-shadow', ...SURFACE] },
          { part: 'option', selector: '.v-menu .v-list-item:not(.v-list-item--active)', props: ['min-height', 'padding', 'border-radius', 'color'] },
          { part: 'active option', selector: '.v-menu .v-list-item--active', props: ['background-color', 'color'] },
        ],
      },
      { id: 'molecules-mpdaterangeselect--custom-panel-open', label: 'Custom range open', parts: [] },
    ],
  },
  {
    key: 'dropdown',
    liquidsky: ['MpDropdown', 'MpVSelect', 'MpVAutocomplete', 'MpVCombobox'],
    status: 'matched',
    reference: 'v-select / v-autocomplete on the form-field baseline (Patterns › Form Fields)',
    notRequired: [LABEL_ABOVE_FIELD],
    stories: [
      {
        id: 'patterns-form-fields--selected-with-checkmark',
        label: 'Select, menu open',
        parts: [
          { part: 'field', selector: '.mp-story-canvas .v-field', props: ['height', 'border-radius', 'background-color'], tokens: { height: 'component.field.height.md', 'border-radius': 'component.input.radius' } },
          { part: 'label', selector: '.mp-story-canvas .v-field-label--floating', props: TEXT },
          { part: 'menu panel', selector: '.v-select__content > .v-sheet', props: ['border-radius', 'box-shadow', 'background-color'], tokens: { 'border-radius': 'component.menu.radius' } },
          { part: 'option', selector: '.v-menu .v-list-item:not(.v-list-item--active)', props: ['min-height', 'padding', 'border-radius', 'color'], tokens: { 'min-height': 'component.menu.itemHeight' } },
          { part: 'option label', selector: '.v-menu .v-list-item:not(.v-list-item--active) .v-list-item-title', props: TEXT },
          { part: 'selected option', selector: '.v-menu .v-list-item--active', props: ['background-color', 'color'] },
        ],
      },
      { id: 'patterns-form-fields--multiple-with-chips', label: 'Several values as chips', parts: [] },
      { id: 'patterns-form-fields--multiple-menu-open', label: 'Several values, menu open', parts: [] },
      { id: 'patterns-form-fields--multiple-typing', label: 'Several values, typing to narrow the list', parts: [] },
      { id: 'patterns-form-fields--multiple-select-all', label: 'Several values, with Select all', parts: [] },
      { id: 'patterns-form-fields--all-states', label: 'Field states', parts: [] },
    ],
  },
  {
    key: 'onboarding-banner',
    liquidsky: ['MpOnboardingBanner'],
    status: 'matched',
    reference: 'MpProgressCard',
    note: 'The progress card that opens Get started, under a name that says what it is, not where it is used. On a task page it takes the task as its title, puts the count on its own line and ends in a link back to the list.',
    stories: [
      {
        id: 'molecules-mpprogresscard--default',
        label: 'On Get started',
        parts: [
          { part: 'card', selector: '.mp-progress-card', props: ['padding', 'column-gap', 'border-top-color', 'border-top-width', ...SURFACE], tokens: { padding: 'component.card.padding', 'column-gap': 'space.20', 'border-radius': 'component.card.radius' } },
          { part: 'ring', selector: '.mp-progress-card__ring', props: ['width', 'height', 'color'] },
          { part: 'title', selector: '.mp-progress-card__title', props: TEXT },
          { part: 'caption', selector: '.mp-progress-card__caption', props: TEXT },
          { part: 'bar', selector: '.mp-progress-card__bar', props: ['height', 'border-radius', 'color'] },
        ],
      },
      {
        id: 'molecules-mpprogresscard--on-task-page',
        label: 'On a task page',
        parts: [
          { part: 'count', selector: '.mp-progress-card__count', props: TEXT },
          { part: 'action', selector: '.mp-progress-card__action', props: [...TEXT, 'column-gap'] },
        ],
      },
    ],
  },
  {
    key: 'onboarding-checklists',
    liquidsky: ['MpChecklist', 'MpOnboardingScreenChecklists'],
    status: 'matched',
    reference: 'MpChecklist',
    note: 'The checklist on its own: groups of tasks, each row done, to do or skipped, one task open at a time. The page title and the progress card (MpProgressCard) sit above it and are not part of it.',
    stories: [
      {
        id: 'molecules-mpchecklist--default',
        label: 'The checklist alone',
        parts: [
          { part: 'group title', selector: '.mp-checklist__title', props: TEXT },
          { part: 'task group card', selector: '.mp-checklist__group .v-card', props: ['border-radius', 'border-top-color', 'border-top-width', 'box-shadow', 'background-color'], tokens: { 'border-radius': 'component.card.radius' } },
          { part: 'task row', selector: '.mp-checklist__row', props: ['padding', 'column-gap'] },
          { part: 'task row divider', selector: '.mp-checklist__task', props: ['border-bottom-color'] },
          { part: 'done check', selector: '.mp-checklist__task--done .mp-checklist__check .v-icon', props: ['width', 'height', 'color'] },
          { part: 'done title', selector: '.mp-checklist__task--done .mp-checklist__task-title', props: TEXT },
          { part: 'to-do check', selector: '.mp-checklist__task--todo .mp-checklist__check .v-icon', props: ['width', 'height', 'color'] },
          { part: 'to-do title', selector: '.mp-checklist__task--todo .mp-checklist__task-title', props: TEXT },
          { part: 'time chip', selector: '.mp-checklist__task--todo .v-chip', props: ['height', 'padding', 'border-radius', ...TEXT] },
        ],
      },
      { id: 'molecules-mpchecklist--task-open', label: 'A task open', parts: [] },
      { id: 'molecules-mpchecklist--states', label: 'Task states', parts: [] },
      { id: 'product-onboarding-get-started--default', label: 'On the Get started page', parts: [] },
    ],
  },
  {
    key: 'buttons',
    liquidsky: ['MpButton', 'MpVBtn'],
    status: 'matched',
    reference: 'v-btn on the global baseline (Foundations › Buttons)',
    stories: [
      {
        id: 'foundations-buttons--variants',
        label: 'Variants',
        parts: [
          { part: 'primary button', selector: '.mp-story-canvas .v-btn--variant-flat', props: ['height', 'padding', 'border-radius', 'background-color', 'color', 'font-size', 'font-weight'], tokens: BUTTON_TOKENS },
          { part: 'outlined button', selector: '.mp-story-canvas .v-btn--variant-outlined', props: ['height', 'border-radius', 'border-top-width', 'border-top-color', 'background-color', 'color'], tokens: BUTTON_TOKENS },
          { part: 'tonal button', selector: '.mp-story-canvas .v-btn--variant-tonal', props: ['height', 'border-radius', 'color'], tokens: BUTTON_TOKENS },
          { part: 'tonal button fill', selector: '.mp-story-canvas .v-btn--variant-tonal .v-btn__underlay', props: ['background-color', 'opacity'] },
          { part: 'text button', selector: '.mp-story-canvas .v-btn--variant-text', props: ['height', 'border-radius', 'background-color', 'color'], tokens: BUTTON_TOKENS },
        ],
      },
      {
        id: 'foundations-buttons--sizes',
        label: 'Sizes',
        parts: [
          { part: 'small button', selector: '.mp-story-canvas .v-btn--size-small', props: ['height', 'padding', 'font-size'], tokens: { height: 'component.control.height' } },
          { part: 'default button', selector: '.mp-story-canvas .v-btn--size-default', props: ['height', 'padding', 'font-size'], tokens: { height: 'component.control.height' } },
          { part: 'large button', selector: '.mp-story-canvas .v-btn--size-large', props: ['height', 'padding', 'font-size'] },
        ],
      },
      {
        id: 'foundations-buttons--interaction-states',
        label: 'Interaction states',
        parts: [
          { part: 'destructive button', selector: '.mp-story-canvas .v-btn.bg-error', props: ['background-color', 'color'] },
        ],
      },
    ],
  },
  {
    key: 'segmented-control',
    liquidsky: ['MpVBtnToggle'],
    status: 'matched',
    reference: 'MpSegmentedControl',
    stories: [
      {
        id: 'atoms-mpsegmentedcontrol--default',
        label: 'Default',
        parts: [
          { part: 'track', selector: '.mp-segmented', props: ['height', 'padding', ...SURFACE], tokens: { height: 'component.segmented.height.md', padding: 'component.segmented.padding', 'border-radius': 'component.segmented.radius' } },
          { part: 'segment', selector: '.mp-segmented .v-btn:not(.v-btn--active)', props: ['height', 'padding', 'border-radius', 'background-color', 'color', 'font-size', 'font-weight'], tokens: { height: 'component.segmented.itemHeight.md' } },
          { part: 'selected segment', selector: '.mp-segmented .v-btn--active', props: ['height', 'background-color', 'color', 'box-shadow'], tokens: { height: 'component.segmented.itemHeight.md' } },
        ],
      },
      {
        id: 'atoms-mpsegmentedcontrol--sizes',
        label: 'Sizes',
        parts: [
          { part: 'small track', selector: '.mp-segmented--sm', props: ['height', 'padding'], tokens: { height: 'component.segmented.height.sm', padding: 'component.segmented.padding' } },
          { part: 'small segment', selector: '.mp-segmented--sm .v-btn', props: ['width', 'height', 'font-size'], tokens: { height: 'component.segmented.itemHeight.sm' } },
        ],
      },
    ],
  },
  {
    key: 'text-fields',
    liquidsky: ['MpVTextField', 'MpVTextarea', 'MpVMaskInput', 'MpVFileInput', 'MpVDateInput', 'MpNumberInput', 'MpVForm'],
    status: 'matched',
    reference: 'Vuetify fields on the form-field baseline (Patterns › Form Fields)',
    note: 'One label style (static top label), one size ramp (32 / 40 / 48 from the density prop). A number input is a text field with a suffix.',
    notRequired: [LABEL_ABOVE_FIELD],
    stories: [
      {
        id: 'patterns-form-fields--all-states',
        label: 'Field states',
        parts: [
          { part: 'field', selector: '.mp-story-canvas .v-field', props: ['height', 'border-radius', 'background-color'], tokens: { height: 'component.field.height.md', 'border-radius': 'component.input.radius' } },
          { part: 'field border', selector: '.mp-story-canvas .v-field__outline__start', props: ['border-top-width', 'border-top-color'], tokens: { 'border-top-width': 'component.field.borderWidth' } },
          { part: 'label', selector: '.mp-story-canvas .v-field-label--floating', props: TEXT },
          { part: 'value', selector: '.mp-story-canvas .v-input--dirty .v-field__input', props: [...TEXT, 'padding'] },
          { part: 'disabled field border', selector: '.mp-story-canvas .v-input--disabled .v-field__outline__start', props: ['border-top-width', 'border-top-color'] },
          { part: 'disabled value', selector: '.mp-story-canvas .v-input--disabled .v-field__input', props: ['color'] },
          { part: 'read-only field', selector: '.mp-story-canvas .mp-field-readonly .v-field', props: ['background-color'] },
          { part: 'read-only field border', selector: '.mp-story-canvas .mp-field-readonly .v-field__outline__start', props: ['border-top-width', 'border-top-color'] },
          { part: 'error field border', selector: '.mp-story-canvas .v-input--error .v-field__outline__start', props: ['border-top-width', 'border-top-color'], tokens: { 'border-top-width': 'component.field.borderWidthActive' } },
          { part: 'error message', selector: '.mp-story-canvas .v-input--error .v-messages__message', props: TEXT },
          { part: 'hint', selector: '.mp-story-canvas .v-input:not(.v-input--error) .v-messages__message', props: TEXT },
        ],
      },
      {
        id: 'patterns-form-fields--sizes',
        label: 'Sizes',
        parts: [
          { part: 'small field', selector: '.mp-story-canvas .v-input--density-compact .v-field', props: ['height', 'border-radius'], tokens: { height: 'component.field.height.sm', 'border-radius': 'component.input.radius' } },
          { part: 'small field value', selector: '.mp-story-canvas .v-input--density-compact .v-field__input', props: ['font-size', 'padding'] },
          { part: 'medium field', selector: '.mp-story-canvas .v-input--density-comfortable .v-field', props: ['height', 'border-radius'], tokens: { height: 'component.field.height.md', 'border-radius': 'component.input.radius' } },
          { part: 'medium field value', selector: '.mp-story-canvas .v-input--density-comfortable .v-field__input', props: ['font-size', 'padding'] },
          { part: 'large field', selector: '.mp-story-canvas .v-input--density-default .v-field', props: ['height', 'border-radius'], tokens: { height: 'component.field.height.lg', 'border-radius': 'component.input.radius' } },
          { part: 'large field value', selector: '.mp-story-canvas .v-input--density-default .v-field__input', props: ['font-size', 'padding'] },
        ],
      },
      {
        id: 'patterns-form-fields--prefix-suffix',
        label: 'Prefix and suffix',
        parts: [
          { part: 'prefix', selector: '.mp-story-canvas .v-text-field__prefix', props: ['font-size', 'font-weight', 'color'] },
          { part: 'suffix', selector: '.mp-story-canvas .v-text-field__suffix', props: ['font-size', 'font-weight', 'color'] },
        ],
      },
      {
        id: 'patterns-form-fields--form-layout',
        label: 'Form layout',
        parts: [
          { part: 'section heading', selector: '.mp-story-canvas .mp-form-section__title', props: OVERLINE },
          { part: 'form grid', selector: '.mp-story-canvas .mp-form-grid', props: ['row-gap', 'column-gap'], tokens: { 'row-gap': 'component.field.groupGap', 'column-gap': 'component.field.groupGap' } },
          { part: 'textarea', selector: '.mp-story-canvas .v-textarea .v-field', props: ['border-radius', 'background-color'], tokens: { 'border-radius': 'component.input.radius' } },
          { part: 'textarea value', selector: '.mp-story-canvas .v-textarea textarea', props: [...TEXT, 'padding'] },
        ],
      },
    ],
  },
  {
    key: 'selection-controls',
    liquidsky: ['MpVCheckbox', 'MpVCheckboxBtn', 'MpVRadio', 'MpVRadioGroup', 'MpVSwitch'],
    status: 'matched',
    reference: 'Vuetify selection controls on the theme defaults (Foundations › Selection Controls); MpFormField labels a group',
    stories: [
      { id: 'foundations-selection-controls--variants', label: 'Checkbox, radio group and switch', parts: [] },
      {
        id: 'foundations-selection-controls--states',
        label: 'States',
        parts: [
          { part: 'checkbox', selector: '.v-checkbox .v-selection-control__wrapper', props: ['width', 'height'] },
          { part: 'checkbox mark', selector: '.v-checkbox .v-selection-control__input .v-icon', props: ['width', 'height', 'color'] },
          { part: 'checkbox mark, on', selector: '.v-checkbox .v-selection-control--dirty .v-selection-control__input .v-icon', props: ['color'] },
          { part: 'checkbox label', selector: '.v-checkbox .v-label', props: TEXT, tokens: { 'font-size': 'fontSize.14' } },
          { part: 'disabled checkbox', selector: '.v-checkbox .v-selection-control--disabled', props: ['opacity'] },
          { part: 'disabled checkbox label', selector: '.v-checkbox .v-selection-control--disabled .v-label', props: ['color', 'opacity'] },
          { part: 'error checkbox mark', selector: '.v-checkbox.v-input--error .v-selection-control__input .v-icon', props: ['color'] },
          { part: 'error checkbox label', selector: '.v-checkbox.v-input--error .v-label', props: ['color'] },
          { part: 'error message', selector: '.v-checkbox.v-input--error .v-messages__message', props: TEXT },
          { part: 'radio', selector: '.v-radio .v-selection-control__wrapper', props: ['width', 'height'] },
          { part: 'radio mark', selector: '.v-radio .v-selection-control__input .v-icon', props: ['width', 'height', 'color'] },
          { part: 'radio mark, on', selector: '.v-radio.v-selection-control--dirty .v-selection-control__input .v-icon', props: ['color'] },
          { part: 'radio label', selector: '.v-radio .v-label', props: TEXT, tokens: { 'font-size': 'fontSize.14' } },
          { part: 'switch track', selector: '.v-switch .v-switch__track', props: ['width', 'height', 'border-radius', 'background-color', 'opacity'] },
          { part: 'switch track, on', selector: '.v-switch .v-selection-control--dirty .v-switch__track', props: ['background-color', 'opacity'] },
          { part: 'switch thumb', selector: '.v-switch .v-switch__thumb', props: ['width', 'height', 'border-radius', 'background-color', 'box-shadow'] },
          { part: 'switch thumb, on', selector: '.v-switch .v-selection-control--dirty .v-switch__thumb', props: ['background-color'] },
          { part: 'switch label', selector: '.v-switch .v-label', props: TEXT, tokens: { 'font-size': 'fontSize.14' } },
        ],
      },
      { id: 'molecules-mpformfield--default', label: 'Radio group with label', parts: [] },
    ],
  },
  {
    key: 'tabs',
    liquidsky: ['MpVTabs', 'MpVTab'],
    status: 'matched',
    reference: 'MpFilterTabs',
    stories: [
      {
        id: 'atoms-mpfiltertabs--default',
        label: 'Default',
        parts: [
          { part: 'tab bar', selector: '.mp-filter-tabs', props: ['height'] },
          { part: 'tab', selector: '.mp-filter-tabs__tab:not(.v-tab--selected)', props: ['height', 'padding', 'color', 'font-size', 'font-weight'] },
          { part: 'selected tab', selector: '.mp-filter-tabs__tab.v-tab--selected', props: ['color', 'font-size', 'font-weight'] },
          { part: 'selected tab underline', selector: '.mp-filter-tabs__tab.v-tab--selected .v-tab__slider', props: ['height', 'background-color', 'opacity'] },
          { part: 'count', selector: '.mp-filter-tabs__tab:not(.v-tab--selected) .mp-filter-tabs__count', props: ['height', 'border-radius', 'color', 'font-size', 'font-weight'] },
          { part: 'selected tab count', selector: '.mp-filter-tabs__tab.v-tab--selected .mp-filter-tabs__count', props: ['color'] },
        ],
      },
      { id: 'atoms-mpfiltertabs--states', label: 'States', parts: [] },
    ],
  },
  {
    key: 'status-chip',
    liquidsky: ['MpVStatusChip', 'MpVChip'],
    status: 'matched',
    reference: 'MpStatusChip',
    stories: [
      {
        id: 'atoms-mpstatuschip--variants',
        label: 'Variants',
        parts: [
          { part: 'chip', selector: '.mp-status-chip', props: ['height', 'padding', 'border-radius', 'color', 'font-size', 'font-weight'], tokens: { height: 'component.chip.height.md' } },
          { part: 'chip fill', selector: '.mp-status-chip .v-chip__underlay', props: ['background-color', 'opacity'] },
          { part: 'warning chip', selector: '.mp-status-chip--warning', props: ['color'] },
          { part: 'danger chip', selector: '.mp-status-chip--danger', props: ['color'] },
          { part: 'neutral chip', selector: '.mp-status-chip--neutral', props: ['color'] },
          { part: 'flat chip', selector: '.mp-status-chip.v-chip--variant-flat', props: ['background-color', 'color'] },
          { part: 'outlined chip', selector: '.mp-status-chip.v-chip--variant-outlined', props: ['border-top-width', 'border-top-color', 'background-color', 'color'] },
        ],
      },
      {
        id: 'atoms-mpstatuschip--sizes',
        label: 'Sizes',
        parts: [
          { part: 'small chip', selector: '.mp-status-chip--sm', props: ['height', 'padding', 'font-size'], tokens: { height: 'component.chip.height.sm' } },
          { part: 'small chip icon', selector: '.mp-status-chip--sm .mp-status-chip__icon', props: ['width', 'height'] },
          { part: 'medium chip', selector: '.mp-status-chip--md', props: ['height', 'padding', 'font-size'], tokens: { height: 'component.chip.height.md' } },
          { part: 'medium chip icon', selector: '.mp-status-chip--md .mp-status-chip__icon', props: ['width', 'height'] },
          { part: 'large chip', selector: '.mp-status-chip--lg', props: ['height', 'padding', 'font-size'], tokens: { height: 'component.chip.height.lg' } },
          { part: 'large chip icon', selector: '.mp-status-chip--lg .mp-status-chip__icon', props: ['width', 'height'] },
        ],
      },
      { id: 'atoms-mpstatuschip--all-types', label: 'All status types', parts: [] },
    ],
  },
  {
    key: 'alert',
    liquidsky: ['MpVAlert'],
    status: 'matched',
    reference: 'MpAlert',
    stories: [
      {
        id: 'molecules-mpalert--variants',
        label: 'Tones',
        parts: [
          { part: 'alert', selector: '.mp-alert', props: ['padding', 'column-gap', 'color', ...SURFACE] },
          { part: 'icon', selector: '.mp-alert__icon', props: ['width', 'height', 'color'] },
          { part: 'message', selector: '.mp-alert__message', props: TEXT },
          { part: 'success alert', selector: '.mp-alert--success', props: ['background-color', 'color'] },
          { part: 'warning alert', selector: '.mp-alert--warning', props: ['background-color', 'color'] },
          { part: 'error alert', selector: '.mp-alert--error', props: ['background-color', 'color'] },
        ],
      },
      {
        id: 'molecules-mpalert--states',
        label: 'States',
        parts: [
          { part: 'title', selector: '.mp-alert__title', props: TEXT },
          { part: 'actions', selector: '.mp-alert__actions', props: ['column-gap', 'margin-top'] },
          { part: 'action button', selector: '.mp-alert__actions .v-btn', props: ['height', 'border-radius', 'color'], tokens: BUTTON_TOKENS },
          { part: 'dismiss button', selector: '.mp-alert__dismiss', props: ['width', 'height', 'border-radius', 'color'] },
        ],
      },
    ],
  },
  {
    key: 'search-bar',
    liquidsky: ['MpSearchBar'],
    status: 'matched',
    reference: 'MpSearchBar',
    note: 'The field is a pill with a search icon, a placeholder and the shortcut. Here it also opens a panel of results and actions; a search bar that only filters the page behind it uses the field alone.',
    stories: [
      {
        id: 'molecules-mpsearchbar--default',
        label: 'The field',
        parts: [
          { part: 'search field', selector: '.appbar-search .v-field', props: ['height', 'border-radius', 'background-color', 'border-top-color'] },
          { part: 'shortcut', selector: '.appbar-search-cmd', props: ['padding', 'border-radius', 'border-top-color', ...TEXT] },
        ],
      },
      { id: 'molecules-mpsearchbar--open', label: 'Panel open', parts: [] },
      { id: 'molecules-mpsearchbar--type-tabs', label: 'Panel with type tabs', parts: [] },
      { id: 'molecules-mpsearchbar--with-results', label: 'A query with matches', parts: [] },
      { id: 'patterns-app-shell-appbar--search-open', label: 'Search open', parts: [] },
      { id: 'patterns-app-shell-appbar--search-open-with-type-tabs', label: 'Search with type tabs', parts: [] },
    ],
  },
  {
    key: 'user-menu',
    liquidsky: ['MpUserDropdown', 'MpAccountDropdown', 'TheThemeSwitcher'],
    status: 'matched',
    reference: 'MpUserDropdown',
    note: 'The avatar at the end of the bar and the panel it opens. The panel changed on 25 December 2026 (One account menu proposal), with an account button (MpAccountDropdown) and a "?" menu (MpHelpMenu) beside it. That comes on top of the roll-out under way: the reference pictures and values still show the menu before it, so build to those until they are exported again.',
    stories: [
      {
        id: 'molecules-mpuserdropdown--open',
        label: 'Panel open',
        parts: [
          { part: 'trigger', selector: '.user-pill', props: ['width', 'height', 'border-radius', 'box-shadow'], tokens: { width: 'component.control.height' } },
          { part: 'panel', selector: '.user-menu-card', props: ['width', 'border-radius', 'background-color', 'box-shadow'] },
          { part: 'name', selector: '.um-header__name', props: TEXT },
          { part: 'group heading', selector: '.um-subheader', props: [...TEXT, 'letter-spacing', 'text-transform'] },
          { part: 'row', selector: '.um-item', props: ['min-height', 'padding', 'column-gap', 'border-radius'] },
          { part: 'row title', selector: '.um-item__title', props: TEXT },
          { part: 'row second line', selector: '.um-item__sub', props: TEXT },
        ],
      },
      { id: 'molecules-mpuserdropdown--accounts-panel', label: 'Account switcher open', parts: [] },
      { id: 'molecules-mpuserdropdown--language-panel', label: 'Language open', parts: [] },
      { id: 'molecules-mpuserdropdown--states', label: 'Guest', parts: [] },
      { id: 'patterns-app-shell-appbar--profile-menu-open', label: 'Profile menu open', parts: [] },
    ],
  },
  {
    key: 'notifications',
    liquidsky: ['MpNotificationsMenu', 'MpNotificationIcon', 'MpNotificationDrawer'],
    status: 'partial',
    reference: 'MpNotificationsMenu',
    note: 'The bell opens a menu panel in Marobase, not a side drawer. The bell, badge and rows carry over to MpNotificationDrawer; the drawer frame follows MpDrawerWrapper. The bell is one of the app bar\'s icon buttons (40px, measured under MpHeader); this story shows it outside the bar, at Vuetify\'s own 48px, so its size is not measured here.',
    stories: [
      {
        id: 'molecules-mpnotificationsmenu--open-panel',
        label: 'Panel open',
        parts: [
          { part: 'bell', selector: '.mp-notifications__badge .v-btn', props: ['color'] },
          { part: 'unread badge', selector: '.mp-notifications__badge .v-badge__badge', props: ['min-width', 'height', 'border-radius', 'background-color', 'color', 'font-size', 'font-weight'] },
          { part: 'panel', selector: '.mp-notifications__panel', props: ['width', 'box-shadow', ...SURFACE], tokens: { width: 'component.menu.panelWidth' } },
          { part: 'panel header', selector: '.mp-notifications__header', props: ['padding', 'border-bottom-width', 'border-bottom-color'] },
          { part: 'panel heading', selector: '.mp-notifications__heading', props: TEXT },
          { part: 'row', selector: '.mp-notifications__list .mp-list-row', props: ['padding', 'column-gap'] },
          { part: 'line between rows', selector: '.mp-notifications__list .mp-list-row + .mp-list-row', props: ['border-top-width', 'border-top-color'] },
          { part: 'row icon disc', selector: '.notification-row__disc', props: ['width', 'height', 'border-radius', 'background-color', 'color'] },
          { part: 'row title, unread', selector: '.notification-row__title--unread', props: TEXT },
          { part: 'row title, read', selector: '.notification-row__title:not(.notification-row__title--unread)', props: TEXT },
          { part: 'row time', selector: '.notification-row__time', props: TEXT },
          { part: 'unread dot', selector: '.notification-row__dot', props: ['width', 'height', 'border-radius', 'background-color'] },
        ],
      },
      { id: 'molecules-mpnotificationsmenu--empty', label: 'Nothing new', parts: [] },
    ],
  },
  {
    key: 'section-rail',
    liquidsky: ['MpSectionRail', 'StoreSectionRail', 'TheSecondaryNavigation'],
    status: 'matched',
    reference: 'MpSectionRail',
    stories: [
      {
        id: 'molecules-mpsectionrail--settings-flavor',
        label: 'Settings',
        parts: [
          { part: 'rail', selector: '.mp-section-rail', props: ['width', 'padding', 'background-color', 'border-right-width', 'border-right-color'], tokens: { width: 'layout.sectionRailWidth' } },
          { part: 'title', selector: '.mp-section-rail__title', props: TEXT },
          { part: 'search', selector: '.mp-section-rail__search', props: ['height', 'padding', 'border-radius', 'background-color', 'border-top-color'], tokens: { height: 'component.control.height', 'border-radius': 'component.input.radius' } },
          { part: 'group title', selector: '.mp-section-rail__group-title', props: OVERLINE },
          { part: 'item', selector: '.mp-section-rail__item:not(.mp-section-rail__item--active)', props: ['min-height', 'padding', 'border-radius', 'background-color', 'color'], tokens: { 'min-height': 'component.listItem.minHeight', 'border-radius': 'component.nav.itemRadius' } },
          { part: 'item label', selector: '.mp-section-rail__item:not(.mp-section-rail__item--active) .mp-section-rail__item-label', props: TEXT },
          { part: 'active item', selector: '.mp-section-rail__item--active', props: ['background-color', 'color', 'border-radius'] },
          { part: 'active item label', selector: '.mp-section-rail__item--active .mp-section-rail__item-label', props: TEXT },
          { part: 'item count', selector: '.mp-section-rail__item-count', props: TEXT },
        ],
      },
      {
        id: 'molecules-mpsectionrail--store-editor',
        label: 'Store editor',
        parts: [
          { part: 'back link', selector: '.mp-section-rail__back', props: TEXT },
          { part: 'identity', selector: '.mp-section-rail__identity', props: ['padding', 'column-gap'] },
          { part: 'identity icon', selector: '.mp-section-rail__identity .v-avatar', props: ['width', 'height', 'border-radius'] },
          { part: 'identity name', selector: '.mp-section-rail__identity-name', props: TEXT },
          { part: 'identity caption', selector: '.mp-section-rail__identity-caption', props: TEXT },
        ],
      },
    ],
  },
  {
    key: 'app-shell',
    liquidsky: ['MpAppShell', 'MpNavigation'],
    status: 'matched',
    reference: 'AppBar + AppSidebar together (Patterns › App Shell)',
    coveredBy: ['unified-navigation', 'header'],
    stories: [
      { id: 'patterns-app-shell-appsidebar--in-context-app-shell', label: 'Sidebar in the shell', parts: [] },
      { id: 'patterns-app-shell-appbar--in-context-app-shell', label: 'App bar in the shell', parts: [] },
    ],
  },
  {
    key: 'index-page',
    liquidsky: ['GenericIndexWrapper', 'GenericIndexPage'],
    status: 'matched',
    reference: 'Data Table pattern + MpFolderSelect, MpManageFoldersDrawer, MpMoveToFolderDialog',
    note: 'The page frame is MpPageHeader above the Data Table pattern. Folders are a menu in the toolbar, managed in a drawer.',
    coveredBy: ['page-title', 'data-table', 'table-actions', 'dialogs'],
    stories: [
      { id: 'patterns-data-table--default', label: 'List page', parts: [] },
      { id: 'molecules-mpfolderselect--open-menu', label: 'Folder menu', parts: [] },
      { id: 'molecules-mpmanagefoldersdrawer--campaigns', label: 'Manage folders', parts: [] },
      { id: 'molecules-mpmovetofolderdialog--default', label: 'Move to folder', parts: [] },
    ],
  },
  {
    key: 'empty-state',
    liquidsky: ['MpEmptyState'],
    status: 'matched',
    reference: 'MpEmptyState',
    stories: [
      {
        id: 'molecules-mpemptystate--default',
        label: 'Default',
        parts: [
          { part: 'state', selector: '.mp-empty-state', props: ['padding', 'min-height', 'text-align'], tokens: { padding: 'component.state.padding', 'min-height': 'component.state.minHeight' } },
          { part: 'icon', selector: '.mp-empty-state__icon .v-icon', props: ['width', 'height', 'color'] },
          { part: 'title', selector: '.mp-empty-state__title', props: TEXT },
          { part: 'description', selector: '.mp-empty-state__description', props: [...TEXT, 'max-width'], tokens: { 'max-width': 'component.state.measure' } },
          { part: 'action', selector: '.mp-empty-state__action', props: ['height', 'border-radius', 'background-color', 'color', 'font-size', 'font-weight'], tokens: BUTTON_TOKENS },
        ],
      },
      {
        id: 'molecules-mpemptystate--variants',
        label: 'Stack and launcher',
        parts: [
          { part: 'launcher', selector: '.mp-empty-state__launcher', props: ['width', 'row-gap'], tokens: { width: 'component.state.measureWide' } },
          { part: 'launcher button', selector: '.mp-empty-state__launcher .v-btn', props: ['height', 'border-radius', 'border-top-color', 'color'], tokens: BUTTON_TOKENS },
        ],
      },
      {
        id: 'molecules-mpemptystate--emphasis',
        label: 'Emphasis',
        parts: [
          { part: 'prominent state', selector: '.mp-empty-state--prominent', props: ['padding', 'min-height'], tokens: { padding: 'component.state.paddingProminent', 'min-height': 'component.state.minHeightProminent' } },
          { part: 'prominent title', selector: '.mp-empty-state--prominent .mp-empty-state__title', props: TEXT },
          { part: 'illustration', selector: '.mp-empty-state__illustration .mp-illustration', props: ['width', 'height'] },
        ],
      },
      { id: 'molecules-mpemptystate--states', label: 'States', parts: [] },
    ],
  },
  {
    key: 'error-state',
    liquidsky: ['MpErrorState'],
    status: 'matched',
    reference: 'MpErrorState',
    note: 'MpEmptyState in the error tone, with a retry. The frame, title and description are the empty state\'s; what differs is measured here.',
    stories: [
      {
        id: 'molecules-mperrorstate--default',
        label: 'Default',
        parts: [
          { part: 'icon disc', selector: '.mp-error-state .mp-empty-state__icon', props: ['width', 'height', ...SURFACE], tokens: { width: 'component.state.iconDisc', height: 'component.state.iconDisc' } },
          { part: 'icon', selector: '.mp-error-state .mp-empty-state__icon .v-icon', props: ['width', 'height', 'color'] },
          { part: 'title', selector: '.mp-error-state .mp-empty-state__title', props: TEXT },
          { part: 'description', selector: '.mp-error-state .mp-empty-state__description', props: TEXT },
          { part: 'retry button', selector: '.mp-error-state .mp-empty-state__action', props: ['height', 'border-radius', 'background-color', 'color'], tokens: BUTTON_TOKENS },
        ],
      },
      { id: 'molecules-mperrorstate--variants', label: 'Variants', parts: [] },
      { id: 'molecules-mperrorstate--no-retry', label: 'No retry', parts: [] },
    ],
  },
  // Listed in LiquidSky's Storybook under the same names as its next components to build. Each is
  // a full design here; the entries from `banner` to `wizard-step-card` are that list.
  {
    key: 'banner',
    liquidsky: ['MpBanner'],
    status: 'matched',
    reference: 'MpBanner',
    stories: [
      {
        id: 'molecules-mpbanner--default',
        label: 'Default',
        parts: [
          { part: 'banner', selector: '.mp-banner', props: ['min-height', 'padding', 'column-gap', 'border-radius', 'border-bottom-width', 'border-bottom-color', 'background-color', 'color'], tokens: { 'min-height': 'component.banner.minHeight' } },
          { part: 'icon', selector: '.mp-banner__icon', props: ['width', 'height', 'color'] },
          { part: 'message', selector: '.mp-banner__message', props: TEXT },
        ],
      },
      {
        id: 'molecules-mpbanner--variants',
        label: 'Tones',
        parts: [
          { part: 'success banner', selector: '.mp-banner--success', props: ['background-color', 'color'] },
          { part: 'warning banner', selector: '.mp-banner--warning', props: ['background-color', 'color'] },
          { part: 'error banner', selector: '.mp-banner--error', props: ['background-color', 'color'] },
        ],
      },
      {
        id: 'molecules-mpbanner--states',
        label: 'States',
        parts: [
          { part: 'actions', selector: '.mp-banner__actions', props: ['column-gap'] },
          { part: 'action button', selector: '.mp-banner__actions .v-btn', props: ['height', 'border-radius', 'color'], tokens: BUTTON_TOKENS },
          { part: 'dismiss button', selector: '.mp-banner__dismiss', props: ['width', 'height', 'border-radius', 'color'] },
        ],
      },
    ],
  },
  {
    key: 'chat-bubble',
    liquidsky: ['MpChatBubble'],
    status: 'matched',
    reference: 'MpChatBubble',
    stories: [
      {
        id: 'molecules-mpchatbubble--default',
        label: 'Default',
        parts: [
          { part: 'message', selector: '.mp-chat-bubble', props: ['column-gap'] },
          { part: 'content', selector: '.mp-chat-bubble__content', props: ['row-gap', 'max-width'], tokens: { 'row-gap': 'component.bubble.gap', 'max-width': 'component.bubble.maxWidth' } },
          { part: 'author', selector: '.mp-chat-bubble__author', props: TEXT },
          { part: 'time', selector: '.mp-chat-bubble__time', props: TEXT },
          { part: 'bubble', selector: '.mp-chat-bubble__bubble', props: ['padding-top', 'padding-left', 'border-top-left-radius', 'border-bottom-left-radius', 'border-top-width', 'border-top-color', 'background-color'], tokens: { 'padding-top': 'component.bubble.paddingBlock', 'padding-left': 'component.bubble.paddingInline', 'border-top-left-radius': 'component.bubble.radius', 'border-bottom-left-radius': 'component.bubble.tailRadius' } },
          { part: 'body', selector: '.mp-chat-bubble__body', props: TEXT },
        ],
      },
      {
        id: 'molecules-mpchatbubble--variants',
        label: 'Sides and tones',
        parts: [
          { part: 'accent bubble', selector: '.mp-chat-bubble--accent .mp-chat-bubble__bubble', props: ['background-color', 'color', 'border-top-color'] },
          { part: 'solid bubble', selector: '.mp-chat-bubble--solid .mp-chat-bubble__bubble', props: ['background-color', 'color', 'border-top-color'] },
          { part: 'bubble at the end side', selector: '.mp-chat-bubble--end .mp-chat-bubble__bubble', props: ['border-bottom-left-radius', 'border-bottom-right-radius'], tokens: { 'border-bottom-left-radius': 'component.bubble.radius', 'border-bottom-right-radius': 'component.bubble.tailRadius' } },
        ],
      },
      { id: 'molecules-mpchatbubble--states', label: 'States', parts: [] },
      {
        id: 'molecules-mpchatbubble--conversation',
        label: 'A conversation',
        parts: [
          { part: 'avatar column', selector: '.mp-chat-bubble__avatar', props: ['width'] },
        ],
      },
    ],
  },
  {
    key: 'coming-soon-tiles',
    liquidsky: ['MpComingSoonTiles'],
    status: 'matched',
    reference: 'MpComingSoonTiles',
    stories: [
      {
        id: 'molecules-mpcomingsoontiles--default',
        label: 'Default',
        parts: [
          { part: 'card', selector: '.coming-soon-card', props: ['padding', 'border-top-width', 'border-top-color', ...SURFACE], tokens: { 'border-radius': 'component.card.radius' } },
          { part: 'icon disc', selector: '.coming-soon-card__icon', props: ['width', 'height', 'color', ...SURFACE] },
          { part: 'title', selector: '.coming-soon-card .text-h6', props: TEXT },
          { part: 'description', selector: '.coming-soon-card .text-body-2', props: [...TEXT, 'max-width'] },
          { part: 'tile', selector: '.coming-soon-tile', props: ['padding', 'column-gap', 'border-top-width', 'border-top-color', ...SURFACE] },
          { part: 'tile icon', selector: '.coming-soon-tile__icon', props: ['width', 'height', 'color', ...SURFACE] },
          { part: 'tile title', selector: '.coming-soon-tile__title', props: TEXT },
          { part: 'tile description', selector: '.coming-soon-tile__desc', props: TEXT },
        ],
      },
      { id: 'molecules-mpcomingsoontiles--columns', label: 'Columns', parts: [] },
      { id: 'molecules-mpcomingsoontiles--states', label: 'States', parts: [] },
    ],
  },
  {
    key: 'form-section',
    liquidsky: ['MpFormSection'],
    status: 'matched',
    reference: 'MpFormSection',
    stories: [
      {
        id: 'molecules-mpformsection--default',
        label: 'Default',
        parts: [
          { part: 'title', selector: '.mp-form-section__title', props: OVERLINE },
        ],
      },
      {
        id: 'molecules-mpformsection--variants',
        label: 'With a description, required',
        parts: [
          { part: 'description', selector: '.mp-form-section__description', props: [...TEXT, 'margin-top'] },
          { part: 'required mark', selector: '.mp-form-section__required', props: ['color', 'margin-left'] },
        ],
      },
      {
        id: 'molecules-mpformsection--in-context-gift-card-sections',
        label: 'Sections in a form',
        parts: [
          { part: 'second section', selector: '.mp-form-section ~ .mp-form-section', props: ['margin-top'] },
        ],
      },
    ],
  },
  {
    key: 'illustration',
    liquidsky: ['MpIllustration'],
    status: 'matched',
    reference: 'MpIllustration',
    stories: [
      { id: 'atoms-mpillustration--default', label: 'Default', parts: [] },
      { id: 'atoms-mpillustration--variants', label: 'Every illustration', parts: [] },
      {
        id: 'atoms-mpillustration--sizes',
        label: 'Sizes',
        parts: [
          { part: 'small', selector: '.mp-illustration--sm', props: ['width', 'height', 'color'] },
          { part: 'medium', selector: '.mp-illustration--md', props: ['width', 'height', 'color'] },
          { part: 'large', selector: '.mp-illustration--lg', props: ['width', 'height', 'color'] },
        ],
      },
    ],
  },
  {
    key: 'kpi-card',
    liquidsky: ['MpKpiCard'],
    status: 'matched',
    reference: 'MpKpiCard',
    stories: [
      {
        id: 'molecules-mpkpicard--default',
        label: 'Default',
        parts: [
          { part: 'card', selector: '.mp-kpi-card', props: ['padding', 'border-top-width', 'border-top-color', ...SURFACE], tokens: { padding: 'component.card.padding', 'border-radius': 'component.card.radius' } },
          { part: 'icon', selector: '.mp-kpi-card__icon', props: ['width', 'height', 'color'] },
          { part: 'label', selector: '.mp-kpi-card__label', props: OVERLINE },
          { part: 'value', selector: '.mp-kpi-card .mp-kpi-value', props: TEXT },
          { part: 'trend', selector: '.mp-kpi-card__trend--positive', props: TEXT },
          { part: 'trend icon', selector: '.mp-kpi-card__trend-icon--positive', props: ['width', 'height', 'color'] },
        ],
      },
      {
        id: 'molecules-mpkpicard--negative-trend',
        label: 'A trend that went the wrong way',
        parts: [
          { part: 'negative trend', selector: '.mp-kpi-card__trend--negative', props: ['color'] },
          { part: 'negative trend icon', selector: '.mp-kpi-card__trend-icon--negative', props: ['color'] },
        ],
      },
      {
        id: 'molecules-mpkpicard--with-sparkline',
        label: 'With a period and a sparkline',
        parts: [
          { part: 'period', selector: '.mp-kpi-card__period', props: TEXT },
          { part: 'sparkline', selector: '.mp-kpi-card__sparkline', props: ['width', 'height'] },
        ],
      },
      { id: 'molecules-mpkpicard--dashboard-row', label: 'Four in a row', parts: [] },
    ],
  },
  {
    key: 'list-row',
    liquidsky: ['MpListRow'],
    status: 'matched',
    reference: 'MpListRow',
    stories: [
      {
        id: 'atoms-mplistrow--default',
        label: 'Default',
        parts: [
          { part: 'row', selector: '.mp-list-row', props: ['min-height', 'padding-top', 'column-gap'], tokens: { 'min-height': 'component.listItem.minHeight', 'padding-top': 'component.listItem.paddingBlock', 'column-gap': 'component.listItem.gap' } },
          { part: 'eyebrow', selector: '.mp-list-row__eyebrow', props: TEXT },
          { part: 'title', selector: '.mp-list-row__title', props: TEXT },
          { part: 'trailing text', selector: '.mp-list-row__trailing', props: TEXT },
        ],
      },
      {
        id: 'atoms-mplistrow--variants',
        label: 'Plain, divided and boxed',
        parts: [
          { part: 'line between divided rows', selector: '.mp-list-row--divided + .mp-list-row--divided', props: ['border-top-width', 'border-top-color'] },
          { part: 'boxed row', selector: '.mp-list-row--boxed', props: ['padding-left', 'border-top-width', 'border-top-color', ...SURFACE], tokens: { 'padding-left': 'component.listItem.paddingInline' } },
          { part: 'second line', selector: '.mp-list-row__subtitle', props: TEXT },
        ],
      },
      {
        id: 'atoms-mplistrow--density-and-emphasis',
        label: 'Density and emphasis',
        parts: [
          { part: 'compact row', selector: '.mp-list-row--compact', props: ['min-height', 'padding-top'] },
          { part: 'prominent title', selector: '.mp-list-row--prominent .mp-list-row__title', props: TEXT },
        ],
      },
      { id: 'atoms-mplistrow--states', label: 'States', parts: [] },
    ],
  },
  {
    key: 'option-card',
    liquidsky: ['MpOptionCard'],
    status: 'matched',
    reference: 'MpOptionCard',
    stories: [
      {
        id: 'molecules-mpoptioncard--default',
        label: 'Default',
        parts: [
          { part: 'card', selector: '.mp-option-card', props: ['border-top-width', 'border-top-color', ...SURFACE], tokens: { 'border-radius': 'component.card.radius' } },
          { part: 'body', selector: '.mp-option-card__body', props: ['padding'], tokens: { padding: 'component.card.padding' } },
          { part: 'icon tile', selector: '.mp-option-card__avatar', props: ['width', 'height', 'border-radius', 'color'] },
          { part: 'title', selector: '.mp-option-card__title', props: TEXT },
        ],
      },
      {
        id: 'molecules-mpoptioncard--variants',
        label: 'A toggle and a link',
        parts: [
          { part: 'selected card', selector: '.mp-option-card--selected', props: ['border-top-width', 'border-top-color', 'background-color', 'box-shadow'] },
        ],
      },
      {
        id: 'molecules-mpoptioncard--emphasis',
        label: 'Emphasis',
        parts: [
          { part: 'prominent card', selector: '.mp-option-card--prominent', props: ['background-color', 'color', 'border-top-color'] },
          { part: 'prominent card title', selector: '.mp-option-card--prominent .mp-option-card__title', props: ['color'] },
        ],
      },
      { id: 'molecules-mpoptioncard--states', label: 'States', parts: [] },
    ],
  },
  {
    key: 'rich-text-area',
    liquidsky: ['MpRichTextArea'],
    status: 'matched',
    reference: 'MpRichTextArea',
    notRequired: [LABEL_ABOVE_FIELD],
    stories: [
      {
        id: 'molecules-mprichtextarea--default',
        label: 'Default',
        parts: [
          { part: 'field', selector: '.mp-rich-text', props: ['row-gap'], tokens: { 'row-gap': 'component.field.labelGap' } },
          { part: 'label', selector: '.mp-rich-text__label', props: TEXT },
          { part: 'box', selector: '.mp-rich-text__box', props: ['border-top-width', 'border-top-color', ...SURFACE], tokens: { 'border-top-width': 'component.field.borderWidth', 'border-radius': 'component.input.radius' } },
          { part: 'toolbar', selector: '.mp-rich-text__toolbar', props: ['padding', 'column-gap', 'border-bottom-width', 'border-bottom-color'] },
          { part: 'tool button', selector: '.mp-rich-text__tool', props: ['width', 'height', 'border-radius', 'color'] },
          { part: 'text', selector: '.mp-rich-text__content .ProseMirror', props: [...TEXT, 'padding'] },
          { part: 'hint', selector: '.mp-rich-text__message', props: TEXT },
        ],
      },
      { id: 'molecules-mprichtextarea--sizes', label: 'Heights', parts: [] },
      {
        id: 'molecules-mprichtextarea--states',
        label: 'States',
        parts: [
          { part: 'error box', selector: '.mp-rich-text--error .mp-rich-text__box', props: ['border-top-color', 'box-shadow'] },
          { part: 'error message', selector: '.mp-rich-text--error .mp-rich-text__message', props: ['color'] },
          { part: 'disabled box', selector: '.mp-rich-text--disabled .mp-rich-text__box', props: ['border-top-color', 'color'] },
          { part: 'disabled label', selector: '.mp-rich-text--disabled .mp-rich-text__label', props: ['color'] },
        ],
      },
    ],
  },
  {
    key: 'section-header',
    liquidsky: ['MpSectionHeader'],
    status: 'matched',
    reference: 'MpSectionHeader',
    stories: [
      {
        id: 'atoms-mpsectionheader--default',
        label: 'Default',
        parts: [
          { part: 'title', selector: '.mp-section-title', props: TEXT },
        ],
      },
      {
        id: 'atoms-mpsectionheader--with-eyebrow-and-description',
        label: 'With an eyebrow and a description',
        parts: [
          { part: 'eyebrow', selector: '.mp-section-header__eyebrow', props: OVERLINE },
          { part: 'description', selector: '.mp-section-header__description', props: TEXT },
        ],
      },
      { id: 'atoms-mpsectionheader--variants', label: 'Variants', parts: [] },
    ],
  },
  {
    key: 'source-cloud-chip',
    liquidsky: ['MpSourceCloudChip'],
    status: 'matched',
    reference: 'MpSourceCloudChip',
    stories: [
      {
        id: 'atoms-mpsourcecloudchip--default',
        label: 'Default',
        parts: [
          { part: 'chip', selector: '.mp-source-cloud-chip', props: ['height', 'padding', 'column-gap', 'border-top-width', 'border-top-color', 'color', 'font-size', 'font-weight', ...SURFACE], tokens: { height: 'component.chip.height.md' } },
        ],
      },
      { id: 'atoms-mpsourcecloudchip--variants', label: 'Every cloud', parts: [] },
      {
        id: 'atoms-mpsourcecloudchip--sizes',
        label: 'Sizes',
        parts: [
          { part: 'small chip', selector: '.mp-source-cloud-chip--sm', props: ['height', 'font-size'], tokens: { height: 'component.chip.height.sm' } },
          { part: 'medium chip', selector: '.mp-source-cloud-chip--md', props: ['height', 'font-size'], tokens: { height: 'component.chip.height.md' } },
          { part: 'large chip', selector: '.mp-source-cloud-chip--lg', props: ['height', 'font-size'], tokens: { height: 'component.chip.height.lg' } },
        ],
      },
    ],
  },
  {
    key: 'split-handle',
    liquidsky: ['MpSplitHandle'],
    status: 'matched',
    reference: 'MpSplitHandle',
    stories: [
      {
        id: 'atoms-mpsplithandle--default',
        label: 'Default',
        parts: [
          { part: 'handle', selector: '.mp-split-handle', props: ['width', 'cursor'], tokens: { width: 'layout.splitHandleWidth' } },
          { part: 'grip', selector: '.mp-split-handle__grip', props: ['width', 'height', 'border-radius', 'background-color', 'opacity'] },
        ],
      },
      { id: 'atoms-mpsplithandle--variants', label: 'Variants', parts: [] },
      { id: 'atoms-mpsplithandle--states', label: 'States', parts: [] },
    ],
  },
  {
    key: 'split-pane',
    liquidsky: ['MpSplitPane'],
    status: 'matched',
    reference: 'MpSplitPane',
    note: 'Two panes with MpSplitHandle between them. The separator is measured under MpSplitHandle.',
    stories: [
      {
        id: 'molecules-mpsplitpane--default',
        label: 'Default',
        parts: [
          { part: 'handle', selector: '.mp-split-pane__handle', props: ['width'], tokens: { width: 'layout.splitHandleWidth' } },
        ],
      },
      { id: 'molecules-mpsplitpane--variants', label: 'Variants', parts: [] },
      { id: 'molecules-mpsplitpane--states', label: 'States', parts: [] },
    ],
  },
  {
    key: 'status-toggle',
    liquidsky: ['MpStatusToggle'],
    status: 'matched',
    reference: 'MpStatusToggle',
    note: 'A compact switch with the status beside it. The switch is the one under Foundations › Selection Controls, one size down.',
    stories: [
      { id: 'atoms-mpstatustoggle--default', label: 'Default', parts: [] },
      {
        id: 'atoms-mpstatustoggle--states',
        label: 'Active, paused and draft',
        parts: [
          { part: 'switch', selector: '.v-switch .v-selection-control__wrapper', props: ['width', 'height'] },
          { part: 'track, active', selector: '.v-switch .v-selection-control--dirty .v-switch__track', props: ['width', 'height', 'background-color', 'opacity'] },
          { part: 'track, paused', selector: '.v-switch .v-selection-control:not(.v-selection-control--dirty):not(.v-selection-control--disabled) .v-switch__track', props: ['background-color', 'opacity'] },
          { part: 'status, active', selector: '.v-switch + .text-success', props: TEXT },
          { part: 'status, paused', selector: '.v-switch + .text-warning', props: ['color'] },
          { part: 'switch, draft', selector: '.v-switch .v-selection-control--disabled', props: ['opacity'] },
        ],
      },
    ],
  },
  {
    key: 'table-skeleton',
    liquidsky: ['MpTableSkeleton'],
    status: 'matched',
    reference: 'MpTableSkeleton',
    stories: [
      {
        id: 'atoms-mptableskeleton--default',
        label: 'Default',
        parts: [
          { part: 'header row', selector: '.mp-table-skeleton__row--header', props: ['min-height', 'padding-top', 'padding-left', 'column-gap'], tokens: { 'min-height': 'component.table.headerMinHeight', 'padding-top': 'component.table.headerPaddingBlock', 'padding-left': 'component.table.cellPaddingInline' } },
          { part: 'header bar', selector: '.mp-table-skeleton__bar--head', props: ['height', ...SURFACE] },
          { part: 'row', selector: '.mp-table-skeleton__row:not(.mp-table-skeleton__row--header)', props: ['min-height', 'padding-top', 'padding-left', 'column-gap'], tokens: { 'min-height': 'component.table.rowMinHeight', 'padding-top': 'component.table.cellPaddingBlock', 'padding-left': 'component.table.cellPaddingInline' } },
          { part: 'bar', selector: '.mp-table-skeleton__bar:not(.mp-table-skeleton__bar--head)', props: ['height', ...SURFACE] },
        ],
      },
      { id: 'atoms-mptableskeleton--dimensions', label: 'Rows and columns', parts: [] },
      { id: 'atoms-mptableskeleton--in-context-loading-an-orders-table', label: 'In a table card', parts: [] },
    ],
  },
  {
    key: 'tag-chip',
    liquidsky: ['MpTagChip'],
    status: 'matched',
    reference: 'MpTagChip',
    stories: [
      {
        id: 'atoms-mptagchip--default',
        label: 'Default',
        parts: [
          { part: 'chip', selector: '.mp-tag-chip', props: ['height', 'padding-left', 'color', 'font-size', 'font-weight', ...SURFACE], tokens: { height: 'component.chip.height.md', 'padding-left': 'component.chip.paddingInline', 'border-radius': 'component.chip.radius' } },
        ],
      },
      {
        id: 'atoms-mptagchip--variants',
        label: 'Every colour',
        parts: [
          { part: 'sky', selector: '.mp-tag-chip--sky', props: ['background-color', 'color'] },
          { part: 'green', selector: '.mp-tag-chip--green', props: ['background-color', 'color'] },
          { part: 'slate', selector: '.mp-tag-chip--slate', props: ['background-color', 'color'] },
          { part: 'amber', selector: '.mp-tag-chip--amber', props: ['background-color', 'color'] },
          { part: 'violet', selector: '.mp-tag-chip--violet', props: ['background-color', 'color'] },
          { part: 'blue', selector: '.mp-tag-chip--blue', props: ['background-color', 'color'] },
          { part: 'orange', selector: '.mp-tag-chip--orange', props: ['background-color', 'color'] },
          { part: 'red', selector: '.mp-tag-chip--red', props: ['background-color', 'color'] },
        ],
      },
      {
        id: 'atoms-mptagchip--sizes',
        label: 'Sizes',
        parts: [
          { part: 'small chip', selector: '.mp-tag-chip--sm', props: ['height', 'font-size'], tokens: { height: 'component.chip.height.sm' } },
          { part: 'medium chip', selector: '.mp-tag-chip--md', props: ['height', 'font-size'], tokens: { height: 'component.chip.height.md' } },
          { part: 'removable chip', selector: '.mp-tag-chip--removable', props: ['padding-right', 'column-gap'] },
          { part: 'remove button', selector: '.mp-tag-chip__remove', props: ['width', 'height', 'border-radius', 'color'] },
        ],
      },
      { id: 'atoms-mptagchip--states', label: 'States', parts: [] },
    ],
  },
  {
    key: 'usage-meter',
    liquidsky: ['MpUsageMeter'],
    status: 'matched',
    reference: 'MpUsageMeter',
    stories: [
      {
        id: 'atoms-mpusagemeter--default',
        label: 'Default',
        parts: [
          { part: 'label', selector: '.mp-usage-meter__label', props: TEXT },
          { part: 'value', selector: '.mp-usage-meter__value', props: TEXT },
          { part: 'bar', selector: '.mp-usage-meter .v-progress-linear', props: ['height', 'border-radius'] },
          { part: 'bar track', selector: '.mp-usage-meter .v-progress-linear__background', props: ['background-color', 'opacity'] },
          { part: 'bar fill', selector: '.mp-usage-meter .v-progress-linear__determinate', props: ['background-color'] },
        ],
      },
      {
        id: 'atoms-mpusagemeter--states',
        label: 'States',
        parts: [
          { part: 'hint', selector: '.mp-usage-meter__hint', props: TEXT },
        ],
      },
      { id: 'atoms-mpusagemeter--compact-with-hint', label: 'Compact', parts: [] },
    ],
  },
  {
    key: 'wizard-step-card',
    liquidsky: ['MpWizardStepCard'],
    status: 'matched',
    reference: 'MpWizardStepCard',
    stories: [
      {
        id: 'molecules-mpwizardstepcard--default',
        label: 'Default',
        parts: [
          { part: 'card', selector: '.mp-wizard-step-card', props: ['padding', 'border-top-width', 'border-top-color', ...SURFACE], tokens: { padding: 'component.card.paddingSpacious', 'border-radius': 'component.card.radius' } },
          { part: 'title', selector: '.mp-wizard-step-card__title', props: TEXT },
          { part: 'description', selector: '.mp-wizard-step-card > .text-body-2', props: TEXT },
          { part: 'divider', selector: '.mp-wizard-step-card__divider', props: ['border-top-width', 'border-top-color', 'margin-bottom'] },
        ],
      },
      { id: 'molecules-mpwizardstepcard--variants', label: 'Variants', parts: [] },
      { id: 'molecules-mpwizardstepcard--states', label: 'States', parts: [] },
    ],
  },
  {
    key: 'apps-dropdown',
    liquidsky: ['MpAppsDropdown'],
    status: 'no-reference',
    reference: 'None',
    note: 'Marobase has no product switcher in the bar; the clouds are sections of one sidebar. Needs a design decision if LiquidSky keeps it.',
    stories: [],
  },
  {
    key: 'timezone',
    liquidsky: ['MpTimezone'],
    status: 'no-reference',
    reference: 'None',
    note: 'Marobase shows no live clock in the bar. Needs a design decision if LiquidSky keeps it.',
    stories: [],
  },
  {
    key: 'folder-tree',
    liquidsky: ['ClassicFolderTree', 'SlVueTreeNext'],
    status: 'no-reference',
    reference: 'None',
    note: 'Marobase files items through a folder menu (MpFolderSelect), not a tree. These stay Classic-only unless a tree is designed.',
    stories: [],
  },
  {
    key: 'value-display',
    liquidsky: ['MpNumber', 'MpPriceDisplay', 'MpMultiCellValue', 'MpClipboard'],
    status: 'no-reference',
    reference: 'None',
    note: 'Formatting helpers with no design of their own: text follows the body or table-cell type around them.',
    stories: [],
  },
  {
    key: 'expansion-panels',
    liquidsky: ['MpVExpansionPanels', 'MpVExpansionPanel'],
    status: 'no-reference',
    reference: 'None',
    note: 'Marobase has no expansion-panel component. Needs a design decision before it can be reviewed.',
    stories: [],
  },
  {
    key: 'widget-card',
    liquidsky: ['WidgetCard', 'WidgetStats', 'WidgetActionsMenu'],
    status: 'matched',
    reference: 'MpWidgetCard',
    note: 'WidgetStats is the footer band of this card and WidgetActionsMenu the items of its kebab. This is the card every dashboard widget is drawn in, on the current app\'s dashboards (Marketing, Commerce, Service, Retail) and on the target dashboard: a header (title, subtitle, controls, a grip and a kebab), an optional headline figure, the widget, and a footer. What the two dashboards put in it differs (the first two stories); the card does not. The widget inside it (a chart, a table, a list) is not part of this entry.',
    stories: [
      {
        id: 'molecules-mpwidgetcard--classic-dashboard-widget',
        label: 'The current app\'s dashboard widget',
        parts: [
          { part: 'card', selector: '.mp-widget-card', props: ['border-top-color', ...SURFACE], tokens: { 'border-radius': 'component.card.radius' } },
          { part: 'header', selector: '.mp-widget-card__header', props: ['padding-top', 'padding-left', 'padding-bottom'], tokens: { 'padding-top': 'component.card.padding', 'padding-left': 'component.card.padding', 'padding-bottom': 'component.card.gapCompact' } },
          { part: 'title', selector: '.mp-widget-card__title', props: ['padding-top', 'padding-bottom', ...TEXT] },
          { part: 'kebab', selector: '.mp-widget-card__tools .mp-row-actions__trigger', props: ['width', 'height', 'border-radius'], tokens: { width: 'component.widget.actionSize', height: 'component.widget.actionSize' } },
          { part: 'body', selector: '.mp-widget-card__body', props: ['padding-left', 'padding-bottom', 'row-gap'], tokens: { 'padding-left': 'component.card.padding', 'padding-bottom': 'component.card.padding', 'row-gap': 'component.card.gap' } },
          { part: 'footer', selector: '.mp-widget-card__footer', props: ['min-height', 'padding-top', 'padding-left', 'border-top-color'], tokens: { 'min-height': 'component.control.height', 'padding-left': 'component.card.padding' } },
          { part: 'footer label', selector: '.mp-widget-card__stats dt', props: TEXT },
          { part: 'footer value', selector: '.mp-widget-card__stats dd', props: TEXT },
        ],
      },
      {
        id: 'molecules-mpwidgetcard--target-dashboard-widget',
        label: 'The target dashboard\'s widget',
        parts: [
          { part: 'subtitle', selector: '.mp-widget-card__subtitle', props: ['margin-top', ...TEXT] },
        ],
      },
      { id: 'molecules-mpwidgetcard--regions', label: 'What a card can hold', parts: [] },
      { id: 'molecules-mpwidgetcard--states', label: 'Draggable, a long title, controls that wrap', parts: [] },
      { id: 'molecules-mpwidgetcard--variants', label: 'Framed and flush', parts: [] },
      { id: 'molecules-mpwidgetcard--in-context-dashboard-row', label: 'A row of a dashboard', parts: [] },
    ],
  },
  {
    key: 'tree-dropdown',
    liquidsky: ['MpTreeDropdown'],
    status: 'matched',
    reference: 'MpTreeDropdown (Transitional)',
    note: 'The field, its label, the menu panel and the chips are the dropdown in Patterns › Form Fields. A tree row has an arrow that opens its children, a checkbox when several values can be chosen, its name and a muted count; each level steps in by `component.tree.indent`.',
    transitional: {
      why: 'Future Maropost files things in flat lists with folders (MpFolderSelect) and collections, so it has no tree to choose from.',
      retireWhen: 'No field of the current app chooses from nested categories.',
    },
    stories: [
      {
        id: 'transitional-mptreedropdown--single-open',
        label: 'One value, menu open',
        parts: [
          { part: 'row', selector: '.mp-tree-dropdown__row', props: ['min-height', 'padding-left', 'border-radius', 'color'], tokens: { 'min-height': 'component.menu.itemHeight' } },
          { part: 'arrow', selector: '.mp-tree-dropdown__toggle--button', props: ['width', 'height', 'color'], tokens: { width: 'component.tree.toggleSize' } },
          { part: 'count', selector: '.mp-tree-dropdown__count', props: TEXT },
        ],
      },
      { id: 'transitional-mptreedropdown--multiple-open', label: 'Several values, with Select all', parts: [] },
      { id: 'transitional-mptreedropdown--variants', label: 'One value, several, with branches', parts: [] },
      { id: 'transitional-mptreedropdown--states', label: 'Empty, many chosen, disabled', parts: [] },
      { id: 'transitional-mptreedropdown--leaf-only', label: 'Only a row with no children can be chosen', parts: [] },
    ],
  },
  {
    key: 'grid-table',
    liquidsky: ['MpGridTable'],
    status: 'matched',
    reference: 'MpGridTable (Transitional)',
    note: 'The header and the row line are the Data Table pattern (`component.table.*`). A grid adds a line between columns, a cell `control.height` tall whose field fills it, and a 2px focus ring on the cell being edited. Search, Undo and Redo sit above it. The first column is not pinned.',
    transitional: {
      why: 'Future Maropost edits a record in a drawer and uses tables to read and select (the Data Table pattern).',
      retireWhen: 'No screen of the current app edits many rows at once in a grid.',
    },
    stories: [
      {
        id: 'transitional-mpgridtable--default',
        label: 'Text, currency, number and yes / no columns',
        parts: [
          { part: 'header cell', selector: '.mp-grid-table__table thead th', props: ['padding-left', 'background-color', 'border-left-color', ...TEXT] },
          { part: 'cell', selector: '.mp-grid-table__cell', props: ['height', 'padding-left', 'border-bottom-color', 'border-left-color'], tokens: { height: 'component.control.height' } },
          { part: 'cell field', selector: '.mp-grid-table__field', props: ['padding-left', 'column-gap'], tokens: { 'padding-left': 'component.grid.cellPaddingInline' } },
          { part: 'cell value', selector: '.mp-grid-table__input', props: TEXT },
          { part: 'read-only value', selector: '.mp-grid-table__text', props: TEXT },
        ],
      },
      { id: 'transitional-mpgridtable--states', label: 'A cell in focus; a search with no match', parts: [] },
      { id: 'transitional-mpgridtable--variants', label: 'With and without search and history', parts: [] },
    ],
  },
]

/** Where the reference Storybook and the exported reference live. */
export const QA_LINKS = {
  marobaseStorybook: 'https://future.maropost.com/storybook/',
  reference: 'https://future.maropost.com/qa-reference/',
}
