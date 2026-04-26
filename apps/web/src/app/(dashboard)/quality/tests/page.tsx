'use client'

import { useTranslations } from 'next-intl'
import { formatDate } from '@solto/shared'

const MOCK_TESTS = [
  { id: 1, brand: 'MK', item: 'MK SIG SM', color: 'BROWN', lab: 'SGS', report: 'VNSL2405017768TX', abrasion: 'PASS', bally: 'PASS', tong: 'PASS', crocking: 'PASS', water: 'PASS', phenollic: null, overall: 'PASS', date: '2026-04-12' },
  { id: 2, brand: 'COACH', item: 'T-79788-88', color: 'P25888', lab: 'FULIN', report: 'FL26/01', abrasion: 'PASS', bally: 'PASS', tong: 'PASS', crocking: 'PASS', water: 'PASS', phenollic: 'PASS', overall: 'PASS', date: '2026-04-10' },
  { id: 3, brand: 'MK', item: 'MK SOLTO SAFFIANO 0.8mm', color: 'NAVY', lab: 'SGS', report: 'VNSL2405019922TX', abrasion: 'PASS', bally: 'FAIL', tong: 'PASS', crocking: 'PASS', water: 'PASS', phenollic: null, overall: 'FAIL', date: '2026-04-08' },
]

function TestCell({ result }: { result: string | null }) {
  if (!result) return <td className="p-2 text-center text-muted-foreground text-xs">N/A</td>
  return (
    <td className={`p-2 text-center text-xs font-medium ${result === 'PASS' ? 'text-green-600' : 'text-red-600'}`}>
      {result === 'PASS' ? '✅' : '❌'}
    </td>
  )
}

export default function TestsPage() {
  const t = useTranslations('tests')

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <div className="flex gap-3">
          <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('register_result')}</button>
          <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">{t('upload_pdf')}</button>
        </div>
      </div>

      <div className="card-elevated overflow-x-auto">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-left">{t('col_lab')}</th>
              <th className="text-left">{t('col_brand')}</th>
              <th className="text-left">{t('col_item')}</th>
              <th className="text-left">{t('col_color')}</th>
              <th className="text-left">{t('col_report')}</th>
              <th className="text-center" title="Abrasion Taber">Abr</th>
              <th className="text-center" title="Bally Flex">Bal</th>
              <th className="text-center" title="Tong Tear">Ton</th>
              <th className="text-center" title="Color Fastness Crocking">Crk</th>
              <th className="text-center" title="Color Fastness Water">Wat</th>
              <th className="text-center" title="Phenollic Yellowing (VN)">Phe</th>
              <th className="p-2 text-center font-bold">{t('col_overall')}</th>
              <th className="text-left">{t('col_date')}</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_TESTS.map((row) => (
              <tr key={row.id} className={`border-t hover:bg-muted/30 ${row.overall === 'FAIL' ? 'bg-red-50' : ''}`}>
                <td><span className="px-1.5 py-0.5 rounded bg-muted text-xs">{row.lab}</span></td>
                <td>{row.brand}</td>
                <td className="font-medium">{row.item}</td>
                <td>{row.color}</td>
                <td className="p-2 text-xs font-mono">{row.report}</td>
                <TestCell result={row.abrasion} />
                <TestCell result={row.bally} />
                <TestCell result={row.tong} />
                <TestCell result={row.crocking} />
                <TestCell result={row.water} />
                <TestCell result={row.phenollic} />
                <td className={`p-2 text-center font-bold ${row.overall === 'PASS' ? 'text-green-600' : 'text-red-600'}`}>
                  {row.overall === 'PASS' ? '✅ PASS' : '❌ FAIL'}
                </td>
                <td className="text-xs">{formatDate(row.date)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">{t('footer_note')}</p>
    </div>
  )
}
