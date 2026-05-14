'use client'

import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useT } from '@/i18n/use-t'
import {
    PageHeader,
    Button,
    Modal,
    EmptyState,
} from '@solto/ui'
import { Plus, ChevronUp, ChevronDown, X, Trash2, Edit2 } from 'lucide-react'
import {
    listMyApprovalLines,
    saveGlobalApprovalLine,
    searchOrgUsers,
} from '@/actions/approval-config'
import { APPROVAL_TARGET_TYPES } from '@/lib/approval-constants'

interface OrgUser {
    id: string
    email: string
    display_name: string | null
    job_title: string | null
    departments: { name: string } | null
}

interface LineWithSteps {
    line_id: number
    name: string
    target_type: string | null
    scope: 'PERSONAL' | 'GLOBAL'
    steps: Array<{ step_no: number; step_type: 'APPROVE' | 'CONSULT' | 'REFERENCE'; approver_user_id: string }>
}

interface BuilderStep {
    step_type: 'APPROVE' | 'CONSULT' | 'REFERENCE'
    user: OrgUser
}

const STEP_TYPE_LABEL: Record<string, string> = {
    APPROVE: '결재',
    CONSULT: '합의',
    REFERENCE: '참조',
}

export default function AdminApprovalLinesPage() {
    const t = useT('admin_approval_lines')
    const qc = useQueryClient()
    const [editing, setEditing] = useState<LineWithSteps | null>(null)
    const [editOpen, setEditOpen] = useState(false)

    const { data: allLines = [] } = useQuery({
        queryKey: ['admin-approval-lines'],
        queryFn: async () => {
            const r = await listMyApprovalLines({})
            if (!r.success) throw new Error(r.error.message)
            return (r.data as unknown as LineWithSteps[]).filter((l) => l.scope === 'GLOBAL')
        },
    })

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('title', '회사 결재선 프리셋')}
                subtitle={t(
                    'subtitle',
                    '직원이 결재 요청 시 선택지로 노출됩니다. 자동 적용되지 않으며, 사용자가 골라야 적용됩니다.',
                )}
                actions={
                    <Button
                        onClick={() => {
                            setEditing(null)
                            setEditOpen(true)
                        }}
                    >
                        <Plus /> {t('new', '신규 프리셋')}
                    </Button>
                }
            />

            {allLines.length === 0 ? (
                <EmptyState
                    title={t('empty_title', '회사 프리셋 없음')}
                    description={t(
                        'empty_desc',
                        '자주 사용되는 표준 결재선을 등록하면 사용자가 1클릭으로 가져올 수 있습니다.',
                    )}
                />
            ) : (
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-xs text-muted-foreground border-b">
                            <th className="py-2">{t('col_name', '이름')}</th>
                            <th className="py-2">{t('col_target', '대상')}</th>
                            <th className="py-2 text-center">{t('col_steps', '단계')}</th>
                            <th className="py-2 text-right"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {allLines.map((l) => (
                            <tr key={l.line_id} className="border-b">
                                <td className="py-2 font-medium">{l.name}</td>
                                <td className="py-2 text-xs">
                                    {l.target_type ? (
                                        <span className="font-mono">{l.target_type}</span>
                                    ) : (
                                        <span className="text-muted-foreground">
                                            {t('all_targets', '모든 대상')}
                                        </span>
                                    )}
                                </td>
                                <td className="py-2 text-center text-xs">{l.steps?.length ?? 0}</td>
                                <td className="py-2 text-right">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditing(l)
                                            setEditOpen(true)
                                        }}
                                        className="text-xs text-info hover:underline inline-flex items-center gap-1"
                                    >
                                        <Edit2 className="h-3 w-3" />
                                        {t('edit', '편집')}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            <LineEditModal
                open={editOpen}
                onClose={() => setEditOpen(false)}
                initial={editing}
                onSaved={() => {
                    setEditOpen(false)
                    qc.invalidateQueries({ queryKey: ['admin-approval-lines'] })
                }}
            />
        </div>
    )
}

function LineEditModal({
    open,
    onClose,
    initial,
    onSaved,
}: {
    open: boolean
    onClose: () => void
    initial: LineWithSteps | null
    onSaved: () => void
}) {
    const t = useT('admin_approval_lines')
    const [name, setName] = useState('')
    const [targetType, setTargetType] = useState<string>('')
    const [steps, setSteps] = useState<BuilderStep[]>([])
    const [pickerOpen, setPickerOpen] = useState(false)

    useEffect(() => {
        if (!open) return
        if (initial) {
            setName(initial.name)
            setTargetType(initial.target_type ?? '')
            void hydrate(initial)
        } else {
            setName('')
            setTargetType('')
            setSteps([])
        }
    }, [open, initial])

    async function hydrate(line: LineWithSteps) {
        const r = await searchOrgUsers({})
        const all = r.success ? (r.data as OrgUser[]) : []
        const ordered = [...line.steps]
            .sort((a, b) => a.step_no - b.step_no)
            .map((s) => {
                const user = all.find((u) => u.id === s.approver_user_id)
                if (!user) return null
                return { step_type: s.step_type, user }
            })
            .filter((x): x is BuilderStep => x !== null)
        setSteps(ordered)
    }

    function moveStep(idx: number, dir: -1 | 1) {
        const target = idx + dir
        if (target < 0 || target >= steps.length) return
        const next = [...steps]
        const tmp = next[idx]!
        next[idx] = next[target]!
        next[target] = tmp
        setSteps(next)
    }

    function removeStep(idx: number) {
        setSteps(steps.filter((_, i) => i !== idx))
    }

    function updateType(idx: number, type: 'APPROVE' | 'CONSULT' | 'REFERENCE') {
        const next = [...steps]
        next[idx] = { ...next[idx]!, step_type: type }
        setSteps(next)
    }

    function addUser(user: OrgUser) {
        if (steps.some((s) => s.user.id === user.id)) {
            toast.warning(t('duplicate', '이미 추가된 사용자입니다'))
            return
        }
        setSteps([...steps, { step_type: 'APPROVE', user }])
        setPickerOpen(false)
    }

    const save = useMutation({
        mutationFn: async () => {
            if (!name.trim()) throw new Error('Enter name')
            if (steps.length === 0) throw new Error('Add at least one step')
            const r = await saveGlobalApprovalLine({
                line_id: initial?.line_id,
                name: name.trim(),
                target_type: targetType || null,
                steps: steps.map((s, idx) => ({
                    step_no: idx + 1,
                    step_type: s.step_type,
                    approver_user_id: s.user.id,
                })),
            })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('saved', '프리셋이 저장되었습니다'))
            onSaved()
        },
        onError: (e: Error) => toast.error(e.message),
    })

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={initial ? t('edit_title', '프리셋 편집') : t('new_title', '신규 프리셋')}
            size="lg"
        >
            <div className="p-6 space-y-4">
                <div>
                    <label className="text-sm">{t('field_name', '이름')} *</label>
                    <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={t('ph_name_example', '예: STPO 4단 결재')}
                        className="erp-select w-full"
                    />
                </div>
                <div>
                    <label className="text-sm">{t('field_target', '대상 (선택)')}</label>
                    <select
                        value={targetType}
                        onChange={(e) => setTargetType(e.target.value)}
                        className="erp-select w-full"
                    >
                        <option value="">{t('all_targets', '모든 대상')}</option>
                        {APPROVAL_TARGET_TYPES.map((tt) => (
                            <option key={tt} value={tt}>
                                {tt}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <label className="text-sm font-semibold">
                            {t('steps', '결재선')}
                        </label>
                        <Button size="sm" variant="secondary" onClick={() => setPickerOpen(true)}>
                            <Plus /> {t('add_step', '단계 추가')}
                        </Button>
                    </div>

                    {steps.length === 0 ? (
                        <p className="text-sm text-muted-foreground p-4 border border-dashed rounded text-center">
                            {t('empty_steps', '결재자를 추가하세요')}
                        </p>
                    ) : (
                        <ol className="space-y-1">
                            {steps.map((s, idx) => (
                                <li
                                    key={`${s.user.id}-${idx}`}
                                    className="flex items-center gap-2 p-2 rounded border bg-card"
                                >
                                    <span className="font-mono text-xs w-6">{idx + 1}.</span>
                                    <select
                                        value={s.step_type}
                                        onChange={(e) =>
                                            updateType(
                                                idx,
                                                e.target.value as 'APPROVE' | 'CONSULT' | 'REFERENCE',
                                            )
                                        }
                                        className="erp-select text-xs w-24"
                                    >
                                        <option value="APPROVE">{t('step_approve', '결재')}</option>
                                        <option value="CONSULT">{t('step_consult', '합의')}</option>
                                        <option value="REFERENCE">{t('step_reference', '참조')}</option>
                                    </select>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium truncate">
                                            {s.user.display_name ?? s.user.email}
                                        </p>
                                        <p className="text-xs text-muted-foreground truncate">
                                            {s.user.job_title ?? '-'}
                                            {s.user.departments && ` · ${s.user.departments.name}`}
                                        </p>
                                    </div>
                                    <div className="flex gap-0.5">
                                        <button
                                            type="button"
                                            onClick={() => moveStep(idx, -1)}
                                            disabled={idx === 0}
                                            className="p-1 text-muted-foreground hover:text-foreground"
                                        >
                                            <ChevronUp className="h-3 w-3" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => moveStep(idx, 1)}
                                            disabled={idx === steps.length - 1}
                                            className="p-1 text-muted-foreground hover:text-foreground"
                                        >
                                            <ChevronDown className="h-3 w-3" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => removeStep(idx)}
                                            className="p-1 text-muted-foreground hover:text-danger"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    )}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                    <Button variant="secondary" type="button" onClick={onClose}>
                        {t('cancel', '취소')}
                    </Button>
                    <Button onClick={() => save.mutate()} disabled={save.isPending}>
                        {save.isPending ? t('saving', '저장 중...') : t('save', '저장')}
                    </Button>
                </div>
            </div>

            <UserPicker
                open={pickerOpen}
                onClose={() => setPickerOpen(false)}
                onPick={addUser}
                excludeIds={steps.map((s) => s.user.id)}
            />
        </Modal>
    )
}

function UserPicker({
    open,
    onClose,
    onPick,
    excludeIds,
}: {
    open: boolean
    onClose: () => void
    onPick: (u: OrgUser) => void
    excludeIds: string[]
}) {
    const t = useT('admin_approval_lines')
    const [search, setSearch] = useState('')

    const { data: users = [] } = useQuery({
        queryKey: ['admin-org-search', search],
        enabled: open,
        queryFn: async () => {
            const r = await searchOrgUsers({ q: search || undefined })
            if (!r.success) throw new Error(r.error.message)
            return r.data as OrgUser[]
        },
    })

    const filtered = users.filter((u) => !excludeIds.includes(u.id))

    return (
        <Modal open={open} onClose={onClose} title={t('picker_title', '결재자 선택')} size="md">
            <div className="p-4 space-y-3">
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t('picker_search', '이름 / 이메일 / 직무 검색')}
                    className="erp-select w-full"
                    autoFocus
                />
                <div className="max-h-[60vh] overflow-y-auto space-y-1">
                    {filtered.map((u) => (
                        <button
                            key={u.id}
                            type="button"
                            onClick={() => onPick(u)}
                            className="w-full text-left flex items-center gap-3 p-2 rounded hover:bg-muted text-sm"
                        >
                            <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-xs font-semibold">
                                {(u.display_name ?? u.email)[0]?.toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="font-medium truncate">
                                    {u.display_name ?? u.email}
                                </p>
                                <p className="text-xs text-muted-foreground truncate">
                                    {u.job_title ?? '-'}
                                    {u.departments && ` · ${u.departments.name}`}
                                </p>
                            </div>
                        </button>
                    ))}
                </div>
            </div>
        </Modal>
    )
}
