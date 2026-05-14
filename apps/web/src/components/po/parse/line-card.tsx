'use client'

/**
 * 라인 아이템 카드 — D09 §2.4
 *
 * 신뢰도 색상:
 *   ≥ 0.85 녹색 (자동 매칭 — ✅)
 *   0.70~0.84 노랑 (추천 매칭 — ⚠️)
 *   < 0.70 빨강 (수동 매칭 필요 — 🔴)
 */

import { useState } from 'react'
import { AlertTriangle, Search, Edit2 } from 'lucide-react'
import { useT } from '@/i18n/use-t'
import { ConfidenceBadge, confidenceCardClasses, Button } from '@solto/ui'
import { ItemSearchModal, type ItemHit } from '@/components/po/parse/item-search-modal'
import { ColorSearchModal, type ColorHit } from '@/components/po/parse/color-search-modal'
import { PriceMasterSelect } from '@/components/master/price-master-select'

export interface ParseLineState {
  line_number: number
  raw_description: string
  raw_color: string | null
  raw_qty: number | null
  raw_unit_price: number | null
  raw_currency: string | null

  matched_item_id: string | null
  matched_item_name: string | null
  match_confidence: number
  matched_color_id: string | null
  matched_color_name: string | null
  color_confidence: number
  suggestions: { item_id: string; item_name: string; similarity: number; match_reason: string }[]
  warnings: { type: string; message: string }[]

  // INT-010 §4.2: master 단가 선택 결과 (필수)
  selected_price_list_item_id: number | null
  selected_price: number | null
  selected_currency: string | null
  selected_price_source: 'NEW' | 'ML' | 'CARRY_OVER' | 'SURCHARGE' | null

  extracted_division: string | null
  // 사용자가 수정한 후 추적
  user_confirmed: boolean
  register_alias: boolean
}

interface Props {
  line: ParseLineState
  spId?: string | null
  onChange: (next: ParseLineState) => void
}

