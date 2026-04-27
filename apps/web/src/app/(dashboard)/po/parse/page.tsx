'use client'

import { useState } from 'react'
import { useT } from '@/i18n/use-t';
import { formatNumber } from '@solto/shared'

const MOCK_PARSE_RESULT = {
  po_file_id: 'pf-001',
  filename: 'PO_1000095063.pdf',
  sp_name: "D'LUXE GROUP LIMITED",
  sp_confidence: 0.98,
  po_number: '1000095063MKTE B',
  brand: 'MK',
  parse_method: 'TEMPLATE' as const,
  parse_confidence: 0.92,
  lines: [
    {
      line_number: 1,
      raw_description: 'MK SIG COATED TWILL SM (OUTLET BACKING)',
      matched_item: 'MK SIG SM (SOLTO-001)',
      match_confidence: 0.95,
      match_status: 'auto' as const,
      raw_color: 'BROWN',
      matched_color: 'BROWN',
      color_confidence: 1.0,
      qty: 500,
      unit_price: 10.20,
      division: 'OUTLET',
      warnings: [] as string[],
    },
    {
      line_number: 2,
      raw_description: 'MK SIG MD',
      matched_item: 'MK SIG MD (SOLTO-003)',
      match_confidence: 0.99,
      match_status: 'auto' as const,
      raw_color: 'BLACK',
      matched_color: 'BLACK',
      color_confidence: 1.0,
      qty: 300,
      unit_price: 8.60,
      division: 'OUTLET',
      warnings: [] as string[],
    },
    {
      line_number: 3,
      raw_description: '棕色 SAFFIANO 0.8mm',
      matched_item: null,
      match_confidence: 0.72,
      match_status: 'suggest' as const,
      raw_color: '棕色',
      matched_color: null,
      color_confidence: 0.0,
      qty: 200,
      unit_price: 8.55,
      division: null,
      warnings: ['LOW_CONFIDENCE', 'CHINESE_DETECTED'],
      suggestions: [
        { item: 'MK SOLTO SAFFIANO PVC 0.8mm (SOLTO-005)', similarity: 0.82 },
        { item: 'MK SOLTO SAFFIANO PVC 0.6mm (SOLTO-004)', similarity: 0.78 },
        { item: 'MK SOLTO METALLIC SAFFIANO 0.8mm (SOLTO-008)', similarity: 0.71 },
      ],
      color_suggestions: [
        { color: 'BROWN', reason: '棕色 = brown' },
      ],
    },
  ],
}

const WARN_KEYS: Record<string, string> = {
  LOW_CONFIDENCE: 'warn_low_conf',
  CHINESE_DETECTED: 'warn_chinese',
}

