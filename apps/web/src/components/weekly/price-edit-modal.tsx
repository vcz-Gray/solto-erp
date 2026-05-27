'use client'

/**
 * 위클리 단가 편집 모달 — INT-011 §4
 *
 * base + surcharge 둘 다 편집. final = base + surcharge.
 * 저장 시 updateOrderPrice 호출, audit_log 자동.
 */
import { useState, useEffect } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@solto/ui'
import { Loader2 } from 'lucide-react'
import { useT } from '@/i18n/use-t'
import { updateOrderPrice } from '@/actions/orders'

export interface PriceEditTarget {
  order_id: string
  po_number?: string | null
  base_price?: number | null
  surcharge?: number | null
  selling_price?: number | null
  selling_currency?: string | null
  price_note?: string | null
}

export function PriceEditModal({
  target,
  onClose,
}: {
  target: PriceEditTarget | null
  onClose: () => void
}) {
  const t = useT('weekly')
  const qc = useQueryClient()
  const open = !!target

  const [base, setBase] = useState<number>(0)
  const [surcharge, setSurcharge] = useState<number>(0)
  const [note, setNote] = useState<string>('')

  useEffect(() => {
    if (target) {
      setBase(Number(target.base_price ?? target.selling_price ?? 0))
      setSurcharge(Number(target.surcharge ?? 0))
      setNote(target.price_note ?? '')
    }
  }, [target])

  const final = base + surcharge
  const currency = target?.selling_currency ?? 'USD'

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!target) return
      const r = await updateOrderPrice({
        order_id: target.order_id,
        base_price: base,
        surcharge,
        price_note: note.trim() || null,
        reason: 'weekly price edit',
      })
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
    onSuccess: () => {
      toast.success(t('price_saved', '단가 저장 완료'))
      qc.invalidateQueries({ queryKey: ['weekly'] })
      onClose()
    },
    onError: (e: Error) => toast.error(e.message),
  })

  if (!open || !target) return null

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="bg-background rounded-lg shadow-xl w-full max-w-md p-5 space-y-4">
        <div>
          <h2 className="text-lg font-semibold">{t('price_edit_title', '단가 편집')}</h2>
          <p className="text-xs text-muted-foreground font-mono mt-1">
            {target.order_id} · PO {target.po_number ?? '—'}
          </p>
        </div>

        <div className="space-y-2">
          <div>
            <label className="text-xs text-muted-foreground">{t('base_price', '기준 단가 (Base)')}</label>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="number"
                step="0.01"
                value={base}
                onChange={(e) => setBase(Number(e.target.value))}
                className="h-9 w-full rounded border px-2 text-sm font-mono"
              />
              <span className="text-xs text-muted-foreground w-8">{currency}</span>
            </div>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">
              {t('surcharge', 'Surcharge (음수 가능)')}
            </label>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="number"
                step="0.01"
                value={surcharge}
                onChange={(e) => setSurcharge(Number(e.target.value))}
                className="h-9 w-full rounded border px-2 text-sm font-mono"
              />
              <span className="text-xs text-muted-foreground w-8">{currency}</span>
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {t('surcharge_hint', 'ML/MOQ/CIF/운임/환율 등 변동성 흡수. 할인은 음수.')}
            </p>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">{t('price_note', '메모 (선택)')}</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('price_note_placeholder', '예: ML 200m +$0.50')}
              className="h-9 w-full rounded border px-2 text-sm mt-1"
            />
          </div>

          <div className="flex items-center justify-between border-t pt-3 mt-3">
            <span className="text-sm font-semibold">{t('final_price', '최종 단가')}</span>
            <span className="text-lg font-mono font-bold">
              {final.toFixed(2)}{' '}
              <span className="text-xs text-muted-foreground">{currency}</span>
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            {t('cancel', '취소')}
          </Button>
          <Button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
          >
            {saveMutation.isPending ? <Loader2 className="animate-spin" /> : null}
            {t('save', '저장')}
          </Button>
        </div>
      </div>
    </div>
  )
}
