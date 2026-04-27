'use client'

import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { formatDate } from '@solto/shared'

interface TestRow {
  id: number
  brand: string
  item: string
  color: string
  lab: string
  report: string
  abrasion: string | null
  bally: string | null
  tong: string | null
  crocking: string | null
  water: string | null
  phenollic: string | null
  overall: string
  date: string
}

const MOCK_TESTS: TestRow[] = [
  { id: 1, brand: 'MK', item: 'MK SIG SM', color: 'BROWN', lab: 'SGS', report: 'VNSL2405017768TX', abrasion: 'PASS', bally: 'PASS', tong: 'PASS', crocking: 'PASS', water: 'PASS', phenollic: null, overall: 'PASS', date: '2026-04-12' },
  { id: 2, brand: 'COACH', item: 'T-79788-88', color: 'P25888', lab: 'FULIN', report: 'FL26/01', abrasion: 'PASS', bally: 'PASS', tong: 'PASS', crocking: 'PASS', water: 'PASS', phenollic: 'PASS', overall: 'PASS', date: '2026-04-10' },
  { id: 3, brand: 'MK', item: 'MK SOLTO SAFFIANO 0.8mm', color: 'NAVY', lab: 'SGS', report: 'VNSL2405019922TX', abrasion: 'PASS', bally: 'FAIL', tong: 'PASS', crocking: 'PASS', water: 'PASS', phenollic: null, overall: 'FAIL', date: '2026-04-08' },
]

function TestCell({ result }: { result: string | null }) {
  if (!result) return <span className="text-muted-foreground text-xs">N/A</span>
  return (
    <span className={`text-xs font-medium ${result === 'PASS' ? 'text-green-600' : 'text-red-600'}`}>
      {result === 'PASS' ? '✅' : '❌'}
    </span>
  )
}

export default function TestsPage() {
  const t = useT('tests')

  const columns: ErpColumnDef<TestRow>[] = [
    {
      id: 'lab',
      accessorKey: 'lab',
      header: t('col_lab', 'Lab'),
      cell: ({ getValue }) => <span className="px-1.5 py-0.5 rounded bg-muted text-xs">{String(getValue())}</span>,
      meta: { label: t('col_lab', 'Lab') },
    },
    { id: 'brand', accessorKey: 'brand', header: t('col_brand', 'Brand'), meta: { label: t('col_brand', 'Brand') } },
    {
      id: 'item',
      accessorKey: 'item',
      header: t('col_item', 'Item'),
      cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
      meta: { label: t('col_item', 'Item') },
    },
    { id: 'color', accessorKey: 'color', header: t('col_color', 'Color'), meta: { label: t('col_color', 'Color') } },
    {
      id: 'report',
      accessorKey: 'report',
      header: t('col_report', 'Report #'),
      cell: ({ getValue }) => <span className="text-xs font-mono">{String(getValue())}</span>,
      meta: { label: t('col_report', 'Report #') },
    },
    { id: 'abrasion', accessorKey: 'abrasion', header: 'Abr', cell: ({ getValue }) => <TestCell result={getValue() as string | null} />, meta: { label: 'Abrasion', align: 'center' } },
    { id: 'bally', accessorKey: 'bally', header: 'Bal', cell: ({ getValue }) => <TestCell result={getValue() as string | null} />, meta: { label: 'Bally', align: 'center' } },
    { id: 'tong', accessorKey: 'tong', header: 'Ton', cell: ({ getValue }) => <TestCell result={getValue() as string | null} />, meta: { label: 'Tong', align: 'center' } },
    { id: 'crocking', accessorKey: 'crocking', header: 'Crk', cell: ({ getValue }) => <TestCell result={getValue() as string | null} />, meta: { label: 'Crocking', align: 'center' } },
    { id: 'water', accessorKey: 'water', header: 'Wat', cell: ({ getValue }) => <TestCell result={getValue() as string | null} />, meta: { label: 'Water', align: 'center' } },
    { id: 'phenollic', accessorKey: 'phenollic', header: 'Phe', cell: ({ getValue }) => <TestCell result={getValue() as string | null} />, meta: { label: 'Phenollic (VN)', align: 'center' } },
    {
      id: 'overall',
      accessorKey: 'overall',
      header: t('col_overall', 'Overall'),
      cell: ({ getValue }) => {
        const v = String(getValue())
        return (
          <span className={`text-xs font-bold ${v === 'PASS' ? 'text-green-600' : 'text-red-600'}`}>
            {v === 'PASS' ? '✅ PASS' : '❌ FAIL'}
          </span>
        )
      },
      meta: { label: t('col_overall', 'Overall'), align: 'center' },
    },
    {
      id: 'date',
      accessorKey: 'date',
      header: t('col_date', 'Date'),
      cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>,
      meta: { label: t('col_date', 'Date') },
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title', 'Test Results')}</h1>
        <div className="flex gap-3">
          <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('register_result', 'Register result')}</button>
          <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">{t('upload_pdf', 'Upload PDF (OCR)')}</button>
        </div>
      </div>

      <ErpDataTable
        data={MOCK_TESTS}
        columns={columns}
        getRowId={(row) => String(row.id)}
        getRowClassName={(row) => (row.overall === 'FAIL' ? 'bg-red-50' : '')}
        footerExtra={<p className="text-xs text-muted-foreground">{t('footer_note', '※ Phe (Phenollic Yellowing) is only performed for VN tests. Overall = PASS only if all items PASS.')}</p>}
      />
    </div>
  )
}
