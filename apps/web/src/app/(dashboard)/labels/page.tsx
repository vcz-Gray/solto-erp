'use client'

import { useState, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { MOCK_LABELS, MOCK_ITEM_DETAILS, MOCK_BUSINESS_PARTNERS } from '@/lib/mock-data'
import { formatDate, formatCurrency } from '@solto/shared'

type Label = (typeof MOCK_LABELS)[number]

export default function LabelsPage() {
  const t = useTranslations('labels')

  const [showCreateForm, setShowCreateForm] = useState(false)
  const [formBrand, setFormBrand] = useState('COACH')
  const [formItemId, setFormItemId] = useState('')
  const [formColorCode, setFormColorCode] = useState('')
  const [formSeason, setFormSeason] = useState('FA FY27')
  const [formSp, setFormSp] = useState('')

  const selectedItem = MOCK_ITEM_DETAILS.find((i) => i.item_id === formItemId)
  const availableColors = selectedItem?.colors ?? []
  const customerSPs = MOCK_BUSINESS_PARTNERS.filter((bp) => bp.bp_type === 'CUSTOMER')

  const columns = useMemo<ErpColumnDef<Label>[]>(
    () => [
      {
        id: 'brand',
        accessorKey: 'brand',
        header: t('col_brand'),
        cell: ({ getValue }) => {
          const b = String(getValue())
          return (
            <span className={`badge-status ${b === 'COACH' ? 'badge-orange' : b === 'MK' ? 'badge-blue' : 'badge-pink'}`}>
              {b}
            </span>
          )
        },
        meta: { label: t('col_brand') },
      },
      {
        id: 'item',
        accessorKey: 'item_name',
        header: t('col_item'),
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{row.original.item_name}</p>
            <p className="text-xs text-muted-foreground font-mono">{row.original.item_id}</p>
          </div>
        ),
        meta: { label: t('col_item') },
      },
      {
        id: 'color',
        accessorKey: 'color_name',
        header: t('col_color'),
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <span>{row.original.color_name}</span>
            <span className="text-xs text-muted-foreground font-mono">{row.original.color_code}</span>
          </div>
        ),
        meta: { label: t('col_color') },
      },
      {
        id: 'season',
        accessorKey: 'season',
        header: t('col_season'),
        cell: ({ getValue }) => <span className="text-xs">{String(getValue())}</span>,
        meta: { label: t('col_season'), align: 'center' },
      },
      { id: 'sp_name', accessorKey: 'sp_name', header: t('col_sp'), meta: { label: t('col_sp') } },
      {
        id: 'cm_number',
        accessorKey: 'cm_number',
        header: t('col_cm'),
        cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue() ?? '-')}</span>,
        meta: { label: t('col_cm') },
      },
      {
        id: 'fob_price',
        accessorKey: 'fob_price',
        header: t('col_fob'),
        cell: ({ getValue }) => {
          const v = getValue() as number | null
          return v ? <span className="cell-mono">{formatCurrency(v, 'USD')}</span> : <span className="text-muted-foreground">-</span>
        },
        meta: { label: t('col_fob'), align: 'right' },
      },
      {
        id: 'created_at',
        accessorKey: 'created_at',
        header: t('col_created'),
        cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>,
        meta: { label: t('col_created'), align: 'center' },
      },
      {
        id: 'created_by',
        accessorKey: 'created_by',
        header: t('col_creator'),
        cell: ({ getValue }) => <span className="text-xs">{String(getValue())}</span>,
        meta: { label: t('col_creator'), align: 'center' },
      },
      {
        id: 'files',
        header: t('col_files'),
        cell: ({ row }) => (
          <div className="flex gap-1 justify-center">
            {row.original.pdf_url && (
              <button className="px-1.5 py-0.5 rounded text-[10px] bg-blue-50 text-blue-600 hover:bg-blue-100">
                {t('btn_label')}
              </button>
            )}
            {row.original.submission_pdf_url && (
              <button className="px-1.5 py-0.5 rounded text-[10px] bg-green-50 text-green-600 hover:bg-green-100">
                {t('btn_submission')}
              </button>
            )}
          </div>
        ),
        meta: { label: t('col_files'), align: 'center' },
        enableSorting: false,
      },
    ],
    [t],
  )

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
              <select value={formBrand} onChange={(e) => { setFormBrand(e.target.value); setFormItemId(''); setFormColorCode('') }} className="h-8 w-full rounded border bg-background px-2 text-sm">
                <option value="COACH">Coach</option>
                <option value="MK">MK</option>
                <option value="KS">KS</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">{t('field_item')}</label>
              <select value={formItemId} onChange={(e) => { setFormItemId(e.target.value); setFormColorCode('') }} className="h-8 w-full rounded border bg-background px-2 text-sm">
                <option value="">{t('select')}</option>
                {MOCK_ITEM_DETAILS.map((item) => (
                  <option key={item.item_id} value={item.item_id}>{item.common_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">{t('field_color')}</label>
              <select value={formColorCode} onChange={(e) => setFormColorCode(e.target.value)} className="h-8 w-full rounded border bg-background px-2 text-sm" disabled={!formItemId}>
                <option value="">{t('select')}</option>
                {availableColors.map((c) => (
                  <option key={c.color_code} value={c.color_code}>{c.color_name} ({c.color_code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">{t('field_season')}</label>
              <select value={formSeason} onChange={(e) => setFormSeason(e.target.value)} className="h-8 w-full rounded border bg-background px-2 text-sm">
                <option value="FA FY27">FA FY27</option>
                <option value="SP FY27">SP FY27</option>
                <option value="FA FY26">FA FY26</option>
                <option value="SP FY26">SP FY26</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">{t('field_sp')}</label>
              <select value={formSp} onChange={(e) => setFormSp(e.target.value)} className="h-8 w-full rounded border bg-background px-2 text-sm">
                <option value="">{t('select')}</option>
                {customerSPs.map((sp) => (
                  <option key={sp.bp_id} value={sp.bp_id}>{sp.kr_display_name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex gap-2">
            <button className="h-8 px-4 rounded border text-xs hover:bg-muted">{t('preview_btn')}</button>
            <button className="h-8 px-4 rounded bg-primary text-primary-foreground text-xs">{t('generate_pdf')}</button>
            {formBrand === 'COACH' && (
              <button className="h-8 px-4 rounded bg-blue-600 text-white text-xs">{t('label_submission_set')}</button>
            )}
          </div>
        </div>
      )}

      <ErpDataTable
        data={MOCK_LABELS}
        columns={columns}
        getRowId={(l) => String(l.id)}
        searchPlaceholder={t('search_placeholder')}
        footerExtra={<p className="text-xs text-muted-foreground">{t('footer_note')}</p>}
      />
    </div>
  )
}
