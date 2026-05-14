'use client'

import { useEffect, useMemo, useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useT } from '@/i18n/use-t'
import { Modal, Button } from '@solto/ui'
import { Plus, Trash2, AlertTriangle, CheckCircle2, Search } from 'lucide-react'
import {
    createProductionOrder,
    getMlForItemColor,
    getFactoriesForSelect,
    getItemRemarksDefaults,
} from '@/actions/production'
import { getColorVariants } from '@/actions/master-data'
import { ML_NEGOTIABLE_THRESHOLD_M } from '@/lib/production-constants'
import { ItemSearchModal, type ItemHit } from '@/components/master/item-search-modal'

type Factory = {
    bp_id: string
    legal_name: string
    kr_display_name: string | null
    country: string | null
}

interface LineRow {
    color_id: string
    color_name?: string
    qty_m: string
    stock_qty_m: string
}

interface GroupRow {
    description_category: string
    item_id: string
    item_name?: string
    item_meta?: { thickness_mm?: number | null }
    unit_price: string
    unit_price_term_code: string
    currency: string
    lines: LineRow[]
}

interface RemarkRow {
    seq: number
    text: string
    is_warning: boolean
}

const PAYMENT_TERMS_CODES = [
    { code: 'TT_60', label: 'T/T 60일 (TT_60)', en: 'T/T 60d (TT_60)' },
    { code: 'TT_90', label: 'T/T 90일 (TT_90)', en: 'T/T 90d (TT_90)' },
    { code: 'TT_30', label: 'T/T 30일 (TT_30)', en: 'T/T 30d (TT_30)' },
    { code: 'TT_BEFORE', label: '선불 (TT_BEFORE)', en: 'Prepaid (TT_BEFORE)' },
    { code: 'CUSTOM', label: '기타 (CUSTOM)', en: 'Other (CUSTOM)' },
]

const INCOTERMS = [
    { code: 'FOB', label: 'FOB' },
    { code: 'CNF_SEA', label: 'CNF 해상 (CNF_SEA)' },
    { code: 'CNF_AIR', label: 'CNF 항공 (CNF_AIR)' },
    { code: 'EXW', label: 'EXW' },
    { code: 'DDP', label: 'DDP' },
    { code: 'CIF', label: 'CIF' },
    { code: 'DAP', label: 'DAP' },
]

const DEFAULT_LEGAL_REMARK_6 =
    'NON PHTHALATE 작업 요망' // 6번 디폴트

interface Props {
    open: boolean
    onClose: () => void
    onCreated: () => void
}

