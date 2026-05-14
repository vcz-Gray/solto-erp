'use client'

/**
 * 아이템 Dossier — 개발이력 + STD + 테스트 + FDS 통합 조회
 * 원천: MKD-014 + INT-005 MK개발팀 #4
 * D09 정합: 사이드바 항목 없음. /development/std-list 행 클릭 또는 /development/trials 행 클릭으로 진입.
 */

import { useQuery } from '@tanstack/react-query'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useT } from '@/i18n/use-t'
import { PageHeader, KpiCard, Button, EmptyState } from '@solto/ui'
import { formatDate } from '@solto/shared'
import { getItemDossier } from '@/actions/dev-quality'
import { ArrowLeft, FileText, Palette, FlaskConical, BookOpen, Package, Send } from 'lucide-react'
import { useState } from 'react'

const TABS = [
  { key: 'standards', labelKey: 'tab_standards', labelKo: 'STD 이력', icon: FileText },
  { key: 'trials', labelKey: 'tab_trials', labelKo: '트라이얼', icon: Palette },
  { key: 'tests', labelKey: 'tab_tests', labelKo: '테스트', icon: FlaskConical },
  { key: 'fds', labelKey: 'tab_fds', labelKo: 'FDS', icon: BookOpen },
  { key: 'orders', labelKey: 'tab_orders', labelKo: '최근 오더', icon: Package },
  { key: 'std_cards', labelKey: 'tab_std_cards', labelKo: 'STD Card', icon: Send },
] as const

type TabKey = (typeof TABS)[number]['key']

const STATUS_BADGE: Record<string, string> = {
  PENDING: 'badge-yellow',
  SUBMITTED: 'badge-blue',
  APPROVED: 'badge-green',
  REJECTED: 'badge-red',
  EXPIRED: 'badge-gray',
  CARRY_OVER: 'badge-purple',
  OBSOLETE: 'badge-gray',
  MARKET_REF: 'badge-blue',
}

const TRIAL_STATUS_BADGE: Record<string, string> = {
  DROP_HOLD: 'badge-red',
  PENDING_TRIAL: 'badge-purple',
  SENT_OUT: 'badge-yellow',
  APPROVED: 'badge-green',
}

