'use client'

/**
 * B&S (매입매출) — D09 Screen 08 (D09e §4 보완)
 * 11컬럼 + 행 그룹핑 자동 소계 + 색상 토글 + line_type 분기 (TRADE/COST/DOMESTIC)
 */

import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useT } from '@/i18n/use-t'
import {
  ErpDataTable,
  type ErpColumnDef,
  type BulkAction,
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter, DateInput} from '@solto/ui'
import { formatCurrency, formatDate, formatNumber } from '@solto/shared'
import { CheckCircle2, Plus, Highlighter } from 'lucide-react'
import { getBuyingSelling, updateBsHighlight, addCostLine } from '@/actions/finance'
import { toast } from 'sonner'

interface BsRow {
  bs_id: number
  invoice_id: string | null
  bs_region: string
  brand: string
  factory_id: string | null
  item_id: string
  color_id: string | null
  qty_m: number
  thickness: string | null
  buying_amount: number
  buying_currency: string
  selling_amount: number
  selling_currency: string
  margin_amount: number | null
  margin_pct: number | null
  approval_status: string | null
  line_type: string | null
  special_flag: string | null
  special_note: string | null
  highlight_color: string | null
  etd: string | null
  invoices?: { invoice_id: string; invoice_number: string | null } | null
  items?: { common_name: string | null } | null
  factory?: { kr_display_name: string | null; legal_name: string | null } | null
}

const APPROVAL_COLORS: Record<string, string> = {
  DRAFT: 'badge-gray',
  SUBMITTED: 'badge-yellow',
  APPROVED: 'badge-green',
  REJECTED: 'badge-red',
}

