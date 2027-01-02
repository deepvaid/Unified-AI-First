<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from '@/composables/useToast'
import { keepFocusOnPage } from '@/utils/returnFocus'
import { useContactsStore } from '@/stores/useContacts'
import { useProductExtrasStore } from '@/stores/useProductExtras'
import { useRbacStore } from '@/stores/useRbac'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { fieldsOn, ownText } from '@/b2b/ownFields'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { BUSINESS_TYPES, REJECT_REASONS, allowedActions, applicantName, applicationNumber, businessName, duplicateHints, isOpen, standingApplication, statusLabel } from '@/b2b/applications'
import type { ApplicationAction, DuplicateMatch, TradeAddress } from '@/b2b/applications'
import { companyIdOf } from '@/b2b/companies'
import { localMinuteKey, tradeDiscountFor } from '@/b2b/pricing'
import { CUSTOMER_GROUPS } from '@/b2b/settings'
import { certificateToCheck, exemptionProblems, factsToFind } from '@/b2b/tax'
import { placedOn } from '@/storefront/shopperOrders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpDialog from '@/components/MpDialog.vue'
import TradeUserRemoval from '@/components/b2b/TradeUserRemoval.vue'
import type { TradeBuyer } from '@/b2b/accounts'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import TradeDocumentList from '@/components/b2b/TradeDocumentList.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import TaxExemptionFields from '@/components/b2b/TaxExemptionFields.vue'
import type { TaxExemptionForm } from '@/components/b2b/TaxExemptionFields.vue'

/**
 * One business account application: who applied, for which business, the documents
 * they sent, what was decided, and the actions its status allows. Approving it
 * starts a company, or adds the applicant as a buyer of the company it matches. The
 * applicant hears the decision by email (the prototype sends none) and sees it on the
 * store's account page; what the team writes stays with the team. The rules are in
 * src/b2b/applications.ts and src/b2b/companies.ts.
 */
const route = useRoute()
const router = useRouter()
const toast = useToast()
const trade = useTradeAccountsStore()
const salesChannels = useSalesChannelsStore()
const contacts = useContactsStore()
const extras = useProductExtrasStore()
const rbac = useRbacStore()

const param = (name: string): string => {
  const value = route.params[name]
  return (Array.isArray(value) ? value[0] : value) ?? ''
}
const accountId = computed(() => param('accountId') || '2000290')
const listRoute = computed(() => ({ name: 'WholesaleApplications', params: { accountId: accountId.value } }))

const application = computed(() => trade.applicationById(param('id')))
const business = computed(() => (application.value ? businessName(application.value) : ''))
const applicant = computed(() => (application.value ? applicantName(application.value) : ''))
const store = computed(() => salesChannels.channels.find((channel) => channel.id === application.value?.channelId))
const storeName = computed(() => store.value?.name ?? 'a store that was deleted')
const settings = computed(() => trade.settingsFor(application.value?.channelId ?? ''))

const can = (action: ApplicationAction): boolean => !!application.value && allowedActions(application.value, 'merchant').includes(action)

/** "Dec 5, 2026, 3:42 PM", in the reader's own time. */
const when = (at: string): string => new Date(at).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })

