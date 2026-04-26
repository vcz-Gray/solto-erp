'use client'

import { useTranslations } from 'next-intl'
import { formatNumber } from '@solto/shared'

const MOCK_ML = [
  { ml_id: 1, season: 'FA26', item: 'MK SIG SM', color: 'BROWN', factory: 'FULIN', remaining: 50, recolor: 'YES', target_season: 'FA27', status: 'ACTIVE' },
  { ml_id: 2, season: 'SP26', item: 'MK SOLTO SAFFIANO 0.8mm', color: 'NAVY', factory: '유성', remaining: 30, recolor: 'PENDING', target_season: null, status: 'ACTIVE' },
  { ml_id: 3, season: 'TR25', item: 'MK SIG MD', color: 'BLACK', factory: 'FULIN', remaining: 120, recolor: 'NO', target_season: null, status: 'ACTIVE' },
  { ml_id: 4, season: 'HO25', item: 'MK SOLTO CROSSGRAIN 1.0mm', color: 'ACORN', factory: 'FULIN', remaining: 0, recolor: 'YES', target_season: 'SP26', status: 'CONSUMED' },
]

export default function MLPage() {
  const t = useTranslations('ml_inventory')

  const totalML = MOCK_ML.filter((m) => m.status === 'ACTIVE').reduce((s, m) => s + m.remaining, 0)

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title')}</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total')}</p>
          <p className="text-2xl font-bold">{formatNumber(totalML)}m</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_consumption')}</p>
          <p className="text-2xl font-bold">78%</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_recolor_pending')}</p>
          <p className="text-2xl font-bold">{MOCK_ML.filter((m) => m.recolor === 'PENDING').length}</p>
        </div>
      </div>

      <div className="flex gap-3">
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('register')}</button>
        <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">{t('request_recolor')}</button>
      </div>

      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-center">{t('col_status')}</th>
              <th className="text-left">{t('col_season')}</th>
              <th className="text-left">{t('col_item')}</th>
              <th className="text-left">{t('col_color')}</th>
              <th className="text-left">{t('col_factory')}</th>
              <th className="text-right">{t('col_remaining')}</th>
              <th className="text-center">{t('col_recolor')}</th>
              <th className="text-left">{t('col_target_season')}</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_ML.map((ml) => (
              <tr key={ml.ml_id}>
                <td className="text-center">
                  <span className={`badge-status ${
                    ml.status === 'ACTIVE' ? 'badge-blue' :
                    ml.status === 'CONSUMED' ? 'badge-green' :
                    'badge-gray'
                  }`}>{ml.status}</span>
                </td>
                <td>{ml.season}</td>
                <td className="font-medium">{ml.item}</td>
                <td>{ml.color}</td>
                <td>{ml.factory}</td>
                <td className="text-right cell-mono">{formatNumber(ml.remaining)}</td>
                <td className="text-center">
                  {ml.recolor === 'YES' ? t('recolor_yes') : ml.recolor === 'NO' ? t('recolor_no') : t('recolor_pending')}
                </td>
                <td>{ml.target_season ?? '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border bg-muted/30 p-4 text-sm">
        <p className="font-semibold mb-2">{t('rules_title')}</p>
        <ul className="space-y-1 text-muted-foreground">
          <li>{t('rule_1')}</li>
          <li>{t('rule_2')}</li>
          <li>{t('rule_3')}</li>
          <li>{t('rule_4')}</li>
        </ul>
      </div>
    </div>
  )
}
