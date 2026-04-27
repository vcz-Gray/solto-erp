'use client'

import { useMemo, useState } from 'react'
import { useT } from '@/i18n/use-t';
import type { Database } from '@solto/supabase/types'
import {
  CheckCircle2,
  XCircle,
  UserX,
  ShieldCheck,
  ShieldOff,
  Settings,
  RotateCcw,
} from 'lucide-react'
import {
  approveUser,
  rejectUser,
  deactivateUser,
  reactivateUser,
  setUserMfaRequired,
  resetUserMfa,
  updateSystemMfaPolicy,
} from '@/actions/user-admin'

type User = Database['public']['Tables']['user_profiles']['Row']
type Dept = Pick<
  Database['public']['Tables']['departments']['Row'],
  'id' | 'name' | 'name_en' | 'location'
>

interface Props {
  users: User[]
  departments: Dept[]
  systemMfa: { requiredForAll: boolean; requiredRoles: string[] }
}

type Tab = 'active' | 'pending' | 'rejected' | 'inactive'

// 역할 코드 (D03 §1) — code_master에서 동기화 권장
const ROLE_OPTIONS = [
  'admin',
  'executive',
  'mk_order',
  'coach_order',
  'mk_dev',
  'coach_dev',
  'shipping',
  'accounting',
  'vn_sales',
  'vn_pdt_test',
  'vn_pdt_mk',
  'vn_pdt_quality',
  'vn_design',
  'vn_dev',
  'vn_finance',
  'mk_ny',
  'fulin',
  'viewer',
]

