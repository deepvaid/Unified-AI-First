/**
 * Where to find each reference story's counterpart in the LiquidSky Storybook.
 *
 * `liquidskyMap.ts` says what a component should measure. This file says which LiquidSky story
 * shows the same thing and which selector there is the same part, so `scripts/qa-compare.mjs`
 * can measure the build and list the differences.
 *
 * Keyed by the reference story id. A part with no selector here is not compared; a story with no
 * entry is shown without a build screenshot. Only like-for-like parts are listed: where the two
 * libraries build a thing differently (hover overlays, a count merged into a label), the part is
 * left to the eye rather than reported as a difference.
 *
 * Pure data, no imports — Node loads this file directly with type stripping.
 */

export interface QaPair {
  /** Story id in the LiquidSky Storybook. */
  id: string
  /** Clicked first, when the story opens its surface from a trigger. */
  open?: string
  /** Hovered first, when the surface only shows on hover. */
  hover?: string
  /** Part name (from liquidskyMap.ts) → selector in the LiquidSky story. */
  parts: Record<string, string>
}

const dialogParts = (block: string): Record<string, string> => ({
  card: `.${block}__card`,
  header: `.${block}__header`,
  title: `.${block}__title`,
  body: `.${block}__body`,
  footer: `.${block}__actions`,
  'secondary button': `.${block}__actions .v-btn:first-of-type`,
  'primary button': `.${block}__actions .v-btn:last-of-type`,
})

const snackbar: QaPair = {
  id: 'components-mpsnackbar--success',
  parts: {
    toast: '.v-snackbar__wrapper',
    icon: '.mp-toast__icon',
    message: '.mp-toast__message',
  },
}

