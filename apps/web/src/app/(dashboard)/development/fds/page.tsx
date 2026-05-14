'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useT } from '@/i18n/use-t'
import {
    PageHeader,
    ErpDataTable,
    type ErpColumnDef,
    Button,
    Modal,
    SlideOutPanel,
    EmptyState,
} from '@solto/ui'
import { Plus, Edit2 } from 'lucide-react'
import { getFdsList, upsertFds, getFdsCnfPrices } from '@/actions/dev-quality'
import { getItems } from '@/actions/master-data'

interface FdsRow {
    fds_id: number
    item_id: string
    article_name: string
    ex_fty_price: number | null
    fob_price: number | null
    valid_from_season: string | null
    price_validity_months: number | null
}

export default function FdsPage() {
    const t = useT('dev_fds')
    const qc = useQueryClient()
    const [modalOpen, setModalOpen] = useState(false)
    const [editing, setEditing] = useState<FdsRow | null>(null)
    const [detailFdsId, setDetailFdsId] = useState<number | null>(null)
    const [seasonFilter, setSeasonFilter] = useState<string>('')

    const { data: rows = [], isLoading } = useQuery({
        queryKey: ['fds-list', seasonFilter],
        queryFn: async () => {
            const r = await getFdsList({ season: seasonFilter || undefined })
            if (!r.success) throw new Error(r.error.message)
            return r.data as FdsRow[]
        },
    })

    const columns: ErpColumnDef<FdsRow>[] = [
        {
            id: 'fds_id',
            accessorKey: 'fds_id',
            header: t('col_id', 'FDS ID'),
            cell: ({ getValue }) => (
                <span className="font-mono text-xs">F-{String(getValue()).padStart(4, '0')}</span>
            ),
            meta: { label: 'FDS', align: 'left' },
        },
        {
            id: 'item_id',
            accessorKey: 'item_id',
            header: t('col_item', 'Item'),
            cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span>,
            meta: { label: 'Item' },
        },
        {
            id: 'article_name',
            accessorKey: 'article_name',
            header: t('col_article', 'Article'),
            cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
            meta: { label: 'Article' },
        },
        {
            id: 'ex_fty_price',
            accessorKey: 'ex_fty_price',
            header: t('col_ex_fty', 'Ex-FTY'),
            cell: ({ getValue }) => {
                const v = getValue() as number | null
                return v != null ? (
                    <span className="font-mono text-right block">${v.toFixed(2)}</span>
                ) : (
                    <span className="text-muted-foreground">-</span>
                )
            },
            meta: { label: 'Ex-FTY', align: 'right' },
        },
        {
            id: 'fob_price',
            accessorKey: 'fob_price',
            header: t('col_fob', 'FOB'),
            cell: ({ getValue }) => {
                const v = getValue() as number | null
                return v != null ? (
                    <span className="font-mono text-right block">${v.toFixed(2)}</span>
                ) : (
                    <span className="text-muted-foreground">-</span>
                )
            },
            meta: { label: 'FOB', align: 'right' },
        },
        {
            id: 'valid_from_season',
            accessorKey: 'valid_from_season',
            header: t('col_season', 'Season'),
            cell: ({ getValue }) => (
                <span className="text-xs">{(getValue() as string) ?? '-'}</span>
            ),
            meta: { label: 'Season' },
        },
        {
            id: 'actions',
            header: '',
            cell: ({ row }) => (
                <div className="flex gap-1">
                    <button
                        type="button"
                        onClick={() => {
                            setEditing(row.original)
                            setModalOpen(true)
                        }}
                        className="text-muted-foreground hover:text-foreground p-1"
                        title={t('edit', 'Edit')}
                    >
                        <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setDetailFdsId(row.original.fds_id)}
                        className="text-info hover:underline text-xs"
                    >
                        {t('cnf_prices', 'CNF prices')}
                    </button>
                </div>
            ),
            meta: { label: 'Actions', align: 'center' },
        },
    ]

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('title', 'FDS — Fabric Detail Sheet')}
                subtitle={t(
                    'subtitle',
                    'Fabric specs and prices. Weekly orders and PIs pick up unit prices from here automatically.',
                )}
                actions={
                    <Button
                        onClick={() => {
                            setEditing(null)
                            setModalOpen(true)
                        }}
                    >
                        <Plus /> {t('new', 'New FDS')}
                    </Button>
                }
            />

            <div className="flex items-center gap-3 text-sm">
                <label>{t('filter_season', 'Season')}</label>
                <input
                    value={seasonFilter}
                    onChange={(e) => setSeasonFilter(e.target.value.toUpperCase())}
                    placeholder="FA26 / SP27"
                    className="erp-select w-32 font-mono"
                />
            </div>

            {isLoading ? (
                <p className="text-sm text-muted-foreground p-6">{t('loading', 'Loading...')}</p>
            ) : rows.length === 0 ? (
                <EmptyState
                    title={t('empty_title', 'No FDS records')}
                    description={t(
                        'empty_desc',
                        'Register an FDS so weekly pricing can lookup final_cnf automatically.',
                    )}
                />
            ) : (
                <ErpDataTable
                isLoading={isLoading}
                    data={rows}
                    columns={columns}
                    getRowId={(r) => String(r.fds_id)}
                />
            )}

            <FdsEditModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                initial={editing}
                onSaved={() => {
                    setModalOpen(false)
                    qc.invalidateQueries({ queryKey: ['fds-list'] })
                }}
            />

            <CnfPricesPanel
                fdsId={detailFdsId}
                onClose={() => setDetailFdsId(null)}
            />
        </div>
    )
}

