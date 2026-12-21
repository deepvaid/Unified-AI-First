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
 * reference that no LiquidSky component uses yet.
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
  stories: QaStory[]
}

const TEXT = ['font-size', 'font-weight', 'line-height', 'color']
const SURFACE = ['background-color', 'border-radius']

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
    liquidsky: ['MpRowActionsMenu', 'MpVMenu', 'MpVList', 'MpVListItem'],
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
      { id: 'molecules-mpsplitbutton--default', label: 'Primary', parts: [] },
      { id: 'molecules-mpsplitbutton--variants', label: 'Primary and secondary', parts: [] },
      { id: 'molecules-mpsplitbutton--states', label: 'Disabled, no items, a disabled item', parts: [] },
      { id: 'molecules-mpsplitbutton--menu-open', label: 'List open', parts: [] },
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
          { part: 'drawer', selector: 'nav.v-navigation-drawer', props: ['width', 'background-color'], tokens: { width: 'component.drawer.width.md' } },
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
    liquidsky: [],
    status: 'matched',
    reference: 'MpDateRangeSelect',
    note: 'Not a LiquidSky component today. This is the design for picking a date range (presets and custom range fields), as used on reports and dashboards. One date is the date-picker entry.',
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
    liquidsky: ['MpOnboardingScreenChecklists'],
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
      { id: 'foundations-buttons--variants', label: 'Variants', parts: [] },
      { id: 'foundations-buttons--sizes', label: 'Sizes', parts: [] },
      { id: 'foundations-buttons--interaction-states', label: 'Interaction states', parts: [] },
    ],
  },
  {
    key: 'segmented-control',
    liquidsky: ['MpVBtnToggle'],
    status: 'matched',
    reference: 'MpSegmentedControl',
    stories: [
      { id: 'atoms-mpsegmentedcontrol--default', label: 'Default', parts: [] },
      { id: 'atoms-mpsegmentedcontrol--sizes', label: 'Sizes', parts: [] },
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
      { id: 'patterns-form-fields--all-states', label: 'Field states', parts: [] },
      { id: 'patterns-form-fields--sizes', label: 'Sizes', parts: [] },
      { id: 'patterns-form-fields--prefix-suffix', label: 'Prefix and suffix', parts: [] },
      { id: 'patterns-form-fields--form-layout', label: 'Form layout', parts: [] },
    ],
  },
  {
    key: 'selection-controls',
    liquidsky: ['MpVCheckbox', 'MpVCheckboxBtn', 'MpVRadio', 'MpVRadioGroup', 'MpVSwitch'],
    status: 'partial',
    reference: 'Vuetify selection controls on the theme defaults; MpFormField labels a group',
    note: 'There is no dedicated story for checkbox, radio or switch yet. A radio group with its label is shown in MpFormField.',
    stories: [
      { id: 'molecules-mpformfield--default', label: 'Radio group with label', parts: [] },
    ],
  },
  {
    key: 'tabs',
    liquidsky: ['MpVTabs', 'MpVTab'],
    status: 'matched',
    reference: 'MpFilterTabs',
    stories: [
      { id: 'atoms-mpfiltertabs--default', label: 'Default', parts: [] },
      { id: 'atoms-mpfiltertabs--states', label: 'States', parts: [] },
    ],
  },
  {
    key: 'status-chip',
    liquidsky: ['MpVStatusChip', 'MpVChip'],
    status: 'matched',
    reference: 'MpStatusChip',
    stories: [
      { id: 'atoms-mpstatuschip--variants', label: 'Variants', parts: [] },
      { id: 'atoms-mpstatuschip--sizes', label: 'Sizes', parts: [] },
      { id: 'atoms-mpstatuschip--all-types', label: 'All status types', parts: [] },
    ],
  },
  {
    key: 'alert',
    liquidsky: ['MpVAlert'],
    status: 'matched',
    reference: 'MpAlert',
    stories: [
      { id: 'molecules-mpalert--variants', label: 'Tones', parts: [] },
      { id: 'molecules-mpalert--states', label: 'States', parts: [] },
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
    note: 'The avatar at the end of the bar and the panel it opens. Switching account and the light / dark theme both live in the panel, as in LiquidSky.',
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
    note: 'The bell opens a menu panel in Marobase, not a side drawer. The bell, badge and rows carry over to MpNotificationDrawer; the drawer frame follows MpDrawerWrapper.',
    stories: [
      { id: 'molecules-mpnotificationsmenu--open-panel', label: 'Panel open', parts: [] },
      { id: 'molecules-mpnotificationsmenu--empty', label: 'Nothing new', parts: [] },
    ],
  },
  {
    key: 'section-rail',
    liquidsky: ['MpSectionRail', 'StoreSectionRail', 'TheSecondaryNavigation'],
    status: 'matched',
    reference: 'MpSectionRail',
    stories: [
      { id: 'molecules-mpsectionrail--settings-flavor', label: 'Settings', parts: [] },
      { id: 'molecules-mpsectionrail--store-editor', label: 'Store editor', parts: [] },
    ],
  },
  {
    key: 'app-shell',
    liquidsky: ['MpAppShell', 'MpNavigation'],
    status: 'matched',
    reference: 'AppBar + AppSidebar together (Patterns › App Shell)',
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
    stories: [
      { id: 'patterns-data-table--default', label: 'List page', parts: [] },
      { id: 'molecules-mpfolderselect--open-menu', label: 'Folder menu', parts: [] },
      { id: 'molecules-mpmanagefoldersdrawer--campaigns', label: 'Manage folders', parts: [] },
      { id: 'molecules-mpmovetofolderdialog--default', label: 'Move to folder', parts: [] },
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
    liquidsky: [],
    status: 'matched',
    reference: 'MpWidgetCard',
    note: 'Not a LiquidSky component today. This is the card every dashboard widget is drawn in, on the current app\'s dashboards (Marketing, Commerce, Service, Retail) and on the target dashboard: a header (title, subtitle, controls, a grip and a kebab), an optional headline figure, the widget, and a footer. What the two dashboards put in it differs (the first two stories); the card does not. The widget inside it (a chart, a table, a list) is not part of this entry.',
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
