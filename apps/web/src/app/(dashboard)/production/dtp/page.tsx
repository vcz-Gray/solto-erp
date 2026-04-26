'use client'

import { useTranslations } from 'next-intl'

const MOCK_INK = [
  { machine: 'Machine 1', C: 0.15, M: 0.24, Y: 0.005, BK: 0.31, LC: 0.09, LM: 0.07, R: 0.18 },
  { machine: 'Machine 3', C: 0.33, M: 0.07, Y: 0.24, BK: 0.24, LC: 0.12, LM: 0.10, R: 0.05 },
  { machine: 'Machine 6', C: 0.39, M: 0.01, Y: 0.38, BK: 0.37, LC: 0.41, LM: 0.26, R: 0.45 },
  { machine: 'Machine 7', C: 0.21, M: 0.14, Y: 0.12, BK: 0.18, LC: 0.58, LM: 0.24, R: 0.12 },
]

const MOCK_WASTE = [
  { month_key: '01', ink_kg: 12.5, cartridge: 8, other_kg: 3.2 },
  { month_key: '02', ink_kg: 11.8, cartridge: 7, other_kg: 2.9 },
  { month_key: '03', ink_kg: 13.2, cartridge: 9, other_kg: 3.5 },
]

const INK_COLORS = ['C', 'M', 'Y', 'BK', 'LC', 'LM', 'R'] as const
const LOW_THRESHOLD = 0.05

export default function DTPPage() {
  const t = useTranslations('dtp')

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title')}</h1>
      <p className="text-sm text-muted-foreground">{t('subtitle')}</p>

      <div>
        <h2 className="text-lg font-semibold mb-3">{t('ink_stock')}</h2>
        <div className="card-elevated overflow-x-auto">
          <table className="erp-table">
            <thead>
              <tr>
                <th className="text-left">{t('col_machine')}</th>
                {INK_COLORS.map((c) => (
                  <th key={c} className="text-center">{c}</th>
                ))}
                <th className="p-2 text-right font-bold">{t('col_total_box')}</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_INK.map((row) => {
                const total = INK_COLORS.reduce((s, c) => s + (row[c as keyof typeof row] as number), 0)
                return (
                  <tr key={row.machine}>
                    <td className="font-medium">{row.machine}</td>
                    {INK_COLORS.map((c) => {
                      const val = row[c as keyof typeof row] as number
                      const isLow = val < LOW_THRESHOLD
                      return (
                        <td key={c} className={`p-2 text-center font-mono ${isLow ? 'badge-red font-bold' : ''}`}>
                          {val.toFixed(2)}
                          {isLow && ' ⚠️'}
                        </td>
                      )
                    })}
                    <td className="p-2 text-right font-mono font-bold">{total.toFixed(2)}</td>
                  </tr>
                )
              })}
              <tr className="border-t bg-muted/30 font-bold">
                <td>{t('row_total')}</td>
                {INK_COLORS.map((c) => {
                  const total = MOCK_INK.reduce((s, row) => s + (row[c as keyof typeof row] as number), 0)
                  return <td key={c} className="p-2 text-center font-mono">{total.toFixed(2)}</td>
                })}
                <td className="text-right cell-mono">
                  {MOCK_INK.reduce((s, row) => s + INK_COLORS.reduce((ss, c) => ss + (row[c as keyof typeof row] as number), 0), 0).toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground mt-2">{t('low_warning', { threshold: LOW_THRESHOLD })}</p>
      </div>

      <div className="flex gap-3">
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('input_stock')}</button>
        <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">{t('request_order')}</button>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-3">{t('waste_title')}</h2>
        <div className="card-elevated">
          <table className="erp-table">
            <thead>
              <tr>
                <th className="text-left">{t('col_month')}</th>
                <th className="text-right">{t('col_ink_kg')}</th>
                <th className="text-right">{t('col_cartridge')}</th>
                <th className="text-right">{t('col_other_kg')}</th>
                <th className="p-2 text-right font-bold">{t('col_total')}</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_WASTE.map((w) => (
                <tr key={w.month_key}>
                  <td>{w.month_key}</td>
                  <td className="text-right cell-mono">{w.ink_kg}</td>
                  <td className="text-right cell-mono">{w.cartridge}</td>
                  <td className="text-right cell-mono">{w.other_kg}</td>
                  <td className="p-2 text-right font-mono font-bold">{(w.ink_kg + w.other_kg).toFixed(1)}kg + {w.cartridge}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
