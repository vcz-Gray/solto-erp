'use client'

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useT } from '@/i18n/use-t'
import { Modal } from '@solto/ui'
import { Search } from 'lucide-react'
import { getItems } from '@/actions/master-data'

export interface ItemHit {
    item_id: string
    common_name: string | null
    material_type: string | null
    thickness_mm: number | null
    backing_type: string | null
    status: string | null
}

interface Props {
    open: boolean
    onClose: () => void
    onPick: (item: ItemHit) => void
    materialTypeFilter?: string
}

export function ItemSearchModal({ open, onClose, onPick, materialTypeFilter }: Props) {
    const t = useT('item_search')
    const [search, setSearch] = useState('')
    const [debounced, setDebounced] = useState('')
    const [material, setMaterial] = useState<string>(materialTypeFilter ?? '')

    useEffect(() => {
        const id = setTimeout(() => setDebounced(search), 200)
        return () => clearTimeout(id)
    }, [search])

    useEffect(() => {
        if (!open) {
            setSearch('')
            setDebounced('')
        }
    }, [open])

    const { data, isLoading } = useQuery({
        queryKey: ['item-search', debounced, material],
        enabled: open,
        queryFn: async () => {
            const r = await getItems({ search: debounced || undefined, pageSize: 200 })
            if (!r.success) throw new Error(r.error.message)
            const items = (r.data.items ?? []) as ItemHit[]
            return material ? items.filter((i) => i.material_type === material) : items
        },
    })

    const items = data ?? []

    return (
        <Modal open={open} onClose={onClose} title={t('title', '아이템 검색')} size="md">
            <div className="p-4 space-y-3">
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('search_ph', '이름 / 코드 / 사양 검색')}
                            className="erp-select w-full pl-8"
                            autoFocus
                        />
                    </div>
                    <select
                        value={material}
                        onChange={(e) => setMaterial(e.target.value)}
                        className="erp-select w-32"
                    >
                        <option value="">{t('all_material', '모든 소재')}</option>
                        <option value="PVC">PVC</option>
                        <option value="PU">PU</option>
                        <option value="GP4">GP4</option>
                    </select>
                </div>

                <div className="max-h-[60vh] overflow-y-auto">
                    {isLoading ? (
                        <p className="text-sm text-muted-foreground p-4">{t('loading', '검색 중...')}</p>
                    ) : items.length === 0 ? (
                        <p className="text-sm text-muted-foreground p-4 text-center">
                            {t('no_items', '검색 결과 없음')}
                        </p>
                    ) : (
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-xs text-muted-foreground border-b">
                                    <th className="py-2">코드</th>
                                    <th className="py-2">이름</th>
                                    <th className="py-2">소재</th>
                                    <th className="py-2 text-right">두께</th>
                                    <th className="py-2">Backing</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((it) => (
                                    <tr
                                        key={it.item_id}
                                        onClick={() => onPick(it)}
                                        className="border-b hover:bg-muted cursor-pointer"
                                    >
                                        <td className="py-2 font-mono text-xs">{it.item_id}</td>
                                        <td className="py-2 font-medium">{it.common_name ?? '-'}</td>
                                        <td className="py-2">
                                            <span className="badge-status badge-blue text-[10px]">
                                                {it.material_type ?? '-'}
                                            </span>
                                        </td>
                                        <td className="py-2 text-right font-mono text-xs">
                                            {it.thickness_mm != null ? `${it.thickness_mm}mm` : '-'}
                                        </td>
                                        <td className="py-2 text-xs">{it.backing_type ?? '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </Modal>
    )
}
