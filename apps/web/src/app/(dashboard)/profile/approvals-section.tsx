'use client'

import { useRef, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useT } from '@/i18n/use-t'
import { Button, Modal } from '@solto/ui'
import { Upload, Plus, Trash2, X } from 'lucide-react'
import { formatDate } from '@solto/shared'
import { createClient as createBrowserSupabaseClient } from '@solto/supabase/client'
import {
    getMySignature,
    uploadUserSignature,
    listMyDelegations,
    setDelegation,
    cancelDelegation,
    listMyApprovalLines,
    deletePersonalApprovalLine,
    searchOrgUsers,
} from '@/actions/approval-config'

interface OrgUser {
    id: string
    email: string
    display_name: string | null
    job_title: string | null
    departments: { name: string } | null
}

export function ApprovalsSection({ userId }: { userId: string }) {
    const t = useT('profile_approvals')
    return (
        <div className="space-y-8">
            <SignatureBlock t={t} />
            <DelegationBlock t={t} userId={userId} />
            <PresetsBlock t={t} />
        </div>
    )
}

function SignatureBlock({ t }: { t: ReturnType<typeof useT> }) {
    const qc = useQueryClient()
    const fileRef = useRef<HTMLInputElement>(null)

    const { data: sig } = useQuery({
        queryKey: ['my-signature'],
        queryFn: async () => {
            const r = await getMySignature({})
            if (!r.success) throw new Error(r.error.message)
            return r.data as
                | { storage_path: string; signed_url: string | null; created_at: string | null }
                | null
        },
    })

    const upload = useMutation({
        mutationFn: async (file: File) => {
            if (!file.type.startsWith('image/')) throw new Error('이미지 파일만 가능합니다')
            if (file.size > 2 * 1024 * 1024) throw new Error('2MB 이하만 가능합니다')

            const supabase = createBrowserSupabaseClient()
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('인증 정보가 없습니다')

            const ext = file.name.split('.').pop() ?? 'png'
            const path = `${user.id}/${Date.now()}.${ext}`
            const { error: upErr } = await supabase.storage
                .from('signatures')
                .upload(path, file, { contentType: file.type, upsert: false })
            if (upErr) throw upErr

            const r = await uploadUserSignature({ storage_path: path })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('signature_saved', '서명이 저장되었습니다'))
            qc.invalidateQueries({ queryKey: ['my-signature'] })
        },
        onError: (e: Error) => toast.error(e.message),
    })

    return (
        <section className="space-y-3">
            <div>
                <h3 className="text-base font-semibold">{t('signature_title', '서명 이미지')}</h3>
                <p className="text-sm text-muted-foreground">
                    {t(
                        'signature_desc',
                        '결재 시 자동으로 첨부됩니다. PNG 권장, 배경 투명, 2MB 이하.',
                    )}
                </p>
            </div>

            <div className="rounded-md border p-4 flex items-center gap-4">
                {sig?.signed_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={sig.signed_url} alt="signature" className="h-16 w-auto" />
                ) : (
                    <div className="h-16 w-32 border-2 border-dashed rounded flex items-center justify-center text-xs text-muted-foreground">
                        {t('no_signature', '없음')}
                    </div>
                )}
                <div className="flex-1">
                    {sig?.created_at && (
                        <p className="text-xs text-muted-foreground">
                            {t('uploaded_at', '업로드일')}: {formatDate(sig.created_at)}
                        </p>
                    )}
                </div>
                <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) upload.mutate(f)
                    }}
                />
                <Button onClick={() => fileRef.current?.click()} disabled={upload.isPending}>
                    <Upload /> {sig ? t('replace', '교체') : t('upload', '업로드')}
                </Button>
            </div>
        </section>
    )
}

