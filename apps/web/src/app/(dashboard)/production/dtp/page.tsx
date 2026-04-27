'use client'

import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'

interface InkRow {
  machine: string
  C: number
  M: number
  Y: number
  BK: number
  LC: number
  LM: number
  R: number
}

interface WasteRow {
  month_key: string
  ink_kg: number
  cartridge: number
  other_kg: number
}

const MOCK_INK: InkRow[] = [
  { machine: 'Machine 1', C: 0.15, M: 0.24, Y: 0.005, BK: 0.31, LC: 0.09, LM: 0.07, R: 0.18 },
  { machine: 'Machine 3', C: 0.33, M: 0.07, Y: 0.24, BK: 0.24, LC: 0.12, LM: 0.10, R: 0.05 },
  { machine: 'Machine 6', C: 0.39, M: 0.01, Y: 0.38, BK: 0.37, LC: 0.41, LM: 0.26, R: 0.45 },
  { machine: 'Machine 7', C: 0.21, M: 0.14, Y: 0.12, BK: 0.18, LC: 0.58, LM: 0.24, R: 0.12 },
]

const MOCK_WASTE: WasteRow[] = [
  { month_key: '01', ink_kg: 12.5, cartridge: 8, other_kg: 3.2 },
  { month_key: '02', ink_kg: 11.8, cartridge: 7, other_kg: 2.9 },
  { month_key: '03', ink_kg: 13.2, cartridge: 9, other_kg: 3.5 },
]

const INK_COLORS = ['C', 'M', 'Y', 'BK', 'LC', 'LM', 'R'] as const
const LOW_THRESHOLD = 0.05

export default function DTPPage() {
  const t = useT('dtp')

  const inkColumns: ErpColumnDef<InkRow>[] = [
    { id: 'machine', accessorKey: 'machine', header: t('col_machine', 'Printer'), cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>, meta: { label: t('col_machine', 'Printer') } },
    ...INK_COLORS.map<ErpColumnDef<InkRow>>((c) => ({
      id: c,
      accessorKey: c,
      header: c,
      cell: ({ getValue }) => {
        const v = Number(getValue())
        const isLow = v < LOW_THRESHOLD
        return (
          <span className={`font-mono ${isLow ? 'text-red-600 font-bold' : ''}`}>
            {v.toFixed(2)} {isLow && '⚠️'}
          </span>
        )
      },
      meta: { label: c, align: 'center' },
    })),
    {
      id: 'total',
      header: t('col_total_box', 'Total (box)'),
      cell: ({ row }) => {
        const total = INK_COLORS.reduce((s, c) => s + (row.original[c] as number), 0)
        return <span className="font-mono font-bold">{total.toFixed(2)}</span>
      },
      meta: { label: t('col_total_box', 'Total (box)'), align: 'right' },
    },
  ]

  const wasteColumns: ErpColumnDef<WasteRow>[] = [
    { id: 'month_key', accessorKey: 'month_key', header: t('col_month', 'Month'), meta: { label: t('col_month', 'Month') } },
    { id: 'ink_kg', accessorKey: 'ink_kg', header: t('col_ink_kg', 'Ink waste (kg)'), cell: ({ getValue }) => <span className="cell-mono">{Number(getValue())}</span>, meta: { label: t('col_ink_kg', 'Ink waste (kg)'), align: 'right' } },
    { id: 'cartridge', accessorKey: 'cartridge', header: t('col_cartridge', 'Cartridges'), cell: ({ getValue }) => <span className="cell-mono">{Number(getValue())}</span>, meta: { label: t('col_cartridge', 'Cartridges'), align: 'right' } },
    { id: 'other_kg', accessorKey: 'other_kg', header: t('col_other_kg', 'Other (kg)'), cell: ({ getValue }) => <span className="cell-mono">{Number(getValue())}</span>, meta: { label: t('col_other_kg', 'Other (kg)'), align: 'right' } },
    {
      id: 'total',
      header: t('col_total', 'Total'),
      cell: ({ row }) => (
        <span className="font-mono font-bold">
          {(row.original.ink_kg + row.original.other_kg).toFixed(1)}kg + {row.original.cartridge}
        </span>
      ),
      meta: { label: t('col_total', 'Total'), align: 'right' },
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title', 'DTP / Ink')}</h1>
      <p className="text-sm text-muted-foreground">{t('subtitle', 'VN Design team — SKS INTERNATIONAL CO., LTD.')}</p>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">{t('ink_stock', 'Ink stock (7 colors × 4 machines)')}</h2>
        <ErpDataTable
          data={MOCK_INK}
          columns={inkColumns}
          getRowId={(r) => r.machine}
          enableGlobalSearch={false}
          enableColumnVisibility={false}
          footerExtra={<p className="text-xs text-muted-foreground mt-1">{t('low_warning', '⚠️ Red cell = remaining < {threshold} box (order needed). Empty ink = DTP stop = production delay!', { threshold: LOW_THRESHOLD })}</p>}
        />
      </div>

      <div className="flex gap-3">
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('input_stock', 'Input ink stock')}</button>
        <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">{t('request_order', 'Request order')}</button>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">{t('waste_title', 'DTP waste (ESG)')}</h2>
        <ErpDataTable
          data={MOCK_WASTE}
          columns={wasteColumns}
          getRowId={(r) => r.month_key}
          enableGlobalSearch={false}
          enableColumnVisibility={false}
        />
      </div>
    </div>
  )
}