export default function BSPage() {
  const t = useT('bs')
  const qc = useQueryClient()

  const [brandFilter, setBrandFilter] = useState('all')
  const [approvalFilter, setApprovalFilter] = useState('all')
  const [lineTypeFilter, setLineTypeFilter] = useState('all')
  const [highlightTarget, setHighlightTarget] = useState<BsRow | null>(null)
  const [costOpen, setCostOpen] = useState(false)

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ['bs', brandFilter, approvalFilter, lineTypeFilter],
    queryFn: async () => {
      const r = await getBuyingSelling({
        brand: brandFilter !== 'all' ? brandFilter : undefined,
        approval_status: approvalFilter !== 'all' ? approvalFilter : undefined,
        line_type: lineTypeFilter !== 'all' ? lineTypeFilter : undefined,
      })
      return Array.isArray(r) ? (r as unknown as BsRow[]) : []
    },
  })

  // INV NO. 그룹핑 + 소계 행 자동 삽입
  const groupedRows = useMemo(() => {
    const map = new Map<string, BsRow[]>()
    for (const r of rows) {
      const key = r.invoices?.invoice_number ?? r.invoice_id ?? '__nogroup__'
      const arr = map.get(key) ?? []
      arr.push(r)
      map.set(key, arr)
    }
    const flat: (BsRow & { __subtotal?: boolean })[] = []
    for (const [, group] of map) {
      flat.push(...group)
      if (group.length > 1) {
        const buy = group.reduce((s, r) => s + Number(r.buying_amount ?? 0), 0)
        const sell = group.reduce((s, r) => s + Number(r.selling_amount ?? 0), 0)
        const qty = group.reduce((s, r) => s + Number(r.qty_m ?? 0), 0)
        const sub: BsRow & { __subtotal?: boolean } = {
          bs_id: -1,
          invoice_id: group[0]?.invoice_id ?? null,
          bs_region: group[0]?.bs_region ?? '-',
          brand: group[0]?.brand ?? '-',
          factory_id: null,
          item_id: t('lbl_subtotal', '소계'),
          color_id: null,
          qty_m: qty,
          thickness: null,
          buying_amount: buy,
          buying_currency: group[0]?.buying_currency ?? 'KRW',
          selling_amount: sell,
          selling_currency: group[0]?.selling_currency ?? 'USD',
          margin_amount: null,
          margin_pct: null,
          approval_status: null,
          line_type: 'SUBTOTAL',
          special_flag: null,
          special_note: null,
          highlight_color: null,
          etd: null,
          invoices: group[0]?.invoices,
          items: { common_name: t('lbl_subtotal', '소계') },
          factory: null,
          __subtotal: true,
        }
        flat.push(sub)
      }
    }
    return flat
  }, [rows])

  const tradeRows = rows.filter((r) => r.line_type !== 'COST')
  const totalSelling = tradeRows.reduce((s, b) => s + Number(b.selling_amount ?? 0), 0)
  const totalBuying = tradeRows.reduce(
    (s, b) =>
      s + (b.buying_currency === 'KRW' ? Number(b.buying_amount ?? 0) / 1332 : Number(b.buying_amount ?? 0)),
    0,
  )
  const marginPct = totalSelling > 0 ? ((totalSelling - totalBuying) / totalSelling) * 100 : 0

  const highlightMut = useMutation({
    mutationFn: async (input: { bs_id: number; highlight_color: 'YELLOW' | 'RED' | null }) =>
      updateBsHighlight(input),
    onSuccess: () => {
      toast.success(t('highlight_updated', '강조 표시 변경됨'))
      qc.invalidateQueries({ queryKey: ['bs'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const columns: ErpColumnDef<BsRow & { __subtotal?: boolean }>[] = [
    {
      id: 'etd',
      accessorKey: 'etd',
      header: t('col_date', 'DATE'),
      cell: ({ getValue }) => {
        const v = getValue() as string | null
        return <span className="text-xs cell-mono">{v ? formatDate(v) : '-'}</span>
      },
      meta: { label: 'DATE', width: '90px' },
    },
    {
      id: 'inv_no',
      header: t('col_inv_no', 'INV NO.'),
      cell: ({ row }) => (
        <span className="text-xs cell-mono">
          {row.original.invoices?.invoice_number ?? row.original.invoice_id ?? '-'}
        </span>
      ),
      meta: { label: 'INV NO.', width: '120px' },
    },
    {
      id: 'item',
      header: t('col_item', 'ITEM'),
      cell: ({ row }) => {
        if (row.original.__subtotal) {
          return <span className="text-xs font-bold">{t('lbl_subtotal', '소계')}</span>
        }
        if (row.original.line_type === 'COST') {
          return (
            <span className="text-xs italic text-muted-foreground">
              {row.original.special_note ?? row.original.item_id}
            </span>
          )
        }
        return <span className="text-xs">{row.original.items?.common_name ?? row.original.item_id}</span>
      },
      meta: { label: 'ITEM', width: '180px' },
    },
    {
      id: 'thickness',
      accessorKey: 'thickness',
      header: t('col_thick', 'THICK.'),
      cell: ({ getValue }) => (
        <span className="text-xs cell-mono">{(getValue() as string | null) ?? '-'}</span>
      ),
      meta: { label: 'THICK.', width: '70px', align: 'center' },
    },
    {
      id: 'qty_m',
      accessorKey: 'qty_m',
      header: t('col_qty', "Q'TY"),
      cell: ({ getValue, row }) => {
        const v = Number(getValue())
        if (row.original.line_type === 'COST') return <span className="text-muted-foreground">-</span>
        return (
          <span className={`cell-mono text-xs ${row.original.__subtotal ? 'font-bold' : ''}`}>
            {formatNumber(v)}
          </span>
        )
      },
      meta: { label: "Q'TY", width: '80px', align: 'right' },
    },
    {
      id: 'factory',
      header: t('col_fac', 'FAC.'),
      cell: ({ row }) => {
        const v = row.original.factory?.kr_display_name ?? row.original.factory?.legal_name
        const isYellow = row.original.highlight_color === 'YELLOW'
        return (
          <span className={`text-xs ${isYellow ? 'bg-yellow-100 px-1 rounded' : ''}`}>{v ?? '-'}</span>
        )
      },
      meta: { label: 'FAC.', width: '120px' },
    },
    {
      id: 'buying',
      header: t('col_buying', 'BUYING'),
      cell: ({ row }) => (
        <span className={`cell-mono text-xs ${row.original.__subtotal ? 'font-bold' : ''}`}>
          {formatCurrency(Number(row.original.buying_amount), row.original.buying_currency as 'USD' | 'KRW')}
        </span>
      ),
      meta: { label: 'BUYING', width: '110px', align: 'right' },
    },
    {
      id: 'buyer',
      header: t('col_buyer', 'BUYER'),
      cell: ({ row }) => {
        if (row.original.line_type === 'DOMESTIC') {
          return <span className="badge-status badge-purple text-[10px]">{t('badge_g_domestic', 'G-code (국내)')}</span>
        }
        if (row.original.line_type === 'COST') return <span className="text-muted-foreground">-</span>
        return <span className="text-xs truncate block max-w-[120px]">SP</span>
      },
      meta: { label: 'BUYER', width: '120px' },
    },
    {
      id: 'selling',
      header: t('col_selling', 'SELLING'),
      cell: ({ row }) => {
        if (row.original.line_type === 'COST') return <span className="text-muted-foreground">-</span>
        if (row.original.line_type === 'DOMESTIC')
          return <span className="text-muted-foreground italic">KRW only</span>
        return (
          <span className={`cell-mono text-xs ${row.original.__subtotal ? 'font-bold' : ''}`}>
            {formatCurrency(Number(row.original.selling_amount), row.original.selling_currency as 'USD' | 'KRW')}
          </span>
        )
      },
      meta: { label: 'SELLING', width: '110px', align: 'right' },
    },
    {
      id: 'margin',
      header: t('col_margin', '%'),
      cell: ({ getValue, row }) => {
        if (row.original.__subtotal) return null
        const v = row.original.margin_pct
        if (v == null) return <span className="text-muted-foreground">-</span>
        return <span className="text-xs text-success">{Number(v).toFixed(1)}%</span>
      },
      meta: { label: 'Margin %', width: '70px', align: 'right' },
    },
    {
      id: 'approval',
      accessorKey: 'approval_status',
      header: t('col_approval', 'APV'),
      cell: ({ getValue, row }) => {
        if (row.original.__subtotal) return null
        const v = String(getValue() ?? 'DRAFT')
        return <span className={`badge-status ${APPROVAL_COLORS[v] ?? 'badge-gray'}`}>{v}</span>
      },
      meta: { label: 'Approval', width: '100px', align: 'center' },
    },
    {
      id: 'highlight',
      header: '',
      cell: ({ row }) => {
        if (row.original.__subtotal) return null
        return (
          <button
            type="button"
            onClick={() => setHighlightTarget(row.original)}
            className="text-xs text-muted-foreground hover:text-yellow-600"
            title={t('highlight_toggle', '강조 토글')}
          >
            <Highlighter className="size-3" />
          </button>
        )
      },
      meta: { label: '', width: '40px', align: 'center' },
    },
  ]

  const bulkActions: BulkAction<BsRow & { __subtotal?: boolean }>[] = [
    { label: t('request_approval', 'Request CEO approval'), icon: CheckCircle2, onClick: () => {} },
  ]

  const getRowClass = (row: BsRow & { __subtotal?: boolean }): string => {
    if (row.__subtotal) return 'bg-gray-100 font-semibold'
    if (row.highlight_color === 'RED') return 'bg-red-50'
    if (row.line_type === 'COST') return 'bg-blue-50/30 italic'
    if (row.line_type === 'DOMESTIC') return 'bg-purple-50/40'
    return ''
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title', 'B&S (Buying & Selling)')}</h1>
        <Button onClick={() => setCostOpen(true)} variant="outline">
          <Plus className="size-4" /> {t('add_cost', '비용 라인 추가')}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total_selling', 'Total selling (USD)')}</p>
          <p className="text-2xl font-bold">{formatCurrency(totalSelling, 'USD')}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total_buying', 'Total buying (USD eq.)')}</p>
          <p className="text-2xl font-bold">{formatCurrency(totalBuying, 'USD')}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_margin_amt', 'Margin')}</p>
          <p className="text-2xl font-bold text-success">
            {formatCurrency(totalSelling - totalBuying, 'USD')} ({marginPct.toFixed(1)}%)
          </p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_lines', 'Lines')}</p>
          <p className="text-sm mt-1">
            TRADE {rows.filter((r) => r.line_type !== 'COST' && r.line_type !== 'DOMESTIC').length} /{' '}
            COST {rows.filter((r) => r.line_type === 'COST').length} /{' '}
            DOM {rows.filter((r) => r.line_type === 'DOMESTIC').length}
          </p>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t('loading', 'Loading...')}</p>
      ) : (
        <ErpDataTable
                isLoading={isLoading}
          data={groupedRows}
          columns={columns}
          getRowId={(b) => String(b.bs_id)}
          getRowClassName={getRowClass}
          enableRowSelection
          bulkActions={bulkActions}
          headerActions={
            <>
              <select
                value={brandFilter}
                onChange={(e) => setBrandFilter(e.target.value)}
                className="erp-select"
              >
                <option value="all">{t('filter_brand', 'Brand')}</option>
                {['MK', 'COACH', 'KS', 'DOMESTIC'].map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
              <select
                value={lineTypeFilter}
                onChange={(e) => setLineTypeFilter(e.target.value)}
                className="erp-select"
              >
                <option value="all">{t('filter_line_type', 'Line Type')}</option>
                <option value="TRADE">TRADE</option>
                <option value="COST">COST</option>
                <option value="DOMESTIC">DOMESTIC</option>
              </select>
              <select
                value={approvalFilter}
                onChange={(e) => setApprovalFilter(e.target.value)}
                className="erp-select"
              >
                <option value="all">{t('filter_approval', 'Approval')}</option>
                {['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'].map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </>
          }
        />
      )}

      {/* 강조 토글 다이얼로그 */}
      <Dialog open={!!highlightTarget} onOpenChange={() => setHighlightTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('highlight_toggle', '강조 표시')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() =>
                highlightTarget &&
                highlightMut.mutate({ bs_id: highlightTarget.bs_id, highlight_color: 'YELLOW' })
              }
            >
              <span className="size-3 rounded bg-yellow-300 mr-2" />
              {t('highlight_yellow', 'FAC. 노란 강조')}
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() =>
                highlightTarget &&
                highlightMut.mutate({ bs_id: highlightTarget.bs_id, highlight_color: 'RED' })
              }
            >
              <span className="size-3 rounded bg-red-300 mr-2" />
              {t('highlight_red', '행 빨강 강조 (특수 처리)')}
            </Button>
            <Button
              variant="ghost"
              className="w-full justify-start"
              onClick={() =>
                highlightTarget &&
                highlightMut.mutate({ bs_id: highlightTarget.bs_id, highlight_color: null })
              }
            >
              {t('highlight_clear', '강조 제거')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 비용 라인 추가 */}
      <CostLineDialog open={costOpen} onClose={() => setCostOpen(false)} onSaved={() => qc.invalidateQueries({ queryKey: ['bs'] })} />
    </div>
  )
}

function CostLineDialog({
  open,
  onClose,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  onSaved: () => void
}) {
  const t = useT('bs')
  const [form, setForm] = useState<{
    invoice_id: string
    region: 'KR' | 'VN'
    brand: string
    cost_type: '택배비' | '수출용 파렛' | '부가세(SEA)' | '부가세(AIR)' | '통관비' | '기타'
    amount_krw: string
    etd: string
  }>({ invoice_id: '', region: 'KR', brand: 'MK', cost_type: '택배비', amount_krw: '', etd: '' })

  const submit = useMutation({
    mutationFn: async () =>
      addCostLine({
        invoice_id: form.invoice_id || null,
        bs_region: form.region,
        brand: form.brand,
        cost_type: form.cost_type,
        amount_krw: form.amount_krw ? Number(form.amount_krw) : null,
        etd: form.etd || null,
      }),
    onSuccess: () => {
      toast.success(t('cost_added', '비용 라인 추가'))
      onSaved()
      onClose()
    },
    onError: (e: Error) => toast.error(e.message),
  })

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('cost_line_title', '비용 라인 추가 (택배비/파렛/부가세)')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-2 text-xs">
          <label className="block">
            INV NO.
            <input
              value={form.invoice_id}
              onChange={(e) => setForm({ ...form, invoice_id: e.target.value })}
              className="erp-input w-full mt-1"
            />
          </label>
          <div className="grid grid-cols-3 gap-2">
            <label className="block">
              Region
              <select
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value as 'KR' | 'VN' })}
                className="erp-select w-full mt-1"
              >
                <option value="KR">KR</option>
                <option value="VN">VN</option>
              </select>
            </label>
            <label className="block">
              Brand
              <select
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="erp-select w-full mt-1"
              >
                <option>MK</option>
                <option>COACH</option>
                <option>KS</option>
                <option>DOMESTIC</option>
              </select>
            </label>
            <label className="block">
              Type
              <select
                value={form.cost_type}
                onChange={(e) =>
                  setForm({ ...form, cost_type: e.target.value as typeof form.cost_type })
                }
                className="erp-select w-full mt-1"
              >
                <option>택배비</option>
                <option>수출용 파렛</option>
                <option>부가세(SEA)</option>
                <option>부가세(AIR)</option>
                <option>통관비</option>
                <option>기타</option>
              </select>
            </label>
          </div>
          <label className="block">
            Amount (KRW)
            <input
              type="number"
              value={form.amount_krw}
              onChange={(e) => setForm({ ...form, amount_krw: e.target.value })}
              className="erp-input w-full mt-1"
            />
          </label>
          <label className="block">
            ETD
            <DateInput
              value={form.etd}
              onChange={(v) => setForm({ ...form, etd: v })}
              className="erp-input w-full mt-1"
            />
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('btn_cancel', '취소')}
          </Button>
          <Button onClick={() => submit.mutate()} disabled={submit.isPending}>
            {t('btn_add', '추가')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
