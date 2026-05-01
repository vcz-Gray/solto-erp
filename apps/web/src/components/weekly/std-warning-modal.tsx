'use client'

/**
 * STD 미승인 발송 경고 모달 — D08e §4 / D09e §1.4
 * STD 미승인 컬러를 출하 처리 시 명시적 사유 입력 강제.
 */

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@solto/ui'
import { Button } from '@solto/ui'
import { useT } from '@/i18n/use-t'
import { markShippedWithoutStd } from '@/actions/orders'
import { toast } from 'sonner'
import { AlertTriangle } from 'lucide-react'

interface Props {
  orderId: string | null
  itemName: string | null
  colorName: string | null
  open: boolean
  onClose: () => void
  onConfirmed: () => void
}

export function StdWarningModal({ orderId, itemName, colorName, open, onClose, onConfirmed }: Props) {
  const t = useT('weekly')
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleConfirm() {
    if (!orderId) return
    if (!reason.trim()) {
      toast.error(t('std_reason_required', '사유를 입력해주세요'))
      return
    }
    setSubmitting(true)
    try {
      const res = await markShippedWithoutStd({ order_id: orderId, reason: reason.trim() })
      if ((res as { error?: { message?: string } } | null)?.error) {
        const msg = (res as { error: { message: string } }).error.message
        toast.error(msg)
      } else {
        toast.success(t('std_marked', '미 인증 발송으로 처리되었습니다'))
        setReason('')
        onConfirmed()
        onClose()
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <AlertTriangle className="size-5" />
            {t('std_warning_title', 'STD 미등록 컬러 발송')}
          </DialogTitle>
          <DialogDescription className="space-y-2 pt-2">
            <p className="text-foreground">
              <strong>{itemName ?? ''}</strong> / <strong>{colorName ?? ''}</strong>
            </p>
            <p>{t('std_warning_body', '이 컬러는 MK STD list에 승인된 STD가 없습니다. 미 인증 발송으로 처리하시겠습니까?')}</p>
            <p className="text-xs text-muted-foreground">
              {t('std_warning_kpi', '※ 처리 시 CEO 위험 발송 KPI에 자동 카운트됩니다.')}
            </p>
          </DialogDescription>
        </DialogHeader>

        <div className="py-2">
          <label className="text-xs font-medium text-foreground mb-1.5 block">
            {t('std_reason_label', '사유 (필수)')}
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t('std_reason_placeholder', '예: SP 긴급 요청 / Sample reference 발송 등')}
            className="erp-input w-full min-h-[80px] py-2"
            disabled={submitting}
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            {t('cancel', '취소')}
          </Button>
          <Button variant="destructive" onClick={handleConfirm} disabled={submitting || !reason.trim()}>
            {submitting ? t('processing', '처리 중...') : t('std_confirm', '미 인증 발송 처리')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
