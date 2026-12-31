<script setup lang="ts">
// The people who work in this partner's portal, and what each may do. Roles are made in Settings.
import { computed, ref } from 'vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import PartnerFormDrawer from '@/components/partners/PartnerFormDrawer.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useDrawerGuard } from '@/composables/useDrawerGuard'
import { useNewForm } from '@/composables/useOpenRecord'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import type { MemberForm, TeamMember } from '@/partners/office'
import { blankMember, isLastAdmin, memberProblems, rolesText } from '@/partners/office'
import { usePartnerOffice } from '@/stores/usePartnerOffice'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'
import { matchingRows } from '@/utils/matchingCount'

const toast = useToast()
const portal = usePartnerPortal()
const office = usePartnerOffice()

const HEADERS = [
  { title: 'Person', key: 'name', minWidth: '220px' },
  { title: 'Role', key: 'role', hideBelow: 'sm' as const },
  { title: 'Status', key: 'status', hideBelow: 'sm' as const },
  { title: 'Joined', key: 'since', hideBelow: 'md' as const },
  { title: 'Last here', key: 'seen', hideBelow: 'lg' as const },
  { title: '', key: 'actions', sortable: false, align: 'end' as const, width: '56px' },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(HEADERS)
const search = ref('')
const rows = computed(() => office.team.map((member) => ({ ...member, member, role: rolesText(member, office.roles) })))
const shown = computed(() => matchingRows(rows.value, [...HEADERS, { key: 'email' }], search.value))

/* ── Invite someone, or change what they may do: one form ── */
const drawer = ref(false)
const editing = ref<TeamMember | null>(null)
const form = ref<MemberForm>(blankMember())
const tried = ref(false)
const problems = computed(() => (tried.value ? memberProblems(form.value, office.team.filter((one) => one.id !== editing.value?.id)) : {}))
const lastAdmin = computed(() => !!editing.value && isLastAdmin(office.team, editing.value.id))
const { dirty } = useDrawerGuard(drawer, () => form.value)
function openForm(member: TeamMember | null) {
  editing.value = member
  form.value = member ? { name: member.name, email: member.email, admin: member.admin, roles: [...member.roles] } : { ...blankMember(), admin: !office.roles.length }
  tried.value = false
  drawer.value = true
}
useNewForm(() => openForm(null))
function save() {
  tried.value = true
  if (Object.keys(problems.value).length) return
  tried.value = false
  if (editing.value) office.setAccess(editing.value.id, form.value.admin, form.value.roles)
  else office.invite(form.value)
  toast.success(editing.value ? `${form.value.name} has new access.` : `Invitation sent to ${form.value.email.trim()}.`)
  drawer.value = false
}
const setRole = (id: string, on: boolean) => { form.value.roles = on ? [...form.value.roles, id] : form.value.roles.filter((one) => one !== id) }
function again(member: TeamMember) {
  office.inviteAgain(member.id)
  toast.success(`Invitation sent again to ${member.email}.`)
}

/* ── Remove someone ── */
const leaving = ref<TeamMember | null>(null)
const asking = ref(false)
function ask(member: TeamMember) {
  leaving.value = member
  asking.value = true
}
function remove() {
  if (!leaving.value) return
  office.removeMember(leaving.value.id)
  toast.success(leaving.value.status === 'Invited' ? `The invitation to ${leaving.value.name} is cancelled.` : `${leaving.value.name} can no longer sign in here.`)
}
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Team" :subtitle="`Who works for ${portal.company.name} here, and what each person can do`">
      <template #actions>
        <v-btn color="primary" variant="flat" prepend-icon="user-plus" class="text-none" @click="openForm(null)">Invite someone</v-btn>
      </template>
    </MpPageHeader>

    <v-card flat border rounded="lg" class="overflow-hidden">
      <MpDataTableToolbar v-model:search="search" search-placeholder="Search your team" :total-count="shown.length" />
      <v-data-table :headers="visibleHeaders" :items="shown" item-value="id" no-filter density="comfortable" :items-per-page="25" :hide-default-footer="shown.length <= 25">
        <template #item.name="{ item }">
          <div class="font-weight-medium">{{ item.name }}</div>
          <div class="text-caption text-medium-emphasis">{{ item.email }}</div>
          <MpStatusChip v-if="!isVisible('status')" :status="item.status" type="partner" size="sm" class="mt-1" />
        </template>
        <template #item.status="{ item }"><MpStatusChip :status="item.status" type="partner" size="sm" /></template>
        <template #item.since="{ item }"><span class="text-medium-emphasis text-no-wrap">{{ item.status === 'Invited' ? `Invited ${calendarDay(item.since)}` : calendarDay(item.since) }}</span></template>
        <template #item.seen="{ item }"><span class="text-medium-emphasis text-no-wrap">{{ item.seen ? calendarDay(item.seen) : 'Never' }}</span></template>
        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Actions for this person" :itemLabel="item.name">
            <MpMenuItem title="Change access" icon="key-round" @click="openForm(item.member)" />
            <MpMenuItem v-if="item.status === 'Invited'" title="Send the invitation again" icon="mail" @click="again(item.member)" />
            <v-divider class="my-1" />
            <MpMenuItem :title="item.status === 'Invited' ? 'Cancel the invitation' : 'Remove'" icon="user-minus" danger :disabled="isLastAdmin(office.team, item.id)" @click="ask(item.member)" />
          </MpRowActionsMenu>
        </template>
        <template #no-data><p class="text-body-2 text-medium-emphasis py-6 mb-0">Nobody matches your search.</p></template>
      </v-data-table>
    </v-card>

    <PartnerFormDrawer v-model="drawer" :typed="dirty" :title="editing ? `What ${editing.name} can do` : 'Invite someone'" :subtitle="editing ? editing.email : 'They get an email with a link to sign in'">
      <template v-if="!editing">
        <v-text-field v-model="form.name" label="Name *" placeholder="Maya Osei" :error-messages="problems.name" />
        <v-text-field v-model="form.email" type="email" label="Work email *" placeholder="maya@studio.com" :error-messages="problems.email" />
      </template>
      <v-switch v-model="form.admin" :disabled="lastAdmin" label="Super admin" :hint="lastAdmin ? 'Your team needs at least one super admin.' : 'Sees and does everything, and decides what others can do'" persistent-hint />
      <MpFormField v-if="!form.admin" label="Roles" required :error="problems.roles">
        <template #default="{ labelId, descriptionId }">
          <div role="group" :aria-labelledby="labelId" :aria-describedby="descriptionId">
            <v-checkbox v-for="role in office.roles" :key="role.id" :model-value="form.roles.includes(role.id)" :label="role.name" :messages="role.description" class="ms-n2 team-role" @update:model-value="(on) => setRole(role.id, !!on)" />
            <p v-if="!office.roles.length" class="text-body-2 text-medium-emphasis mb-0">There are no roles yet. <RouterLink :to="{ name: 'PartnerSettings', query: { tab: 'roles' } }" class="mp-link">Make one in Settings</RouterLink>.</p>
          </div>
        </template>
      </MpFormField>
      <template #footer="{ cancel }">
        <v-btn variant="text" class="text-none" @click="cancel">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="save">{{ editing ? 'Save' : 'Send invitation' }}</v-btn>
      </template>
    </PartnerFormDrawer>

    <MpConfirmDialog
      v-model="asking"
      :title="leaving?.status === 'Invited' ? `Cancel the invitation to ${leaving?.name}?` : `Remove ${leaving?.name}?`"
      :message="leaving?.status === 'Invited' ? 'The link in the email stops working.' : 'They can no longer sign in here. What they made stays.'"
      :confirm-label="leaving?.status === 'Invited' ? 'Cancel invitation' : 'Remove'"
      :cancel-label="leaving?.status === 'Invited' ? 'Keep it' : 'Cancel'"
      danger
      @confirm="remove"
    />
  </div>
</template>

<style scoped>
/* What a role is for starts under its name, past the box. */
.team-role :deep(.v-input__details) {
  padding-inline-start: 36px;
}
</style>