export function UsersAdminClient({ users, departments, systemMfa }: Props) {
  const t = useT('user_mgmt')
  const tCommon = useT('common')
  const [tab, setTab] = useState<Tab>('pending')
  const [policyOpen, setPolicyOpen] = useState(false)

  const groups = useMemo(() => {
    const active: User[] = []
    const pending: User[] = []
    const rejected: User[] = []
    const inactive: User[] = []
    for (const u of users) {
      if (u.approval_status === 'PENDING') pending.push(u)
      else if (u.approval_status === 'REJECTED') rejected.push(u)
      else if (!u.is_active) inactive.push(u)
      else active.push(u)
    }
    return { active, pending, rejected, inactive }
  }, [users])

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: 'pending', label: t('tab_pending', 'Pending'), count: groups.pending.length },
    { key: 'active', label: t('tab_active', 'Active'), count: groups.active.length },
    { key: 'rejected', label: t('tab_rejected', 'Rejected'), count: groups.rejected.length },
    { key: 'inactive', label: t('tab_inactive', 'Inactive'), count: groups.inactive.length },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-1 border-b">
          {tabs.map(({ key, label, count }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-4 py-2 text-sm border-b-2 -mb-px transition-colors ${
                tab === key
                  ? 'border-primary text-foreground font-medium'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {label} ({count})
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setPolicyOpen(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium hover:bg-muted"
        >
          <Settings className="h-3.5 w-3.5" />
          {t('system_mfa_policy', 'System MFA Policy')}
        </button>
      </div>

      {tab === 'pending' && (
        <PendingTable users={groups.pending} departments={departments} />
      )}
      {tab === 'active' && (
        <ActiveTable users={groups.active} departments={departments} />
      )}
      {tab === 'rejected' && <RejectedTable users={groups.rejected} />}
      {tab === 'inactive' && <InactiveTable users={groups.inactive} />}

      {policyOpen && (
        <SystemMfaPolicyModal
          initial={systemMfa}
          roles={ROLE_OPTIONS}
          onClose={() => setPolicyOpen(false)}
        />
      )}
    </div>
  )

  // --------------------------------------------------------
  function PendingTable({ users, departments }: { users: User[]; departments: Dept[] }) {
    const [target, setTarget] = useState<User | null>(null)
    const [rejectTarget, setRejectTarget] = useState<User | null>(null)

    if (users.length === 0) {
      return <Empty msg={t('tab_pending', 'Pending') + ' — ' + tCommon('no_data', 'No data')} />
    }

    return (
      <>
        <div className="card-elevated">
          <table className="erp-table">
            <thead>
              <tr>
                <Th>{tCommon('search', 'Search')}</Th>
                <Th>Email</Th>
                <Th>Created</Th>
                <Th>Locale</Th>
                <Th align="center">Action</Th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <Td className="font-medium">{u.display_name || '—'}</Td>
                  <Td className="text-xs">{u.email}</Td>
                  <Td className="text-xs text-muted-foreground">
                    {fmtDate(u.created_at)}
                  </Td>
                  <Td className="text-xs">{u.locale ?? 'en'}</Td>
                  <Td align="center">
                    <div className="flex justify-center gap-1.5">
                      <button
                        onClick={() => setTarget(u)}
                        className="inline-flex h-7 items-center gap-1 rounded bg-primary px-2.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {t('approve', 'Approve')}
                      </button>
                      <button
                        onClick={() => setRejectTarget(u)}
                        className="inline-flex h-7 items-center gap-1 rounded border px-2.5 text-xs font-medium hover:bg-muted"
                      >
                        <XCircle className="h-3 w-3" />
                        {t('reject', 'Reject')}
                      </button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {target && (
          <ApproveModal
            user={target}
            departments={departments}
            onClose={() => setTarget(null)}
          />
        )}
        {rejectTarget && (
          <RejectModal user={rejectTarget} onClose={() => setRejectTarget(null)} />
        )}
      </>
    )
  }

  // --------------------------------------------------------
  function ActiveTable({ users, departments: _ }: { users: User[]; departments: Dept[] }) {
    const [deactivateTarget, setDeactivateTarget] = useState<User | null>(null)

    if (users.length === 0) {
      return <Empty msg={t('tab_active', 'Active') + ' — ' + tCommon('no_data', 'No data')} />
    }

    const handleToggleMfa = async (u: User) => {
      const current = u.mfa_required ?? false
      await setUserMfaRequired(u.id, !current)
    }

    const handleResetMfa = async (u: User) => {
      if (!confirm(`Reset MFA for ${u.display_name || u.email}?`)) return
      await resetUserMfa(u.id)
    }

    return (
      <>
        <div className="card-elevated">
          <table className="erp-table">
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Role</Th>
                <Th>Department</Th>
                <Th align="center">Loc</Th>
                <Th>Last login</Th>
                <Th align="center">MFA</Th>
                <Th align="center">Action</Th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <Td className="font-medium">{u.display_name || '—'}</Td>
                  <Td className="text-xs">{u.email}</Td>
                  <Td>
                    <span className="px-1.5 py-0.5 rounded bg-muted text-xs">{u.role}</span>
                  </Td>
                  <Td className="text-xs">{u.department_id ?? '—'}</Td>
                  <Td align="center">{u.location === 'VN' ? '🇻🇳' : '🇰🇷'}</Td>
                  <Td className="text-xs text-muted-foreground">
                    {fmtDate(u.last_login_at)}
                  </Td>
                  <Td align="center">
                    <div className="inline-flex items-center gap-1.5">
                      {u.mfa_totp_enabled || u.mfa_email_enabled ? (
                        <ShieldCheck className="h-4 w-4 text-green-600" />
                      ) : (
                        <ShieldOff className="h-4 w-4 text-muted-foreground" />
                      )}
                      <div className="flex gap-0.5">
                        {u.mfa_totp_enabled && (
                          <span className="px-1 py-0.5 rounded bg-blue-50 text-blue-700 text-[9px] font-medium" title="TOTP">
                            T
                          </span>
                        )}
                        {u.mfa_email_enabled && (
                          <span className="px-1 py-0.5 rounded bg-purple-50 text-purple-700 text-[9px] font-medium" title="Email">
                            E
                          </span>
                        )}
                      </div>
                      {u.mfa_required && (
                        <span className="text-[10px] font-medium text-yellow-600">required</span>
                      )}
                    </div>
                  </Td>
                  <Td align="center">
                    <div className="flex justify-center gap-1">
                      <button
                        onClick={() => handleToggleMfa(u)}
                        title={u.mfa_required ? t('remove_mfa', 'Remove MFA requirement') : t('force_mfa', 'Require MFA')}
                        className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-muted"
                      >
                        {u.mfa_required ? (
                          <ShieldOff className="h-3.5 w-3.5" />
                        ) : (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        )}
                      </button>
                      {(u.mfa_totp_enabled || u.mfa_email_enabled) && (
                        <button
                          onClick={() => handleResetMfa(u)}
                          title={t('reset_mfa', 'Reset MFA')}
                          className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-muted"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => setDeactivateTarget(u)}
                        title={t('deactivate', 'Deactivate')}
                        className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-red-50 text-red-600"
                      >
                        <UserX className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {deactivateTarget && (
          <DeactivateModal
            user={deactivateTarget}
            onClose={() => setDeactivateTarget(null)}
          />
        )}
      </>
    )
  }

  // --------------------------------------------------------
  function RejectedTable({ users }: { users: User[] }) {
    if (users.length === 0) return <Empty msg={t('tab_rejected', 'Rejected') + ' — ' + tCommon('no_data', 'No data')} />

    return (
      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>Email</Th>
              <Th>{t('rejection_reason', 'Rejection Reason')}</Th>
              <Th>Rejected at</Th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <Td className="font-medium">{u.display_name || '—'}</Td>
                <Td className="text-xs">{u.email}</Td>
                <Td className="text-xs">{u.rejection_reason ?? '—'}</Td>
                <Td className="text-xs text-muted-foreground">{fmtDate(u.approved_at)}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  // --------------------------------------------------------
  function InactiveTable({ users }: { users: User[] }) {
    if (users.length === 0) return <Empty msg={t('tab_inactive', 'Inactive') + ' — ' + tCommon('no_data', 'No data')} />

    const handleReactivate = async (u: User) => {
      if (!confirm(`Reactivate ${u.display_name || u.email}?`)) return
      await reactivateUser(u.id)
    }

    return (
      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>Email</Th>
              <Th>Role</Th>
              <Th>{t('deactivation_reason', 'Deactivation Reason')}</Th>
              <Th>Deactivated</Th>
              <Th align="center">Action</Th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <Td className="font-medium">{u.display_name || '—'}</Td>
                <Td className="text-xs">{u.email}</Td>
                <Td className="text-xs">{u.role}</Td>
                <Td className="text-xs">{u.deactivation_reason ?? '—'}</Td>
                <Td className="text-xs text-muted-foreground">{fmtDate(u.deactivated_at)}</Td>
                <Td align="center">
                  <button
                    onClick={() => handleReactivate(u)}
                    className="inline-flex h-7 items-center rounded border px-3 text-xs font-medium hover:bg-muted"
                  >
                    {t('reactivate', 'Reactivate')}
                  </button>
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }
}

// ============================================================
// Modals
// ============================================================

function ApproveModal({
  user,
  departments,
  onClose,
}: {
  user: Database['public']['Tables']['user_profiles']['Row']
  departments: Dept[]
  onClose: () => void
}) {
  const t = useT('user_mgmt')
  const tCommon = useT('common')
  const [role, setRole] = useState('viewer')
  const [departmentId, setDepartmentId] = useState<string>('')
  const [jobTitle, setJobTitle] = useState('')
  const [location, setLocation] = useState<'KR' | 'VN'>('KR')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const result = await approveUser({
      userId: user.id,
      role,
      departmentId: departmentId || null,
      jobTitle: jobTitle || null,
      location,
    })
    setBusy(false)
    if (!result.success) {
      setError(result.error.message)
      return
    }
    onClose()
  }

  return (
    <Modal title={`${t('approve', 'Approve')}: ${user.email}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label={t('select_role', 'Select role')} required>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm"
            required
          >
            {[
              'admin',
              'executive',
              'mk_order',
              'coach_order',
              'mk_dev',
              'coach_dev',
              'shipping',
              'accounting',
              'vn_sales',
              'vn_pdt_test',
              'vn_pdt_mk',
              'vn_pdt_quality',
              'vn_design',
              'vn_dev',
              'vn_finance',
              'mk_ny',
              'fulin',
              'viewer',
            ].map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </Field>

        <Field label={t('select_department', 'Select department')}>
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm"
          >
            <option value="">—</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} {d.location ? `(${d.location})` : ''}
              </option>
            ))}
          </select>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Job title">
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              className="flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </Field>
          <Field label="Location">
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value as 'KR' | 'VN')}
              className="flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm"
            >
              <option value="KR">🇰🇷 KR</option>
              <option value="VN">🇻🇳 VN</option>
            </select>
          </Field>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-md border px-4 text-sm font-medium hover:bg-muted"
          >
            {tCommon('cancel', 'Cancel')}
          </button>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {busy ? '...' : t('approve_with_role', 'Approve with role')}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function RejectModal({
  user,
  onClose,
}: {
  user: Database['public']['Tables']['user_profiles']['Row']
  onClose: () => void
}) {
  const t = useT('user_mgmt')
  const tCommon = useT('common')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const result = await rejectUser(user.id, reason)
    setBusy(false)
    if (!result.success) {
      setError(result.error.message)
      return
    }
    onClose()
  }

  return (
    <Modal title={`${t('reject', 'Reject')}: ${user.email}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label={t('rejection_reason', 'Rejection Reason')} required>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t('rejection_reason_placeholder', 'Reason for rejecting this registration')}
            rows={3}
            required
            className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </Field>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-md border px-4 text-sm font-medium hover:bg-muted"
          >
            {tCommon('cancel', 'Cancel')}
          </button>
          <button
            type="submit"
            disabled={busy || !reason.trim()}
            className="inline-flex h-9 items-center rounded-md bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {busy ? '...' : t('reject', 'Reject')}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function DeactivateModal({
  user,
  onClose,
}: {
  user: Database['public']['Tables']['user_profiles']['Row']
  onClose: () => void
}) {
  const t = useT('user_mgmt')
  const tCommon = useT('common')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const result = await deactivateUser(user.id, reason)
    setBusy(false)
    if (!result.success) {
      setError(result.error.message)
      return
    }
    onClose()
  }

  return (
    <Modal title={`${t('deactivate', 'Deactivate')}: ${user.display_name || user.email}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-muted-foreground">
          User data (orders, comments, etc.) will be preserved. The user will be signed out
          immediately and cannot log in until reactivated.
        </p>
        <Field label={t('deactivation_reason', 'Deactivation Reason')} required>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t('deactivation_reason_placeholder', 'e.g. Resigned, Leave of absence')}
            rows={3}
            required
            className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </Field>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-md border px-4 text-sm font-medium hover:bg-muted"
          >
            {tCommon('cancel', 'Cancel')}
          </button>
          <button
            type="submit"
            disabled={busy || !reason.trim()}
            className="inline-flex h-9 items-center rounded-md bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {busy ? '...' : t('deactivate', 'Deactivate')}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function SystemMfaPolicyModal({
  initial,
  roles,
  onClose,
}: {
  initial: { requiredForAll: boolean; requiredRoles: string[] }
  roles: string[]
  onClose: () => void
}) {
  const t = useT('user_mgmt')
  const tCommon = useT('common')
  const [requiredForAll, setRequiredForAll] = useState(initial.requiredForAll)
  const [requiredRoles, setRequiredRoles] = useState<string[]>(initial.requiredRoles)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const toggleRole = (r: string) =>
    setRequiredRoles((prev) => (prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const result = await updateSystemMfaPolicy({
      requiredForAll,
      requiredRoles: requiredForAll ? [] : requiredRoles,
    })
    setBusy(false)
    if (!result.success) {
      setError(result.error.message)
      return
    }
    onClose()
  }

  return (
    <Modal title={t('system_mfa_policy', 'System MFA Policy')} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={requiredForAll}
            onChange={(e) => setRequiredForAll(e.target.checked)}
            className="h-4 w-4"
          />
          <span className="text-sm font-medium">{t('mfa_required_for_all', 'Require MFA for all users')}</span>
        </label>

        {!requiredForAll && (
          <div>
            <p className="text-sm font-medium mb-2">{t('mfa_required_for_roles', 'Require MFA for these roles')}</p>
            <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto border rounded-md p-2">
              {roles.map((r) => (
                <label key={r} className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requiredRoles.includes(r)}
                    onChange={() => toggleRole(r)}
                    className="h-3.5 w-3.5"
                  />
                  <span>{r}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-md border px-4 text-sm font-medium hover:bg-muted"
          >
            {tCommon('cancel', 'Cancel')}
          </button>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {busy ? '...' : tCommon('save', 'Save')}
          </button>
        </div>
      </form>
    </Modal>
  )
}

// ============================================================
// 작은 유틸 컴포넌트
// ============================================================

function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div className="bg-card border rounded-xl shadow-xl w-full max-w-md p-5 pointer-events-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground text-xl leading-none"
            >
              ×
            </button>
          </div>
          {children}
        </div>
      </div>
    </>
  )
}

function Field({
  label,
  required,
  children,
}: {
  label: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  )
}

function Th({
  children,
  align = 'left',
}: {
  children: React.ReactNode
  align?: 'left' | 'center' | 'right'
}) {
  return <th className={`text-${align}`}>{children}</th>
}

function Td({
  children,
  align = 'left',
  className = '',
}: {
  children: React.ReactNode
  align?: 'left' | 'center' | 'right'
  className?: string
}) {
  return <td className={`text-${align} ${className}`}>{children}</td>
}

function Empty({ msg }: { msg: string }) {
  return (
    <div className="text-center py-12 text-sm text-muted-foreground bg-card border rounded-xl">
      {msg}
    </div>
  )
}

function fmtDate(s: string | null | undefined) {
  if (!s) return '—'
  const d = new Date(s)
  return d.toLocaleString()
}
