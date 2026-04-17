'use client'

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
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">테스트 결과</h1>
        <div className="flex gap-3">
          <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">+ 결과 등록</button>
          <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">PDF 업로드 (OCR)</button>
        </div>
      </div>

      <div className="card-elevated overflow-x-auto">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-left">기관</th>
              <th className="text-left">브랜드</th>
              <th className="text-left">아이템</th>
              <th className="text-left">컬러</th>
              <th className="text-left">Report#</th>
              <th className="text-center" title="Abrasion Taber">Abr</th>
              <th className="text-center" title="Bally Flex">Bal</th>
              <th className="text-center" title="Tong Tear">Ton</th>
              <th className="text-center" title="Color Fastness Crocking">Crk</th>
              <th className="text-center" title="Color Fastness Water">Wat</th>
              <th className="text-center" title="Phenollic Yellowing (VN)">Phe</th>
              <th className="p-2 text-center font-bold">종합</th>
              <th className="text-left">날짜</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_TESTS.map(t => (
              <tr key={t.id} className={`border-t hover:bg-muted/30 ${t.overall === 'FAIL' ? 'bg-red-50' : ''}`}>
                <td className=""><span className="px-1.5 py-0.5 rounded bg-muted text-xs">{t.lab}</span></td>
                <td className="">{t.brand}</td>
                <td className="font-medium">{t.item}</td>
                <td className="">{t.color}</td>
                <td className="p-2 text-xs font-mono">{t.report}</td>
                <TestCell result={t.abrasion} />
                <TestCell result={t.bally} />
                <TestCell result={t.tong} />
                <TestCell result={t.crocking} />
                <TestCell result={t.water} />
                <TestCell result={t.phenollic} />
                <td className={`p-2 text-center font-bold ${t.overall === 'PASS' ? 'text-green-600' : 'text-red-600'}`}>
                  {t.overall === 'PASS' ? '✅ PASS' : '❌ FAIL'}
                </td>
                <td className="text-xs">{formatDate(t.date)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">※ Phe(Phenollic Yellowing) = VN 테스트에서만 수행. 종합 = 전 항목 PASS일 때만 PASS.</p>
    </div>
  )
}