export function CreateStpoModal({ open, onClose, onCreated }: Props) {
    const t = useT('stpo')

    // 헤더
    const [factoryId, setFactoryId] = useState('')
    const [season, setSeason] = useState('')
    const [deliveryTo, setDeliveryTo] = useState('TO BUSAN')
    const [paymentTermsCode, setPaymentTermsCode] = useState('TT_60')
    const [packingNote, setPackingNote] = useState('')
    const [colorStdNote, setColorStdNote] = useState('STD와 동일하게 작업해주세요.')
    const [nonPhthalate, setNonPhthalate] = useState(true)
    const [attnOverride, setAttnOverride] = useState('')

    const [groups, setGroups] = useState<GroupRow[]>([])
    const [remarks, setRemarks] = useState<RemarkRow[]>([])
    const [itemSearchTarget, setItemSearchTarget] = useState<number | null>(null)

    const { data: factories = [] } = useQuery({
        queryKey: ['stpo-factories'],
        enabled: open,
        queryFn: async () => {
            const r = await getFactoriesForSelect({})
            if (!r.success) throw new Error(r.error.message)
            return r.data as unknown as Factory[]
        },
    })

    const factoryDetail = factories.find((f) => f.bp_id === factoryId)

    // reset on open
    useEffect(() => {
        if (!open) return
        setFactoryId('')
        setSeason('')
        setDeliveryTo('TO BUSAN')
        setPaymentTermsCode('TT_60')
        setPackingNote('')
        setColorStdNote('STD와 동일하게 작업해주세요.')
        setNonPhthalate(true)
        setAttnOverride('')
        setGroups([newGroup()])
        setRemarks([])
    }, [open])

    function newGroup(): GroupRow {
        return {
            description_category: 'PVC LEATHER',
            item_id: '',
            unit_price: '',
            unit_price_term_code: 'FOB',
            currency: 'USD',
            lines: [{ color_id: '', qty_m: '', stock_qty_m: '0' }],
        }
    }

    function addGroup() {
        setGroups([...groups, newGroup()])
    }
    function removeGroup(idx: number) {
        if (groups.length === 1) return
        setGroups(groups.filter((_, i) => i !== idx))
    }
    function updateGroup(idx: number, patch: Partial<GroupRow>) {
        const next = [...groups]
        next[idx] = { ...next[idx]!, ...patch }
        setGroups(next)
    }
    function addLine(gIdx: number) {
        const next = [...groups]
        next[gIdx]!.lines = [
            ...next[gIdx]!.lines,
            { color_id: '', qty_m: '', stock_qty_m: '0' },
        ]
        setGroups(next)
    }
    function updateLine(gIdx: number, lIdx: number, patch: Partial<LineRow>) {
        const next = [...groups]
        next[gIdx]!.lines[lIdx] = { ...next[gIdx]!.lines[lIdx]!, ...patch }
        setGroups(next)
    }
    function removeLine(gIdx: number, lIdx: number) {
        const next = [...groups]
        if (next[gIdx]!.lines.length === 1) return
        next[gIdx]!.lines = next[gIdx]!.lines.filter((_, i) => i !== lIdx)
        setGroups(next)
    }

    async function pickItem(item: ItemHit) {
        if (itemSearchTarget === null) return
        updateGroup(itemSearchTarget, {
            item_id: item.item_id,
            item_name: item.common_name ?? item.item_id,
            item_meta: { thickness_mm: item.thickness_mm },
        })
        // REMARKS 자동 채움 (1~4번)
        const r = await getItemRemarksDefaults({ item_id: item.item_id })
        if (r.success && r.data.length > 0) {
            // 기존 remarks 중 중복 seq 제거 후 새로 채움
            const existing = remarks.filter(
                (rm) => !r.data.some((auto) => auto.seq === rm.seq),
            )
            setRemarks(
                [...existing, ...r.data.map((x) => ({ ...x, is_warning: false }))].sort(
                    (a, b) => a.seq - b.seq,
                ),
            )
        }
        setItemSearchTarget(null)
    }

    const totals = useMemo(() => {
        let qty = 0
        let amount = 0
        let lineCount = 0
        for (const g of groups) {
            const price = Number(g.unit_price) || 0
            for (const l of g.lines) {
                const q = Number(l.qty_m) || 0
                qty += q
                amount += q * price
                lineCount++
            }
        }
        return { qty, amount, lineCount }
    }, [groups])

    const submit = useMutation({
        mutationFn: async () => {
            if (!factoryId) throw new Error('Select factory')
            if (groups.length === 0) throw new Error('No groups')
            for (const g of groups) {
                if (!g.item_id) throw new Error('Select item for each group')
                for (const l of g.lines) {
                    if (!l.color_id) throw new Error('Select color for each line')
                    if (!Number(l.qty_m)) throw new Error('Enter qty for each line')
                }
            }
            const r = await createProductionOrder({
                factory_id: factoryId,
                attn_override: attnOverride || null,
                season: season || null,
                delivery_to: deliveryTo || null,
                payment_terms_code: paymentTermsCode,
                packing_note: packingNote || null,
                color_std_note: colorStdNote || null,
                non_phthalate: nonPhthalate,
                groups: groups.map((g) => ({
                    description_category: g.description_category || null,
                    item_id: g.item_id,
                    unit_price: g.unit_price ? Number(g.unit_price) : null,
                    unit_price_term_code: g.unit_price_term_code,
                    currency: g.currency,
                    lines: g.lines.map((l) => ({
                        color_id: l.color_id,
                        qty_m: Number(l.qty_m),
                        stock_qty_m: Number(l.stock_qty_m) || 0,
                    })),
                })),
                remarks: remarks.length > 0 ? remarks : undefined,
            })
            if (!r.success) throw new Error(r.error.message)
            return r.data as { po_id: string }
        },
        onSuccess: (data) => {
            toast.success(t('created', '발주서 {id} 생성됨', { id: data.po_id }))
            onCreated()
        },
        onError: (e: Error) => toast.error(e.message),
    })

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={t('create_title', '신규 공장 발주서')}
            size="xl"
        >
            <div className="p-6 space-y-5">
                {/* 헤더 */}
                <div className="grid grid-cols-4 gap-3">
                    <div>
                        <label className="text-sm">{t('lbl_factory', '공장 *')}</label>
                        <select
                            value={factoryId}
                            onChange={(e) => setFactoryId(e.target.value)}
                            className="erp-select w-full"
                        >
                            <option value="">{t('opt_select', '— 선택 —')}</option>
                            {factories.map((f) => (
                                <option key={f.bp_id} value={f.bp_id}>
                                    [{f.country ?? '-'}] {f.kr_display_name ?? f.legal_name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="text-sm">{t('lbl_season', '시즌 (EMBOSS)')}</label>
                        <input
                            value={season}
                            onChange={(e) => setSeason(e.target.value.toUpperCase())}
                            placeholder="TRANS'26"
                            className="erp-select w-full font-mono"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('lbl_delivery', 'DELIVERY')}</label>
                        <input
                            value={deliveryTo}
                            onChange={(e) => setDeliveryTo(e.target.value)}
                            className="erp-select w-full"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('lbl_payment_terms', '결제 조건 (PAYMENT_TERMS)')}</label>
                        <select
                            value={paymentTermsCode}
                            onChange={(e) => setPaymentTermsCode(e.target.value)}
                            className="erp-select w-full"
                        >
                            {PAYMENT_TERMS_CODES.map((p) => (
                                <option key={p.code} value={p.code}>
                                    {t(`pt_${p.code.toLowerCase()}`, p.label)}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="text-sm">{t('lbl_attn_override', 'ATTN 덮어쓰기 (옵션)')}</label>
                        <input
                            value={attnOverride}
                            onChange={(e) => setAttnOverride(e.target.value)}
                            placeholder={
                                factoryDetail
                                    ? t('ph_attn_auto', '자동: factory.contact_name 사용')
                                    : t('ph_attn_pick_factory', '먼저 공장 선택')
                            }
                            className="erp-select w-full"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('lbl_packing', '패킹 (예외만 입력)')}</label>
                        <input
                            value={packingNote}
                            onChange={(e) => setPackingNote(e.target.value)}
                            placeholder={t('ph_packing_std', '표준 STANDARD EXPORT PACKING')}
                            className="erp-select w-full"
                        />
                    </div>
                </div>

                {/* 그룹 */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold">{t('h_lines', '라인 (다중 그룹/컬러)')}</h3>
                        <Button size="sm" variant="secondary" onClick={addGroup}>
                            <Plus /> {t('btn_add_group', '그룹 추가')}
                        </Button>
                    </div>

                    {groups.map((g, gIdx) => (
                        <GroupCard
                            key={gIdx}
                            group={g}
                            groupIndex={gIdx}
                            factoryId={factoryId}
                            onUpdateGroup={(patch) => updateGroup(gIdx, patch)}
                            onRemoveGroup={() => removeGroup(gIdx)}
                            onSearchItem={() => setItemSearchTarget(gIdx)}
                            onAddLine={() => addLine(gIdx)}
                            onUpdateLine={(lIdx, patch) => updateLine(gIdx, lIdx, patch)}
                            onRemoveLine={(lIdx) => removeLine(gIdx, lIdx)}
                            canRemove={groups.length > 1}
                        />
                    ))}
                </div>

                {/* REMARKS */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold">
                            REMARKS{' '}
                            <span className="text-xs text-muted-foreground font-normal">
                                {t('remarks_hint', '(아이템 선택 시 1·2·4번 자동, 6번은 빨간 강조)')}
                            </span>
                        </h3>
                        <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                                setRemarks([
                                    ...remarks,
                                    {
                                        seq: (remarks.at(-1)?.seq ?? 0) + 1,
                                        text: '',
                                        is_warning: false,
                                    },
                                ])
                            }
                        >
                            <Plus /> {t('btn_add_remark', '항목 추가')}
                        </Button>
                    </div>
                    {remarks.length === 0 ? (
                        <p className="text-xs text-muted-foreground p-3 border border-dashed rounded">
                            {t('remarks_empty', '아이템을 선택하면 자동으로 채워집니다.')}
                        </p>
                    ) : (
                        <ol className="space-y-1.5">
                            {remarks.map((r, idx) => (
                                <li key={idx} className="flex items-center gap-2">
                                    <span className="font-mono text-xs w-6">{r.seq})</span>
                                    <input
                                        value={r.text}
                                        onChange={(e) => {
                                            const next = [...remarks]
                                            next[idx] = { ...r, text: e.target.value }
                                            setRemarks(next)
                                        }}
                                        className={`erp-select flex-1 text-sm ${r.is_warning ? 'text-danger' : ''}`}
                                    />
                                    <label className="text-xs inline-flex items-center gap-1">
                                        <input
                                            type="checkbox"
                                            checked={r.is_warning}
                                            onChange={(e) => {
                                                const next = [...remarks]
                                                next[idx] = { ...r, is_warning: e.target.checked }
                                                setRemarks(next)
                                            }}
                                        />
                                        {t('lbl_warning', '강조')}
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setRemarks(remarks.filter((_, i) => i !== idx))
                                        }
                                        className="text-muted-foreground hover:text-danger"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                </li>
                            ))}
                        </ol>
                    )}
                </div>

                {/* COLOR STD */}
                <div className="rounded-md border bg-muted/20 p-3 space-y-2">
                    <p className="text-sm font-semibold">COLOR STD</p>
                    <input
                        value={colorStdNote}
                        onChange={(e) => setColorStdNote(e.target.value)}
                        className="erp-select w-full text-sm"
                        placeholder={t('ph_color_std', 'STD와 동일하게 작업해주세요.')}
                    />
                    <label className="text-sm inline-flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={nonPhthalate}
                            onChange={(e) => setNonPhthalate(e.target.checked)}
                        />
                        {t('lbl_non_phthalate', 'NON PHTHALATE 작업 요망')}
                    </label>
                </div>

                {/* 합계 */}
                <div className="rounded-md border-l-4 border-l-info bg-info-soft/30 p-3 flex items-center justify-between">
                    <span className="text-sm">
                        {t('lbl_total_qty', 'TOTAL QTY')}: <strong className="font-mono">{totals.qty.toFixed(1)}m</strong>
                        {' · '}
                        {t('lbl_lines', '라인')} <strong>{totals.lineCount}</strong>{t('unit_count', '개')}
                    </span>
                    <span className="text-sm font-mono font-bold">
                        ${totals.amount.toFixed(2)}
                    </span>
                </div>

                <p className="text-xs text-muted-foreground">
                    {t('approval_hint', 'ⓘ 결재선은 저장 후 상세 페이지의 결재 카드에서 지정합니다.')}
                </p>

                <div className="flex justify-end gap-2 pt-2">
                    <Button variant="secondary" type="button" onClick={onClose}>
                        {t('btn_cancel', '취소')}
                    </Button>
                    <Button onClick={() => submit.mutate()} disabled={submit.isPending}>
                        {submit.isPending ? t('state_creating', '생성 중...') : t('btn_create_po', '발주서 생성')}
                    </Button>
                </div>
            </div>

            <ItemSearchModal
                open={itemSearchTarget !== null}
                onClose={() => setItemSearchTarget(null)}
                onPick={pickItem}
            />
        </Modal>
    )
}

function GroupCard({
    group,
    groupIndex,
    factoryId,
    onUpdateGroup,
    onRemoveGroup,
    onSearchItem,
    onAddLine,
    onUpdateLine,
    onRemoveLine,
    canRemove,
}: {
    group: GroupRow
    groupIndex: number
    factoryId: string
    onUpdateGroup: (patch: Partial<GroupRow>) => void
    onRemoveGroup: () => void
    onSearchItem: () => void
    onAddLine: () => void
    onUpdateLine: (lIdx: number, patch: Partial<LineRow>) => void
    onRemoveLine: (lIdx: number) => void
    canRemove: boolean
}) {
    const t = useT('stpo')
    const { data: colors = [] } = useQuery({
        queryKey: ['stpo-colors', group.item_id],
        enabled: !!group.item_id,
        queryFn: async () => {
            const r = await getColorVariants({ item_id: group.item_id })
            if (!r.success) throw new Error(r.error.message)
            return r.data as unknown as Array<{ color_id: string; color_name_en: string }>
        },
    })

    return (
        <div className="rounded-md border p-3 bg-card space-y-3">
            <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold">{t('lbl_group', '그룹')} {groupIndex + 1}</h4>
                {canRemove && (
                    <button
                        type="button"
                        onClick={onRemoveGroup}
                        className="text-xs text-muted-foreground hover:text-danger inline-flex items-center gap-1"
                    >
                        <Trash2 className="h-3 w-3" /> {t('btn_remove_group', '그룹 삭제')}
                    </button>
                )}
            </div>

            <div className="grid grid-cols-4 gap-2">
                <div>
                    <label className="text-xs">{t('lbl_desc_category', 'DESCRIPTION 카테고리')}</label>
                    <select
                        value={group.description_category}
                        onChange={(e) => onUpdateGroup({ description_category: e.target.value })}
                        className="erp-select w-full text-sm"
                    >
                        <option value="PVC LEATHER">PVC LEATHER</option>
                        <option value="PU LEATHER">PU LEATHER</option>
                        <option value="GP4 FILM">GP4 FILM</option>
                        <option value="POLYPROPYLENE FILM">POLYPROPYLENE FILM</option>
                    </select>
                </div>
                <div className="col-span-2">
                    <label className="text-xs">{t('lbl_item', '아이템 *')}</label>
                    <button
                        type="button"
                        onClick={onSearchItem}
                        className="erp-select w-full text-left text-sm inline-flex items-center justify-between"
                    >
                        <span className={group.item_name ? 'font-medium' : 'text-muted-foreground'}>
                            {group.item_name ?? t('ph_item_search', '아이템 검색...')}
                        </span>
                        <Search className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                </div>
                <div>
                    <label className="text-xs">{t('lbl_unit_price', '단가 *')}</label>
                    <input
                        type="number"
                        step="0.0001"
                        value={group.unit_price}
                        onChange={(e) => onUpdateGroup({ unit_price: e.target.value })}
                        className="erp-select w-full text-sm font-mono text-right"
                    />
                </div>
                <div>
                    <label className="text-xs">{t('lbl_incoterm', 'INCOTERM')}</label>
                    <select
                        value={group.unit_price_term_code}
                        onChange={(e) => onUpdateGroup({ unit_price_term_code: e.target.value })}
                        className="erp-select w-full text-sm"
                    >
                        {INCOTERMS.map((i) => (
                            <option key={i.code} value={i.code}>
                                {i.label}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="text-xs">{t('lbl_currency', '통화')}</label>
                    <select
                        value={group.currency}
                        onChange={(e) => onUpdateGroup({ currency: e.target.value })}
                        className="erp-select w-full text-sm"
                    >
                        <option value="USD">USD</option>
                        <option value="KRW">KRW</option>
                        <option value="VND">VND</option>
                    </select>
                </div>
            </div>

            <table className="w-full text-sm">
                <thead>
                    <tr className="text-left text-xs text-muted-foreground border-b">
                        <th className="py-1">{t('th_color', '컬러')}</th>
                        <th className="py-1 text-right">{t('th_qty_m', '수량 (m)')}</th>
                        <th className="py-1 text-right">{t('th_stock_ml', 'Stock (ML)')}</th>
                        <th className="py-1 text-right">{t('th_new_m', '신규 (m)')}</th>
                        <th className="py-1 text-right">{t('th_amount', '금액')}</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    {group.lines.map((l, lIdx) => (
                        <LineRow
                            key={lIdx}
                            line={l}
                            colors={colors}
                            unitPrice={Number(group.unit_price) || 0}
                            currency={group.currency}
                            itemId={group.item_id}
                            factoryId={factoryId}
                            onUpdate={(patch) => onUpdateLine(lIdx, patch)}
                            onRemove={() => onRemoveLine(lIdx)}
                            canRemove={group.lines.length > 1}
                        />
                    ))}
                </tbody>
            </table>

            <Button size="sm" variant="secondary" onClick={onAddLine}>
                <Plus /> {t('btn_add_color', '컬러 추가')}
            </Button>
        </div>
    )
}

function LineRow({
    line,
    colors,
    unitPrice,
    currency,
    itemId,
    factoryId,
    onUpdate,
    onRemove,
    canRemove,
}: {
    line: LineRow
    colors: Array<{ color_id: string; color_name_en: string }>
    unitPrice: number
    currency: string
    itemId: string
    factoryId: string
    onUpdate: (patch: Partial<LineRow>) => void
    onRemove: () => void
    canRemove: boolean
}) {
    const t = useT('stpo')
    const { data: ml } = useQuery({
        queryKey: ['stpo-ml', itemId, line.color_id, factoryId],
        enabled: !!itemId && !!line.color_id,
        queryFn: async () => {
            const r = await getMlForItemColor({
                item_id: itemId,
                color_id: line.color_id,
                factory_id: factoryId || undefined,
            })
            if (!r.success) throw new Error(r.error.message)
            return r.data as { totalAvailable: number }
        },
    })

    const qty = Number(line.qty_m) || 0
    const stock = Number(line.stock_qty_m) || 0
    const newProd = Math.max(0, qty - stock)
    const amount = qty * unitPrice
    const shortageWarn = newProd > 0 && newProd <= ML_NEGOTIABLE_THRESHOLD_M

    return (
        <tr className="border-b">
            <td className="py-1.5">
                <select
                    value={line.color_id}
                    onChange={(e) => onUpdate({ color_id: e.target.value })}
                    className="erp-select w-full text-sm"
                    disabled={!itemId}
                >
                    <option value="">{itemId ? t('opt_select', '— 선택 —') : t('opt_pick_item_first', '아이템 먼저 선택')}</option>
                    {colors.map((c) => (
                        <option key={c.color_id} value={c.color_id}>
                            {c.color_name_en}
                        </option>
                    ))}
                </select>
            </td>
            <td className="py-1.5">
                <input
                    type="number"
                    step="0.1"
                    value={line.qty_m}
                    onChange={(e) => onUpdate({ qty_m: e.target.value })}
                    className="erp-select w-24 text-sm font-mono text-right"
                />
            </td>
            <td className="py-1.5">
                <input
                    type="number"
                    step="0.1"
                    value={line.stock_qty_m}
                    onChange={(e) => onUpdate({ stock_qty_m: e.target.value })}
                    className="erp-select w-24 text-sm font-mono text-right"
                    title={ml ? t('title_ml_avail', 'ML 가용: {n}m', { n: ml.totalAvailable.toFixed(1) }) : ''}
                />
            </td>
            <td className="py-1.5 text-right">
                <span className="font-mono text-sm">{newProd.toFixed(1)}</span>
                {shortageWarn ? (
                    <AlertTriangle className="inline h-3 w-3 text-warning ml-1" />
                ) : newProd === 0 && qty > 0 ? (
                    <CheckCircle2 className="inline h-3 w-3 text-success ml-1" />
                ) : null}
            </td>
            <td className="py-1.5 text-right font-mono text-sm">
                {currency} {amount.toFixed(2)}
            </td>
            <td className="py-1.5">
                {canRemove && (
                    <button
                        type="button"
                        onClick={onRemove}
                        className="text-muted-foreground hover:text-danger"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                )}
            </td>
        </tr>
    )
}
