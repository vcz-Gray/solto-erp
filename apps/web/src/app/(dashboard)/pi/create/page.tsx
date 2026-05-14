'use client'

/**
 * PI 생성 (Step 1: 대상 선택 → Step 2: 미리보기 → Step 3: 발송)
 * URL: /pi/create?order_ids=so1,so2,so3 (위클리/PI 미발행 탭에서 진입)
 */

import { useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useQuery, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Loader2, ArrowLeft, ArrowRight, Mail, FileDown } from 'lucide-react'
import { Modal, Button, ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { useT } from '@/i18n/use-t'
import { formatCurrency } from '@solto/shared'
import { getUnissuedOrders, createPi, renderPiPdfAndUpload, sendPiEmail, getPiPdfUrl } from '@/actions/invoices'

export default function PiCreatePage() {
  const t = useT('pi')
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialOrderIds = (searchParams.get('order_ids') ?? '').split(',').filter(Boolean)

  const [step, setStep] = useState<1 | 2>(1)
  const [selected, setSelected] = useState<Set<string>>(new Set(initialOrderIds))
  const [piStatus, setPiStatus] = useState<'FIRM' | 'TENTATIVE'>('FIRM')
  const [allowPending, setAllowPending] = useState(false)
  const [createdInvoiceId, setCreatedInvoiceId] = useState<string | null>(null)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)

  // 미발행 오더
  const { data: orders, isLoading } = useQuery({
    queryKey: ['pi-create-orders'],
    queryFn: async () => {
      const r = await getUnissuedOrders({})
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
  })

  // 선택된 오더의 SP/브랜드 검증
  const selectedOrders = useMemo(
    () => (orders ?? []).filter((o) => selected.has(o.order_id)),
    [orders, selected],
  )
  const sps = new Set(selectedOrders.map((o) => o.sp_id))
  const brands = new Set(selectedOrders.map((o) => o.brand))
  const sameSp = sps.size <= 1
  const sameBrand = brands.size <= 1
  const totalAmt = selectedOrders.reduce(
    (s, o) => s + Number(o.selling_price ?? 0) * Number(o.order_qty_m ?? 0),
    0,
  )
  const totalQty = selectedOrders.reduce((s, o) => s + Number(o.order_qty_m ?? 0), 0)
  const currency = selectedOrders[0]?.selling_currency ?? 'USD'

  const createMut = useMutation({
    mutationFn: async () => {
      if (selectedOrders.length === 0) throw new Error(t('no_selection', 'No orders selected'))
      if (!sameSp) throw new Error(t('mixed_sp', 'Cannot mix SPs'))
      if (!sameBrand) throw new Error(t('mixed_brand', 'Cannot mix brands'))
      const o = selectedOrders[0]!
      const r = await createPi({
        sp_id: o.sp_id!,
        brand: o.brand,
        order_ids: selectedOrders.map((o) => o.order_id),
        pi_status: piStatus,
        allow_pending: allowPending,
      })
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
    onSuccess: async (data) => {
      setCreatedInvoiceId(data.invoice_id)
      // PDF 자동 생성
      const renderRes = await renderPiPdfAndUpload({ invoice_id: data.invoice_id })
      if (renderRes.success) {
        const urlRes = await getPiPdfUrl({ invoice_id: data.invoice_id })
        if (urlRes.success) setPdfUrl(urlRes.data.url)
      }
      setStep(2)
      toast.success(t('pi_created', `PI ${data.invoice_number} created`))
    },
    onError: (e: Error) => toast.error(e.message),
  })

  // 이메일 발송 모달
  const [emailOpen, setEmailOpen] = useState(false)
  const [emailTo, setEmailTo] = useState('')
  const [emailCc, setEmailCc] = useState('')
  const [emailSubject, setEmailSubject] = useState('')
  const [emailBody, setEmailBody] = useState('')

  useEffect(() => {
    if (createdInvoiceId && selectedOrders.length > 0) {
      const o = selectedOrders[0]!
      const piNo = `PI`  // 채번 후 invoice_number — createMut 결과에서 가져오면 더 정확
      setEmailTo(o.contact_email ?? '')
      setEmailSubject(t('email_subject_default', `[SOLTO] Proforma Invoice - ${o.po_number ?? piNo}`))
      setEmailBody(
        t(
          'email_body_default',
          `Dear ${o.contact_name ?? 'Customer'},\n\nPlease find attached the Proforma Invoice for your reference.\n\nBest regards,\nSolto Industries`,
        ),
      )
    }
  }, [createdInvoiceId, selectedOrders, t])

  const sendMut = useMutation({
    mutationFn: async () => {
      if (!createdInvoiceId) throw new Error('NO_INVOICE')
      const r = await sendPiEmail({
        invoice_id: createdInvoiceId,
        to: emailTo.split(',').map((s) => s.trim()).filter(Boolean),
        cc: emailCc ? emailCc.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
        subject: emailSubject,
        body: emailBody,
      })
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
    onSuccess: () => {
      toast.success(t('email_sent', 'Email sent'))
      setEmailOpen(false)
      router.push('/pi')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  // ─── Step 1: 대상 선택 ───
  if (step === 1) {
    return (
      <div className="p-6 max-w-6xl mx-auto w-full space-y-4 flex flex-col flex-1 min-h-0">
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={() => router.push('/pi')}>
            <ArrowLeft /> {t('back', 'Back')}
          </Button>
          <h1 className="text-2xl font-bold">{t('create_step1', 'PI Create — Step 1: Select Orders')}</h1>
        </div>

        {!sameSp && selected.size > 0 && (
          <div className="rounded-md border rounded-md border border-danger bg-danger-soft p-3 text-sm text-danger">
            {t('warn_mixed_sp', 'Cannot mix SPs in a single PI. Please select orders from one SP.')}
          </div>
        )}
        {!sameBrand && selected.size > 0 && (
          <div className="rounded-md border rounded-md border border-danger bg-danger-soft p-3 text-sm text-danger">
            {t('warn_mixed_brand', 'Cannot mix brands in a single PI.')}
          </div>
        )}

        <ErpDataTable
          isLoading={isLoading}
          fitToViewport
          data={orders ?? []}
          columns={
            [
              {
                id: '__pick',
                header: () => {
                  const total = (orders ?? []).length
                  const allChecked = total > 0 && selected.size === total
                  return (
                    <input
                      type="checkbox"
                      checked={allChecked}
                      onChange={(e) => {
                        if (e.target.checked) setSelected(new Set((orders ?? []).map((o) => o.order_id)))
                        else setSelected(new Set())
                      }}
                    />
                  )
                },
                cell: ({ row }) => {
                  const checked = selected.has(row.original.order_id)
                  return (
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const next = new Set(selected)
                        if (e.target.checked) next.add(row.original.order_id)
                        else next.delete(row.original.order_id)
                        setSelected(next)
                      }}
                    />
                  )
                },
                meta: { label: '', sticky: 'left', width: '44px', align: 'center' },
              },
              {
                id: 'order_id',
                accessorKey: 'order_id',
                header: t('col_order', 'Order'),
                cell: ({ getValue }) => <span className="text-xs font-mono">{String(getValue())}</span>,
                meta: { label: t('col_order', 'Order'), sticky: 'left', width: '160px' },
              },
              {
                id: 'brand',
                accessorKey: 'brand',
                header: t('col_brand', 'Brand'),
                cell: ({ getValue }) => <span className="text-xs">{String(getValue())}</span>,
                meta: { label: t('col_brand', 'Brand'), align: 'center', width: '80px' },
              },
              {
                id: 'sp_name',
                accessorFn: (o) => o.sp_name ?? o.sp_id ?? '',
                header: t('col_sp', 'SP'),
                cell: ({ row }) => <span className="text-xs">{row.original.sp_name ?? row.original.sp_id}</span>,
                meta: { label: t('col_sp', 'SP'), width: '160px' },
              },
              {
                id: 'item_name',
                accessorFn: (o) => o.item_name ?? o.item_id ?? '',
                header: t('col_item', 'Item'),
                cell: ({ row }) => <span className="text-xs">{row.original.item_name ?? row.original.item_id}</span>,
                meta: { label: t('col_item', 'Item'), width: '180px' },
              },
              {
                id: 'color_name',
                accessorKey: 'color_name',
                header: t('col_color', 'Color'),
                cell: ({ getValue }) => <span className="text-xs">{String(getValue() ?? '-')}</span>,
                meta: { label: t('col_color', 'Color'), width: '120px' },
              },
              {
                id: 'order_qty_m',
                accessorKey: 'order_qty_m',
                header: t('col_qty', 'Qty'),
                cell: ({ getValue }) => <span className="cell-mono text-xs">{Number(getValue()).toLocaleString()}</span>,
                meta: { label: t('col_qty', 'Qty'), align: 'right', width: '80px' },
              },
              {
                id: 'selling_price',
                accessorKey: 'selling_price',
                header: t('col_price', 'Price'),
                cell: ({ row }) => (
                  <span className="cell-mono text-xs">
                    {row.original.selling_price != null
                      ? formatCurrency(Number(row.original.selling_price), (row.original.selling_currency ?? 'USD') as 'USD' | 'KRW')
                      : '-'}
                  </span>
                ),
                meta: { label: t('col_price', 'Price'), align: 'right', width: '100px' },
              },
              {
                id: 'std_warning',
                header: t('col_warn', 'STD'),
                cell: ({ row }) => {
                  const o = row.original
                  if (o.warning_expired) {
                    return (
                      <span
                        className="badge-status badge-red text-[10px]"
                        title={`STD expired (re-approval needed) — ${o.std_approval_date ?? ''}`}
                      >
                        STD expired
                      </span>
                    )
                  }
                  if (o.warning_pending) {
                    return (
                      <span
                        className="badge-status badge-yellow text-[10px]"
                        title="No STD APPROVED — Development PENDING"
                      >
                        STD pending
                      </span>
                    )
                  }
                  return <span className="text-success text-xs" title="STD APPROVED">✓</span>
                },
                meta: { label: t('col_warn', 'STD'), align: 'center', width: '110px' },
              },
            ] satisfies ErpColumnDef<NonNullable<typeof orders>[number]>[]
          }
          getRowId={(o) => o.order_id}
          pagination="virtual"
          rowHeight={32}
          enableExcelExport
          excelFilename="unissued-orders"
          emptyState={{ title: t('empty_unissued', 'No unissued orders') }}
        />

        <div className="sticky bottom-0 -mx-6 px-6 py-3 bg-card border-t flex items-center justify-between">
          <div className="text-sm">
            <span className="text-muted-foreground">{t('selected', 'Selected')}: </span>
            <span className="font-bold">{selectedOrders.length}</span>
            <span className="mx-3 text-muted-foreground">|</span>
            <span className="text-muted-foreground">{t('total', 'Total')}: </span>
            <span className="font-mono font-bold">
              {totalQty.toLocaleString()}m / {formatCurrency(totalAmt, (currency as 'USD' | 'KRW') ?? 'USD')}
            </span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-muted-foreground">{t('pi_status', 'PI Status')}:</span>
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="radio"
                name="pi_status"
                checked={piStatus === 'FIRM'}
                onChange={() => setPiStatus('FIRM')}
              />
              <span>FIRM</span>
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="radio"
                name="pi_status"
                checked={piStatus === 'TENTATIVE'}
                onChange={() => setPiStatus('TENTATIVE')}
              />
              <span>TENTATIVE</span>
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer ml-3" title="STD 미컨펌/만료 오더도 강제 발행">
              <input
                type="checkbox"
                checked={allowPending}
                onChange={(e) => setAllowPending(e.target.checked)}
              />
              <span className="text-warning">{t('allow_pending', 'Force issue (STD bypass)')}</span>
            </label>
          </div>
          <Button
            onClick={() => createMut.mutate()}
            disabled={selectedOrders.length === 0 || !sameSp || !sameBrand || createMut.isPending}
          >
            {createMut.isPending ? <Loader2 className="animate-spin" /> : <ArrowRight />}
            {t('create_and_preview', 'Create PI & Preview')}
          </Button>
        </div>
      </div>
    )
  }

  // ─── Step 2: 미리보기 ───
  return (
    <div className="p-6 max-w-6xl mx-auto w-full space-y-4 flex-1 min-h-0 overflow-y-auto">
      <div className="flex items-center gap-2">
        <Button variant="ghost" onClick={() => setStep(1)}>
          <ArrowLeft /> {t('back', 'Back')}
        </Button>
        <h1 className="text-2xl font-bold">{t('create_step2', 'PI Create — Step 2: Preview')}</h1>
      </div>

      <div className="card-elevated p-0 overflow-hidden h-[70vh]">
        {pdfUrl ? (
          <iframe src={pdfUrl} className="w-full h-full" title="PI PDF" />
        ) : (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> {t('rendering', 'Rendering PDF...')}
          </div>
        )}
      </div>

      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          {pdfUrl && (
            <Button variant="secondary" asChild>
              <a href={pdfUrl} download>
                <FileDown /> {t('download_pdf', 'Download PDF')}
              </a>
            </Button>
          )}
        </div>
        <Button onClick={() => setEmailOpen(true)} disabled={!createdInvoiceId || !pdfUrl}>
          <Mail /> {t('send_email', 'Send by email')}
        </Button>
      </div>

      <Modal
        open={emailOpen}
        onClose={() => setEmailOpen(false)}
        title={t('email_modal_title', 'Send PI by Email')}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEmailOpen(false)}>{t('cancel', 'Cancel')}</Button>
            <Button
              onClick={() => sendMut.mutate()}
              disabled={!emailTo || !emailSubject || sendMut.isPending}
            >
              {sendMut.isPending ? <Loader2 className="animate-spin" /> : <Mail />}
              {t('send', 'Send')}
            </Button>
          </>
        }
      >
        <div className="p-6 space-y-3">
          <div>
            <label className="text-sm font-medium">{t('email_to', 'To')} *</label>
            <input
              value={emailTo}
              onChange={(e) => setEmailTo(e.target.value)}
              className="erp-select w-full"
              placeholder="email1@example.com, email2@example.com"
            />
          </div>
          <div>
            <label className="text-sm font-medium">{t('email_cc', 'CC')}</label>
            <input value={emailCc} onChange={(e) => setEmailCc(e.target.value)} className="erp-select w-full" />
          </div>
          <div>
            <label className="text-sm font-medium">{t('email_subject', 'Subject')} *</label>
            <input value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} className="erp-select w-full" />
          </div>
          <div>
            <label className="text-sm font-medium">{t('email_body', 'Body')}</label>
            <textarea
              value={emailBody}
              onChange={(e) => setEmailBody(e.target.value)}
              rows={8}
              className="erp-select w-full font-mono text-sm"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {t('attachment_note', 'PDF will be attached automatically.')}
          </p>
        </div>
      </Modal>
    </div>
  )
}