export function LineCard({ line, spId, onChange }: Props) {
  const t = useT('po_parse')
  const [itemModal, setItemModal] = useState(false)
  const [colorModal, setColorModal] = useState(false)

  const conf = line.match_confidence

  function pickItem(it: ItemHit) {
    onChange({
      ...line,
      matched_item_id: it.item_id,
      matched_item_name: it.common_name,
      match_confidence: 1.0,
      // 아이템이 바뀌면 컬러 매칭 + 단가 선택 초기화 (다른 아이템의 master 단가 무의미)
      matched_color_id: null,
      matched_color_name: null,
      color_confidence: 0,
      selected_price_list_item_id: null,
      selected_price: null,
      selected_currency: null,
      selected_price_source: null,
      register_alias: line.raw_description.toLowerCase() !== (it.common_name ?? '').toLowerCase(),
    })
  }
  function pickColor(c: ColorHit) {
    onChange({
      ...line,
      matched_color_id: c.color_id,
      matched_color_name: c.color_name_en ?? c.color_name_zh_cn,
      color_confidence: 1.0,
    })
  }
  function pickSuggestion(s: ParseLineState['suggestions'][number]) {
    onChange({
      ...line,
      matched_item_id: s.item_id,
      matched_item_name: s.item_name,
      match_confidence: s.similarity,
      register_alias: true,
    })
  }
  function setQty(v: number) { onChange({ ...line, raw_qty: v }) }

  return (
    <>
      <div className={`${confidenceCardClasses(conf)} rounded-md p-3 space-y-2`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-mono">#{line.line_number}</span>
              <ConfidenceBadge value={conf} />
              {line.extracted_division && (
                <span className="badge-status bg-muted text-[10px]">{line.extracted_division}</span>
              )}
            </div>
            <p className="text-sm font-medium mt-0.5 truncate">
              <span className="text-muted-foreground">{t('raw', 'Raw:')}</span> {line.raw_description}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* 매칭 아이템 */}
          <div>
            <label className="text-xs text-muted-foreground">{t('matched_item', 'Matched item')}</label>
            {line.matched_item_id ? (
              <div className="flex items-center gap-2 mt-1">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{line.matched_item_name}</p>
                  <p className="text-xs font-mono text-muted-foreground">{line.matched_item_id}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setItemModal(true)}
                  className="text-muted-foreground hover:text-foreground"
                  title={t('change', 'Change')}
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Button variant="secondary" size="sm" type="button" onClick={() => setItemModal(true)} className="mt-1">
                <Search /> {t('search_item', 'Search item')}
              </Button>
            )}
          </div>

          {/* 매칭 컬러 */}
          <div>
            <label className="text-xs text-muted-foreground">
              {t('matched_color', 'Color')}{' '}
              <span className="text-muted-foreground/60">({line.raw_color ?? '-'})</span>
            </label>
            {line.matched_color_id ? (
              <div className="flex items-center gap-2 mt-1">
                <span className="text-sm font-medium">{line.matched_color_name}</span>
                <button
                  type="button"
                  onClick={() => setColorModal(true)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                type="button"
                onClick={() => setColorModal(true)}
                disabled={!line.matched_item_id}
                className="mt-1"
                title={!line.matched_item_id ? t('pick_item_first', 'Pick item first') : undefined}
              >
                <Search /> {t('search_color', 'Search color')}
              </Button>
            )}
          </div>

          <div>
            <label className="text-xs text-muted-foreground">{t('qty', 'Qty (m)')}</label>
            <input
              type="number"
              value={line.raw_qty ?? ''}
              onChange={(e) => setQty(Number(e.target.value))}
              className="erp-select w-full mt-1 font-mono"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">
              {t('unit_price', 'Unit Price (master)')}
            </label>
            <div className="mt-1">
              <PriceMasterSelect
                itemId={line.matched_item_id}
                bpId={spId}
                qtyM={line.raw_qty}
                value={line.selected_price_list_item_id}
                onChange={(v) =>
                  onChange({
                    ...line,
                    selected_price_list_item_id: v?.pli_id ?? null,
                    selected_price: v?.price ?? null,
                    selected_currency: v?.currency ?? null,
                    selected_price_source: v?.price_source ?? null,
                  })
                }
                poRawPrice={line.raw_unit_price}
                poRawCurrency={line.raw_currency}
              />
            </div>
          </div>
        </div>

        {/* 추천 (신뢰도 < 0.85) */}
        {conf < 0.85 && line.suggestions.length > 0 && !line.user_confirmed && (
          <div className="bg-muted/40 rounded p-2 space-y-1">
            <p className="text-xs text-muted-foreground">{t('suggestions', 'Suggestions:')}</p>
            {line.suggestions.map((s) => (
              <button
                key={s.item_id}
                type="button"
                onClick={() => pickSuggestion(s)}
                className="w-full text-left text-xs hover:bg-card rounded p-1.5 flex items-center justify-between"
              >
                <span className="truncate">
                  <span className="font-medium">{s.item_name}</span>
                  <span className="text-muted-foreground ml-2 font-mono">{s.item_id}</span>
                </span>
                <span className="text-muted-foreground ml-2 shrink-0">
                  {(s.similarity * 100).toFixed(0)}%
                </span>
              </button>
            ))}
          </div>
        )}

        {/* 경고 */}
        {line.warnings.length > 0 && (
          <div className="space-y-1">
            {line.warnings.map((w, i) => (
              <p key={i} className="text-xs text-warning inline-flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                {w.message}
              </p>
            ))}
          </div>
        )}
      </div>

      <ItemSearchModal
        open={itemModal}
        onClose={() => setItemModal(false)}
        onSelect={pickItem}
        initialQuery={line.raw_description}
      />
      <ColorSearchModal
        open={colorModal}
        onClose={() => setColorModal(false)}
        onSelect={pickColor}
        itemId={line.matched_item_id}
        initialQuery={line.raw_color ?? ''}
      />
    </>
  )
}
