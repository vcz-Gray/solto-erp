'use client'

import { useState, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useT } from '@/i18n/use-t'
import { Modal, Button } from '@solto/ui'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { formatDate, formatNumber } from '@solto/shared'
import {
    proposeAutoBookings,
    createShipmentsFromProposals,
    type AutoBookingProposal,
} from '@/actions/logistics'

interface Props {
    open: boolean
    onClose: () => void
    onCreated: () => void
}

export function AutoBookingModal({ open, onClose, onCreated }: Props) {
    const t = useT('auto_booking')
    const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())

    const { data: proposals = [], isLoading } = useQuery({
        queryKey: ['auto-booking-proposals'],
        enabled: open,
        queryFn: async () => {
            const r = await proposeAutoBookings({})
            if (!r.success) throw new Error(r.error.message)
            return r.data as AutoBookingProposal[]
        },
    })

    useEffect(() => {
        if (open) {
            setSelectedKeys(new Set(proposals.filter((p) => p.warnings.length === 0).map((p) => p.key)))
        }
    }, [open, proposals])

    const submit = useMutation({
        mutationFn: async () => {
            if (selectedKeys.size === 0) throw new Error('Select at least one booking')
            const r = await createShipmentsFromProposals({
                proposal_keys: Array.from(selectedKeys),
            })
            if (!r.success) throw new Error(r.error.message)
            return r.data as { created: string[] }
        },
        onSuccess: (data) => {
            toast.success(t('created', '{n} shipments created', { n: data.created.length }))
            onCreated()
        },
        onError: (e: Error) => toast.error(e.message),
    })

    function toggle(key: string) {
        setSelectedKeys((prev) => {
            const next = new Set(prev)
            if (next.has(key)) next.delete(key)
            else next.add(key)
            return next
        })
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={t('title', 'Auto-booking — Draft shipments from ready orders')}
            size="xl"
        >
            <div className="p-6 space-y-4">
                <p className="text-sm text-muted-foreground">
                    {t(
                        'desc',
                        'Pending orders are grouped by SP, destination and mode. ETD/ETA, forwarder and cutoff are filled from the SP shipping schedule.',
                    )}
                </p>

                {isLoading ? (
                    <p className="text-sm text-muted-foreground p-6">
                        {t('loading', 'Scanning sales orders...')}
                    </p>
                ) : proposals.length === 0 ? (
                    <p className="text-sm text-muted-foreground p-6 border border-dashed rounded">
                        {t(
                            'empty',
                            'No ready-to-ship orders found. Allocate factories and ship modes on weekly orders first.',
                        )}
                    </p>
                ) : (
                    <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-2">
                        {proposals.map((p) => (
                            <ProposalCard
                                key={p.key}
                                proposal={p}
                                checked={selectedKeys.has(p.key)}
                                onToggle={() => toggle(p.key)}
                            />
                        ))}
                    </div>
                )}

                <div className="flex justify-between items-center pt-2 border-t">
                    <span className="text-xs text-muted-foreground">
                        {t('selected', '{n} selected of {total}', {
                            n: selectedKeys.size,
                            total: proposals.length,
                        })}
                    </span>
                    <div className="flex gap-2">
                        <Button variant="secondary" type="button" onClick={onClose}>
                            {t('cancel', 'Cancel')}
                        </Button>
                        <Button
                            onClick={() => submit.mutate()}
                            disabled={submit.isPending || selectedKeys.size === 0}
                        >
                            {submit.isPending
                                ? t('creating', 'Creating...')
                                : t('create', 'Create selected ({n})', {
                                      n: selectedKeys.size,
                                  })}
                        </Button>
                    </div>
                </div>
            </div>
        </Modal>
    )
}

function ProposalCard({
    proposal,
    checked,
    onToggle,
}: {
    proposal: AutoBookingProposal
    checked: boolean
    onToggle: () => void
}) {
    const t = useT('auto_booking')
    const hasWarning = proposal.warnings.length > 0

    return (
        <div
            className={`rounded-md border p-3 ${
                hasWarning ? 'border-warning bg-warning-soft/30' : 'bg-card'
            }`}
        >
            <div className="flex items-start gap-3">
                <input
                    type="checkbox"
                    checked={checked}
                    onChange={onToggle}
                    disabled={hasWarning}
                    className="mt-1.5"
                />
                <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                            <span className="font-semibold">{proposal.sp_name}</span>
                            {proposal.brand && (
                                <span className="badge-status badge-blue">{proposal.brand}</span>
                            )}
                            <span className="text-xs text-muted-foreground">
                                → {proposal.destination ?? '?'}
                            </span>
                            <span className="badge-status badge-gray text-[10px]">
                                {proposal.ship_mode}
                            </span>
                        </div>
                        <span className="text-xs font-mono">
                            {formatNumber(proposal.total_qty_m)}m / {proposal.total_rolls} rolls
                        </span>
                    </div>

                    <div className="grid grid-cols-4 gap-2 text-xs">
                        <Cell
                            label={t('cutoff', 'Cutoff')}
                            value={
                                proposal.cutoff_iso
                                    ? `${formatDate(proposal.cutoff_iso)}${proposal.cutoff_time ? ` ${proposal.cutoff_time}` : ''}`
                                    : '-'
                            }
                        />
                        <Cell label="ETD" value={proposal.etd_iso ? formatDate(proposal.etd_iso) : '-'} />
                        <Cell label="ETA" value={proposal.eta_iso ? formatDate(proposal.eta_iso) : '-'} />
                        <Cell
                            label={t('forwarder', 'Forwarder')}
                            value={proposal.forwarder_name ?? '-'}
                        />
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs">
                        <Cell
                            label="GW"
                            value={`${formatNumber(proposal.gross_weight_kg)} kg`}
                        />
                        <Cell label="CBM" value={proposal.volume_cbm.toFixed(3)} />
                        <Cell
                            label={t('orders', 'Orders')}
                            value={`${proposal.orders.length}`}
                        />
                    </div>

                    <details className="text-xs">
                        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                            {t('show_orders', 'Show {n} orders', { n: proposal.orders.length })}
                        </summary>
                        <table className="w-full mt-2 text-xs">
                            <thead>
                                <tr className="text-muted-foreground border-b">
                                    <th className="text-left py-1">PO</th>
                                    <th className="text-left py-1">Item</th>
                                    <th className="text-left py-1">Color</th>
                                    <th className="text-right py-1">Qty</th>
                                </tr>
                            </thead>
                            <tbody>
                                {proposal.orders.map((o) => (
                                    <tr key={o.order_id} className="border-b">
                                        <td className="py-1 font-mono">{o.po_number}</td>
                                        <td className="py-1">{o.item_name}</td>
                                        <td className="py-1">{o.color_name}</td>
                                        <td className="py-1 text-right font-mono">
                                            {formatNumber(o.qty_m)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </details>

                    {hasWarning ? (
                        <div className="text-xs text-warning inline-flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            {proposal.warnings.join(' · ')}
                        </div>
                    ) : (
                        <div className="text-xs text-success inline-flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            {t('ready', 'Ready to create')}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

function Cell({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <span className="text-muted-foreground">{label}: </span>
            <span className="font-medium">{value}</span>
        </div>
    )
}
