'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { getItems, getItemDetail, importItemsFromExcel } from '@/actions/master-data'
import { useAction } from '@/lib/use-action'
import type { Tables } from '@solto/supabase'
import { Loader2, Upload } from 'lucide-react'

type Item = Tables<'items'>
type ImportResult = {
  filename: string
  sheets: string[]
  itemsImported: number
  colorsImported: number
  aliasesImported: number
  skippedRows: number
  errors: string[]
}

const MATERIAL_OPTIONS = ['all', 'PVC', 'PU', 'GP4'] as const
const STATUS_OPTIONS = ['all', 'ACTIVE', 'INACTIVE', 'DISCONTINUED'] as const
const STATUS_BADGE: Record<string, string> = {
  ACTIVE: 'badge-green',
  INACTIVE: 'badge-gray',
  DISCONTINUED: 'badge-red',
}

const EXCEL_ACCEPT = '.xlsx,.xls,.xlsm,.csv'
const MAX_IMPORT_SIZE = 25 * 1024 * 1024
const DEFAULT_PAGE_SIZE = 100
const PAGE_SIZE_OPTIONS = [50, 100, 200, 500] as const

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result
      if (typeof result !== 'string') {
        reject(new Error('FileReader result not string'))
        return
      }
      const commaIndex = result.indexOf(',')
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result)
    }
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'))
    reader.readAsDataURL(file)
  })
}

