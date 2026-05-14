'use client'

import { useState, useMemo } from 'react'
import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { MOCK_LABELS, MOCK_ITEM_DETAILS, MOCK_BUSINESS_PARTNERS } from '@/lib/mock-data'
import { formatDate, formatCurrency } from '@solto/shared'
import { generateLabelPdf, validateLabelData, type LabelInput, type LabelValidationWarning } from '@/actions/labels'

type Label = (typeof MOCK_LABELS)[number]

export default function LabelsPage() {
  const t = useT('labels')

  const [showCreateForm, setShowCreateForm] = useState(false)
  const [formBrand, setFormBrand] = useState<'COACH' | 'MK' | 'KS'>('COACH')
  const [formItemId, setFormItemId] = useState('')
  const [formColorCode, setFormColorCode] = useState('')
  const [formSeason, setFormSeason] = useState('FA FY27')
  const [formSp, setFormSp] = useState('')
  const [formDivision, setFormDivision] = useState('')
  const [formComment, setFormComment] = useState('')
  const [genBusy, setGenBusy] = useState<string | null>(null)
  const [genError, setGenError] = useState<string | null>(null)
  const [warnings, setWarnings] = useState<LabelValidationWarning[]>([])
  const [validating, setValidating] = useState(false)

  const validate = async (template: LabelInput['template']) => {
    if (!formItemId) {
      setWarnings([{ field: 'item', level: 'error', message: t('err_select_item', '아이템을 선택하세요.') }])
      return
    }
    setValidating(true)
    try {
      const res = await validateLabelData({
        template,
        item_id: formItemId,
        color_id: formColorCode || null,
        season: formSeason,
        division: formDivision || null,
        comment: formComment || null,
      })
      if (res.success) setWarnings(res.data as unknown as LabelValidationWarning[])
    } finally {
      setValidating(false)
    }
  }

  const generate = async (template: LabelInput['template'], busyKey: string) => {
    if (!formItemId) {
      setGenError(t('err_select_item', '아이템을 선택하세요.'))
      return
    }
    setGenError(null)
    setGenBusy(busyKey)
    try {
      // F4: 발행 전 검증 (에러 레벨 경고 있으면 중단)
      const valRes = await validateLabelData({
        template,
        item_id: formItemId,
        color_id: formColorCode || null,
        season: formSeason,
        division: formDivision || null,
        comment: formComment || null,
      })
      if (valRes.success) {
        const w = valRes.data as unknown as LabelValidationWarning[]
        setWarnings(w)
        const hasError = w.some((x) => x.level === 'error')
        if (hasError) {
          setGenError(t('err_validation_blocked', '검증 오류가 있어 발행을 중단했습니다. 경고 목록을 확인하세요.'))
          setGenBusy(null)
          return
        }
      }
      const res = await generateLabelPdf({
        template,
        item_id: formItemId,
        color_id: formColorCode || null,
        season: formSeason,
        division: formDivision || null,
        comment: formComment || null,
      })
      if (!res.success) throw new Error(res.error.message)
      const bin = atob(res.data.base64)
      const bytes = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
      const blob = new Blob([bytes], { type: res.data.mime })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = res.data.filename
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setGenError((err as Error).message)
    } finally {
      setGenBusy(null)
    }
  }

  const selectedItem = MOCK_ITEM_DETAILS.find((i) => i.item_id === formItemId)
  const availableColors = selectedItem?.colors ?? []
  const customerSPs = MOCK_BUSINESS_PARTNERS.filter((bp) => bp.bp_type === 'CUSTOMER')

  const columns = useMemo<ErpColumnDef<Label>[]>(
    () => [
      {
        id: 'brand',
        accessorKey: 'brand',
        header: t('col_brand', 'Brand'),
        cell: ({ getValue }) => {
          const b = String(getValue())
          return (
            <span className={`badge-status ${b === 'COACH' ? 'badge-orange' : b === 'MK' ? 'badge-blue' : 'badge-pink'}`}>
              {b}
            </span>
          )
        },
        meta: { label: t('col_brand', 'Brand') },
      },
      {
        id: 'item',
        accessorKey: 'item_name',
        header: t('col_item', 'Item'),
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{row.original.item_name}</p>
            <p className="text-xs text-muted-foreground font-mono">{row.original.item_id}</p>
          </div>
        ),
        meta: { label: t('col_item', 'Item') },
      },
      {
        id: 'color',
        accessorKey: 'color_name',
        header: t('col_color', 'Color'),
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <span>{row.original.color_name}</span>
            <span className="text-xs text-muted-foreground font-mono">{row.original.color_code}</span>
          </div>
        ),
        meta: { label: t('col_color', 'Color') },
      },
      {
        id: 'season',
        accessorKey: 'season',
        header: t('col_season', 'Season'),
        cell: ({ getValue }) => <span className="text-xs">{String(getValue())}</span>,
        meta: { label: t('col_season', 'Season'), align: 'center' },
      },
      { id: 'sp_name', accessorKey: 'sp_name', header: t('col_sp', 'SP'), meta: { label: t('col_sp', 'SP') } },
      {
        id: 'cm_number',
        accessorKey: 'cm_number',
        header: t('col_cm', 'CM #'),
        cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue() ?? '-')}</span>,
        meta: { label: t('col_cm', 'CM #') },
      },
      {
        id: 'fob_price',
        accessorKey: 'fob_price',
        header: t('col_fob', 'FOB'),
        cell: ({ getValue }) => {
          const v = getValue() as number | null
          return v ? <span className="cell-mono">{formatCurrency(v, 'USD')}</span> : <span className="text-muted-foreground">-</span>
        },
        meta: { label: t('col_fob', 'FOB'), align: 'right' },
      },
      {
        id: 'created_at',
        accessorKey: 'created_at',
        header: t('col_created', 'Created'),
        cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>,
        meta: { label: t('col_created', 'Created'), align: 'center' },
      },
      {
        id: 'created_by',
        accessorKey: 'created_by',
        header: t('col_creator', 'Creator'),
        cell: ({ getValue }) => <span className="text-xs">{String(getValue())}</span>,
        meta: { label: t('col_creator', 'Creator'), align: 'center' },
      },
      {
        id: 'files',
        header: t('col_files', 'Files'),
        cell: ({ row }) => (
          <div className="flex gap-1 justify-center">
            {row.original.pdf_url && (
              <button className="px-1.5 py-0.5 rounded text-[10px] bg-blue-50 text-info hover:bg-blue-100">
                {t('btn_label', 'Label')}
              </button>
            )}
            {row.original.submission_pdf_url && (
              <button className="px-1.5 py-0.5 rounded text-[10px] bg-green-50 text-success hover:bg-green-100">
                {t('btn_submission', 'Submission')}
              </button>
            )}
          </div>
        ),
        meta: { label: t('col_files', 'Files'), align: 'center' },
        enableSorting: false,
      },
    ],
    [t],
  )

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title', 'Labels')}</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className={`h-8 px-3 rounded text-xs ${
              showCreateForm ? 'bg-muted border' : 'bg-primary text-primary-foreground'
            }`}
          >
            {showCreateForm ? t('close_form', 'Close') : t('create_btn', '+ Create label')}
          </button>
          <button className="erp-btn-secondary">{t('bulk_create', 'Bulk create')}</button>
          <button className="erp-btn-secondary">{t('history', 'History')}</button>
        </div>
      </div>

      {showCreateForm && (
        <div className="rounded-xl border bg-muted/10 p-6 space-y-4">
          <h3 className="text-sm font-semibold">{t('create_title', 'Create label')}</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-muted-foreground block mb-1">{t('field_brand', 'Brand')}</label>
              <select value={formBrand} onChange={(e) => { setFormBrand(e.target.value as 'COACH' | 'MK' | 'KS'); setFormItemId(''); setFormColorCode('') }} className="h-8 w-full rounded border bg-background px-2 text-sm">
                <option value="COACH">Coach</option>
                <option value="MK">MK</option>
                <option value="KS">KS</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">{t('field_item', 'Item')}</label>
              <select value={formItemId} onChange={(e) => { setFormItemId(e.target.value); setFormColorCode('') }} className="h-8 w-full rounded border bg-background px-2 text-sm">
                <option value="">{t('select', 'Select...')}</option>
                {MOCK_ITEM_DETAILS.map((item) => (
                  <option key={item.item_id} value={item.item_id}>{item.common_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">{t('field_color', 'Color')}</label>
              <select value={formColorCode} onChange={(e) => setFormColorCode(e.target.value)} className="h-8 w-full rounded border bg-background px-2 text-sm" disabled={!formItemId}>
                <option value="">{t('select', 'Select...')}</option>
                {availableColors.map((c) => (
                  <option key={c.color_code} value={c.color_code}>{c.color_name} ({c.color_code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">{t('field_season', 'Season')}</label>
              <select value={formSeason} onChange={(e) => setFormSeason(e.target.value)} className="h-8 w-full rounded border bg-background px-2 text-sm">
                <option value="FA FY27">FA FY27</option>
                <option value="SP FY27">SP FY27</option>
                <option value="FA FY26">FA FY26</option>
                <option value="SP FY26">SP FY26</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">{t('field_sp', 'Partner (SP)')}</label>
              <select value={formSp} onChange={(e) => setFormSp(e.target.value)} className="h-8 w-full rounded border bg-background px-2 text-sm">
                <option value="">{t('select', 'Select...')}</option>
                {customerSPs.map((sp) => (
                  <option key={sp.bp_id} value={sp.bp_id}>{sp.kr_display_name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Division</label>
              <input
                value={formDivision}
                onChange={(e) => setFormDivision(e.target.value)}
                placeholder="OUTLET/WOMEN/TEAM 30"
                className="h-8 w-full rounded border bg-background px-2 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs text-muted-foreground block mb-1">Comment</label>
              <input
                value={formComment}
                onChange={(e) => setFormComment(e.target.value)}
                placeholder="Market Sample Reference for ..."
                className="h-8 w-full rounded border bg-background px-2 text-sm"
              />
            </div>
          </div>
          {genError && <p className="text-xs text-red-600">{genError}</p>}

          {/* F4: 검증 결과 패널 (MKD-010 §개선 요청 #2) */}
          {warnings.length > 0 && (
            <div className="rounded border p-3 bg-card space-y-1">
              <p className="text-xs font-semibold">{t('validation_results', '검증 결과')}</p>
              {warnings.map((w, i) => (
                <p
                  key={i}
                  className={`text-xs ${
                    w.level === 'error'
                      ? 'text-red-700'
                      : w.level === 'warn'
                        ? 'text-amber-700'
                        : 'text-blue-700'
                  }`}
                >
                  [{w.level.toUpperCase()}] {w.field}: {w.message}
                  {w.actual && <span className="text-muted-foreground"> ({t('current_value', '현재')}: {w.actual})</span>}
                </p>
              ))}
            </div>
          )}
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => validate(formBrand)}
              disabled={validating || !!genBusy}
              className="h-8 px-4 rounded border text-xs hover:bg-muted disabled:opacity-50"
            >
              {validating ? t('state_validating', '검증 중…') : `🔍 ${t('validate_btn', '검증')}`}
            </button>
            <button
              onClick={() => generate(formBrand, 'main')}
              disabled={!!genBusy}
              className="h-8 px-4 rounded bg-primary text-primary-foreground text-xs disabled:opacity-50"
            >
              {genBusy === 'main' ? t('state_generating', '생성 중…') : `${t('generate_pdf', 'Generate PDF')} (${formBrand})`}
            </button>
            {formBrand === 'COACH' && (
              <button
                onClick={() => generate('COACH_SUBMISSION', 'sub')}
                disabled={!!genBusy}
                className="h-8 px-4 rounded bg-blue-600 text-white text-xs disabled:opacity-50"
              >
                {genBusy === 'sub' ? t('state_generating', '생성 중…') : t('label_submission_set', 'Submission Form')}
              </button>
            )}
          </div>
        </div>
      )}

      <ErpDataTable
        data={MOCK_LABELS}
        columns={columns}
        getRowId={(l) => String(l.id)}
        searchPlaceholder={t('search_placeholder', 'Search item/color/SP/CM#...')}
        footerExtra={<p className="text-xs text-muted-foreground">{t('footer_note', '※ Auto-generate labels: Weekly row context menu > \'Generate label\' (D09 §3.8) or directly on this page')}</p>}
      />
    </div>
  )
}
