'use client'

import { useMemo, useState } from 'react'
import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { MOCK_BUSINESS_PARTNERS } from '@/lib/mock-data'

type Partner = (typeof MOCK_BUSINESS_PARTNERS)[number]

const BP_TYPE_OPTIONS = ['all', 'CUSTOMER', 'FACTORY'] as const
const COUNTRY_OPTIONS = ['all', 'KR', 'VN', 'KH', 'PH', 'CN'] as const
const BP_TYPE_COLORS: Record<string, string> = {
  CUSTOMER: 'badge-blue',
  FACTORY: 'badge-orange',
}

export default function MasterSuppliersPage() {
  const t = useT('master_suppliers')

  const [typeFilter, setTypeFilter] = useState('all')
  const [countryFilter, setCountryFilter] = useState('all')
  const [selectedBp, setSelectedBp] = useState<Partner | null>(null)

  const filtered = useMemo(
    () =>
      MOCK_BUSINESS_PARTNERS.filter((bp) => {
        if (typeFilter !== 'all' && bp.bp_type !== typeFilter) return false
        if (countryFilter !== 'all' && bp.country !== countryFilter) return false
        return true
      }),
    [typeFilter, countryFilter],
  )

  const columns = useMemo<ErpColumnDef<Partner>[]>(
    () => [
      { id: 'bp_id', accessorKey: 'bp_id', header: t('col_code', 'Code'), cell: ({ getValue }) => <span className="cell-mono">{String(getValue())}</span>, meta: { label: t('col_code', 'Code') } },
      { id: 'legal_name', accessorKey: 'legal_name', header: t('col_legal', 'Legal name'), meta: { label: t('col_legal', 'Legal name') } },
      { id: 'kr_display_name', accessorKey: 'kr_display_name', header: t('col_kr_name', 'KR display'), cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>, meta: { label: t('col_kr_name', 'KR display') } },
      {
        id: 'country',
        accessorKey: 'country',
        header: t('col_country', 'Country'),
        cell: ({ getValue }) => {
          const c = String(getValue())
          return (
            <span className={`badge-status ${c === 'KR' ? 'bg-blue-50 text-blue-700' : c === 'VN' ? 'bg-green-50 text-green-700' : 'badge-gray'}`}>
              {c}
            </span>
          )
        },
        meta: { label: t('col_country', 'Country'), align: 'center' },
      },
      {
        id: 'bp_type',
        accessorKey: 'bp_type',
        header: t('col_type', 'Type'),
        cell: ({ getValue }) => (
          <span className={`badge-status ${BP_TYPE_COLORS[String(getValue())] ?? 'bg-gray-100'}`}>
            {getValue() === 'CUSTOMER' ? t('type_customer', 'Customer') : t('type_factory', 'Factory')}
          </span>
        ),
        meta: { label: t('col_type', 'Type'), align: 'center' },
      },
      {
        id: 'payment_terms',
        accessorKey: 'payment_terms',
        header: t('col_payment', 'Payment'),
        cell: ({ getValue }) => <span className="text-xs">{(getValue() as string | null) ?? '-'}</span>,
        meta: { label: t('col_payment', 'Payment'), align: 'center' },
      },
      {
        id: 'brands',
        header: t('col_brand', 'Brand'),
        cell: ({ row }) => (
          <div className="flex gap-1">
            {(row.original.brands ?? []).map((b) => (
              <span key={b} className="px-1 py-0.5 rounded text-[10px] bg-muted">{b}</span>
            ))}
          </div>
        ),
        meta: { label: t('col_brand', 'Brand') },
      },
    ],
    [t],
  )

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title', 'Partners (SP)')}</h1>
        <div className="flex gap-2">
          <button className="erp-btn-primary">{t('new_supplier', '+ Add partner')}</button>
          <button className="erp-btn-secondary">{t('export_excel', 'Export Excel')}</button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total', 'Total partners')}</p>
          <p className="text-2xl font-bold">{MOCK_BUSINESS_PARTNERS.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_customer', 'Customers (SP)')}</p>
          <p className="text-2xl font-bold text-blue-600">{MOCK_BUSINESS_PARTNERS.filter((bp) => bp.bp_type === 'CUSTOMER').length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_factory', 'Factories')}</p>
          <p className="text-2xl font-bold text-orange-600">{MOCK_BUSINESS_PARTNERS.filter((bp) => bp.bp_type === 'FACTORY').length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_countries', 'Countries')}</p>
          <p className="text-2xl font-bold">{new Set(MOCK_BUSINESS_PARTNERS.map((bp) => bp.country)).size}</p>
        </div>
      </div>

      <div className="flex gap-6">
        <div className="flex-1 min-w-0">
          <ErpDataTable
            data={filtered}
            columns={columns}
            getRowId={(bp) => bp.bp_id}
            onRowClick={(bp) => setSelectedBp(bp)}
            getRowClassName={(bp) => (selectedBp?.bp_id === bp.bp_id ? 'bg-primary/5' : '')}
            searchPlaceholder={t('search_placeholder', 'Search by name/code...')}
            headerActions={
              <>
                <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="erp-select">
                  {BP_TYPE_OPTIONS.map((tt) => (
                    <option key={tt} value={tt}>
                      {tt === 'all' ? t('filter_type', 'Type') : tt === 'CUSTOMER' ? t('type_customer', 'Customer') : t('type_factory', 'Factory')}
                    </option>
                  ))}
                </select>
                <select value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)} className="erp-select">
                  {COUNTRY_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c === 'all' ? t('filter_country', 'Country') : c}</option>
                  ))}
                </select>
              </>
            }
            labels={{
              search: t('search_placeholder', 'Search by name/code...'),
              rowCount: (n) => t('count_total', 'Total {n}', { n }),
            }}
          />
        </div>

        {selectedBp && (
          <div className="w-80 space-y-4 shrink-0">
            <div className="card-elevated p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">{t('detail_title', 'Partner detail')}</h3>
                <button onClick={() => setSelectedBp(null)} className="text-xs text-muted-foreground hover:text-foreground">
                  {t('detail_close', 'Close')}
                </button>
              </div>
              <div className="space-y-2 text-xs">
                <div><span className="text-muted-foreground">{t('col_code', 'Code')}:</span> <span className="font-mono">{selectedBp.bp_id}</span></div>
                <div><span className="text-muted-foreground">{t('detail_legal', 'Legal name')}:</span> {selectedBp.legal_name}</div>
                <div><span className="text-muted-foreground">{t('detail_kr', 'KR display')}:</span> <span className="font-medium">{selectedBp.kr_display_name}</span></div>
                {'vn_display_name' in selectedBp && selectedBp.vn_display_name && (
                  <div><span className="text-muted-foreground">{t('detail_vn', 'VN display')}:</span> {selectedBp.vn_display_name}</div>
                )}
                <div><span className="text-muted-foreground">{t('col_country', 'Country')}:</span> {selectedBp.country}</div>
                <div>
                  <span className="text-muted-foreground">{t('col_type', 'Type')}:</span>{' '}
                  {selectedBp.bp_type === 'CUSTOMER' ? `${t('type_customer', 'Customer')} (SP)` : t('type_factory', 'Factory')}
                </div>
                {'parent_bp_id' in selectedBp && selectedBp.parent_bp_id && (
                  <div><span className="text-muted-foreground">{t('detail_parent', 'Parent group')}:</span> <span className="font-mono">{selectedBp.parent_bp_id}</span></div>
                )}
                {selectedBp.payment_terms && (
                  <div><span className="text-muted-foreground">{t('detail_payment', 'Payment terms')}:</span> {selectedBp.payment_terms}</div>
                )}
                {'factory_code' in selectedBp && selectedBp.factory_code && (
                  <div><span className="text-muted-foreground">{t('detail_factory_code', 'Factory code')}:</span> <span className="font-mono">{selectedBp.factory_code}</span></div>
                )}
              </div>
            </div>

            <div className="card-elevated p-4 space-y-2">
              <h3 className="text-sm font-semibold">{t('linked_title', 'Linked status')}</h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded bg-muted/30 p-2 text-center">
                  <p className="text-muted-foreground">{t('linked_active_orders', 'Active orders')}</p>
                  <p className="text-lg font-bold">3</p>
                </div>
                <div className="rounded bg-muted/30 p-2 text-center">
                  <p className="text-muted-foreground">{t('linked_receivable', 'Receivable')}</p>
                  <p className="text-lg font-bold text-yellow-600">$12.3K</p>
                </div>
                <div className="rounded bg-muted/30 p-2 text-center">
                  <p className="text-muted-foreground">{t('linked_nc', 'NC history')}</p>
                  <p className="text-lg font-bold">1</p>
                </div>
                <div className="rounded bg-muted/30 p-2 text-center">
                  <p className="text-muted-foreground">{t('linked_last_ship', 'Last ship')}</p>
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
