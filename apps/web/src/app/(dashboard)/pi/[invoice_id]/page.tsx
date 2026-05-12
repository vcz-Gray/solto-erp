'use client'

/**
 * PI 상세 — D09 §4.5 GET /api/pi/{id}
 * PDF 미리보기 + 이메일 발송 + 취소
 */

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useQuery, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Loader2, ArrowLeft, FileDown, Mail, Trash2 } from 'lucide-react'
import { Modal, Button } from '@solto/ui'
import { useT } from '@/i18n/use-t'
import { formatCurrency, formatDateTime } from '@solto/shared'
import { getPi, getPiPdfUrl, renderPiPdfAndUpload, sendPiEmail, cancelPi, exportPiExcel } from '@/actions/invoices'

export default function PiDetailPage() {
  const t = useT('pi')
  const params = useParams<{ invoice_id: string }>()
  const router = useRouter()

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['pi', params.invoice_id],
    queryFn: async () => {
      const r = await getPi({ invoice_id: params.invoice_id })
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
  })

  const [pdfUrl, setPdfUrl] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!data?.pi.invoice_id) return
      if (!data.pi.pdf_storage_path) {
        const r = await renderPiPdfAndUpload({ invoice_id: data.pi.invoice_id })
        if (!r.success) {
          toast.error(r.error.message)
          return
        }
      }
      const u = await getPiPdfUrl({ invoice_id: data.pi.invoice_id })
      if (!cancelled && u.success) setPdfUrl(u.data.url)
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [data?.pi.invoice_id, data?.pi.pdf_storage_path])

  const [emailOpen, setEmailOpen] = useState(false)
  const [emailTo, setEmailTo] = useState('')
  const [emailCc, setEmailCc] = useState('')
  const [emailSubject, setEmailSubject] = useState('')
  const [emailBody, setEmailBody] = useState('')

  useEffect(() => {
    if (!data?.pi) return
    const bp = data.pi.business_partners as { contact_email?: string; contact_name?: string } | null
    setEmailTo(bp?.contact_email ?? '')
    setEmailSubject(`[SOLTO] Proforma Invoice - ${data.pi.invoice_number}`)
    setEmailBody(
      `Dear ${bp?.contact_name ?? 'Customer'},\n\nPlease find attached the Proforma Invoice ${data.pi.invoice_number}.\n\nBest regards,\nSolto Industries`,
    )
  }, [data?.pi])

  const sendMut = useMutation({
    mutationFn: async () => {
      const r = await sendPiEmail({
        invoice_id: params.invoice_id,
        to: emailTo.split(',').map((s) => s.trim()).filter(Boolean),
        cc: emailCc ? emailCc.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
        subject: emailSubject,
        body: emailBody,
      })
      if (!r.success) throw new Error(r.error.message)
    },
    onSuccess: () => {
      toast.success(t('email_sent', 'Email sent'))
      setEmailOpen(false)
      void refetch()
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const cancelMut = useMutation({
    mutationFn: async () => {
      const r = await cancelPi({ invoice_id: params.invoice_id })
      if (!r.success) throw new Error(r.error.message)
    },
    onSuccess: () => {
      toast.success(t('pi_cancelled', 'PI cancelled'))
      router.push('/pi')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    )
  }

  const { pi, lines } = data
  const isSent = !!pi.email_sent_at

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={() => router.push('/pi')}>
            <ArrowLeft /> {t('back', 'Back')}
          </Button>
          <h1 className="text-2xl font-bold font-mono">{pi.invoice_number}</h1>
          <span className="badge-status bg-muted">{pi.status}</span>
          {isSent && (
            <span className="text-xs text-success">
              ✉ {t('sent_at', 'Sent at')} {formatDateTime(pi.email_sent_at!)}
            </span>
          )}
        </div>
        <div className="flex gap-2">
          {pdfUrl && (
            <Button variant="secondary" asChild>
              <a href={pdfUrl} download>
                <FileDown /> PDF
              </a>
            </Button>
          )}
          <Button
            variant="secondary"
            onClick={async () => {
              const r = await exportPiExcel({ invoice_id: pi.invoice_id })
              if (!r.success) {
                toast.error(r.error.message)
                return
              }
              const bin = atob(r.data.base64)
              const bytes = new Uint8Array(bin.length)
              for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
              const blob = new Blob([bytes], { type: r.data.mime })
              const url = URL.createObjectURL(blob)
              const a = document.createElement('a')
              a.href = url
              a.download = r.data.filename
              a.click()
              URL.revokeObjectURL(url)
            }}
          >
            <FileDown /> Excel
          </Button>
          <Button onClick={() => setEmailOpen(true)}>
            <Mail /> {isSent ? t('resend', 'Resend') : t('send', 'Send')}
          </Button>
          {!isSent && (
            <Button
              variant="danger"
              onClick={() => {
                if (confirm(t('confirm_cancel_pi', 'Cancel this PI? Orders will roll back.'))) {
                  cancelMut.mutate()
                }
              }}
              disabled={cancelMut.isPending}
            >
              <Trash2 /> {t('cancel_pi', 'Cancel PI')}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="card-elevated p-4">
          <p className="text-xs text-muted-foreground">{t('to', 'To')}</p>
          <p className="font-medium">
            {(pi.business_partners as { kr_display_name?: string; legal_name?: string } | null)?.legal_name ?? pi.sp_id}
          </p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-xs text-muted-foreground">{t('total_qty', 'Total Qty')}</p>
          <p className="font-bold cell-mono">
            {lines.reduce((s, l) => s + Number(l.qty_m ?? 0), 0).toLocaleString()}m
          </p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-xs text-muted-foreground">{t('total_amount', 'Total')}</p>
          <p className="font-bold cell-mono">
            {formatCurrency(Number(pi.total_amount), (pi.currency ?? 'USD') as 'USD' | 'KRW')}
          </p>
        </div>
      </div>

      <div className="card-elevated p-0 overflow-hidden h-[60vh]">
        {pdfUrl ? (
          <iframe src={pdfUrl} className="w-full h-full" title={pi.invoice_number} />
        ) : (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> {t('rendering', 'Rendering PDF...')}
          </div>
        )}
      </div>

      <Modal
        open={emailOpen}
        onClose={() => setEmailOpen(false)}
        title={t('email_modal_title', 'Send PI by Email')}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEmailOpen(false)}>
              {t('cancel', 'Cancel')}
            </Button>
            <Button onClick={() => sendMut.mutate()} disabled={!emailTo || sendMut.isPending}>
              {sendMut.isPending ? <Loader2 className="animate-spin" /> : <Mail />}
              {t('send', 'Send')}
            </Button>
          </>
        }
      >
        <div className="p-6 space-y-3">
          <input value={emailTo} onChange={(e) => setEmailTo(e.target.value)} className="erp-select w-full" placeholder="To" />
          <input value={emailCc} onChange={(e) => setEmailCc(e.target.value)} className="erp-select w-full" placeholder="CC" />
          <input value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} className="erp-select w-full" />
          <textarea
            value={emailBody}
            onChange={(e) => setEmailBody(e.target.value)}
            rows={8}
            className="erp-select w-full font-mono text-sm"
          />
        </div>
      </Modal>
    </div>
  )
}