export default function POParsePage() {
  const t = useT('po_parse')

  const result = MOCK_PARSE_RESULT
  const [lineStatuses, setLineStatuses] = useState<Record<number, 'confirmed' | 'editing' | 'pending'>>(
    Object.fromEntries(result.lines.map((l) => [l.line_number, l.match_status === 'auto' ? 'confirmed' : 'pending'])),
  )
  const [selectedItems, setSelectedItems] = useState<Record<number, string>>({})
  const [selectedColors, setSelectedColors] = useState<Record<number, string>>({})

  const allConfirmed = result.lines.every((l) => lineStatuses[l.line_number] === 'confirmed')
  const needsCount = result.lines.filter((l) => lineStatuses[l.line_number] !== 'confirmed').length

  const handleSelectSuggestion = (lineNum: number, item: string) => {
    setSelectedItems((prev) => ({ ...prev, [lineNum]: item }))
    setLineStatuses((prev) => ({ ...prev, [lineNum]: 'confirmed' }))
  }

  const handleSelectColor = (lineNum: number, color: string) => {
    setSelectedColors((prev) => ({ ...prev, [lineNum]: color }))
  }

  return (
    <div className="flex h-full">
      <div className="w-1/2 border-r p-6 overflow-y-auto">
        <h2 className="text-lg font-semibold mb-4">{t('original', 'Original PO')}</h2>
        <div className="rounded-xl border bg-muted/30 p-6 min-h-[400px] flex items-center justify-center">
          <div className="text-center space-y-3">
            <span className="text-4xl">📄</span>
            <p className="text-sm font-medium">{result.filename}</p>
            <p className="text-xs text-muted-foreground">{t('viewer_placeholder', 'PDF viewer (coming)')}</p>
            <div className="text-left bg-card rounded p-4 text-sm font-mono space-y-1 mt-4">
              <p className="font-bold">D&apos;LUXE GROUP LIMITED</p>
              <p>PO: {result.po_number}</p>
              <p className="mt-2">─────────────────────────</p>
              {result.lines.map((l) => (
                <div key={l.line_number} className="py-1">
                  <p>{l.raw_description}</p>
                  <p className="text-muted-foreground">Color: {l.raw_color} | Qty: {l.qty}m | ${l.unit_price}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="w-1/2 p-6 overflow-y-auto">
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-4">{t('parsed_result', 'Parsed result')}</h2>
            <div className="grid grid-cols-2 gap-3">
              <InfoField label={t('sp_match', 'SP')} value={result.sp_name} confidence={result.sp_confidence} />
              <InfoField label={t('po_number', 'PO #')} value={result.po_number} />
              <InfoField label={t('brand_label', 'Brand')} value={result.brand} />
              <InfoField label={t('method_label', 'Parse method')} value={`${result.parse_method} (${Math.round(result.parse_confidence * 100)}%)`} />
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-3">{t('lines_title', 'Line items ({n})', { n: result.lines.length })}</h3>
            <div className="space-y-4">
              {result.lines.map((line) => (
                <div
                  key={line.line_number}
                  className={`card-elevated p-4 ${
                    lineStatuses[line.line_number] === 'confirmed' ? 'border-green-200 bg-green-50/50' :
                    line.warnings.length > 0 ? 'border-yellow-200 bg-yellow-50/50' :
                    'border-border'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-mono text-muted-foreground">#{line.line_number}</span>
                    <span className="text-sm font-medium">{line.raw_description}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">{t('col_item', 'Item match')}</p>
                      {line.match_status === 'auto' && line.matched_item ? (
                        <div className="flex items-center gap-2">
                          <span className="text-green-600">✅</span>
                          <span className="text-sm">{selectedItems[line.line_number] || line.matched_item}</span>
                          <span className="text-xs text-muted-foreground">({Math.round(line.match_confidence * 100)}%)</span>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="text-yellow-600">⚠️</span>
                            <span className="text-sm text-yellow-700">{t('low_conf_msg', 'Confidence {pct}% — selection needed', { pct: Math.round(line.match_confidence * 100) })}</span>
                          </div>
                          {'suggestions' in line && line.suggestions && (
                            <div className="space-y-1 ml-6">
                              {line.suggestions.map((s, i) => (
                                <button
                                  key={i}
                                  onClick={() => handleSelectSuggestion(line.line_number, s.item)}
                                  className={`w-full text-left text-sm px-3 py-1.5 rounded border transition-colors ${
                                    selectedItems[line.line_number] === s.item
                                      ? 'border-primary bg-primary/5 font-medium'
                                      : 'hover:bg-muted'
                                  }`}
                                >
                                  <span>{s.item}</span>
                                  <span className="text-xs text-muted-foreground ml-2">({Math.round(s.similarity * 100)}%)</span>
                                </button>
                              ))}
                              <button className="text-xs text-primary hover:underline ml-3">{t('search_directly', 'Search directly...')}</button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground mb-1">{t('col_color', 'Color')}</p>
                      {line.color_confidence >= 0.85 ? (
                        <div className="flex items-center gap-2">
                          <span className="text-green-600">✅</span>
                          <span className="text-sm">{line.matched_color}</span>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="text-yellow-600">⚠️</span>
                            <span className="text-sm">
                              &quot;{line.raw_color}&quot; — {t('chinese_detected', 'Chinese detected')}
                            </span>
                          </div>
                          {'color_suggestions' in line && line.color_suggestions && (
                            <div className="ml-6 space-y-1">
                              {line.color_suggestions.map((cs, i) => (
                                <button
                                  key={i}
                                  onClick={() => {
                                    handleSelectColor(line.line_number, cs.color)
                                    if (selectedItems[line.line_number]) {
                                      setLineStatuses((prev) => ({ ...prev, [line.line_number]: 'confirmed' }))
                                    }
                                  }}
                                  className={`w-full text-left text-sm px-3 py-1.5 rounded border transition-colors ${
                                    selectedColors[line.line_number] === cs.color
                                      ? 'border-primary bg-primary/5'
                                      : 'hover:bg-muted'
                                  }`}
                                >
                                  {cs.color} <span className="text-xs text-muted-foreground">({cs.reason})</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-6 mt-3 text-sm">
                    <span>{t('qty_label', 'Qty')}: <strong>{formatNumber(line.qty)}m</strong></span>
                    <span>{t('price_label', 'Unit price')}: <strong>${line.unit_price}</strong></span>
                    {line.division && <span>{t('division_label', 'Division')}: <strong>{line.division}</strong></span>}
                    <div className="flex-1" />
                    <span className={`text-xs px-2 py-0.5 rounded ${
                      lineStatuses[line.line_number] === 'confirmed' ? 'badge-green' : 'badge-yellow'
                    }`}>
                      {lineStatuses[line.line_number] === 'confirmed' ? t('status_confirmed', '✅ Confirmed') : t('status_needs_check', '⏳ Needs check')}
                    </span>
                  </div>

                  {line.warnings.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {line.warnings.map((w, i) => (
                        <p key={i} className="text-xs text-yellow-600">
                          ⚠️ {WARN_KEYS[w] ? t(WARN_KEYS[w]!) : w}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-4 border-t sticky bottom-0 bg-background py-4">
            <button
              disabled={!allConfirmed}
              className="h-10 px-6 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
            >
              {allConfirmed ? t('approve_to_weekly', 'Approve all → Weekly') : t('needs_count', '{n} need confirmation', { n: needsCount })}
            </button>
            <button className="h-10 px-4 rounded-md border text-sm hover:bg-muted">
              {t('reparse', 'Re-parse')}
            </button>
            <button className="h-10 px-4 rounded-md border text-sm hover:bg-muted">
              {t('manual_input', 'Switch to manual input')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function InfoField({ label, value, confidence }: { label: string; value: string; confidence?: number }) {
  return (
    <div className="rounded border bg-muted/30 px-3 py-2">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="flex items-center gap-2">
        <p className="text-sm font-medium">{value}</p>
        {confidence !== undefined && confidence >= 0.85 && (
          <span className="text-green-600 text-xs">✅ {Math.round(confidence * 100)}%</span>
        )}
      </div>
    </div>
  )
}
