'use client'

/**
 * Sub-line 분할 모달 — INT-010 §1.3, §4.4, §7.2-7.3
 *
 * 부모/형제 어느 행이든 source 로 카피 → 신규 자식 생성.
 * 단가는 master 등록분만 선택 (INT-010 §4.2).
 */

import * as React from 'react'
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useT } from '@/i18n/use-t'
import { splitOrder, type SplitReason } from '@/actions/orders'
import { PriceMasterSelect } from '@/components/master/price-master-select'

const REASONS: { value: SplitReason; key: string; en: string }[] = [
  { value: 'PRICE', key: 'reason_price', en: 'Price split (ML/NEW/SURCHARGE)' },
  { value: 'SHIPMENT', key: 'reason_shipment', en: 'Shipment batch' },
  { value: 'FACTORY', key: 'reason_factory', en: 'Factory split' },
  { value: 'DELIVERY', key: 'reason_delivery', en: 'Delivery date split' },
  { value: 'DESTINATION', key: 'reason_destination', en: 'Destination split' },
  { value: 'STOCK', key: 'reason_stock', en: 'Stock allocation' },
  { value: 'COLOR', key: 'reason_color', en: 'Color split' },
  { value: 'MANUAL', key: 'reason_manual', en: 'Manual / other' },
]

export interface SourceRow {
  order_id: string
  item_id: string
  sp_id: string | null
  color_id: string | null
  order_qty_m: number | null
  selling_price: number | null
  selling_currency: string | null
  price_list_item_id: number | null
  division: string | null
  sp_request_date: string | null
  ship_to_destination: string | null
  factory_id: string | null
  thickness: string | null
  po_raw_unit_price: number | null
  po_raw_currency: string | null
  parent_order_id: string | null
  // 부모 행에서 호출 시 부모의 자식 합계 (잔여 표시용)
  parent_qty?: number | null
  allocated_qty?: number | null
}

