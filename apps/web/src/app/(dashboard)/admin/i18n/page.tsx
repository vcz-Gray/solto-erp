'use client'

import { useState } from 'react'

const MOCK_I18N = [
  { key: 'menu.dashboard', ns: 'menu', ko: '대시보드', en: 'Dashboard', vi: 'Bảng điều khiển', zh_cn: '仪表盘' },
  { key: 'menu.weekly', ns: 'menu', ko: '통합 위클리', en: 'Weekly', vi: 'Hàng tuần', zh_cn: '周报' },
  { key: 'menu.orders', ns: 'menu', ko: '오더 관리', en: 'Orders', vi: 'Đơn hàng', zh_cn: '订单管理' },
  { key: 'menu.shipment', ns: 'menu', ko: '출하 관리', en: 'Shipment', vi: 'Quản lý xuất', zh_cn: '出货管理' },
  { key: 'field.quantity', ns: 'field', ko: '수량', en: 'Quantity', vi: 'Số lượng', zh_cn: '数量' },
  { key: 'field.price', ns: 'field', ko: '단가', en: 'Price', vi: 'Giá', zh_cn: '单价' },
  { key: 'status.draft', ns: 'status', ko: '임시저장', en: 'Draft', vi: 'Nháp', zh_cn: '草稿' },
  { key: 'status.shipped', ns: 'status', ko: '출하완료', en: 'Shipped', vi: 'Đã gửi', zh_cn: '已发货' },
]

const NAMESPACES = ['전체', 'menu', 'field', 'status', 'message', 'error']

export default function I18nPage() {
  const [nsFilter, setNsFilter] = useState('전체')
  const filtered = nsFilter === '전체' ? MOCK_I18N : MOCK_I18N.filter(t => t.ns === nsFilter)

  const total = MOCK_I18N.length
  const koCount = MOCK_I18N.filter(t => t.ko).length
  const enCount = MOCK_I18N.filter(t => t.en).length
  const viCount = MOCK_I18N.filter(t => t.vi).length
  const zhCount = MOCK_I18N.filter(t => t.zh_cn).length

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">언어 관리 (i18n)</h1>
        <div className="flex gap-3">
          <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">캐시 초기화 🔄</button>
          <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">Excel 내보내기 📥</button>
          <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">Excel 가져오기 📤</button>
          <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">+ 키 추가</button>
        </div>
      </div>

      {/* 번역 현황 */}
      <div className="flex gap-4 text-sm">
        <span>ko: <strong>{Math.round(koCount / total * 100)}%</strong> ({koCount}/{total})</span>
        <span>en: <strong>{Math.round(enCount / total * 100)}%</strong> ({enCount}/{total})</span>
        <span>vi: <strong>{Math.round(viCount / total * 100)}%</strong> ({viCount}/{total})</span>
        <span>zh_cn: <strong>{Math.round(zhCount / total * 100)}%</strong> ({zhCount}/{total})</span>
      </div>

      {/* 네임스페이스 필터 */}
      <div className="flex gap-1">
        {NAMESPACES.map(ns => (
          <button
            key={ns}
            onClick={() => setNsFilter(ns)}
            className={`px-3 py-1.5 text-sm rounded ${nsFilter === ns ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
          >{ns}</button>
        ))}
      </div>

      {/* 테이블 */}
      <div className="card-elevated overflow-x-auto">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="p-2 text-left w-48">키</th>
              <th className="text-left">한국어</th>
              <th className="text-left">English</th>
              <th className="text-left">Tiếng Việt</th>
              <th className="text-left">简体中文</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(t => (
              <tr key={t.key} className="">
                <td className="p-2 font-mono text-xs text-muted-foreground">{t.key}</td>
                <td className="">{t.ko}</td>
                <td className="">{t.en || <span className="text-red-400 text-xs">미번역</span>}</td>
                <td className="">{t.vi || <span className="text-red-400 text-xs">미번역</span>}</td>
                <td className="">{t.zh_cn || <span className="text-red-400 text-xs">미번역</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex gap-3">
        <button className="text-sm text-primary hover:underline">+ 언어 추가 (새 컬럼)</button>
      </div>
    </div>
  )
}
