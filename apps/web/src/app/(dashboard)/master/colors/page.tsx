'use client'

import { useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { MOCK_ITEM_DETAILS } from '@/lib/mock-data'

interface ColorRow {
  id: string
  color_name: string
  color_code: string
  hex: string
  item_id: string
  item_name: string
  material_type: string
  approval_status: string | null
  expires_at: string | null
}

const ALL_COLORS: ColorRow[] = MOCK_ITEM_DETAILS.flatMap((item, i) =>
  item.colors.map((c, j) => ({
    id: `${i}-${j}-${c.color_code}`,
    color_name: c.color_name,
    color_code: c.color_code,
    hex: c.hex,
    item_id: item.item_id,
    item_name: item.common_name,
    material_type: item.material_type,
    approval_status: c.approval_status ?? null,
    expires_at: c.expires_at ?? null,
  })),
)

export default function MasterColorsPage() {
  const t = useT('master_colors')
  const searchParams = useSearchParams()
  const initialQuery = searchParams.get('q')?.toLowerCase().trim() ?? ''
  const itemId = searchParams.get('item_id')?.trim() ?? ''

  const colors = useMemo(() => {
    if (!initialQuery && !itemId) return ALL_COLORS
    return ALL_COLORS.filter((color) => {
      const matchesItem = itemId ? color.item_id === itemId : true
      const haystack = `${color.color_name} ${color.color_code} ${color.item_id} ${color.item_name}`.toLowerCase()
      const matchesQuery = initialQuery ? haystack.includes(initialQuery) : true
      return matchesItem && matchesQuery
    })
  }, [initialQuery, itemId])

  const validityKey = (s: string | null | undefined) =>
    s === 'CONFIRMED' ? 'valid_confirmed' :
    s === 'EXPIRING' ? 'valid_expiring' :
    s === 'EXPIRED' ? 'valid_expired' :
    'valid_unconfirmed'

  const columns: ErpColumnDef<ColorRow>[] = [
    {
      id: 'swatch',
      header: '',
      cell: ({ row }) => (
        <div className="w-6 h-6 rounded border" style={{ backgroundColor: row.original.hex }} />
      ),
      meta: { width: '40px', align: 'center' },
      enableSorting: false,
    },
    {
      id: 'color_name',
      accessorKey: 'color_name',
      header: t('col_name', 'Color name'),
      cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
      meta: { label: t('col_name', 'Color name') },
    },
    {
      id: 'color_code',
      accessorKey: 'color_code',
      header: t('col_code', 'Code'),
      cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span>,
      meta: { label: t('col_code', 'Code') },
    },
    {
      id: 'item_name',
      accessorKey: 'item_name',
      header: 'Item',
      meta: { label: 'Item' },
    },
    {
      id: 'material_type',
      accessorKey: 'material_type',
      header: 'Material',
      cell: ({ getValue }) => (
        <span className="badge-status badge-blue">{String(getValue())}</span>
      ),
      meta: { label: 'Material', align: 'center' },
    },
    {
      id: 'approval_status',
      accessorKey: 'approval_status',
      header: 'Validity',
      cell: ({ row }) => {
        const s = row.original.approval_status
        if (!s) return <span className="text-muted-foreground text-xs">-</span>
        return (
          <span
            className={`badge-status text-[10px] ${
              s === 'CONFIRMED' ? 'badge-green' :
              s === 'EXPIRING' ? 'badge-yellow' :
              s === 'EXPIRED' ? 'badge-red' : 'badge-gray'
            }`}
          >
            {t(validityKey(s))}
          </span>
        )
      },
      meta: { label: 'Validity', align: 'center' },
    },
    {
      id: 'expires_at',
      accessorKey: 'expires_at',
      header: 'Expires',
      cell: ({ getValue }) => {
        const v = getValue() as string | null
        return v ? <span className="text-xs">{v.slice(5)}</span> : <span className="text-muted-foreground">-</span>
      },
      meta: { label: 'Expires' },
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title', 'Color Master')}</h1>
        <div className="flex gap-2">
          <button className="erp-btn-primary">{t('new_color', '+ Add color')}</button>
          <button className="erp-btn-secondary">{t('export_excel', 'Export Excel')}</button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total_variants', 'Total color variants')}</p>
          <p className="text-2xl font-bold">{colors.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_unique', 'Unique color names')}</p>
          <p className="text-2xl font-bold">{new Set(colors.map((c) => c.color_name)).size}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_items', 'Linked items')}</p>
          <p className="text-2xl font-bold">{new Set(colors.map((c) => c.item_id)).size}</p>
        </div>
      </div>

      <ErpDataTable
        data={colors}
        columns={columns}
        getRowId={(c) => c.id}
        searchPlaceholder={t('search_placeholder', 'Search by name/code/item...')}
      />
    </div>
  )
}
