'use client'

import { useState, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { MOCK_LABELS, MOCK_ITEM_DETAILS, MOCK_BUSINESS_PARTNERS } from '@/lib/mock-data'
import { formatDate, formatCurrency } from '@solto/shared'

const BRAND_OPTIONS = ['all', 'COACH', 'MK', 'KS'] as const

export default function LabelsPage() {
  const t = useTranslations('labels')

  const [brandFilter, setBrandFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [showCreateForm, setShowCreateForm] = useState(false)

  const [formBrand, setFormBrand] = useState('COACH')
  const [formItemId, setFormItemId] = useState('')
  const [formColorCode, setFormColorCode] = useState('')
  const [formSeason, setFormSeason] = useState('FA FY27')
  const [formSp, setFormSp] = useState('')

  const filtered = useMemo(
    () =>
      MOCK_LABELS.filter((label) => {
        if (brandFilter !== 'all' && label.brand !== brandFilter) return false
        if (search) {
          const s = search.toLowerCase()
          return label.item_name.toLowerCase().includes(s) ||
            label.color_name.toLowerCase().includes(s) ||
            label.sp_name.toLowerCase().includes(s) ||
            (label.cm_number ?? '').toLowerCase().includes(s)
        }
        return true
      }),
    [brandFilter, search],
  )

  const selectedItem = MOCK_ITEM_DETAILS.find((i) => i.item_id === formItemId)
  const availableColors = selectedItem?.colors ?? []
  const customerSPs = MOCK_BUSINESS_PARTNERS.filter((bp) => bp.bp_type === 'CUSTOMER')

  const handleGenerate = () => {
    if (!formItemId || !formColorCode || !formSp) {
      alert(t('alert_required'))
      return
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className={`h-8 px-3 rounded text-xs ${
              showCreateForm ? 'bg-muted border' : 'bg-primary text-primary-foreground'
            }`}
          >
            {showCreateForm ? t('close_form') : t('create_btn')}
          </button>
          <button className="erp-btn-secondary">{t('bulk_create')}</button>
          <button className="erp-btn-secondary">{t('history')}</button>
        </div>
      </div>

      {showCreateForm && (
        <div className="rounded-xl border bg-muted/10 p-6 space-y-4">
          <h3 className="text-sm font-semibold">{t('create_title')}</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-muted-foreground block mb-1">{t('field_brand')}</label>
              <select
                value={formBrand}
                onChange={(e) => { setFormBrand(e.target.value); setFormItemId(''); setFormColorCode('') }}
                className="h-8 w-full rounded border bg-background px-2 text-sm"
              >
                <option value="COACH">Coach</option>
                <option value="MK">MK</option>
                <option value="KS">KS</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">{t('field_item')}</label>
              <select
                value={formItemId}
                onChange={(e) => { setFormItemId(e.target.value); setFormColorCode('') }}
                className="h-8 w-full rounded border bg-background px-2 text-sm"
              >
                <option value="">{t('select')}</option>
                {MOCK_ITEM_DETAILS.map((item) => (
                  <option key={item.item_id} value={item.item_id}>{item.common_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">{t('field_color')}</label>
              <select
                value={formColorCode}
                onChange={(e) => setFormColorCode(e.target.value)}
                className="h-8 w-full rounded border bg-background px-2 text-sm"
                disabled={!formItemId}
              >
                <option value="">{t('select')}</option>
                {availableColors.map((c) => (
                  <option key={c.color_code} value={c.color_code}>{c.color_name} ({c.color_code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">{t('field_season')}</label>
              <select
                value={formSeason}
                onChange={(e) => setFormSeason(e.target.value)}
                className="h-8 w-full rounded border bg-background px-2 text-sm"
              >
                <option value="FA FY27">FA FY27</option>
                <option value="SP FY27">SP FY27</option>
                <option value="FA FY26">FA FY26</option>
                <option value="SP FY26">SP FY26</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">{t('field_sp')}</label>
              <select
                value={formSp}
                onChange={(e) => setFormSp(e.target.value)}
                className="h-8 w-full rounded border bg-background px-2 text-sm"
              >
                <option value="">{t('select')}</option>
                {customerSPs.map((sp) => (
                  <option key={sp.bp_id} value={sp.bp_id}>{sp.kr_display_name}</option>
                ))}
              </select>
            </div>
          </div>

          {selectedItem && formColorCode && (
            <div className="rounded border bg-background p-3 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              {formBrand === 'COACH' && selectedItem.aliases.find((a) => a.brand === 'COACH') && (
                <div><span className="text-muted-foreground">{t('auto_cm')}:</span> <span className="font-mono font-medium">{selectedItem.aliases.find((a) => a.brand === 'COACH')?.alias_name}</span></div>
              )}
              <div><span className="text-muted-foreground">{t('auto_p_code')}:</span> <span className="font-mono">{formColorCode}</span></div>
              <div><span className="text-muted-foreground">{t('auto_material')}:</span> {selectedItem.material_type} {selectedItem.thickness_mm}mm</div>
              <div><span className="text-muted-foreground">{t('auto_width')}:</span> {selectedItem.width_cm}cm</div>
              {formBrand === 'COACH' && (
                <div><span className="text-muted-foreground">{t('auto_fob')}:</span> <span className="font-medium">$10.20</span> {t('fob_note')}</div>
              )}
            </div>
          )}

          <div className="flex gap-2">
            <button className="h-8 px-4 rounded border text-xs hover:bg-muted">{t('preview_btn')}</button>
            <button onClick={handleGenerate} className="h-8 px-4 rounded bg-primary text-primary-foreground text-xs">
              {t('generate_pdf')}
            </button>
            {formBrand === 'COACH' && (
              <button onClick={handleGenerate} className="h-8 px-4 rounded bg-blue-600 text-white text-xs">
                {t('label_submission_set')}
              </button>
            )}
          </div>

          <div className="text-xs text-muted-foreground space-y-1">
            <p>{t('note_coach_diff')}</p>
            <p>{t('note_fob')}</p>
            <p>{t('note_layout')}</p>
          </div>
        </div>
      )}

      <div className="flex gap-2 items-center">
        <div className="relative flex-1 max-w-sm">
          <input
            type="text"
            placeholder={t('search_placeholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="erp-input w-full"
          />
        </div>
        <select value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)} className="erp-select">
          {BRAND_OPTIONS.map((b) => (
            <option key={b} value={b}>{b === 'all' ? t('filter_brand') : b}</option>
          ))}
        </select>
        <span className="text-xs text-muted-foreground ml-2">{t('count_total', { n: filtered.length })}</span>
      </div>

      <div className="card-elevated overflow-x-auto">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-left">{t('col_brand')}</th>
              <th className="text-left">{t('col_item')}</th>
              <th className="text-left">{t('col_color')}</th>
              <th className="text-center">{t('col_season')}</th>
              <th className="text-left">{t('col_sp')}</th>
              <th className="text-left">{t('col_cm')}</th>
              <th className="text-right">{t('col_fob')}</th>
              <th className="text-center">{t('col_created')}</th>
              <th className="text-center">{t('col_creator')}</th>
              <th className="text-center">{t('col_files')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((label) => (
              <tr key={label.id}>
                <td>
                  <span className={`badge-status ${
                    label.brand === 'COACH' ? 'badge-orange' :
                    label.brand === 'MK' ? 'badge-blue' :
                    'badge-pink'
                  }`}>
                    {label.brand}
                  </span>
                </td>
                <td>
                  <div>
                    <p className="font-medium">{label.item_name}</p>
                    <p className="text-xs text-muted-foreground font-mono">{label.item_id}</p>
                  </div>
                </td>
                <td>
                  <div className="flex items-center gap-1.5">
                    <span>{label.color_name}</span>
                    <span className="text-xs text-muted-foreground font-mono">{label.color_code}</span>
                  </div>
                </td>
                <td className="text-center text-xs">{label.season}</td>
                <td>{label.sp_name}</td>
                <td className="cell-mono">{label.cm_number ?? '-'}</td>
                <td className="text-right cell-mono">
                  {label.fob_price ? formatCurrency(label.fob_price, 'USD') : '-'}
                </td>
                <td className="text-center text-xs">{formatDate(label.created_at)}</td>
                <td className="text-center text-xs">{label.created_by}</td>
                <td className="text-center">
                  <div className="flex gap-1 justify-center">
                    {label.pdf_url && (
                      <button className="px-1.5 py-0.5 rounded text-[10px] bg-blue-50 text-blue-600 hover:bg-blue-100">
                        {t('btn_label')}
                      </button>
                    )}
                    {label.submission_pdf_url && (
                      <button className="px-1.5 py-0.5 rounded text-[10px] bg-green-50 text-green-600 hover:bg-green-100">
                        {t('btn_submission')}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-xs text-muted-foreground">{t('footer_note')}</div>
    </div>
  )
}
