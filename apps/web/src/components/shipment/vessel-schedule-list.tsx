'use client'

/**
 * Vessel Schedule 리스트 위젯 — D09e §2.1
 * CUT OFF 일정 표시 + Tet 자동 강조 + 카톡 입력 폼
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@solto/ui'
import { useT } from '@/i18n/use-t'
import { formatDate } from '@solto/shared'
import { getVesselSchedule, submitVesselInbox } from '@/actions/logistics'
import { toast } from 'sonner'
import { Plus, Ship } from 'lucide-react'

interface VesselRow {
  vessel_schedule_id: number
  destination_code: string | null
  vessel_name: string | null
  voyage_no: string | null
  direct_flag: boolean | null
  pol_code: string | null
  etd_pol: string | null
  eta_pod: string | null
  cfs_cutoff_at: string | null
  cy_cutoff_at: string | null
  si_vgm_cutoff_at: string | null
  forwarder_id: string | null
  tet_phase: string | null
  holiday_note: string | null
  local_note: string | null
  source: string | null
  business_partners?: { kr_display_name: string | null; legal_name: string | null } | null
}

function isCutoffSoon(at: string | null): { soon: boolean; expired: boolean } {
  if (!at) return { soon: false, expired: false }
  const t = new Date(at).getTime()
  const now = Date.now()
  return { soon: t - now < 86400_000 && t - now > 0, expired: t < now }
}

export function VesselScheduleList() {
  const t = useT('shipment')
  const qc = useQueryClient()
  const [destFilter, setDestFilter] = useState<string>('all')
  const [tetFilter, setTetFilter] = useState<string>('all')
  const [inboxOpen, setInboxOpen] = useState(false)

  const { data: vessels = [] } = useQuery({
    queryKey: ['vessel-schedule', destFilter, tetFilter],
    queryFn: async () => {
      const r = await getVesselSchedule({
        destination_code: destFilter !== 'all' ? destFilter : undefined,
        tet_phase: tetFilter !== 'all' ? tetFilter : undefined,
      })
      return Array.isArray(r) ? (r as unknown as VesselRow[]) : []
    },
  })

  return (
    <div className="rounded-lg border bg-card">
      <header className="flex items-center justify-between p-3 border-b gap-2">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Ship className="size-4" />
          {t('vessel_schedule', 'Vessel Schedule (CUT OFF)')}
        </h3>
        <div className="flex items-center gap-2">
          <select
            value={destFilter}
            onChange={(e) => setDestFilter(e.target.value)}
            className="erp-select"
          >
            <option value="all">{t('all_dest', 'All destinations')}</option>
            <option value="MAA">MAA (Chennai)</option>
            <option value="CGP">CGP (Chittagong)</option>
            <option value="MNL">MNL (Manila)</option>
          </select>
          <select
            value={tetFilter}
            onChange={(e) => setTetFilter(e.target.value)}
            className="erp-select"
          >
            <option value="all">{t('all_tet', 'All Tet')}</option>
            <option value="BEFORE_TET">Before Tet</option>
            <option value="AFTER_TET">After Tet</option>
            <option value="NORMAL">Normal</option>
          </select>
          <Button size="sm" onClick={() => setInboxOpen(true)}>
            <Plus className="size-4" />
            {t('add_from_kakao', '카톡 입력')}
          </Button>
        </div>
      </header>

      <table className="w-full text-xs">
        <thead className="bg-muted/30">
          <tr>
            <th className="text-left p-2">Dest</th>
            <th className="text-left p-2">Vessel / Voy</th>
            <th className="text-left p-2">POL</th>
            <th className="text-left p-2">ETD</th>
            <th className="text-left p-2">ETA</th>
            <th className="text-left p-2">CFS Cutoff (LCL)</th>
            <th className="text-left p-2">CY Cutoff (FCL)</th>
            <th className="text-left p-2">FWD</th>
            <th className="text-left p-2">Tet</th>
          </tr>
        </thead>
        <tbody>
          {vessels.map((v) => {
            const cfs = isCutoffSoon(v.cfs_cutoff_at)
            const cy = isCutoffSoon(v.cy_cutoff_at)
            const isTet = v.tet_phase && v.tet_phase !== 'NORMAL'
            return (
              <tr key={v.vessel_schedule_id} className={`border-t ${isTet ? 'bg-orange-50/40' : ''}`}>
                <td className="p-2 font-mono">{v.destination_code ?? '-'}</td>
                <td className="p-2">
                  <span className="font-medium">{v.vessel_name ?? '-'}</span>
                  {v.voyage_no && <span className="ml-1 font-mono text-muted-foreground">{v.voyage_no}</span>}
                  {v.direct_flag && <span className="ml-1 text-[10px] text-green-700">(Direct)</span>}
                </td>
                <td className="p-2">{v.pol_code ?? '-'}</td>
                <td className="p-2 cell-mono">{v.etd_pol ? formatDate(v.etd_pol) : '-'}</td>
                <td className="p-2 cell-mono">{v.eta_pod ? formatDate(v.eta_pod) : '-'}</td>
                <td className={`p-2 cell-mono ${cfs.expired ? 'text-red-600 line-through' : cfs.soon ? 'text-red-600 font-bold' : ''}`}>
                  {v.cfs_cutoff_at ? new Date(v.cfs_cutoff_at).toLocaleString() : '-'}
                </td>
                <td className={`p-2 cell-mono ${cy.expired ? 'text-red-600 line-through' : cy.soon ? 'text-red-600 font-bold' : ''}`}>
                  {v.cy_cutoff_at ? new Date(v.cy_cutoff_at).toLocaleString() : '-'}
                </td>
                <td className="p-2 truncate max-w-[120px]">
                  {v.business_partners?.kr_display_name ?? v.business_partners?.legal_name ?? '-'}
                </td>
                <td className="p-2">
                  {isTet && (
                    <span className="badge-status badge-orange text-[10px]">{v.tet_phase}</span>
                  )}
                </td>
              </tr>
            )
          })}
          {vessels.length === 0 && (
            <tr>
              <td colSpan={9} className="p-6 text-center text-muted-foreground text-xs">
                {t('no_vessels', '항해 일정이 없습니다. 카톡 입력으로 등록하세요.')}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <KakaoInboxDialog
        open={inboxOpen}
        onClose={() => setInboxOpen(false)}
        onSuccess={() => {
          qc.invalidateQueries({ queryKey: ['vessel-schedule'] })
          setInboxOpen(false)
        }}
      />
    </div>
  )
}

interface KakaoProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
}

function KakaoInboxDialog({ open, onClose, onSuccess }: KakaoProps) {
  const t = useT('shipment')
  const [text, setText] = useState('')

  const submit = useMutation({
    mutationFn: async () => submitVesselInbox({ raw_text: text }),
    onSuccess: (res) => {
      const r = res as { data?: { parsed_count?: number; errors?: string[] }; error?: { message?: string } } | null
      if (r?.error) {
        toast.error(r.error.message ?? 'failed')
        return
      }
      const parsed = r?.data?.parsed_count ?? 0
      const errs = r?.data?.errors ?? []
      if (parsed > 0) toast.success(`${parsed}개 항해 등록`)
      if (errs.length) toast.warning(`경고 ${errs.length}건`)
      setText('')
      onSuccess()
    },
    onError: (e: Error) => toast.error(e.message),
  })

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('kakao_input_title', '카톡 메시지 → 항해 일정 등록')}</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">
          {t(
            'kakao_input_help',
            '카톡으로 받은 항해 일정 텍스트를 붙여넣으세요. AI가 5필드 블록(Vessel/ETD/ETA/Cutoff/POL)을 자동 인식해서 등록합니다.',
          )}
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={12}
          className="erp-input w-full py-2 font-mono text-xs"
          placeholder={`예시:
Vessel name: WAN HAI 358 0013N
ETD HCM: 04 Mar 2026
ETA MNL: 07 Mar 2026
Max cut off time at ICD TRANSIMEX: 11AM 02 Mar
POL: ICD TRANSIMEX

Vessel: VIRA BHUM 142N
ETD HCM: 18 Feb 2026
ETA MNL: 21 Feb 2026
CFS CUT OFF: 11AM 12 Feb
POL: CAT LAI`}
        />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('cancel', '취소')}
          </Button>
          <Button
            onClick={() => submit.mutate()}
            disabled={!text.trim() || submit.isPending}
          >
            {submit.isPending ? t('parsing', '파싱 중...') : t('parse_and_register', '파싱 + 등록')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
