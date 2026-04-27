'use client'

import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { MOCK_NC } from '@/lib/mock-data'
import { formatDate } from '@solto/shared'

type NC = (typeof MOCK_NC)[number]

export default function NCPage() {
  const t = useT('nc')

  const openCount = MOCK_NC.filter((n) => n.status === 'OPEN').length
  const cpsPending = MOCK_NC.filter((n) => n.status === 'CPS_PENDING').length

  const columns: ErpColumnDef<NC>[] = [
    {
      id: 'status',
      accessorKey: 'status',
      header: t('col_status', 'Status'),
      cell: ({ getValue }) => {
        const s = String(getValue())
        return (
          <span
            className={`badge-status ${
              s === 'OPEN' ? 'badge-red' : s === 'CPS_PENDING' ? 'badge-yellow' : 'badge-green'
            }`}
          >
            {s}
          </span>
        )
      },
      meta: { label: t('col_status', 'Status'), align: 'center' },
    },
    {
      id: 'nc_stage',
      accessorKey: 'nc_stage',
      header: t('col_stage', 'Stage'),
      cell: ({ getValue }) => (
        <span className="text-xs">{getValue() === 'PRE_SHIPMENT' ? t('stage_pre', 'Pre-shipment') : t('stage_post', 'Post-shipment')}</span>
      ),
      meta: { label: t('col_stage', 'Stage') },
    },
    {
      id: 'called_out_date',
      accessorKey: 'called_out_date',
      header: t('col_date', 'Date'),
      cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>,
      meta: { label: t('col_date', 'Date') },
    },
    { id: 'brand', accessorKey: 'brand', header: t('col_brand', 'Brand'), meta: { label: t('col_brand', 'Brand') } },
    {
      id: 'sp_name',
      accessorKey: 'sp_name',
      header: t('col_partner', 'Partner'),
      cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
      meta: { label: t('col_partner', 'Partner') },
    },
    { id: 'item_name', accessorKey: 'item_name', header: t('col_item', 'Item'), meta: { label: t('col_item', 'Item') } },
    {
      id: 'nc_code',
      accessorKey: 'nc_code',
      header: t('col_nc_code', 'NC code'),
      cell: ({ getValue }) => <span className="px-1.5 py-0.5 rounded bg-muted text-xs">{String(getValue())}</span>,
      meta: { label: t('col_nc_code', 'NC code') },
    },
    {
      id: 'defective_qty_m',
      accessorKey: 'defective_qty_m',
      header: t('col_defective', 'Defective (m)'),
      cell: ({ getValue }) => <span className="cell-mono">{Number(getValue())}</span>,
      meta: { label: t('col_defective', 'Defective (m)'), align: 'right' },
    },
    {
      id: 'cps_qty_m',
      accessorKey: 'cps_qty_m',
      header: t('col_compensation', 'Compensation (m)'),
      cell: ({ getValue }) => <span className="cell-mono">{Number(getValue())}</span>,
      meta: { label: t('col_compensation', 'Compensation (m)'), align: 'right' },
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title', 'NC Management')}</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_open', 'Open')}</p>
          <p className="text-2xl font-bold text-red-600">{openCount}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_cps_pending', 'Compensation pending')}</p>
          <p className="text-2xl font-bold text-yellow-600">{cpsPending}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_nc_rate', 'NC rate (this month)')}</p>
          <p className="text-2xl font-bold">2.3%</p>
        </div>
      </div>

      <div className="flex gap-3">
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('register', '+ Register NC')}</button>
      </div>

      <ErpDataTable
        data={MOCK_NC}
        columns={columns}
        getRowId={(n) => String(n.nc_id)}
      />
    </div>
  )
}