export default function MasterItemsPage() {
  const t = useT('master_items')
  const searchParams = useSearchParams()
  const importInputRef = useRef<HTMLInputElement>(null)
  const [search, setSearch] = useState(searchParams.get('q') ?? '')
  const [materialFilter, setMaterialFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [importSummary, setImportSummary] = useState<ImportResult | null>(null)
  const [importError, setImportError] = useState<string | null>(null)

  const { data: listData, loading: listLoading, error: listError, execute: fetchList } = useAction(getItems, {
    autoFetch: false,
  })

  useEffect(() => {
    fetchList({
      search: search || undefined,
      material_type: materialFilter !== 'all' ? materialFilter : undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
      page,
      pageSize,
    })
  }, [search, materialFilter, statusFilter, page, pageSize, fetchList])

  const { data: detail, loading: detailLoading, execute: fetchDetail } = useAction(getItemDetail)
  const { loading: importLoading, execute: runImport } = useAction(importItemsFromExcel)

  const handleSelectItem = (item: Item) => {
    setSelectedItemId(item.item_id)
    fetchDetail({ item_id: item.item_id })
  }

  const refreshList = (nextPage = page) => fetchList({
    search: search || undefined,
    material_type: materialFilter !== 'all' ? materialFilter : undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    page: nextPage,
    pageSize,
  })

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return
    if (importInputRef.current) importInputRef.current.value = ''
    setImportError(null)
    setImportSummary(null)

    if (file.size > MAX_IMPORT_SIZE) {
      setImportError(t('import_too_large', 'Excel file exceeds 25MB.'))
      return
    }

    const contentBase64 = await fileToBase64(file)
    const result = await runImport({ filename: file.name, contentBase64 })
    if (!result) {
      setImportError(t('import_failed', 'Import failed. Check server logs for details.'))
      return
    }

    setImportSummary(result)
    setPage(1)
    await refreshList(1)
  }

  const items = listData?.items ?? []
  const total = listData?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const pageStart = total === 0 ? 0 : (page - 1) * pageSize + 1
  const pageEnd = Math.min(total, page * pageSize)

  const handleSearchChange = (value: string) => {
    setSearch(value)
    setPage(1)
  }

  const handleMaterialFilterChange = (value: string) => {
    setMaterialFilter(value)
    setPage(1)
  }

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value)
    setPage(1)
  }

  const handlePageSizeChange = (value: string) => {
    setPageSize(Number(value))
    setPage(1)
  }

  const columns = useMemo<ErpColumnDef<Item>[]>(
    () => [
      {
        id: 'item_id',
        accessorKey: 'item_id',
        header: t('col_id', 'ID'),
        cell: ({ getValue }) => <span className="cell-mono">{String(getValue())}</span>,
        meta: { label: t('col_id', 'ID') },
      },
      {
        id: 'common_name',
        accessorKey: 'common_name',
        header: t('col_common_name', 'Common name'),
        cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
        meta: { label: t('col_common_name', 'Common name') },
      },
      {
        id: 'material_type',
        accessorKey: 'material_type',
        header: t('col_material', 'Material'),
        cell: ({ getValue }) => <span className="badge-status badge-blue">{String(getValue())}</span>,
        meta: { label: t('col_material', 'Material'), align: 'center' },
      },
      {
        id: 'thickness_mm',
        accessorKey: 'thickness_mm',
        header: t('col_thickness', 'Thickness (mm)'),
        cell: ({ getValue }) => <span className="cell-mono">{(getValue() as number | null)?.toFixed(2) ?? '-'}</span>,
        meta: { label: t('col_thickness', 'Thickness (mm)'), align: 'right' },
      },
      {
        id: 'full_width_cm',
        accessorKey: 'full_width_cm',
        header: t('col_width', 'Width (cm)'),
        cell: ({ getValue }) => <span className="cell-mono">{(getValue() as number | null) ?? '-'}</span>,
        meta: { label: t('col_width', 'Width (cm)'), align: 'right' },
      },
      {
        id: 'hs_code',
        accessorKey: 'hs_code',
        header: t('col_hs', 'HS code'),
        cell: ({ getValue }) => <span className="cell-mono">{String(getValue())}</span>,
        meta: { label: t('col_hs', 'HS code') },
      },
      {
        id: 'country_of_origin',
        accessorKey: 'country_of_origin',
        header: t('col_origin', 'Origin'),
        meta: { label: t('col_origin', 'Origin'), align: 'center' },
      },
      {
        id: 'status',
        accessorKey: 'status',
        header: t('col_status', 'Status'),
        cell: ({ getValue }) => {
          const v = (getValue() as string | null) ?? '-'
          return <span className={`badge-status ${STATUS_BADGE[v] ?? 'badge-gray'}`}>{v}</span>
        },
        meta: { label: t('col_status', 'Status'), align: 'center' },
      },
    ],
    [t],
  )

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{t('title', 'Item Master')}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{t('subtitle', 'Manage items, aliases and color variants')}</p>
        </div>
        <div className="flex gap-2">
          <button className="erp-btn-primary">{t('new_item', '+ Add item')}</button>
          <span className="erp-btn-secondary inline-flex items-center gap-1.5 text-xs pointer-events-none">
            {t('ai_parse_enabled', 'AI parse')}
          </span>
          <input
            ref={importInputRef}
            type="file"
            accept={EXCEL_ACCEPT}
            className="hidden"
            onChange={(event) => handleImportFile(event.target.files?.[0])}
          />
          <button
            type="button"
            className="erp-btn-secondary inline-flex items-center gap-1.5"
            disabled={importLoading}
            onClick={() => importInputRef.current?.click()}
          >
            {importLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            {importLoading ? t('importing_excel', 'Importing...') : t('import_excel', 'Import Excel')}
          </button>
          <button className="erp-btn-secondary">{t('export_excel', 'Export Excel')}</button>
        </div>
      </div>

      {(importSummary || importError) && (
        <div className={`card-elevated p-4 text-sm ${importError || (importSummary?.errors.length ?? 0) > 0 ? 'border-red-200 bg-red-50 text-danger' : 'border-green-200 bg-green-50 text-green-800'}`}>
          {importError ? (
            importError
          ) : importSummary ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="font-medium">
                {importSummary.errors.length > 0
                  ? t('import_done_with_errors', 'Excel import finished with errors')
                  : t('import_done', 'Excel import complete')}
              </span>
              <span>{t('import_items_count', 'Items: {n}', { n: importSummary.itemsImported })}</span>
              <span>{t('import_colors_count', 'Colors: {n}', { n: importSummary.colorsImported })}</span>
              <span>{t('import_aliases_count', 'Aliases: {n}', { n: importSummary.aliasesImported })}</span>
              <span>{t('import_skipped_count', 'Skipped: {n}', { n: importSummary.skippedRows })}</span>
              {importSummary.errors.length > 0 && <span>{importSummary.errors.join(', ')}</span>}
            </div>
          ) : null}
        </div>
      )}

      {listError && (
        <div className="card-elevated p-4 border-red-200 bg-red-50 text-danger text-sm">
          {t('error_load', 'Failed to load: {msg}', { msg: listError })}
          <button onClick={() => fetchList({})} className="ml-2 underline">{t('retry', 'Retry')}</button>
        </div>
      )}

      <div className="flex gap-5">
        <div className="flex-1 min-w-0">
          <ErpDataTable
            data={items}
            columns={columns}
            getRowId={(i) => i.item_id}
            onRowClick={handleSelectItem}
            getRowClassName={(i) => (selectedItemId === i.item_id ? 'bg-primary/5' : '')}
            searchPlaceholder={t('search_placeholder', 'Search by name/code...')}
            headerActions={
              <>
                <input
                  type="text"
                  placeholder={t('search_placeholder', 'Search by name/code...')}
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="erp-input flex-1 max-w-sm"
                />
                <select value={materialFilter} onChange={(e) => handleMaterialFilterChange(e.target.value)} className="erp-select">
                  {MATERIAL_OPTIONS.map((m) => (
                    <option key={m} value={m}>{m === 'all' ? t('filter_material', 'Material') : m}</option>
                  ))}
                </select>
                <select value={statusFilter} onChange={(e) => handleStatusFilterChange(e.target.value)} className="erp-select">
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s === 'all' ? t('filter_status', 'Status') : s}</option>
                  ))}
                </select>
                <select
                  value={pageSize}
                  onChange={(e) => handlePageSizeChange(e.target.value)}
                  className="erp-select"
                  aria-label={t('page_size_label', 'Rows per page')}
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>{t('page_size_option', '{n} rows', { n: size })}</option>
                  ))}
                </select>
              </>
            }
            enableGlobalSearch={false}
            labels={{
              empty: listLoading ? t('count_loading', 'Loading...') : t('empty_title', 'No items'),
              rowCount: (n) => t('count_total', '{n}', { n }),
            }}
            footerExtra={
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
                <span>
                  {listLoading
                    ? t('count_loading', 'Loading...')
                    : t('count_page_range', '{start}-{end} of {total}', { start: pageStart, end: pageEnd, total })}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="erp-btn-secondary h-8 px-3 text-xs"
                    disabled={listLoading || page <= 1}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                  >
                    {t('page_prev', 'Prev')}
                  </button>
                  <span className="min-w-16 text-center">
                    {t('page_indicator', '{page} / {totalPages}', { page, totalPages })}
                  </span>
                  <button
                    type="button"
                    className="erp-btn-secondary h-8 px-3 text-xs"
                    disabled={listLoading || page >= totalPages}
                    onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  >
                    {t('page_next', 'Next')}
                  </button>
                </div>
              </div>
            }
          />
        </div>

        {selectedItemId && (
          <div className="w-96 space-y-4 shrink-0">
            {detailLoading ? (
              <div className="card-elevated p-8 flex items-center justify-center text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                <span className="text-sm">{t('loading_text', 'Loading items...')}</span>
              </div>
            ) : detail ? (
              <>
                <div className="card-elevated p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">{t('detail_basic', 'Basic info')}</h3>
                    <button onClick={() => setSelectedItemId(null)} className="erp-btn-secondary h-6 px-2 text-[11px]">
                      {t('detail_close', 'Close')}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
                    <div><span className="text-muted-foreground">{t('col_id', 'ID')}:</span> <span className="cell-mono">{detail.item.item_id}</span></div>
                    <div><span className="text-muted-foreground">{t('col_material', 'Material')}:</span> <span className="badge-status badge-blue">{detail.item.material_type}</span></div>
                    <div className="col-span-2"><span className="text-muted-foreground">{t('col_common_name', 'Common name')}:</span> <span className="font-medium">{detail.item.common_name}</span></div>
                    <div><span className="text-muted-foreground">{t('detail_thickness', 'Thickness')}:</span> {detail.item.thickness_mm ?? '-'}mm</div>
                    <div><span className="text-muted-foreground">{t('detail_width', 'Width')}:</span> {detail.item.full_width_cm ?? '-'}cm</div>
                    <div><span className="text-muted-foreground">{t('detail_backing', 'Backing')}:</span> {detail.item.backing_type ?? '-'}</div>
                    <div><span className="text-muted-foreground">{t('col_origin', 'Origin')}:</span> {detail.item.country_of_origin}</div>
                    <div className="col-span-2"><span className="text-muted-foreground">{t('detail_composition', 'Composition')}:</span> {detail.item.composition ?? '-'}</div>
                    <div><span className="text-muted-foreground">{t('col_hs', 'HS code')}:</span> <span className="cell-mono">{detail.item.hs_code}</span></div>
                    <div><span className="text-muted-foreground">{t('col_status', 'Status')}:</span> <span className={`badge-status ${STATUS_BADGE[detail.item.status ?? ''] ?? 'badge-gray'}`}>{detail.item.status ?? '-'}</span></div>
                    <div><span className="text-muted-foreground">{t('detail_m_per_roll', 'M/roll')}:</span> {detail.item.m_per_roll ?? '-'}M</div>
                    <div><span className="text-muted-foreground">{t('detail_kg_per_roll', 'KG/roll')}:</span> {detail.item.kg_per_roll ?? '-'}kg</div>
                  </div>
                </div>

                <div className="card-elevated p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">{t('aliases_title', 'Aliases ({n})', { n: detail.aliases.length })}</h3>
                    <button className="text-xs text-primary hover:underline">{t('add_alias', '+ Add')}</button>
                  </div>
                  {detail.aliases.length === 0 ? (
                    <p className="text-xs text-muted-foreground">{t('no_aliases', 'No aliases yet')}</p>
                  ) : (
                    <div className="space-y-1.5">
                      {detail.aliases.map((alias) => (
                        <div key={alias.alias_id} className="flex items-center justify-between text-xs px-2.5 py-2 rounded-lg bg-muted/40">
                          <span className="cell-mono font-medium">{alias.alias_name ?? alias.alias_code ?? '-'}</span>
                          <div className="flex gap-1.5">
                            <span className="badge-status badge-blue">{alias.context_type}</span>
                            <span className="text-muted-foreground">{alias.context_id}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card-elevated p-4 space-y-2">
                  <h3 className="text-sm font-semibold">{t('colors_title', 'Colors ({n})', { n: detail.colors.length })}</h3>
                  {detail.colors.length === 0 ? (
                    <p className="text-xs text-muted-foreground">{t('no_colors', 'No colors yet')}</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {detail.colors.map((color) => (
                        <div key={color.color_id} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border bg-card text-xs">
                          <span className="font-medium">{color.color_name_en}</span>
                          {color.coach_p_code && <span className="text-muted-foreground cell-mono">{color.coach_p_code}</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}