export default function ItemDossierPage() {
  const t = useT('dossier')
  const router = useRouter()
  const params = useParams<{ item_id: string }>()
  const search = useSearchParams()
  const itemId = decodeURIComponent(params.item_id)
  const colorFilter = search.get('color_id')          // MKD-014: 컬러로도 필터 가능
  const colorNameFilter = search.get('color_name')    // 컬러명 자유 텍스트 (color_id 미매핑 시)
  const [tab, setTab] = useState<TabKey>('standards')

  const { data, isLoading, error } = useQuery({
    queryKey: ['item-dossier', itemId],
    queryFn: async () => {
      const r = await getItemDossier({ item_id: itemId })
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
  })

  if (isLoading) {
    return <p className="p-6 text-sm text-muted-foreground">{t('loading', 'Loading...')}</p>
  }
  if (error || !data || !data.item) {
    return (
      <div className="p-6 space-y-3">
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="size-4" /> {t('back', '뒤로')}
        </Button>
        <EmptyState
          title={t('not_found', '아이템을 찾을 수 없습니다')}
          description={itemId}
        />
      </div>
    )
  }

  const item = data.item as {
    item_id: string
    common_name: string
    material_type: string
    thickness_mm: number | null
    weight_gsm: number | null
    backing_type: string | null
    composition: string | null
  }

  // MKD-014: 컬러로도 필터 — color_id 또는 color_name(자유 텍스트) 매칭
  const colorMatch = (r: Record<string, unknown>): boolean => {
    if (!colorFilter && !colorNameFilter) return true
    const cid = r.color_id as string | null | undefined
    const cv = r.color_variants as { color_name_en?: string | null } | null
    const cname = ((r.color_name_full as string | undefined) ?? cv?.color_name_en ?? (r.color_name as string | undefined) ?? (r.color as string | undefined) ?? '').toLowerCase()
    if (colorFilter && cid && cid === colorFilter) return true
    if (colorNameFilter && cname.includes(colorNameFilter.toLowerCase())) return true
    return false
  }

  const filtered = {
    standards: data.standards.filter((r) => colorMatch(r as Record<string, unknown>)),
    trials: data.trials.filter((r) => colorMatch(r as Record<string, unknown>)),
    tests: data.tests.filter((r) => colorMatch(r as Record<string, unknown>)),
    fds: data.fds,
    orders: data.orders.filter((r) => colorMatch(r as Record<string, unknown>)),
    std_cards: (data.std_cards as unknown as Array<Record<string, unknown>>).filter((r) => colorMatch(r)),
  }

  return (
    <div className="p-6 space-y-4">
      <Button variant="outline" size="sm" onClick={() => router.back()}>
        <ArrowLeft className="size-4" /> {t('back', '뒤로')}
      </Button>

      <PageHeader
        title={item.common_name}
        subtitle={
          <span className="font-mono text-xs">
            {item.item_id} · {item.material_type}
            {item.thickness_mm ? ` · ${item.thickness_mm}mm` : ''}
            {item.weight_gsm ? ` · ${item.weight_gsm}g` : ''}
            {item.backing_type ? ` · ${item.backing_type}` : ''}
            {(colorFilter || colorNameFilter) && (
              <span className="ml-2 px-1.5 py-0.5 rounded bg-blue-100 text-blue-700">
                color: {colorFilter ?? colorNameFilter}
                <button
                  type="button"
                  onClick={() => router.push(`/development/items/${encodeURIComponent(itemId)}/dossier`)}
                  className="ml-1 hover:underline"
                >
                  ×
                </button>
              </span>
            )}
          </span>
        }
      />

      <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
        {TABS.map((T) => {
          const Icon = T.icon
          const n = (filtered as Record<string, unknown[]>)[T.key]?.length ?? 0
          const active = tab === T.key
          return (
            <button
              key={T.key}
              onClick={() => setTab(T.key)}
              className={`rounded border p-3 text-left transition ${
                active ? 'border-primary bg-primary/5' : 'hover:bg-accent'
              }`}
            >
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Icon className="size-3" />
                {t(T.labelKey, T.labelKo)}
              </div>
              <p className="text-2xl font-bold mt-1">{n}</p>
            </button>
          )
        })}
      </div>

      <div className="rounded border bg-card p-4 min-h-[300px]">
        {tab === 'standards' && (
          <table className="w-full text-xs">
            <thead className="text-left text-muted-foreground border-b">
              <tr>
                <th className="p-2">{t('th_season', '시즌')}</th>
                <th className="p-2">{t('th_color', '컬러')}</th>
                <th className="p-2">{t('th_status', '상태')}</th>
                <th className="p-2">Trial</th>
                <th className="p-2">{t('th_approval_date', '승인일')}</th>
                <th className="p-2">L/DIP</th>
                <th className="p-2">Mill</th>
              </tr>
            </thead>
            <tbody>
              {filtered.standards.map((s) => {
                const r = s as Record<string, unknown>
                const cv = r.color_variants as { color_name_en: string | null } | null
                return (
                  <tr key={String(r.std_id)} className="border-b last:border-0">
                    <td className="p-2">{(r.season_code as string) ?? '-'}</td>
                    <td className="p-2">{(r.color_name_full as string) ?? cv?.color_name_en ?? String(r.color_id ?? '-')}</td>
                    <td className="p-2">
                      <span className={`badge-status ${STATUS_BADGE[String(r.status)] ?? 'badge-gray'} text-[10px]`}>
                        {String(r.status)}
                      </span>
                    </td>
                    <td className="p-2">{(r.trial_no as number | null) ?? '-'}</td>
                    <td className="p-2 cell-mono">{r.approval_date ? formatDate(String(r.approval_date)) : '-'}</td>
                    <td className="p-2">{(r.lab_dip_round as number | null) ?? '-'}</td>
                    <td className="p-2">{(r.mill as string) ?? '-'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}

        {tab === 'trials' && (
          <table className="w-full text-xs">
            <thead className="text-left text-muted-foreground border-b">
              <tr>
                <th className="p-2">{t('th_season', '시즌')}</th>
                <th className="p-2">{t('th_color', '컬러')}</th>
                <th className="p-2">Trial #</th>
                <th className="p-2">Status</th>
                <th className="p-2">Division</th>
                <th className="p-2">Approver</th>
                <th className="p-2">Date</th>
              </tr>
            </thead>
            <tbody>
              {filtered.trials.map((tr) => {
                const r = tr as Record<string, unknown>
                const cv = r.color_variants as { color_name_en: string | null } | null
                return (
                  <tr key={String(r.trial_id)} className="border-b last:border-0">
                    <td className="p-2">{String(r.season ?? '-')}</td>
                    <td className="p-2">{cv?.color_name_en ?? String(r.color_id ?? '-')}</td>
                    <td className="p-2">{(r.trial_number as number | null) ?? '-'}</td>
                    <td className="p-2">
                      <span className={`badge-status ${TRIAL_STATUS_BADGE[String(r.status_color ?? '')] ?? 'badge-gray'} text-[10px]`}>
                        {String(r.status_color ?? r.status ?? '-')}
                      </span>
                    </td>
                    <td className="p-2">{(r.division as string) ?? '-'}</td>
                    <td className="p-2">{(r.approver as string) ?? '-'}</td>
                    <td className="p-2 cell-mono">{r.created_at ? formatDate(String(r.created_at)) : '-'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}

        {tab === 'tests' && (
          <table className="w-full text-xs">
            <thead className="text-left text-muted-foreground border-b">
              <tr>
                <th className="p-2">{t('th_date', '날짜')}</th>
                <th className="p-2">Category</th>
                <th className="p-2">Brand</th>
                <th className="p-2">Result</th>
                <th className="p-2">Report</th>
              </tr>
            </thead>
            <tbody>
              {filtered.tests.map((tt) => {
                const r = tt as Record<string, unknown>
                return (
                  <tr key={String(r.test_id)} className="border-b last:border-0">
                    <td className="p-2 cell-mono">{r.test_date ? formatDate(String(r.test_date)) : '-'}</td>
                    <td className="p-2">{(r.test_category as string) ?? '-'}</td>
                    <td className="p-2">{(r.brand as string) ?? '-'}</td>
                    <td className="p-2">{(r.overall_result as string) ?? '-'}</td>
                    <td className="p-2 font-mono text-[10px]">{(r.report_no as string) ?? '-'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}

        {tab === 'fds' && (
          <table className="w-full text-xs">
            <thead className="text-left text-muted-foreground border-b">
              <tr>
                <th className="p-2">{t('th_season', '시즌')}</th>
                <th className="p-2">FOB</th>
                <th className="p-2">EX-FTY</th>
                <th className="p-2">Article</th>
              </tr>
            </thead>
            <tbody>
              {filtered.fds.map((f) => {
                const r = f as Record<string, unknown>
                return (
                  <tr key={String(r.fds_id)} className="border-b last:border-0">
                    <td className="p-2">{(r.valid_from_season as string) ?? '-'}</td>
                    <td className="p-2 cell-mono">{r.fob_price ? `$${r.fob_price}` : '-'}</td>
                    <td className="p-2 cell-mono">{r.ex_fty_price ? `$${r.ex_fty_price}` : '-'}</td>
                    <td className="p-2">{(r.article_name as string) ?? '-'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}

        {tab === 'orders' && (
          <table className="w-full text-xs">
            <thead className="text-left text-muted-foreground border-b">
              <tr>
                <th className="p-2">PO #</th>
                <th className="p-2">SP</th>
                <th className="p-2">Color</th>
                <th className="p-2">Qty (m)</th>
                <th className="p-2">Status</th>
                <th className="p-2">Date</th>
              </tr>
            </thead>
            <tbody>
              {filtered.orders.map((o) => {
                const r = o as Record<string, unknown>
                const bp = r.business_partners as { kr_display_name: string | null; legal_name: string | null } | null
                return (
                  <tr key={String(r.order_id)} className="border-b last:border-0">
                    <td className="p-2 font-mono text-[10px]">{String(r.po_number ?? '-')}</td>
                    <td className="p-2">{bp?.kr_display_name ?? bp?.legal_name ?? '-'}</td>
                    <td className="p-2">{String(r.color_id ?? '-')}</td>
                    <td className="p-2 cell-mono">{String(r.order_qty_m ?? 0)}</td>
                    <td className="p-2">{String(r.status ?? '-')}</td>
                    <td className="p-2 cell-mono">{r.order_date ? formatDate(String(r.order_date)) : '-'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}

        {tab === 'std_cards' && (
          <table className="w-full text-xs">
            <thead className="text-left text-muted-foreground border-b">
              <tr>
                <th className="p-2">Brand</th>
                <th className="p-2">CM #</th>
                <th className="p-2">Color</th>
                <th className="p-2">Status</th>
                <th className="p-2">Date Sent</th>
                <th className="p-2">Attn</th>
              </tr>
            </thead>
            <tbody>
              {filtered.std_cards.map((c) => {
                const r = c as Record<string, unknown>
                return (
                  <tr key={String(r.dist_id)} className="border-b last:border-0">
                    <td className="p-2">{String(r.brand ?? '-')}</td>
                    <td className="p-2 font-mono">{String(r.cm_code ?? '-')}</td>
                    <td className="p-2">{(r.color as string) ?? '-'}</td>
                    <td className="p-2">
                      <span className={`badge-status ${r.std_card_status === 'done' ? 'badge-green' : 'badge-yellow'} text-[10px]`}>
                        {String(r.std_card_status ?? '-')}
                      </span>
                    </td>
                    <td className="p-2 cell-mono">{r.date_sent ? formatDate(String(r.date_sent)) : '-'}</td>
                    <td className="p-2">{(r.attn_name as string) ?? '-'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}

        {(filtered as Record<string, unknown[]>)[tab]?.length === 0 && (
          <p className="text-center text-muted-foreground text-sm py-10">
            {t('empty', '데이터 없음')}
          </p>
        )}
      </div>
    </div>
  )
}
