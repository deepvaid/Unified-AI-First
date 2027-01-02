import { defineStore } from 'pinia'
import { computed } from 'vue'
import type { CompanyDetails, MemberForm, PartnerRole, TeamMember } from '@/partners/office'
import { agreementSigned, agreementToSign, isLastAdmin, payoutGaps, signAgreement, saveDetails as withDetails } from '@/partners/office'
import type { CompanyRecord } from '@/partners/seedKit'
import { usePartnerNetwork } from './usePartnerNetwork'
import { usePartnerPortal } from './usePartnerPortal'
import { useUserProfile } from './useUserProfile'

/** The open partner's own company: its details, team and roles, documents and the agreement (rules: src/partners/office.ts). */
export const usePartnerOffice = defineStore('partnerOffice', () => {
  const network = usePartnerNetwork()
  const portal = usePartnerPortal()
  const { today } = network
  const record = computed(() => network.recordOf(portal.company.id))
  const change = (patch: Partial<CompanyRecord>) => network.change(portal.company.id, patch)

  const details = computed(() => record.value.details)
  const missing = computed(() => payoutGaps(details.value))
  /** Payouts that waited for what is added now go out on the next payout day, not on the one they missed. */
  function saveDetails(next: CompanyDetails) {
    const saved = withDetails(details.value, next, today())
    const complete = missing.value.length && !payoutGaps(saved).length
    change({ details: saved, ...(complete && { paused: [...(record.value.paused ?? []), { from: details.value.missingSince ?? '', until: today() }] }) })
  }

  const team = computed(() => record.value.team)
  const changeMember = (id: string, to: (member: TeamMember) => TeamMember) => change({ team: team.value.map((one) => (one.id === id ? to(one) : one)) })
  function invite(form: MemberForm) {
    const member: TeamMember = { ...form, id: `m${Date.now()}`, name: form.name.trim(), email: form.email.trim(), roles: form.admin ? [] : form.roles, status: 'Invited', since: today(), seen: '' }
    change({ team: [...team.value, member] })
  }
  /** What a person may do. The last super admin keeps it. */
  const setAccess = (id: string, admin: boolean, roles: string[]) =>
    changeMember(id, (one) => ({ ...one, admin: admin || isLastAdmin(team.value, id), roles: admin ? [] : roles }))
  const inviteAgain = (id: string) => changeMember(id, (one) => (one.status === 'Invited' ? { ...one, since: today() } : one))
  function removeMember(id: string) {
    if (!isLastAdmin(team.value, id)) change({ team: team.value.filter((one) => one.id !== id) })
  }

  const roles = computed(() => record.value.roles)
  const peopleWith = (roleId: string) => team.value.filter((one) => one.roles.includes(roleId)).length
  function saveRole(role: PartnerRole) {
    const known = roles.value.some((one) => one.id === role.id)
    change({ roles: known ? roles.value.map((one) => (one.id === role.id ? role : one)) : [...roles.value, { ...role, id: `role-${Date.now()}` }] })
  }
  /** A role somebody has stays until they have another. */
  function deleteRole(id: string) {
    if (!peopleWith(id)) change({ roles: roles.value.filter((one) => one.id !== id) })
  }

  const documents = computed(() => record.value.documents)
  const you = () => useUserProfile().displayName
  const addDocument = (file: { name: string; size: number }) => change({ documents: [{ id: `d${Date.now()}`, name: file.name, size: file.size, added: today(), by: you() }, ...documents.value] })
  const removeDocument = (id: string) => change({ documents: documents.value.filter((one) => one.id !== id) })

  const agreement = computed(() => record.value.agreement)
  const toSign = computed(() => agreementToSign(agreement.value))
  const signed = computed(() => agreementSigned(agreement.value))
  /** Maropost's no to what it asked for goes with the signature. */
  const sign = (name: string) => change({ agreement: signAgreement(agreement.value, name, today()), ...(record.value.wish?.answer && { wish: undefined }) })

  return {
    details, missing, saveDetails, team, invite, setAccess, inviteAgain, removeMember, roles, peopleWith, saveRole, deleteRole, documents, addDocument, removeDocument, agreement, toSign, signed, sign,
  }
})