function FdsEditModal({
    open,
    onClose,
    initial,
    onSaved,
}: {
    open: boolean
    onClose: () => void
    initial: FdsRow | null
    onSaved: () => void
}) {
    const t = useT('dev_fds')
    const [itemId, setItemId] = useState(initial?.item_id ?? '')
    const [articleName, setArticleName] = useState(initial?.article_name ?? '')
    const [exFty, setExFty] = useState<string>(initial?.ex_fty_price?.toString() ?? '')
    const [fob, setFob] = useState<string>(initial?.fob_price?.toString() ?? '')
    const [season, setSeason] = useState(initial?.valid_from_season ?? '')
    const [validity, setValidity] = useState<string>(
        initial?.price_validity_months?.toString() ?? '6',
    )

    const { data: itemsData } = useQuery({
        queryKey: ['items-for-fds'],
        enabled: open,
        queryFn: async () => {
            const r = await getItems({ pageSize: 500 })
            if (!r.success) throw new Error(r.error.message)
            return r.data
        },
    })

    const submit = useMutation({
        mutationFn: async () => {
            if (!itemId) throw new Error('item required')
            if (!articleName) throw new Error('article required')
            const r = await upsertFds({
                fds_id: initial?.fds_id,
                item_id: itemId,
                article_name: articleName,
                ex_fty_price: exFty ? Number(exFty) : null,
                fob_price: fob ? Number(fob) : null,
                valid_from_season: season || null,
                price_validity_months: validity ? Number(validity) : 6,
            })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('saved', 'FDS saved'))
            onSaved()
        },
        onError: (e: Error) => toast.error(e.message),
    })

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={initial ? t('edit_title', 'Edit FDS') : t('new_title', 'New FDS')}
            size="md"
        >
            <div className="p-6 space-y-4">
                <div>
                    <label className="text-sm">{t('field_item', 'Item')} *</label>
                    <select
                        value={itemId}
                        onChange={(e) => setItemId(e.target.value)}
                        className="erp-select w-full"
                    >
                        <option value="">— {t('select', 'select')} —</option>
                        {(itemsData?.items ?? []).map(
                            (i: { item_id: string; common_name?: string | null }) => (
                                <option key={i.item_id} value={i.item_id}>
                                    {i.common_name ?? i.item_id} ({i.item_id})
                                </option>
                            ),
                        )}
                    </select>
                </div>
                <div>
                    <label className="text-sm">{t('field_article', 'Article name')} *</label>
                    <input
                        value={articleName}
                        onChange={(e) => setArticleName(e.target.value)}
                        className="erp-select w-full"
                        placeholder="e.g. SAFFIANO 0.8 (Coach 5단)"
                    />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-sm">{t('field_ex_fty', 'Ex-FTY price')}</label>
                        <input
                            type="number"
                            step="0.01"
                            value={exFty}
                            onChange={(e) => setExFty(e.target.value)}
                            className="erp-select w-full font-mono"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_fob', 'FOB price')}</label>
                        <input
                            type="number"
                            step="0.01"
                            value={fob}
                            onChange={(e) => setFob(e.target.value)}
                            className="erp-select w-full font-mono"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_season', 'Valid from season')}</label>
                        <input
                            value={season}
                            onChange={(e) => setSeason(e.target.value.toUpperCase())}
                            placeholder="FA26"
                            className="erp-select w-full font-mono"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_validity', 'Validity (months)')}</label>
                        <input
                            type="number"
                            value={validity}
                            onChange={(e) => setValidity(e.target.value)}
                            className="erp-select w-full font-mono"
                        />
                    </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button variant="secondary" type="button" onClick={onClose}>
                        {t('cancel', 'Cancel')}
                    </Button>
                    <Button onClick={() => submit.mutate()} disabled={submit.isPending}>
                        {submit.isPending ? t('saving', 'Saving...') : t('save', 'Save')}
                    </Button>
                </div>
            </div>
        </Modal>
    )
}

interface CnfPriceRow {
    destination_country: string
    transport_mode: string
    cnf_price: number
}

function CnfPricesPanel({ fdsId, onClose }: { fdsId: number | null; onClose: () => void }) {
    const t = useT('dev_fds')
    const { data: prices = [] } = useQuery({
        queryKey: ['fds-cnf', fdsId],
        enabled: fdsId !== null,
        queryFn: async () => {
            if (fdsId === null) return []
            const r = await getFdsCnfPrices({ fds_id: fdsId })
            if (!r.success) throw new Error(r.error.message)
            return r.data as CnfPriceRow[]
        },
    })

    return (
        <SlideOutPanel
            open={fdsId !== null}
            onClose={onClose}
            title={t('cnf_panel_title', 'CNF Prices (per destination)')}
            size="md"
        >
            <div className="p-4 space-y-2">
                {prices.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        {t('cnf_empty', 'No CNF prices registered for this FDS.')}
                    </p>
                ) : (
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-muted-foreground text-xs border-b">
                                <th className="text-left py-2">{t('col_country', 'Country')}</th>
                                <th className="text-left py-2">{t('col_mode', 'Mode')}</th>
                                <th className="text-right py-2">{t('col_price', 'CNF $')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {prices.map((p) => (
                                <tr
                                    key={`${p.destination_country}-${p.transport_mode}`}
                                    className="border-b"
                                >
                                    <td className="py-1.5 font-mono">{p.destination_country}</td>
                                    <td className="py-1.5">{p.transport_mode}</td>
                                    <td className="py-1.5 font-mono text-right">
                                        ${Number(p.cnf_price).toFixed(2)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
                <p className="text-xs text-muted-foreground pt-3">
                    {t(
                        'cnf_hint',
                        'Maintained via Master / Prices import. This panel is read-only.',
                    )}
                </p>
            </div>
        </SlideOutPanel>
    )
}