export const QA_PAIRS: Record<string, QaPair> = {
  'patterns-app-shell-appsidebar--expanded': {
    id: 'components-mpunifiednavigation--expanded',
    parts: {
      rail: 'nav.the-app-sidebar',
      item: '.the-app-sidebar__row',
      'item label': '.the-app-sidebar__title',
    },
  },
  'patterns-app-shell-appsidebar--collapsed-rail': {
    id: 'components-mpunifiednavigation--collapsed-rail',
    parts: { rail: 'nav.the-app-sidebar' },
  },
  'patterns-app-shell-appbar--default': {
    id: 'components-mpheader--default',
    parts: {
      bar: '.mp-header--marobase header.v-toolbar',
      'icon button': '.mp-header--marobase .mp-notifications-menu__trigger',
    },
  },
  'molecules-mppageheader--default': {
    id: 'components-mppagetitle--default',
    parts: {
      title: '.mp-page-title__heading',
      subtitle: '.mp-page-title__subtitle',
    },
  },
  'transitional-mpbreadcrumb--default': {
    id: 'components-mpbreadcrumb--with-basic-breadcrumbs',
    // Their trail is built before this design existed (a list of spans), so only the current page is like for like.
    parts: { 'current page': '.mp-breadcrumb__item--current' },
  },
  'foundations-tooltips--placements': {
    id: 'components-mptooltip--placements',
    parts: { tooltip: '.v-tooltip > .v-overlay__content' },
  },
  'patterns-data-table--default': {
    id: 'components-mpdatatable-marobase--default',
    parts: {
      card: '.mp-data-table-layout--marobase',
      'toolbar row': '.mp-data-table-layout__toolbar',
      'search field': '.mp-data-table-layout__toolbar .v-field',
      'header cell': '.v-table thead th:not(.v-data-table-column--no-padding)',
      'body cell': '.v-table tbody td:not(.v-data-table-column--no-padding)',
      footer: '.v-data-table-footer',
    },
  },
  'patterns-data-table--with-selection': {
    id: 'components-mpdatatable-marobase--with-selection',
    parts: {
      'bulk bar': '.mp-data-table-bulk-actions',
      'bulk count': '.mp-data-table-bulk-actions__summary',
      'bulk action': '.mp-data-table-bulk-actions__button:not(.mp-data-table-bulk-actions__button--muted)',
    },
  },
  'molecules-mprowactionsmenu--open-menu': {
    id: 'components-mprowactionsmenu--open-menu',
    parts: {
      trigger: 'button.mp-row-actions-menu-icon',
      panel: '.mp-row-actions-menu-list',
      item: '.mp-row-actions-menu-list .v-list-item',
      'item label': '.mp-row-actions-menu-list .v-list-item-title',
    },
  },
  'atoms-mpfilterbutton--default': {
    id: 'components-mpfilterbutton--with-filters',
    parts: {
      'filter button': '.mp-filter-button__button',
    },
  },
  'molecules-mpdialog--default': {
    id: 'components-mpdialogwrapper--default',
    parts: { ...dialogParts('mp-dialog-wrapper'), 'close button': '.mp-dialog-wrapper__close' },
  },
  'molecules-mpconfirmdialog--default': {
    id: 'components-mpconfirmationdialog--default',
    parts: { ...dialogParts('mp-confirmation-dialog'), 'close button': '.mp-confirmation-dialog__close', message: '.mp-confirmation-dialog__body' },
  },
  'molecules-mpdrawerwrapper--filter-drawer': {
    id: 'components-mpdrawerwrapper--filter-drawer',
    parts: {
      drawer: 'nav.mp-drawer-wrapper',
      header: '.mp-drawer-wrapper__header',
      title: '.mp-drawer-wrapper__title',
      subtitle: '.mp-drawer-wrapper__subtitle',
      body: '.mp-drawer-wrapper__body',
      footer: '.mp-drawer-wrapper__footer',
      'primary button': '.mp-drawer-wrapper__footer .v-btn--variant-flat',
      scrim: '.v-navigation-drawer__scrim',
    },
  },
  'transitional-mpalertmodal--default': {
    id: 'components-mpalertmodal--default',
    parts: {},
  },
  'transitional-mptreedropdown--single-open': {
    id: 'components-mptreedropdown--single-select',
    open: '.v-field',
    parts: {},
  },
  'transitional-mpgridtable--default': {
    id: 'components-mpgridtable--basic',
    parts: {},
  },
  'molecules-mptoaststack--success': snackbar,
  'atoms-mpwizardsteps--four-steps-mid-progress': {
    id: 'components-mpstepper--with-completed-steps',
    // Their done and upcoming steps carry no class of their own, so only the active step is compared.
    parts: {
      'active step': '.mp-stepper-progress__step--active .mp-stepper-progress__label',
      'active marker': '.mp-stepper-progress__step--active .mp-stepper-progress__number',
      connector: '.mp-stepper-progress__rail',
    },
  },
  'patterns-form-fields--date-field': {
    id: 'components-deprecated-mpdatepicker--default',
    parts: {},
  },
  'patterns-form-fields--selected-with-checkmark': {
    id: 'components-mpdropdown--interactive-single',
    open: '.mp-dropdown .v-field',
    parts: {
      field: '.mp-dropdown .v-field',
      label: '.mp-dropdown .v-field-label--floating',
      'menu panel': '.mp-dropdown-auto-complete > .v-sheet',
      option: '.mp-dropdown-auto-complete .v-list-item:not(.v-list-item--active)',
      'selected option': '.mp-dropdown-auto-complete .v-list-item--active',
    },
  },
  'molecules-mpprogresscard--on-task-page': {
    id: 'components-mponboardingbanner--on-task-page',
    parts: { count: '.onboarding-banner__count', action: '.onboarding-banner__action' },
  },
  'molecules-mpchecklist--default': {
    id: 'components-mponboardingscreenchecklists--default',
    parts: {},
  },
  'molecules-mpexpandablelist--default': {
    id: 'components-mpexpandablelist--default',
    parts: {},
  },
}

/** Components with no design here: the LiquidSky story shown on its own, so the gap is visible. None at present. */
export const QA_BUILD_ONLY: Record<string, string> = {}