// ── What the page shows ──────────────────────────────────────────────
/** The store's own fields the applicant filled in (src/b2b/ownFields.ts). */
const own = computed(() => (application.value ? fieldsOn(useTradeDeskStore().allFields(application.value.channelId), 'company').flatMap((field) => (application.value!.own?.[field.id] ? [{ label: field.label, value: ownText(field, application.value!.own[field.id]!) }] : [])) : []))
const businessType = computed(() => BUSINESS_TYPES.find((type) => type.value === application.value?.business.type)?.label ?? '—')
const addressLines = (address: TradeAddress): string[] =>
  [address.line1, [address.city, [address.region, address.postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', '), address.country].filter(Boolean)
const addresses = computed(() => {
  const app = application.value
  if (!app) return []
  return [
    { label: 'Business address', lines: addressLines(app.address) },
    { label: 'Billing address', lines: app.billingAddress ? addressLines(app.billingAddress) : null },
    { label: 'Shipping address', lines: app.shippingAddress ? addressLines(app.shippingAddress) : null },
  ]
})

const contact = computed(() => {
  const email = application.value?.applicant.email.trim().toLowerCase()
  return email ? contacts.contacts.find((c) => c.email.trim().toLowerCase() === email) : undefined
})

const documents = computed(() => (application.value?.documents ?? []).map((document) => ({ document, url: trade.documentUrl(document) })))

/** The company an approval made the applicant a buyer of. */
const company = computed(() => (application.value ? trade.companyOf(application.value) : undefined))
const companyRoute = (id: string) => ({ name: 'CompanyDetail', params: { accountId: accountId.value, id } })
/** While it waits: the company on this store that it looks to be from. */
const match = computed(() => (application.value && isOpen(application.value) ? trade.companyMatching(application.value) : undefined))

const MATCH_LABELS: Record<DuplicateMatch, string> = { email: 'email address', taxId: 'tax ID', businessName: 'business name' }
// The matched company's own buyers are not doubles of this application: the alert above the list names the company instead.
const duplicates = computed(() =>
  (application.value ? duplicateHints(application.value, trade.applications) : [])
    .filter((hint) => !match.value || companyIdOf(hint.application) !== match.value.company.id)
    .map((hint) => ({
    id: hint.application.id,
    name: `${businessName(hint.application)}, ${applicantName(hint.application)}`,
    detail: `${statusLabel(hint.application)}, sent ${placedOn(hint.application.submittedAt)}. Same ${hint.matches.map((match) => MATCH_LABELS[match]).join(' and ')}.`,
  })))

function done(changed: boolean, message: string): void {
  if (changed) toast.success(message)
  else toast.info('Nothing changed: the application has moved on since this page opened.')
  void keepFocusOnPage()
}

// ── Approve ──────────────────────────────────────────────────────────
const approveDialog = ref(false)
const approveForm = ref({ group: '', note: '', company: 'new' })
/** The company the applicant would join, when the reviewer chose to add them to it. */
const locations = computed(() => application.value ? trade.companiesOn(application.value.channelId) : [])
const choices = computed(() => [
  ...locations.value.map(c => ({ title: c.name + ' · ' + addressLines(c.address).join(', '), value: c.id })),
  { title: 'Create a new company, ' + business.value, value: 'new' },
])
const joining = computed(() => locations.value.find(c => c.id === approveForm.value.company))
const groupOptions = computed(() => [...new Set([...CUSTOMER_GROUPS, settings.value.defaultGroup])])
/** What the chosen group gets on this store today: the reviewer sees whether approving changes any price. */
const groupHint = computed(() => {
  const pct = store.value ? tradeDiscountFor(extras.pricingConfigurations, store.value, approveForm.value.group, localMinuteKey(Date.now())) : 0
  return pct
    ? `A price list gives this group ${pct}% off on ${storeName.value}.`
    : `No active price list gives this group a discount on ${storeName.value}, so this buyer would pay the usual prices.`
})
// Tax, on a store that charges it: a new company starts by paying it, unless the reviewer checks its certificate now.
const tax = computed(() => store.value?.webStore?.tax)
const sentCertificate = computed(() => certificateToCheck(application.value?.documents ?? [], undefined))
const taxFacts = computed(() => (application.value ? factsToFind(application.value.business.legalName, application.value.business.taxId, application.value.address) : []))
const taxChoice = ref<'charge' | 'exempt'>('charge')
const taxForm = ref<TaxExemptionForm>({ certificate: undefined, reason: 'resale', number: '', checked: false })
const taxTried = ref(false)
const taxFields = ref<InstanceType<typeof TaxExemptionFields>>()
const taxErrors = computed(() => (taxTried.value ? exemptionProblems(taxForm.value) : {}))
/** The reviewer is letting a new company buy without tax. */
const exempting = computed(() => !!tax.value && !joining.value && taxChoice.value === 'exempt')
function openApprove(): void {
  taxChoice.value = 'charge'
  taxTried.value = false
  taxForm.value = { certificate: sentCertificate.value, reason: 'resale', number: '', checked: false }
  approveForm.value = { group: match.value?.company.customerGroup || settings.value.defaultGroup, note: '', company: match.value ? '' : 'new' }
  approveDialog.value = true
}
// Buyers of one company share its customer group.
function chooseCompany(choice: string | null): void {
  if (!choice) return
  approveForm.value.company = choice
  approveForm.value.group = joining.value?.customerGroup || settings.value.defaultGroup
}
function approve(): void {
  const app = application.value
  const { group, note } = approveForm.value
  if (!app || !group || (!joining.value && approveForm.value.company !== 'new')) return
  const into = joining.value
  const { certificate, reason, number } = taxForm.value
  taxTried.value = true
  if (exempting.value && Object.keys(exemptionProblems(taxForm.value)).length) return void taxFields.value?.focusProblem()
  const approved = trade.approve(app.id, { group, note, ...(into ? { joinCompanyId: into.id } : {}) })
  const made = approved && exempting.value && certificate ? trade.companyById(companyIdOf(trade.applicationById(app.id)!)!) : undefined
  if (made && certificate) trade.decideTax(made, { exempt: true, certificate, reason, number: number.trim() })
  done(
    approved,
    into
      ? `${applicant.value} is approved as a buyer of ${into.name}, in the ${into.customerGroup} customer group.`
      : `${business.value} is approved, in the ${group} customer group${made ? ', and buys without tax' : ''}. It is now under Companies.`,
  )
  approveDialog.value = false
}

// ── Reject ───────────────────────────────────────────────────────────
const rejectReasons: string[] = [...REJECT_REASONS]
const rejectDialog = ref(false)
const rejectForm = ref({ reason: null as string | null, note: '', shareReason: false })
function openReject(): void {
  rejectForm.value = { reason: null, note: '', shareReason: false }
  rejectDialog.value = true
}
function reject(): void {
  const app = application.value
  const { reason, note, shareReason } = rejectForm.value
  if (!app || !reason) return
  done(trade.reject(app.id, { reason, note, shareReason }), `${business.value} is rejected.${shareReason ? ' The applicant can read the reason.' : ''}`)
  rejectDialog.value = false
}

// ── Assign, reopen, revoke ───────────────────────────────────────────
const assignDialog = ref(false)
const reviewer = ref<string | null>(null)
// The account's active users, and whoever has it now if they are not one of them.
const reviewerOptions = computed(() =>
  [...new Set([...rbac.users.filter((user) => user.status === 'active').map((user) => user.name), ...(application.value?.reviewer ? [application.value.reviewer] : [])])])
function openAssign(): void {
  reviewer.value = application.value?.reviewer ?? null
  assignDialog.value = true
}
function assign(): void {
  const app = application.value
  if (!app) return
  const name = reviewer.value ?? ''
  if (trade.assign(app.id, name)) toast.success(name ? `Assigned to ${name}.` : 'Nobody is assigned now.')
  assignDialog.value = false
}

/** Reopen is not offered while the same email has another application in review or a business account on the store (the duplicates alert names it). */
const canReopen = computed(() => can('reopen') && !standingApplication(application.value!, trade.applications))
function reopen(): void {
  if (application.value) done(trade.reopen(application.value.id), `${business.value} is back in the queue.`)
}

const removing = ref<TradeBuyer>()

// ── Internal notes ───────────────────────────────────────────────────
const note = ref('')
function addNote(): void {
  if (!application.value || !trade.addNote(application.value.id, note.value)) return
  note.value = ''
  toast.success('Note added.')
}
</script>

<template>
  <div v-if="application" class="h-100 d-flex flex-column ga-5">
    <MpPageHeader
      :title="business"
      :subtitle="`Application ${applicationNumber(application)}. ${applicant} applied on ${storeName} on ${placedOn(application.submittedAt)}`"
      :back-to="listRoute"
    >
      <template #title-append>
        <MpStatusChip :status="statusLabel(application)" type="application" />
      </template>
      <template #actions>
        <v-btn v-if="can('reject')" variant="outlined" prepend-icon="x" class="text-none" @click="openReject">Reject</v-btn>
        <v-btn v-if="can('approve')" color="primary" variant="flat" prepend-icon="check" class="text-none" @click="openApprove">Approve</v-btn>
        <MpRowActionsMenu ariaLabel="More actions" :item-label="business">
          <MpMenuItem v-if="can('assign')" icon="user-check" title="Assign reviewer" @click="openAssign" />
          <MpMenuItem v-if="canReopen" icon="rotate-ccw" title="Reopen" @click="reopen" />
          <MpMenuItem v-if="can('revoke')" icon="ban" title="Revoke trade access" danger @click="removing = trade.buyers.find(b => b.id === application?.id)" />
        </MpRowActionsMenu>
      </template>
    </MpPageHeader>

    <div class="d-flex ga-5 wa-detail">
      <!-- Who applied, and for which business -->
      <div class="wa-detail__side d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Applicant" />
          <dl class="mp-label-value mp-label-value--inline">
            <div><dt>Name</dt><dd>{{ applicant }}</dd></div>
            <div><dt>Email</dt><dd><a :href="`mailto:${application.applicant.email}`" class="mp-link">{{ application.applicant.email }}</a></dd></div>
            <div><dt>Phone</dt><dd>{{ application.applicant.phone || '—' }}</dd></div>
            <div>
              <dt>Contact</dt>
              <dd>
                <RouterLink v-if="contact" :to="{ name: 'ContactDetail', params: { accountId, id: contact.id } }" class="mp-link">View contact</RouterLink>
                <template v-else>No contact yet</template>
              </dd>
            </div>
            <div><dt>Marketing emails</dt><dd>{{ application.marketingConsent ? 'Agreed to receive them' : 'Did not agree' }}</dd></div>
          </dl>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Business" />
          <dl class="mp-label-value mp-label-value--inline">
            <div><dt>Legal name</dt><dd>{{ application.business.legalName }}</dd></div>
            <div><dt>Trading name</dt><dd>{{ application.business.tradingName || '—' }}</dd></div>
            <div><dt>Type</dt><dd>{{ businessType }}</dd></div>
            <div><dt>Industry</dt><dd>{{ application.business.industry || '—' }}</dd></div>
            <div>
              <dt>Website</dt>
              <dd>
                <a v-if="application.business.website" :href="application.business.website" target="_blank" rel="noopener" class="mp-link">{{ application.business.website }}</a>
                <template v-else>—</template>
              </dd>
            </div>
            <div><dt>Tax ID</dt><dd>{{ application.business.taxId || '—' }}</dd></div>
            <div><dt>Expected monthly spend</dt><dd>{{ application.expectedMonthlySpend || '—' }}</dd></div>
            <div v-for="value in own" :key="value.label"><dt>{{ value.label }}</dt><dd>{{ value.value }}</dd></div>
            <div v-if="application.notes"><dt>What they told us</dt><dd>{{ application.notes }}</dd></div>
          </dl>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Addresses" />
          <dl class="mp-label-value mp-label-value--inline">
            <div v-for="address in addresses" :key="address.label">
              <dt>{{ address.label }}</dt>
              <dd>
                <template v-if="address.lines"><div v-for="line in address.lines" :key="line">{{ line }}</div></template>
                <template v-else>Same as the business address</template>
              </dd>
            </div>
          </dl>
        </v-card>
      </div>

      <div class="wa-detail__body d-flex flex-column ga-4">
        <MpAlert v-if="match" tone="info" :title="`This looks like ${match.company.name}, which already has a business account`">
          Same {{ match.on === 'taxId' ? 'tax ID' : 'business name' }}. When you approve, you can add {{ application.applicant.firstName }} as another buyer of
          <RouterLink :to="companyRoute(match.company.id)" class="mp-link">{{ match.company.name }}</RouterLink>
          so the business stays one company.
        </MpAlert>

        <MpAlert v-if="duplicates.length" tone="warning" title="This may be a business you already heard from">
          <ul class="wa-duplicates">
            <li v-for="duplicate in duplicates" :key="duplicate.id">
              <RouterLink :to="{ name: 'WholesaleApplicationDetail', params: { accountId, id: duplicate.id } }" class="mp-link">{{ duplicate.name }}</RouterLink>
              <span>: {{ duplicate.detail }}</span>
            </li>
          </ul>
        </MpAlert>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Review" />
          <dl class="mp-label-value">
            <div>
              <dt>Store</dt>
              <dd>
                <RouterLink v-if="store" :to="{ name: 'StoreTradeAccounts', params: { accountId, channelId: store.id } }" class="mp-link">{{ store.name }}</RouterLink>
                <template v-else>{{ storeName }}</template>
              </dd>
            </div>
            <div><dt>Submitted</dt><dd>{{ when(application.submittedAt) }}</dd></div>
            <div><dt>Reviewer</dt><dd>{{ application.reviewer ?? 'Unassigned' }}</dd></div>
            <div><dt>Trade terms accepted</dt><dd>Version {{ application.termsVersion || '—' }}, on {{ when(application.termsAcceptedAt) }}</dd></div>
            <div v-if="application.decision">
              <dt>{{ application.status === 'Rejected' ? 'Rejected by' : 'Approved by' }}</dt>
              <dd>{{ application.decision.by }}, on {{ when(application.decision.at) }}</dd>
            </div>
            <div v-if="company">
              <dt>Company</dt>
              <dd><RouterLink :to="companyRoute(company.id)" class="mp-link">{{ company.name }}</RouterLink></dd>
            </div>
            <div v-if="application.customerGroup"><dt>Customer group</dt><dd>{{ application.customerGroup }}</dd></div>
            <div v-if="application.rejection">
              <dt>Reason</dt>
              <dd>{{ application.rejection.reason }} ({{ application.rejection.shared ? 'shared with the applicant' : 'not shared with the applicant' }})</dd>
            </div>
            <div v-if="application.revoked">
              <dt>Trade access revoked</dt>
              <dd>By {{ application.revoked.by }}, on {{ when(application.revoked.at) }}<template v-if="application.revoked.reason">. {{ application.revoked.reason }}</template></dd>
            </div>
          </dl>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Documents" description="What the applicant sent with the form." />
          <TradeDocumentList :items="documents" :empty-text="`${application.applicant.firstName} sent no documents.`" />
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Internal notes" description="Only your team sees these. They are never shown to the applicant." />
          <div v-if="application.internalNotes.length" class="mb-4">
            <MpListRow
              v-for="(entry, index) in application.internalNotes"
              :key="index"
              variant="divided"
              :title="entry.text"
              :subtitle="`${entry.by}, ${when(entry.at)}`"
            />
          </div>
          <p v-else class="text-body-2 text-medium-emphasis mb-4">No notes yet.</p>
          <div class="d-flex flex-column ga-3">
            <v-textarea v-model="note" label="Add a note" rows="3" placeholder="Called the number on their website to check the business." />
            <div class="d-flex justify-end">
              <v-btn variant="outlined" prepend-icon="plus" class="text-none" :disabled="!note.trim()" @click="addNote">Add note</v-btn>
            </div>
          </div>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Timeline" />
          <MpListRow
            v-for="(event, index) in application.timeline"
            :key="index"
            variant="divided"
            :title="event.text"
            :subtitle="event.actor === 'applicant' ? `${event.by}, the applicant` : event.by"
            :meta="when(event.at)"
          />
        </v-card>
      </div>
    </div>

    <MpDrawerWrapper v-model="approveDialog" title="Approve this application?" :subtitle="business">
      <MpFormGrid>
        <v-select :model-value="approveForm.company" :items="choices" label="Company *" placeholder="Choose a location"
          @update:model-value="chooseCompany" />
        <v-select
        v-model="approveForm.group"
        :items="groupOptions"
        label="Customer group *"
        :disabled="!!joining"
        :hint="joining ? `Buyers of ${joining.name} are in this group. ${groupHint}` : groupHint"
        persistent-hint
      />
      </MpFormGrid>
      <template v-if="tax">
        <MpFormSection :title="tax.label" :description="joining ? undefined : sentCertificate ? 'They sent a certificate to buy without it. Check it now, or later on their page.' : 'They sent no certificate.'" />
        <p v-if="joining" class="text-body-2 mb-0">{{ joining.name }} {{ trade.taxDecisionFor(joining)?.exempt ? 'buys without tax, so this buyer does too.' : `pays ${tax.ratePct}%, so this buyer does too. You can change that on its page.` }}</p>
        <template v-else>
          <v-radio-group v-model="taxChoice" :aria-label="tax.label" hide-details>
            <v-radio value="charge" :label="`Charge ${tax.ratePct}%`" />
            <v-radio value="exempt" label="They buy without tax" />
          </v-radio-group>
          <TaxExemptionFields v-if="taxChoice === 'exempt'" ref="taxFields" v-model="taxForm" :heading-level="4" :sent="sentCertificate" :facts="taxFacts" :url-of="trade.documentUrl" :make-document="(file) => trade.documentFromFile('resale-certificate', file)" :errors="taxErrors" />
        </template>
      </template>
      <MpFormGrid>
      <v-textarea v-model="approveForm.note" label="Internal note" rows="3" hint="Optional. Only your team sees it." persistent-hint />
      <p class="text-body-2 text-medium-emphasis mb-0">{{ application.applicant.firstName }} gets an email with the decision.</p>
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="approveDialog = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="!approveForm.group || !approveForm.company" @click="approve">Approve</v-btn>
      </template>
    </MpDrawerWrapper>

    <MpDialog v-model="rejectDialog" size="sm" title="Reject this application?" :subtitle="business">
      <v-select v-model="rejectForm.reason" :items="rejectReasons" label="Reason *" placeholder="Choose a reason" />
      <v-textarea v-model="rejectForm.note" label="Internal note" rows="3" hint="Optional. Only your team sees it." persistent-hint />
      <v-checkbox
        v-model="rejectForm.shareReason"
        label="Share the reason with the applicant"
        hint="Left off, they are told the application was not approved, and not why."
        persistent-hint
      />
      <p class="text-body-2 text-medium-emphasis mb-0">{{ application.applicant.firstName }} gets an email with the decision.</p>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="rejectDialog = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="!rejectForm.reason" @click="reject">Reject</v-btn>
      </template>
    </MpDialog>

    <MpDialog v-model="assignDialog" size="sm" title="Assign a reviewer" :subtitle="business">
      <v-select v-model="reviewer" :items="reviewerOptions" label="Reviewer" placeholder="Unassigned" clearable hint="Clear it to leave the application unassigned." persistent-hint />
      <template #footer>
        <v-btn variant="text" class="text-none" @click="assignDialog = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="assign">Save</v-btn>
      </template>
    </MpDialog>

    <TradeUserRemoval v-model="removing" @removed="toast.success('Trade access revoked.')" />
  </div>

  <!-- A link to an application that is not there: a bad id, or a store that was restored. -->
  <div v-else class="pa-10">
    <MpEmptyState
      emphasis="prominent"
      illustration="not-found"
      title="Application not found"
      description="This application may have been removed, or the link is incorrect."
      action-label="Back to applications"
      action-icon="arrow-left"
      @action="router.push(listRoute)"
    />
  </div>
</template>

<style scoped>
/* The split wraps on its own width, as the detail template's does: the two sit
   side by side while both fit, and the body takes a row of its own once it
   cannot hold its reading measure. */
.wa-detail {
  flex-wrap: wrap;
  align-items: flex-start;
}

.wa-detail__side {
  flex: 1 1 var(--mp-layout-detailSidebarWidth);
  min-width: 0;
}

.wa-detail__body {
  flex: 999 1 var(--mp-layout-formMaxWidth);
  min-width: 0;
}

.wa-duplicates {
  margin: 0;
  padding-inline-start: var(--mp-space-20);
}
</style>
