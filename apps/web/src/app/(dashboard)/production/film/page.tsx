'use client'

import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { formatDate, formatNumber } from '@solto/shared'

interface FilmQty {
  item: string
  connie: number
  reservation: number
  rmpo: number
  ordered: number
  blanket: number
  kr_stock: number
  vn_stock: number
}

interface FilmTransfer {
  id: number
  date: string
  item: string
  qty: number
  dest: string
  tracking: string
  status: string
  erica_inv: string
}

const MOCK_FILM_QTY: FilmQty[] = [
  { item: 'T-79788-88', connie: 3000, reservation: 2500, rmpo: 2000, ordered: 1800, blanket: 500, kr_stock: 200, vn_stock: 1000 },
  { item: 'T-84866-88', connie: 1500, reservation: 1200, rmpo: 1000, ordered: 800, blanket: 200, kr_stock: 100, vn_stock: 500 },
]

const MOCK_FILM_TRANSFERS: FilmTransfer[] = [
  { id: 1, date: '2026-04-10', item: 'T-79788-88', qty: 400, dest: 'VN', tracking: '10005218', status: 'SHIPPED', erica_inv: 'ST-26-0220' },
  { id: 2, date: '2026-04-12', item: 'T-84866-88', qty: 600, dest: 'KR', tracking: '10005219', status: 'RECEIVED', erica_inv: '' },
]

export default function FilmPage() {
  const t = useT('film')

  const qtyColumns: ErpColumnDef<FilmQty>[] = [
    { id: 'item', accessorKey: 'item', header: t('col_item', 'Item'), cell: ({ getValue }) => <span className="font-mono text-xs font-medium">{String(getValue())}</span>, meta: { label: t('col_item', 'Item') } },
    { id: 'connie', accessorKey: 'connie', header: t('col_connie', 'Connie'), cell: ({ getValue }) => <span className="cell-mono">{formatNumber(Number(getValue()))}</span>, meta: { label: t('col_connie', 'Connie'), align: 'right' } },
    { id: 'reservation', accessorKey: 'reservation', header: t('col_reservation', 'Reservation'), cell: ({ getValue }) => <span className="cell-mono">{formatNumber(Number(getValue()))}</span>, meta: { label: t('col_reservation', 'Reservation'), align: 'right' } },
    { id: 'rmpo', accessorKey: 'rmpo', header: t('col_rmpo', 'RMPO'), cell: ({ getValue }) => <span className="cell-mono">{formatNumber(Number(getValue()))}</span>, meta: { label: t('col_rmpo', 'RMPO'), align: 'right' } },
    { id: 'ordered', accessorKey: 'ordered', header: t('col_ordered', 'Ordered'), cell: ({ getValue }) => <span className="cell-mono">{formatNumber(Number(getValue()))}</span>, meta: { label: t('col_ordered', 'Ordered'), align: 'right' } },
    { id: 'blanket', accessorKey: 'blanket', header: t('col_blanket', 'Blanket'), cell: ({ getValue }) => <span className="cell-mono">{formatNumber(Number(getValue()))}</span>, meta: { label: t('col_blanket', 'Blanket'), align: 'right' } },
    { id: 'kr_stock', accessorKey: 'kr_stock', header: t('col_kr_stock', 'KR stock'), cell: ({ getValue }) => <span className="cell-mono">{formatNumber(Number(getValue()))}</span>, meta: { label: t('col_kr_stock', 'KR stock'), align: 'right' } },
    { id: 'vn_stock', accessorKey: 'vn_stock', header: t('col_vn_stock', 'VN stock'), cell: ({ getValue }) => <span className="cell-mono">{formatNumber(Number(getValue()))}</span>, meta: { label: t('col_vn_stock', 'VN stock'), align: 'right' } },
    {
      id: 'shortage',
      header: t('col_shortage', 'Shortage'),
      cell: ({ row }) => {
        const s = row.original.rmpo - row.original.ordered - row.original.kr_stock - row.original.vn_stock
        return s > 0 ? <span className="font-mono text-red-600 font-medium">{formatNumber(s)}</span> : <span className="text-muted-foreground">-</span>
      },
      meta: { label: t('col_shortage', 'Shortage'), align: 'right' },
    },
  ]

  const transferColumns: ErpColumnDef<FilmTransfer>[] = [
    { id: 'date', accessorKey: 'date', header: t('col_order_date', 'Order date'), cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>, meta: { label: t('col_order_date', 'Order date') } },
    { id: 'item', accessorKey: 'item', header: t('col_item', 'Item'), cell: ({ getValue }) => <span className="cell-mono">{String(getValue())}</span>, meta: { label: t('col_item', 'Item') } },
    { id: 'qty', accessorKey: 'qty', header: t('col_qty', 'Qty (m)'), cell: ({ getValue }) => <span className="cell-mono">{formatNumber(Number(getValue()))}</span>, meta: { label: t('col_qty', 'Qty (m)'), align: 'right' } },
    {
      id: 'dest',
      accessorKey: 'dest',
      header: t('col_dest', 'Dest.'),
      cell: ({ getValue }) => (
        <span className={`badge-status ${getValue() === 'VN' ? 'badge-green' : 'badge-blue'}`}>{String(getValue())}</span>
      ),
      meta: { label: t('col_dest', 'Dest.'), align: 'center' },
    },
    { id: 'tracking', accessorKey: 'tracking', header: t('col_tracking', 'Tracking #'), cell: ({ getValue }) => <span className="text-xs font-mono">{String(getValue())}</span>, meta: { label: t('col_tracking', 'Tracking #') } },
    {
      id: 'status',
      accessorKey: 'status',
      header: t('col_status', 'Status'),
      cell: ({ getValue }) => (
        <span className={`badge-status ${getValue() === 'RECEIVED' ? 'badge-green' : 'badge-yellow'}`}>{String(getValue())}</span>
      ),
      meta: { label: t('col_status', 'Status'), align: 'center' },
    },
    { id: 'erica_inv', accessorKey: 'erica_inv', header: t('col_erica', 'Erica INV'), cell: ({ getValue }) => <span className="text-xs font-mono">{String(getValue() || '-')}</span>, meta: { label: t('col_erica', 'Erica INV') } },
  ]

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title', 'Transfer Paper')}</h1>
        <div className="flex gap-3">
          <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('register_order', '+ Order film')}</button>
          <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">{t('register_transfer', 'Register transfer')}</button>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">{t('qty_status_title', '5-quantity status')}</h2>
        <ErpDataTable
          data={MOCK_FILM_QTY}
          columns={qtyColumns}
          getRowId={(f) => f.item}
          enableGlobalSearch={false}
          enableColumnVisibility={false}
          footerExtra={<p className="text-xs text-muted-foreground">{t('qty_legend', '※ Connie=Coach HQ requirement | Reservation=reserved | RMPO=confirmed PO | Ordered=Sunwoo Tech PO | Blanket=tentative')}</p>}
        />
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">{t('transfer_title', 'KR↔VN transfers')}</h2>
        <ErpDataTable
          data={MOCK_FILM_TRANSFERS}
          columns={transferColumns}
          getRowId={(t) => String(t.id)}
          enableGlobalSearch={false}
          enableColumnVisibility={false}
          footerExtra={<p className="text-xs text-muted-foreground">{t('transfer_legend', '※ Multiple CM# can be in one shipment | VN weekly, KR ad-hoc | order 4–5 weeks in advance')}</p>}
        />
      </div>
    </div>
  )
}
