'use client'

import { useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { getCodeMaster } from '@/actions/master-data'
import { useAction } from '@/lib/use-action'
import type { Tables } from '@solto/supabase'
import { Loader2, Database } from 'lucide-react'

type CodeMasterRow = Tables<'code_master'>

export default function CodesPage() {
  const t = useTranslations('codes')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  const { data: allCodes, loading, error, execute } = useAction(getCodeMaster, {
    initialInput: {},
    autoFetch: true,
  })

  const categoryMap = new Map<string, CodeMasterRow[]>()
  for (const code of allCodes ?? []) {
    const arr = categoryMap.get(code.category) ?? []
    arr.push(code)
    categoryMap.set(code.category, arr)
  }
  const categories = Array.from(categoryMap.keys()).sort()

  useEffect(() => {
    if (!selectedCategory && categories.length > 0) {
      setSelectedCategory(categories[0] ?? null)
    }
  }, [categories, selectedCategory])

  const currentCodes = selectedCategory ? categoryMap.get(selectedCategory) ?? [] : []

  const catLabel = (cat: string): string => {
    const key = `cat_${cat}`
    try {
      const v = t(key)
      return v && v !== key ? v : cat
    } catch {
      return cat
    }
  }

  const columns = useMemo<ErpColumnDef<CodeMasterRow>[]>(
    () => [
      { id: 'code', accessorKey: 'code', header: t('col_code'), cell: ({ getValue }) => <span className="cell-mono font-medium">{String(getValue())}</span>, meta: { label: t('col_code') } },
      { id: 'label', accessorKey: 'label', header: t('col_label'), cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>, meta: { label: t('col_label') } },
      { id: 'label_en', accessorKey: 'label_en', header: t('col_label_en'), cell: ({ getValue }) => <span className="text-muted-foreground">{String(getValue() ?? '-')}</span>, meta: { label: t('col_label_en') } },
      { id: 'sort_order', accessorKey: 'sort_order', header: t('col_order'), cell: ({ getValue }) => <span className="cell-mono">{Number(getValue() ?? 0)}</span>, meta: { label: t('col_order'), align: 'center' } },
      {
        id: 'is_active',
        accessorKey: 'is_active',
        header: t('col_active'),
        cell: ({ getValue }) => (
          <span className={`badge-status ${getValue() ? 'badge-green' : 'badge-gray'}`}>
            {getValue() ? t('status_active') : t('status_inactive')}
          </span>
        ),
        meta: { label: t('col_active'), align: 'center' },
      },
      {
        id: 'extra',
        accessorKey: 'extra',
        header: t('col_extra'),
        cell: ({ getValue }) => {
          const v = getValue()
          return <span className="cell-mono text-muted-foreground text-[11px]">{v ? JSON.stringify(v) : '-'}</span>
        },
        meta: { label: t('col_extra') },
      },
      {
        id: 'action',
        header: t('col_action'),
        cell: () => (
          <div className="flex gap-2 justify-center">
            <button className="text-xs text-primary hover:underline">{t('btn_edit')}</button>
            <button className="text-xs text-red-500 hover:underline">{t('btn_deactivate')}</button>
          </div>
        ),
        meta: { label: t('col_action'), align: 'center' },
        enableSorting: false,
      },
    ],
    [t],
  )

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{t('title')}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{t('subtitle')}</p>
        </div>
      </div>

      {error && (
        <div className="card-elevated p-4 border-red-200 bg-red-50 text-red-700 text-sm">
          {t('error_load', { msg: error })}
          <button onClick={() => execute({})} className="ml-2 underline">{t('retry')}</button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin mr-2" />
          <span className="text-sm">{t('loading')}</span>
        </div>
      ) : (
        <div className="flex gap-5">
          <div className="w-56 shrink-0">
            <div className="card-elevated">
              <div className="p-3 border-b">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t('categories_label', { n: categories.length })}
                </p>
              </div>
              <div className="p-1 max-h-[calc(100vh-220px)] overflow-y-auto">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors ${
                      selectedCategory === cat
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'text-muted-foreground hover:bg-muted/60'
                    }`}
                  >
                    <span>{catLabel(cat)}</span>
                    <span className="badge-status badge-gray">{categoryMap.get(cat)?.length ?? 0}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold">
                {catLabel(selectedCategory ?? '')}
                <span className="text-xs text-muted-foreground ml-2">{t('count_items', { n: currentCodes.length })}</span>
              </h2>
              <button className="erp-btn-primary">{t('new_code')}</button>
            </div>

            {currentCodes.length === 0 ? (
              <div className="card-elevated p-12 flex flex-col items-center text-muted-foreground">
                <Database className="h-8 w-8 mb-2 opacity-40" />
                <p className="text-sm">{t('select_category')}</p>
              </div>
            ) : (
              <ErpDataTable
                data={currentCodes}
                columns={columns}
                getRowId={(c) => `${c.category}-${c.code}`}
                enableGlobalSearch={false}
                enableColumnVisibility={false}
              />
            )}

            <p className="text-xs text-muted-foreground mt-3">{t('footer_note')}</p>
          </div>
        </div>
      )}
    </div>
  )
}
