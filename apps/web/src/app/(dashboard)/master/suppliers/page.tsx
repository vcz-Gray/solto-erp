'use client'

import { useState, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { MOCK_BUSINESS_PARTNERS } from '@/lib/mock-data'

const BP_TYPE_OPTIONS = ['all', 'CUSTOMER', 'FACTORY'] as const
const COUNTRY_OPTIONS = ['all', 'KR', 'VN', 'KH', 'PH', 'CN'] as const

const BP_TYPE_COLORS: Record<string, string> = {
  CUSTOMER: 'badge-blue',
  FACTORY: 'badge-orange',
}

export default function MasterSuppliersPage() {
  const t = useTranslations('master_suppliers')

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [countryFilter, setCountryFilter] = useState('all')
  const [selectedBp, setSelectedBp] = useState<typeof MOCK_BUSINESS_PARTNERS[number] | null>(null)

  const filtered = useMemo(
    () =>
      MOCK_BUSINESS_PARTNERS.filter((bp) => {
        if (typeFilter !== 'all' && bp.bp_type !== typeFilter) return false
        if (countryFilter !== 'all' && bp.country !== countryFilter) return false
        if (search) {
          const s = search.toLowerCase()
          return bp.legal_name.toLowerCase().includes(s) ||
            bp.kr_display_name.toLowerCase().includes(s) ||
            bp.bp_id.toLowerCase().includes(s)
        }
        return true
      }),
    [search, typeFilter, countryFilter],
  )

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <div className="flex gap-2">
          <button className="erp-btn-primary">{t('new_supplier')}</button>
          <button className="erp-btn-secondary">{t('export_excel')}</button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total')}</p>
          <p className="text-2xl font-bold">{MOCK_BUSINESS_PARTNERS.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_customer')}</p>
          <p className="text-2xl font-bold text-blue-600">{MOCK_BUSINESS_PARTNERS.filter((bp) => bp.bp_type === 'CUSTOMER').length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_factory')}</p>
          <p className="text-2xl font-bold text-orange-600">{MOCK_BUSINESS_PARTNERS.filter((bp) => bp.bp_type === 'FACTORY').length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_countries')}</p>
          <p className="text-2xl font-bold">{new Set(MOCK_BUSINESS_PARTNERS.map((bp) => bp.country)).size}</p>
        </div>
      </div>

      <div className="flex gap-2 items-center">
        <div className="relative flex-1 max-w-sm">
          <input
            type="text"
            placeholder={t('search_placeholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="erp-input w-full"
          />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="erp-select">
          {BP_TYPE_OPTIONS.map((tt) => (
            <option key={tt} value={tt}>
              {tt === 'all' ? t('filter_type') : tt === 'CUSTOMER' ? t('type_customer') : t('type_factory')}
            </option>
          ))}
        </select>
        <select value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)} className="erp-select">
          {COUNTRY_OPTIONS.map((c) => (
            <option key={c} value={c}>{c === 'all' ? t('filter_country') : c}</option>
          ))}
        </select>
        <span className="text-xs text-muted-foreground ml-2">{t('count_total', { n: filtered.length })}</span>
      </div>

      <div className="flex gap-6">
        <div className="flex-1 card-elevated overflow-x-auto">
          <table className="erp-table">
            <thead>
              <tr>
                <th className="text-left">{t('col_code')}</th>
                <th className="text-left">{t('col_legal')}</th>
                <th className="text-left">{t('col_kr_name')}</th>
                <th className="text-center">{t('col_country')}</th>
                <th className="text-center">{t('col_type')}</th>
                <th className="text-center">{t('col_payment')}</th>
                <th className="text-left">{t('col_brand')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((bp) => (
                <tr
                  key={bp.bp_id}
                  className={`border-t cursor-pointer transition-colors ${
                    selectedBp?.bp_id === bp.bp_id ? 'bg-primary/5' : 'hover:bg-muted/30'
                  }`}
                  onClick={() => setSelectedBp(bp)}
                >
                  <td className="cell-mono">{bp.bp_id}</td>
                  <td>{bp.legal_name}</td>
                  <td className="font-medium">{bp.kr_display_name}</td>
                  <td className="text-center">
                    <span className={`badge-status ${
                      bp.country === 'KR' ? 'bg-blue-50 text-blue-700' :
                      bp.country === 'VN' ? 'bg-green-50 text-green-700' :
                      'badge-gray'
                    }`}>
                      {bp.country}
                    </span>
                  </td>
                  <td className="text-center">
                    <span className={`badge-status ${BP_TYPE_COLORS[bp.bp_type] ?? 'bg-gray-100'}`}>
                      {bp.bp_type === 'CUSTOMER' ? t('type_customer') : t('type_factory')}
                    </span>
                  </td>
                  <td className="text-center text-xs">{bp.payment_terms ?? '-'}</td>
                  <td>
                    <div className="flex gap-1">
                      {(bp.brands ?? []).map((b) => (
                        <span key={b} className="px-1 py-0.5 rounded text-[10px] bg-muted">{b}</span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selectedBp && (
          <div className="w-80 space-y-4 shrink-0">
            <div className="card-elevated p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">{t('detail_title')}</h3>
                <button onClick={() => setSelectedBp(null)} className="text-xs text-muted-foreground hover:text-foreground">{t('detail_close')}</button>
              </div>
              <div className="space-y-2 text-xs">
                <div><span className="text-muted-foreground">{t('col_code')}:</span> <span className="font-mono">{selectedBp.bp_id}</span></div>
                <div><span className="text-muted-foreground">{t('detail_legal')}:</span> {selectedBp.legal_name}</div>
                <div><span className="text-muted-foreground">{t('detail_kr')}:</span> <span className="font-medium">{selectedBp.kr_display_name}</span></div>
                {'vn_display_name' in selectedBp && selectedBp.vn_display_name && (
                  <div><span className="text-muted-foreground">{t('detail_vn')}:</span> {selectedBp.vn_display_name}</div>
                )}
                <div><span className="text-muted-foreground">{t('col_country')}:</span> {selectedBp.country}</div>
                <div><span className="text-muted-foreground">{t('col_type')}:</span> {selectedBp.bp_type === 'CUSTOMER' ? t('type_customer') + ' (SP)' : t('type_factory')}</div>
                {'parent_bp_id' in selectedBp && selectedBp.parent_bp_id && (
                  <div><span className="text-muted-foreground">{t('detail_parent')}:</span> <span className="font-mono">{selectedBp.parent_bp_id}</span></div>
                )}
                {selectedBp.payment_terms && (
                  <div><span className="text-muted-foreground">{t('detail_payment')}:</span> {selectedBp.payment_terms}</div>
                )}
                {'factory_code' in selectedBp && selectedBp.factory_code && (
                  <div><span className="text-muted-foreground">{t('detail_factory_code')}:</span> <span className="font-mono">{selectedBp.factory_code}</span></div>
                )}
              </div>
            </div>

            <div className="card-elevated p-4 space-y-2">
              <h3 className="text-sm font-semibold">{t('linked_title')}</h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded bg-muted/30 p-2 text-center">
                  <p className="text-muted-foreground">{t('linked_active_orders')}</p>
                  <p className="text-lg font-bold">3</p>
                </div>
                <div className="rounded bg-muted/30 p-2 text-center">
                  <p className="text-muted-foreground">{t('linked_receivable')}</p>
                  <p className="text-lg font-bold text-yellow-600">$12.3K</p>
                </div>
                <div className="rounded bg-muted/30 p-2 text-center">
                  <p className="text-muted-foreground">{t('linked_nc')}</p>
                  <p className="text-lg font-bold">1</p>
                </div>
                <div className="rounded bg-muted/30 p-2 text-center">
                  <p className="text-muted-foreground">{t('linked_last_ship')}</p>
                  <p className="text-lg font-bold">04/10</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
