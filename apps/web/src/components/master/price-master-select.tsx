'use client'

import { useQuery } from '@tanstack/react-query'
import { useT } from '@/i18n/use-t'
import { listActivePrices } from '@/actions/master-data'

export interface PriceMasterValue {
  pli_id: number
  price: number
  currency: string
  price_source: 'NEW' | 'ML' | 'CARRY_OVER' | 'SURCHARGE'
}

/**
 * 단가 master 강제 드롭다운 (INT-010 §4.2~§4.4)
 *
 * item × bp 의 master 활성 단가만 선택 가능. 사용자 임의 입력 차단.
 * PO 원본 단가는 별도 prop으로 받아 비교 표시(정보용).
 *
 * onSelect — pli_id/price/currency/price_source 전체 반환. 호출부가 sales_orders.price_list_item_id + selling_price + selling_currency + price_source 동시 저장.
 */
export function PriceMasterSelect({
  itemId,
  bpId,
  qtyM,
  destinationCountry,
  incoterm,
  value,
  onChange,
  poRawPrice,
  poRawCurrency,
  disabled,
  className,
}: {
  itemId: string | null | undefined
  bpId?: string | null
  qtyM?: number | null
  destinationCountry?: string | null
  incoterm?: string | null
  value: number | null | undefined // 현재 선택된 pli_id
  onChange: (v: PriceMasterValue | null) => void
  poRawPrice?: number | null
  poRawCurrency?: string | null
  disabled?: boolean
  className?: string
}) {
  const t = useT('price_master_select')
  const enabled = !!itemId
  const { data: pricesRes, isLoading } = useQuery({
    queryKey: ['active-prices', itemId, bpId, qtyM, destinationCountry, incoterm],
    enabled,
    queryFn: () =>
      listActivePrices({
        item_id: itemId!,
        bp_id: bpId ?? null,
        qty_m: qtyM ?? null,
        destination_country: destinationCountry ?? null,
        incoterm: incoterm ?? null,
        price_list_type: 'SELLING',
      }),
  })
  const prices = pricesRes?.success ? pricesRes.data : []

  if (!enabled) {
    return <span className="text-xs text-muted-foreground">{t('need_item', 'Select an item first')}</span>
  }
  if (isLoading) {
    return <span className="text-xs text-muted-foreground">{t('loading', 'Loading prices…')}</span>
  }
  if (prices.length === 0) {
    return (
      <span
        className="badge-status badge-red text-[10px]"
        title={t('no_master_title', 'No active price in master')}
      >
        {t('no_master', 'No master price — register first')}
      </span>
    )
  }

  const selected = prices.find((p) => p.pli_id === value)
  const diff =
    selected && poRawPrice != null && Math.abs(selected.price - poRawPrice) > 0.001
      ? selected.price - poRawPrice
      : null

  return (
    <div className={`flex flex-col gap-0.5 ${className ?? ''}`}>
      <select
        disabled={disabled}
        className="h-7 w-full rounded border px-1.5 text-xs font-mono"
        value={value ?? ''}
        onChange={(e) => {
          const id = Number(e.target.value)
          const p = prices.find((x) => x.pli_id === id) ?? null
          onChange(
            p
              ? {
                  pli_id: p.pli_id,
                  price: p.price,
                  currency: p.currency,
                  price_source: p.price_source,
                }
              : null,
          )
        }}
      >
        <option value="">{t('placeholder', 'Select price…')}</option>
        {prices.map((p) => (
          <option key={p.pli_id} value={p.pli_id}>
            {p.currency} {p.price.toFixed(4)} · {p.price_source}
            {p.min_qty ? ` · min ${p.min_qty}` : ''}
            {p.valid_to ? ` · ~${p.valid_to}` : ''}
          </option>
        ))}
      </select>
      {poRawPrice != null && (
        <span className="text-[10px] text-muted-foreground">
          {t('po_raw', 'PO raw')}: {poRawCurrency ?? 'USD'} {poRawPrice.toFixed(4)}
          {diff != null && (
            <span className={diff > 0 ? 'text-warning ml-1' : 'text-success ml-1'}>
              ({diff > 0 ? '+' : ''}
              {diff.toFixed(4)})
            </span>
          )}
        </span>
      )}
    </div>
  )
}
