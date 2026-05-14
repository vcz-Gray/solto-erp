'use client'

import { useState, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useT } from '@/i18n/use-t'
import { Modal, Button } from '@solto/ui'
import { Plus, X, ChevronUp, ChevronDown, Search } from 'lucide-react'
import { submitApproval } from '@/actions/approvals'
import {
    listMyApprovalLines,
    savePersonalApprovalLine,
    searchOrgUsers,
} from '@/actions/approval-config'

interface OrgUser {
    id: string
    email: string
    display_name: string | null
    avatar_url: string | null
    job_title: string | null
    department_id: string | null
    role: string
    location: string | null
    departments: { id: string; name: string; name_en: string | null; location: string | null } | null
}

interface LineWithSteps {
    line_id: number
    name: string
    target_type: string | null
    scope: 'PERSONAL' | 'GLOBAL'
    owner_id: string | null
    steps: Array<{ step_no: number; step_type: 'APPROVE' | 'CONSULT' | 'REFERENCE'; approver_user_id: string }>
}

interface BuilderStep {
    step_type: 'APPROVE' | 'CONSULT' | 'REFERENCE'
    user: OrgUser
}

interface Props {
    open: boolean
    onClose: () => void
    targetType: string
    targetId: string
    title: string
    summary?: string
    amount?: number
    currency?: string
    onSubmitted: () => void
}

export function ApprovalSubmitModal({
    open,
    onClose,
    targetType,
    targetId,
    title,
    summary,
    amount,
    currency,
    onSubmitted,
}: Props) {
    const t = useT('approval_submit')
    const [steps, setSteps] = useState<BuilderStep[]>([])
    const [selectedLineId, setSelectedLineId] = useState<string>('')
    const [pickerOpen, setPickerOpen] = useState(false)
    const [presetName, setPresetName] = useState('')

    useEffect(() => {
        if (!open) {
            setSteps([])
            setSelectedLineId('')
            setPresetName('')
        }
    }, [open])

    const { data: lines = [] } = useQuery({
        queryKey: ['my-approval-lines', targetType],
        enabled: open,
        queryFn: async () => {
            const r = await listMyApprovalLines({ target_type: targetType })
            if (!r.success) throw new Error(r.error.message)
            return r.data as unknown as LineWithSteps[]
        },
    })

    async function loadFromPreset(lineId: string) {
        if (!lineId) return
        const line = lines.find((l) => String(l.line_id) === lineId)
        if (!line) return
        const userIds = line.steps.map((s) => s.approver_user_id)
        const r = await searchOrgUsers({})
        const all = r.success ? (r.data as OrgUser[]) : []
        const ordered = line.steps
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

    function addUser(user: OrgUser) {
        if (steps.some((s) => s.user.id === user.id)) {
            toast.warning(t('duplicate', '이미 추가된 사용자입니다'))
            return
        }
        setSteps([...steps, { step_type: 'APPROVE', user }])
        setPickerOpen(false)
    }

    function updateStepType(idx: number, type: 'APPROVE' | 'CONSULT' | 'REFERENCE') {
        const next = [...steps]
        next[idx] = { ...next[idx]!, step_type: type }
        setSteps(next)
    }

    const submit = useMutation({
        mutationFn: async () => {
            if (steps.length === 0) throw new Error('Add at least one step')
            if (!steps.some((s) => s.step_type === 'APPROVE'))
                throw new Error('At least one APPROVE step required')
            const r = await submitApproval({
                target_type: targetType,
                target_id: targetId,
                title,
                summary: summary ?? null,
                amount: amount ?? null,
                currency: currency ?? null,
                steps: steps.map((s) => ({
                    step_type: s.step_type,
                    approver_user_id: s.user.id,
                })),
            })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('submitted', '결재가 요청되었습니다'))
            onSubmitted()
        },
        onError: (e: Error) => toast.error(e.message),
    })

    const savePreset = useMutation({
        mutationFn: async () => {
            if (!presetName) throw new Error('Enter preset name')
            if (steps.length === 0) throw new Error('Steps are empty')
            const r = await savePersonalApprovalLine({
                name: presetName,
                target_type: targetType,
                steps: steps.map((s, idx) => ({
                    step_no: idx + 1,
                    step_type: s.step_type,
                    approver_user_id: s.user.id,
                })),
            })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('preset_saved', '프리셋이 저장되었습니다'))
            setPresetName('')
        },
        onError: (e: Error) => toast.error(e.message),
    })

    const personalLines = lines.filter((l) => l.scope === 'PERSONAL')
    const globalLines = lines.filter((l) => l.scope === 'GLOBAL')

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={t('title', '결재 요청')}
            size="lg"
        >
            <div className="p-6 space-y-5">
                <div className="text-sm">
                    <span className="text-muted-foreground">{t('target', '대상')}:</span>{' '}
                    <span className="font-mono font-medium">{targetId}</span>
                    <span className="ml-2">{title}</span>
                </div>

                <div>
                    <label className="text-sm">{t('preset', '프리셋')}</label>
                    <select
                        value={selectedLineId}
                        onChange={(e) => {
                            setSelectedLineId(e.target.value)
                            loadFromPreset(e.target.value)
                        }}
                        className="erp-select w-full"
                    >
                        <option value="">— {t('start_blank', '빈 상태로 시작')} —</option>
                        {personalLines.length > 0 && (
                            <optgroup label={t('my_presets', '⭐ 내 프리셋')}>
                                {personalLines.map((l) => (
                                    <option key={l.line_id} value={l.line_id}>
                                        {l.name}
                                    </option>
                                ))}
                            </optgroup>
                        )}
                        {globalLines.length > 0 && (
                            <optgroup label={t('global_presets', '🏢 회사 프리셋')}>
                                {globalLines.map((l) => (
                                    <option key={l.line_id} value={l.line_id}>
                                        {l.name}
                                    </option>
                                ))}
                            </optgroup>
                        )}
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
                                            updateStepType(
                                                idx,
                                                e.target.value as 'APPROVE' | 'CONSULT' | 'REFERENCE',
                                            )
                                        }
                                        className="erp-select text-xs w-24"
                                    >
                                        <option value="APPROVE">결재</option>
                                        <option value="CONSULT">합의</option>
                                        <option value="REFERENCE">참조</option>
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
                                            className="p-1 text-muted-foreground hover:text-foreground"
                                            disabled={idx === 0}
                                        >
                                            <ChevronUp className="h-3 w-3" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => moveStep(idx, 1)}
                                            className="p-1 text-muted-foreground hover:text-foreground"
                                            disabled={idx === steps.length - 1}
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

                {steps.length > 0 && (
                    <div className="rounded-md border bg-muted/20 p-3 space-y-2">
                        <p className="text-xs font-semibold">
                            {t('save_preset_title', '내 프리셋으로 저장 (선택)')}
                        </p>
                        <div className="flex gap-2">
                            <input
                                value={presetName}
                                onChange={(e) => setPresetName(e.target.value)}
                                placeholder={t('preset_name_ph', '예: 내 STPO 라인')}
                                className="erp-select flex-1 text-sm"
                            />
                            <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => savePreset.mutate()}
                                disabled={savePreset.isPending || !presetName}
                            >
                                {t('save_preset', '저장')}
                            </Button>
                        </div>
                    </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                    <Button variant="secondary" type="button" onClick={onClose}>
                        {t('cancel', '취소')}
                    </Button>
                    <Button onClick={() => submit.mutate()} disabled={submit.isPending}>
                        {submit.isPending ? t('submitting', '요청 중...') : t('submit', '결재 요청')}
                    </Button>
                </div>
            </div>

            <OrgPickerModal
                open={pickerOpen}
                onClose={() => setPickerOpen(false)}
                onPick={addUser}
                excludeIds={steps.map((s) => s.user.id)}
            />
        </Modal>
    )
}