export function SplitOrderModal({
  source,
  open,
  onClose,
  onSplit,
}: {
  source: SourceRow | null
  open: boolean
  onClose: () => void
  onSplit?: () => void
}) {
  const t = useT('weekly_split')
  const qc = useQueryClient()
  const [reason, setReason] = useState<SplitReason>('PRICE')
  const [note, setNote] = useState('')
  const [qty, setQty] = useState<number>(0)
  const [pliId, setPliId] = useState<number | null>(null)
  const [pliPrice, setPliPrice] = useState<number | null>(null)
  const [pliCurrency, setPliCurrency] = useState<string | null>(null)
  const [colorId, setColorId] = useState<string | null>(null)
  const [delivery, setDelivery] = useState<string | null>(null)
  const [destination, setDestination] = useState<string | null>(null)

  // source 변경 시 폼 프리필
  const sourceKey = source?.order_id
  React.useEffect(() => {
    if (!source) return
    setReason('PRICE')
    setNote('')
    setQty(0)
    setPliId(source.price_list_item_id ?? null)
    setPliPrice(source.selling_price ?? null)
    setPliCurrency(source.selling_currency ?? null)
    setColorId(source.color_id)
    setDelivery(source.sp_request_date)
    setDestination(source.ship_to_destination)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceKey])

  const splitMut = useMutation({
    mutationFn: async () => {
      if (!source) throw new Error('NO_SOURCE')
      if (!(qty > 0)) throw new Error(t('err_qty', 'Enter quantity'))
      if (!pliId) throw new Error(t('err_price', 'Select master price'))
      const r = await splitOrder({
        source_order_id: source.order_id,
        split_reason: reason,
        split_note: note || null,
        order_qty_m: qty,
        price_list_item_id: pliId,
        color_id: colorId,
        sp_request_date: delivery,
        ship_to_destination: destination,
      })
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
    onSuccess: () => {
      toast.success(t('split_done', '분할 완료'))
      qc.invalidateQueries({ queryKey: ['weekly'] })
      onSplit?.()
      onClose()
    },
    onError: (e: Error) => toast.error(e.message),
  })

  if (!open || !source) return null

  const remaining =
    source.parent_qty != null && source.allocated_qty != null
      ? source.parent_qty - source.allocated_qty
      : null

  return (
    <div
      className="fixed inset-0 bg-black/30 flex items-center justify-center z-[200]"
      onClick={onClose}
    >
      <div
        className="bg-background rounded-lg border shadow-lg p-6 w-[640px] max-h-[90vh] overflow-y-auto space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-semibold">{t('title', 'Sub-line 분할')}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t('subtitle_from', 'Source')}:{' '}
              <span className="font-mono">{source.order_id}</span>
              {' '}· {source.parent_order_id ? t('source_sibling', '형제 행 기반') : t('source_parent', '부모(원본 PO) 행 기반')}
            </p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-2xl leading-none">
            ×
          </button>
        </header>

        {remaining != null && (
          <div
            className={`text-xs rounded p-2 ${remaining > 0 ? 'bg-yellow-50 text-warning' : remaining === 0 ? 'bg-green-50 text-success' : 'bg-red-50 text-danger'}`}
          >
            {t('allocation_info', '할당 잔여')}: {remaining}m / {source.parent_qty}m
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="col-span-2">
            <label className="text-xs text-muted-foreground">{t('reason', '분할 사유')}</label>
            <select
              className="h-8 w-full rounded border px-2 text-sm"
              value={reason}
              onChange={(e) => setReason(e.target.value as SplitReason)}
            >
              {REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {t(r.key, r.en)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-muted-foreground">{t('qty', '수량 (m)')}</label>
            <input
              type="number"
              className="h-8 w-full rounded border px-2 text-sm font-mono"
              value={qty || ''}
              onChange={(e) => setQty(Number(e.target.value) || 0)}
            />
          </div>

          <div>
            <label className="text-xs text-muted-foreground">{t('price', '단가 (master)')}</label>
            <PriceMasterSelect
              itemId={source.item_id}
              bpId={source.sp_id}
              qtyM={qty}
              value={pliId}
              onChange={(v) => {
                setPliId(v?.pli_id ?? null)
                setPliPrice(v?.price ?? null)
                setPliCurrency(v?.currency ?? null)
              }}
              poRawPrice={source.po_raw_unit_price}
              poRawCurrency={source.po_raw_currency}
            />
          </div>

          <div>
            <label className="text-xs text-muted-foreground">{t('delivery', '납기')}</label>
            <input
              type="date"
              className="h-8 w-full rounded border px-2 text-sm"
              value={delivery ?? ''}
              onChange={(e) => setDelivery(e.target.value || null)}
            />
          </div>

          <div>
            <label className="text-xs text-muted-foreground">{t('destination', '목적지')}</label>
            <input
              className="h-8 w-full rounded border px-2 text-sm"
              value={destination ?? ''}
              onChange={(e) => setDestination(e.target.value || null)}
            />
          </div>

          <div className="col-span-2">
            <label className="text-xs text-muted-foreground">{t('note', '분할 메모')}</label>
            <textarea
              className="w-full rounded border px-2 py-1 text-sm min-h-[60px]"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('note_placeholder', '왜 분할하는지 (선택)')}
            />
          </div>
        </div>

        <div className="text-xs text-muted-foreground border-t pt-2">
          {t(
            'summary',
            `자식 라인 생성: ${qty}m · ${pliCurrency ?? ''} ${pliPrice?.toFixed(4) ?? '?'} · 사유 ${reason}`,
          )}
        </div>

        <footer className="flex justify-end gap-2">
          <button onClick={onClose} className="h-8 px-4 rounded border text-sm hover:bg-muted">
            {t('cancel', '취소')}
          </button>
          <button
            onClick={() => splitMut.mutate()}
            disabled={splitMut.isPending || !(qty > 0) || !pliId}
            className="h-8 px-4 rounded bg-primary text-primary-foreground text-sm disabled:opacity-50"
          >
            {splitMut.isPending ? t('splitting', '분할 중…') : t('confirm', '분할 실행')}
          </button>
        </footer>
      </div>
    </div>
  )
}
