'use client'

import { useTranslations } from 'next-intl'
import { MOCK_NC } from '@/lib/mock-data'
import { formatDate } from '@solto/shared'

export default function NCPage() {
  const t = useTranslations('nc')

  const openCount = MOCK_NC.filter((n) => n.status === 'OPEN').length
  const cpsPending = MOCK_NC.filter((n) => n.status === 'CPS_PENDING').length

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title')}</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_open')}</p>
          <p className="text-2xl font-bold text-red-600">{openCount}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_cps_pending')}</p>
          <p className="text-2xl font-bold text-yellow-600">{cpsPending}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_nc_rate')}</p>
          <p className="text-2xl font-bold">2.3%</p>
        </div>
      </div>

      <div className="flex gap-3">
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('register')}</button>
      </div>

      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-center">{t('col_status')}</th>
              <th className="text-left">{t('col_stage')}</th>
              <th className="text-left">{t('col_date')}</th>
              <th className="text-left">{t('col_brand')}</th>
              <th className="text-left">{t('col_partner')}</th>
              <th className="text-left">{t('col_item')}</th>
              <th className="text-left">{t('col_nc_code')}</th>
              <th className="text-right">{t('col_defective')}</th>
              <th className="text-right">{t('col_compensation')}</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_NC.map((nc) => (
              <tr key={nc.nc_id}>
                <td className="text-center">
                  <span className={`badge-status ${
                    nc.status === 'OPEN' ? 'badge-red' :
                    nc.status === 'CPS_PENDING' ? 'badge-yellow' :
                    'badge-green'
                  }`}>{nc.status}</span>
                </td>
                <td className="text-xs">{nc.nc_stage === 'PRE_SHIPMENT' ? t('stage_pre') : t('stage_post')}</td>
                <td className="text-xs">{formatDate(nc.called_out_date)}</td>
                <td>{nc.brand}</td>
                <td className="font-medium">{nc.sp_name}</td>
                <td>{nc.item_name}</td>
                <td>
                  <span className="px-1.5 py-0.5 rounded bg-muted text-xs">{nc.nc_code}</span>
                </td>
                <td className="text-right cell-mono">{nc.defective_qty_m}</td>
                <td className="text-right cell-mono">{nc.cps_qty_m}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
