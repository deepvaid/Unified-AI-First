<script setup lang="ts">
// What the partner's own people can do: a super admin does everything, and a role opens the parts it is given.
import { computed, ref } from 'vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import PartnerFormDrawer from '@/components/partners/PartnerFormDrawer.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import { useDrawerGuard } from '@/composables/useDrawerGuard'
import { useToast } from '@/composables/useToast'
import type { PartnerRole, RoleAction } from '@/partners/office'
import { ACTION_LABELS, ROLE_ACTIONS, areasFor, roleOpens, roleProblems, setPermission } from '@/partners/office'
import { usePartnerOffice } from '@/stores/usePartnerOffice'
import { usePartnerPortal } from '@/stores/usePartnerPortal'

const toast = useToast()
const portal = usePartnerPortal()
const office = usePartnerOffice()

const areas = computed(() => areasFor(portal.company, portal.todayOnly))
const admins = computed(() => office.team.filter((one) => one.admin).length)
const people = (count: number) => (count ? `${count} ${count === 1 ? 'person' : 'people'}` : 'Nobody yet')

const drawer = ref(false)
const form = ref<PartnerRole>({ id: '', name: '', description: '', can: [] })
const tried = ref(false)
const problems = computed(() => (tried.value ? roleProblems(form.value, office.roles) : {}))
const { dirty } = useDrawerGuard(drawer, () => form.value)
function openForm(role?: PartnerRole) {
  form.value = role ? { ...role, can: [...role.can] } : { id: '', name: '', description: '', can: ['dashboard.view'] }
  tried.value = false
  drawer.value = true
}
const set = (area: string, action: RoleAction, on: boolean) => { form.value.can = setPermission(form.value.can, area, action, on) }
function save() {
  tried.value = true
  if (Object.keys(problems.value).length) return
  tried.value = false
  office.saveRole({ ...form.value, name: form.value.name.trim(), description: form.value.description.trim() })
  toast.success(`The role ${form.value.name.trim()} is saved.`)
  drawer.value = false
}

const leaving = ref<PartnerRole | null>(null)
const asking = ref(false)
function ask(role: PartnerRole) {
  leaving.value = role
  asking.value = true
}
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset">
    <div class="d-flex flex-wrap align-center justify-space-between gap-3 mb-2">
      <div>
        <h2 class="mp-section-title">Roles</h2>
        <p class="text-body-2 text-medium-emphasis mb-0">Give people a role in <RouterLink :to="{ name: 'PartnerTeam' }" class="mp-link">Team</RouterLink>. Somebody can have more than one.</p>
      </div>
      <v-btn variant="outlined" prepend-icon="plus" class="text-none" @click="openForm()">Add a role</v-btn>
    </div>
    <MpListRow variant="divided" title="Super admin" subtitle="Sees and does everything, and decides what others can do">
      <template #lead><v-icon size="20" class="text-medium-emphasis">shield-check</v-icon></template>
      <template #trailing><span class="text-body-2 text-medium-emphasis">{{ people(admins) }}</span></template>
    </MpListRow>
    <MpListRow v-for="role in office.roles" :key="role.id" variant="divided" :title="role.name" :subtitle="roleOpens(role, portal.company, portal.todayOnly).join(', ')">
      <template #lead><v-icon size="20" class="text-medium-emphasis">key-round</v-icon></template>
      <template #trailing>
        <span class="text-body-2 text-medium-emphasis">{{ people(office.peopleWith(role.id)) }}</span>
        <MpRowActionsMenu ariaLabel="Role actions" :itemLabel="role.name">
          <MpMenuItem title="Edit" icon="pencil" @click="openForm(role)" />
          <v-divider class="my-1" />
          <MpMenuItem title="Delete" icon="trash-2" danger :disabled="office.peopleWith(role.id) > 0" @click="ask(role)" />
        </MpRowActionsMenu>
      </template>
    </MpListRow>

    <PartnerFormDrawer v-model="drawer" :typed="dirty" size="lg" :title="form.id ? `Edit ${form.name}` : 'Add a role'">
      <v-text-field v-model="form.name" label="Name *" placeholder="Support" :error-messages="problems.name" />
      <v-text-field v-model="form.description" label="What is it for?" placeholder="Answers reviews and follows referrals" />
      <div>
        <h3 class="mp-section-title mb-1">What this role can do</h3>
        <p v-if="problems.can" role="alert" class="role-problem">{{ problems.can }}</p>
        <div class="role-scroll" tabindex="0" role="group" aria-label="What this role can do">
          <table class="role-table">
            <thead><tr><th scope="col">Page</th><th v-for="action in ROLE_ACTIONS" :key="action" scope="col">{{ ACTION_LABELS[action] }}</th></tr></thead>
            <tbody>
              <tr v-for="area in areas" :key="area.id">
                <th scope="row">{{ area.label }}</th>
                <td v-for="action in ROLE_ACTIONS" :key="action">
                  <v-checkbox-btn density="compact" :model-value="form.can.includes(`${area.id}.${action}`)" :aria-label="`${ACTION_LABELS[action]}: ${area.label}`" class="justify-center" @update:model-value="(on: boolean) => set(area.id, action, on)" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <template #footer="{ cancel }">
        <v-btn variant="text" class="text-none" @click="cancel">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="save">Save role</v-btn>
      </template>
    </PartnerFormDrawer>
    <MpConfirmDialog v-model="asking" :title="`Delete the role ${leaving?.name}?`" message="Nobody has it at the moment." confirm-label="Delete" danger @confirm="leaving && office.deleteRole(leaving.id)" />
  </v-card>
</template>

<style scoped>
.role-problem {
  margin: 0 0 var(--mp-space-8);
  color: var(--neg-ink);
  font-size: var(--mp-fontSize-13);
}

.role-scroll {
  overflow-x: auto;
}

.role-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--mp-fontSize-14);
}

.role-table th,
.role-table td {
  padding: var(--mp-space-4) var(--mp-space-6);
  border-bottom: 1px solid var(--border-subtle);
  font-weight: var(--mp-fontWeight-regular);
  text-align: center;
}

.role-table th:first-child {
  padding-inline-start: 0;
  text-align: start;
}

.role-table thead th {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}
</style>