function OrgPickerModal({
    open,
    onClose,
    onPick,
    excludeIds,
}: {
    open: boolean
    onClose: () => void
    onPick: (user: OrgUser) => void
    excludeIds: string[]
}) {
    const t = useT('approval_submit')
    const [search, setSearch] = useState('')
    const [debouncedSearch, setDebouncedSearch] = useState('')

    useEffect(() => {
        const id = setTimeout(() => setDebouncedSearch(search), 200)
        return () => clearTimeout(id)
    }, [search])

    const { data: users = [], isLoading } = useQuery({
        queryKey: ['org-search', debouncedSearch],
        enabled: open,
        queryFn: async () => {
            const r = await searchOrgUsers({ q: debouncedSearch || undefined })
            if (!r.success) throw new Error(r.error.message)
            return r.data as OrgUser[]
        },
    })

    const filtered = users.filter((u) => !excludeIds.includes(u.id))
    const grouped = filtered.reduce<Record<string, OrgUser[]>>((acc, u) => {
        const key = u.departments?.name ?? '(부서 미지정)'
        ;(acc[key] ||= []).push(u)
        return acc
    }, {})

    return (
        <Modal open={open} onClose={onClose} title={t('picker_title', '조직도에서 선택')} size="md">
            <div className="p-4 space-y-3">
                <div className="relative">
                    <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t('picker_search', '이름 / 이메일 / 직무 검색')}
                        className="erp-select w-full pl-8"
                        autoFocus
                    />
                </div>

                <div className="max-h-[60vh] overflow-y-auto space-y-3">
                    {isLoading && (
                        <p className="text-sm text-muted-foreground">{t('loading', 'Loading...')}</p>
                    )}
                    {!isLoading && filtered.length === 0 && (
                        <p className="text-sm text-muted-foreground p-4 text-center">
                            {t('no_users', '검색 결과 없음')}
                        </p>
                    )}
                    {Object.entries(grouped).map(([dept, list]) => (
                        <div key={dept}>
                            <p className="text-xs font-semibold text-muted-foreground mb-1">{dept}</p>
                            <ul className="space-y-1">
                                {list.map((u) => (
                                    <li key={u.id}>
                                        <button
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
                                                    {u.job_title ?? u.role}{' · '}
                                                    {u.email}
                                                </p>
                                            </div>
                                            {u.location && (
                                                <span className="text-xs text-muted-foreground">
                                                    {u.location}
                                                </span>
                                            )}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </div>
        </Modal>
    )
}