function DelegationBlock({ t, userId }: { t: ReturnType<typeof useT>; userId: string }) {
    const qc = useQueryClient()
    const [open, setOpen] = useState(false)

    const { data: delegations = [] } = useQuery({
        queryKey: ['my-delegations'],
        queryFn: async () => {
            const r = await listMyDelegations({})
            if (!r.success) throw new Error(r.error.message)
            return r.data as unknown as Array<{
                delegation_id: number
                start_date: string
                end_date: string
                reason: string | null
                is_active: boolean
                delegate: {
                    id: string
                    display_name: string | null
                    email: string
                    job_title: string | null
                } | null
            }>
        },
    })

    const cancel = useMutation({
        mutationFn: async (id: number) => {
            const r = await cancelDelegation({ delegation_id: id })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('delegation_cancelled', '위임이 취소되었습니다'))
            qc.invalidateQueries({ queryKey: ['my-delegations'] })
        },
        onError: (e: Error) => toast.error(e.message),
    })

    const today = new Date().toISOString().slice(0, 10)
    const active = delegations.filter(
        (d) => d.is_active && d.start_date <= today && d.end_date >= today,
    )

    return (
        <section className="space-y-3">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-base font-semibold">
                        {t('delegation_title', '결재 위임 (대결)')}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                        {t(
                            'delegation_desc',
                            '출장/휴가 기간 동안 다른 사람에게 결재를 자동으로 라우팅합니다.',
                        )}
                    </p>
                </div>
                <Button onClick={() => setOpen(true)}>
                    <Plus /> {t('new_delegation', '위임 등록')}
                </Button>
            </div>

            {active.length > 0 && (
                <div className="rounded-md border-l-4 border-l-warning bg-warning-soft/30 p-3 text-sm">
                    {t('active_delegation_msg', '현재 위임 활성: ')}
                    <span className="font-semibold">
                        {active[0]!.delegate?.display_name ?? active[0]!.delegate?.email}
                    </span>{' '}
                    ({formatDate(active[0]!.start_date)} ~ {formatDate(active[0]!.end_date)})
                </div>
            )}

            {delegations.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    {t('no_delegations', '등록된 위임이 없습니다.')}
                </p>
            ) : (
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-xs text-muted-foreground border-b">
                            <th className="py-2">{t('col_delegate', '대결자')}</th>
                            <th className="py-2">{t('col_period', '기간')}</th>
                            <th className="py-2">{t('col_reason', '사유')}</th>
                            <th className="py-2 text-right"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {delegations.map((d) => {
                            const isActive = d.is_active && d.start_date <= today && d.end_date >= today
                            return (
                                <tr key={d.delegation_id} className="border-b">
                                    <td className="py-2">
                                        {d.delegate?.display_name ?? d.delegate?.email ?? '-'}
                                        <span className="text-xs text-muted-foreground ml-1">
                                            {d.delegate?.job_title ?? ''}
                                        </span>
                                    </td>
                                    <td className="py-2 font-mono text-xs">
                                        {formatDate(d.start_date)} ~ {formatDate(d.end_date)}
                                        {isActive && (
                                            <span className="badge-status badge-yellow ml-2 text-[10px]">
                                                {t('active', '활성')}
                                            </span>
                                        )}
                                    </td>
                                    <td className="py-2 text-xs">{d.reason ?? '-'}</td>
                                    <td className="py-2 text-right">
                                        {d.is_active && (
                                            <button
                                                type="button"
                                                onClick={() => cancel.mutate(d.delegation_id)}
                                                className="text-xs text-danger hover:underline"
                                            >
                                                {t('cancel_btn', '취소')}
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            )}

            <DelegationModal
                open={open}
                onClose={() => setOpen(false)}
                userId={userId}
                onSaved={() => {
                    setOpen(false)
                    qc.invalidateQueries({ queryKey: ['my-delegations'] })
                }}
            />
        </section>
    )
}

function DelegationModal({
    open,
    onClose,
    userId,
    onSaved,
}: {
    open: boolean
    onClose: () => void
    userId: string
    onSaved: () => void
}) {
    const t = useT('profile_approvals')
    const [search, setSearch] = useState('')
    const [delegateId, setDelegateId] = useState('')
    const [start, setStart] = useState(new Date().toISOString().slice(0, 10))
    const [end, setEnd] = useState('')
    const [reason, setReason] = useState('')

    const { data: users = [] } = useQuery({
        queryKey: ['org-search', search],
        enabled: open,
        queryFn: async () => {
            const r = await searchOrgUsers({ q: search || undefined })
            if (!r.success) throw new Error(r.error.message)
            return (r.data as OrgUser[]).filter((u) => u.id !== userId)
        },
    })

    const save = useMutation({
        mutationFn: async () => {
            if (!delegateId) throw new Error('대결자를 선택하세요')
            if (!end) throw new Error('종료일을 입력하세요')
            const r = await setDelegation({
                delegate_id: delegateId,
                start_date: start,
                end_date: end,
                reason: reason || null,
            })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('delegation_saved', '위임이 등록되었습니다'))
            onSaved()
        },
        onError: (e: Error) => toast.error(e.message),
    })

    const selected = users.find((u) => u.id === delegateId)

    return (
        <Modal open={open} onClose={onClose} title={t('new_delegation', '위임 등록')} size="md">
            <div className="p-6 space-y-4">
                <div>
                    <label className="text-sm">{t('field_delegate', '대결자')}</label>
                    <input
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value)
                            setDelegateId('')
                        }}
                        placeholder={t('search_user', '이름/이메일 검색')}
                        className="erp-select w-full"
                    />
                    {search && !delegateId && (
                        <ul className="border rounded mt-1 max-h-40 overflow-y-auto">
                            {users.map((u) => (
                                <li key={u.id}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setDelegateId(u.id)
                                            setSearch(u.display_name ?? u.email)
                                        }}
                                        className="w-full text-left p-2 text-sm hover:bg-muted"
                                    >
                                        {u.display_name ?? u.email}{' '}
                                        <span className="text-xs text-muted-foreground">
                                            {u.job_title ?? ''}
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                    {selected && (
                        <p className="text-xs text-success mt-1">
                            ✓ {selected.display_name ?? selected.email}
                        </p>
                    )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="text-sm">{t('field_start', '시작일')}</label>
                        <input
                            type="date"
                            value={start}
                            onChange={(e) => setStart(e.target.value)}
                            className="erp-select w-full"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_end', '종료일')}</label>
                        <input
                            type="date"
                            value={end}
                            onChange={(e) => setEnd(e.target.value)}
                            className="erp-select w-full"
                        />
                    </div>
                </div>
                <div>
                    <label className="text-sm">{t('field_reason', '사유 (선택)')}</label>
                    <input
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="출장 / 휴가"
                        className="erp-select w-full"
                    />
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
        </Modal>
    )
}

function PresetsBlock({ t }: { t: ReturnType<typeof useT> }) {
    const qc = useQueryClient()

    const { data: lines = [] } = useQuery({
        queryKey: ['my-approval-lines-personal'],
        queryFn: async () => {
            const r = await listMyApprovalLines({})
            if (!r.success) throw new Error(r.error.message)
            return (
                r.data as Array<{
                    line_id: number
                    name: string
                    target_type: string | null
                    scope: 'PERSONAL' | 'GLOBAL'
                    steps: Array<{ step_no: number; step_type: string; approver_user_id: string }>
                }>
            ).filter((l) => l.scope === 'PERSONAL')
        },
    })

    const remove = useMutation({
        mutationFn: async (id: number) => {
            const r = await deletePersonalApprovalLine({ line_id: id })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('preset_deleted', '프리셋이 삭제되었습니다'))
            qc.invalidateQueries({ queryKey: ['my-approval-lines-personal'] })
        },
        onError: (e: Error) => toast.error(e.message),
    })

    return (
        <section className="space-y-3">
            <div>
                <h3 className="text-base font-semibold">
                    {t('presets_title', '내 결재선 프리셋')}
                </h3>
                <p className="text-sm text-muted-foreground">
                    {t(
                        'presets_desc',
                        '결재 요청 모달에서 "내 프리셋으로 저장"으로 추가합니다. 자주 쓰는 결재선을 1클릭으로 적용.',
                    )}
                </p>
            </div>

            {lines.length === 0 ? (
                <p className="text-sm text-muted-foreground p-4 border border-dashed rounded text-center">
                    {t('no_presets', '저장된 프리셋이 없습니다.')}
                </p>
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
                        {lines.map((l) => (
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
                                        onClick={() => remove.mutate(l.line_id)}
                                        className="text-xs text-danger hover:underline inline-flex items-center gap-1"
                                    >
                                        <Trash2 className="h-3 w-3" />
                                        {t('delete', '삭제')}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </section>
    )
}
