'use client'

import { useQuery } from '@tanstack/react-query'
import { useT } from '@/i18n/use-t'
import { listActivePrices } from '@/actions/master-data'
import type { ParseLineState } from './line-card'

/**
 * INT-011 §4 단가 입력 UI — PO 분석 라인 카드용
 *
 *   1) PO 원본 (정보용, 읽기전용)
 *   2) 기준 단가 (마스터 자동 로드 + 사용자 override 가능)
 *   3) 서차지 (음수 가능, 모든 변동성 흡수)
 *   4) 최종 = base + surcharge
 */
export function PriceTrio({
  line,
  spId,
  onChange,
}: {
  line: ParseLineState
  spId: string | null
  onChange: (next: ParseLineState) => void
}) {
  const t = useT('po_parse')
  const enabled = !!line.matched_item_id

  // 마스터 단가 후보 조회 (item × bp × qty 매칭)
  const { data: pricesRes } = useQuery({
    queryKey: ['active-prices', line.matched_item_id, spId, line.raw_qty],
    enabled,
    queryFn: () =>
      listActivePrices({
        item_id: line.matched_item_id!,
        bp_id: spId ?? null,
        qty_m: line.raw_qty ?? null,
        price_list_type: 'SELLING',
      }),
  })
  const prices = pricesRes?.success ? pricesRes.data : []
  const topMaster = prices[0] ?? null

  // 자동 로드 — 마스터가 있고 사용자가 아직 안 골랐다면 첫 옵션 채움
  if (enabled && topMaster && line.selected_price_list_item_id == null && line.master_price == null) {
    // 부수 효과: state 갱신 (한 번)
    setTimeout(() => {
      onChange({
        ...line,
        selected_price_list_item_id: topMaster.pli_id,
        master_price: topMaster.price,
        selected_currency: topMaster.currency,
        selected_price_source: topMaster.price_source,
      })
    }, 0)
  }

  const effectiveBase = line.base_override != null ? line.base_override : line.master_price
  const finalPrice = effectiveBase != null ? effectiveBase + (line.surcharge ?? 0) : null
  const isOverride = line.base_override != null && line.master_price != null && line.base_override !== line.master_price
  const currency = line.selected_currency ?? line.raw_currency ?? 'USD'

  return (
    <div className="border rounded p-2 bg-card/30 space-y-1.5">
      {/* PO 원본 (정보용) */}
      {line.raw_unit_price != null && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{t('raw_price', 'PO raw')}</span>
          <span className="font-mono">{line.raw_unit_price.toFixed(2)} {line.raw_currency ?? '?'}</span>
        </div>
      )}

      {/* 기준 단가 — input + 마스터 select */}
      <div className="flex items-center gap-2">
        <label className="text-xs text-muted-foreground w-16 shrink-0">{t('base_price', 'Base')}</label>
        {prices.length > 1 && (
          <select
            className="h-7 rounded border px-1.5 text-[10px] font-mono shrink-0 max-w-[110px]"
            value={line.selected_price_list_item_id ?? ''}
            onChange={(e) => {
              const id = Number(e.target.value)
              const p = prices.find((x) => x.pli_id === id) ?? null
              onChange({
                ...line,
                selected_price_list_item_id: p?.pli_id ?? null,
                master_price: p?.price ?? null,
                selected_currency: p?.currency ?? null,
                selected_price_source: p?.price_source ?? null,
                base_override: null, // 마스터 선택 변경 시 override 해제
              })
            }}
            title={t('pick_master', 'Pick from master')}
          >
            <option value="">{t('pick_master_short', '마스터')}</option>
            {prices.map((p) => (
              <option key={p.pli_id} value={p.pli_id}>
                {p.price.toFixed(2)} {p.currency} {p.destination_country ?? ''} {p.incoterm ?? ''}
              </option>
            ))}
          </select>
        )}
        <input
          type="number"
          step="0.01"
          className={`h-7 w-full rounded border px-1.5 text-xs font-mono text-right ${isOverride ? 'bg-warning/10 border-warning' : ''}`}
          value={effectiveBase ?? ''}
          placeholder={topMaster ? topMaster.price.toFixed(2) : '0.00'}
          onChange={(e) => {
            const v = e.target.value === '' ? null : Number(e.target.value)
            onChange({
              ...line,
              base_override: v != null && v !== line.master_price ? v : null,
            })
          }}
          disabled={!enabled}
        />
        <span className="text-[10px] text-muted-foreground w-8 shrink-0">{currency}</span>
      </div>

      {isOverride && (
        <p className="text-[10px] text-warning font-medium pl-16">
          ⚠ {t('base_override_note', '마스터({n})에서 override 됨', { n: line.master_price?.toFixed(2) ?? '?' })}
        </p>
      )}
      {!topMaster && enabled && (
        <p className="text-[10px] text-danger pl-16">
          {t('no_master_price', '마스터 단가 없음 — 직접 입력하거나 마스터에 먼저 등록하세요')}
        </p>
      )}

      {/* 서차지 — 음수 가능, ML/MOQ/CIF/운임/환율 흡수 */}
      <div className="flex items-center gap-2">
        <label className="text-xs text-muted-foreground w-16 shrink-0">
          {t('surcharge', 'Surcharge')}
        </label>
        <input
          type="number"
          step="0.01"
          className={`h-7 w-full rounded border px-1.5 text-xs font-mono text-right ${(line.surcharge ?? 0) !== 0 ? 'bg-info/10 border-info' : ''}`}
          value={line.surcharge ?? 0}
          onChange={(e) => onChange({ ...line, surcharge: Number(e.target.value) || 0 })}
          disabled={!enabled}
        />
        <span className="text-[10px] text-muted-foreground w-8 shrink-0">{currency}</span>
      </div>

      {/* 최종 단가 = base + surcharge */}
      <div className="flex items-center justify-between border-t pt-1.5 mt-1">
        <span className="text-xs font-semibold">{t('final_price', 'Final')}</span>
        <span className={`font-mono font-bold text-sm ${finalPrice == null ? 'text-muted-foreground' : 'text-foreground'}`}>
          {finalPrice != null ? finalPrice.toFixed(2) : '—'} <span className="text-[10px] text-muted-foreground">{currency}</span>
        </span>
      </div>

      {/* raw vs base 차이 경고 */}
      {effectiveBase != null && line.raw_unit_price != null && Math.abs(effectiveBase - line.raw_unit_price) / Math.max(line.raw_unit_price, 0.01) > 0.1 && (
        <p className="text-[10px] text-warning">
          ⚠ {t('raw_base_diff', 'PO 원본과 차이가 {pct}%로 큽니다', {
            pct: Math.abs(((effectiveBase - line.raw_unit_price) / line.raw_unit_price) * 100).toFixed(0),
          })}
        </p>
      )}
    </div>
  )
}
