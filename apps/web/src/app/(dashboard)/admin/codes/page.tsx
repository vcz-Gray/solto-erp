'use client'

import { useState, useEffect } from 'react'
import { useTranslations } from 'next-intl'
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

  const currentCodes = selectedCategory ? (categoryMap.get(selectedCategory) ?? []) : []

  const catLabel = (cat: string): string => {
    const key = `cat_${cat}`
    try {
      const v = t(key)
      return v && v !== key ? v : cat
    } catch {
      return cat
    }
  }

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

          <div className="flex-1">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold">
                {catLabel(selectedCategory ?? '')}
                <span className="text-xs text-muted-foreground ml-2">{t('count_items', { n: currentCodes.length })}</span>
              </h2>
              <button className="erp-btn-primary">{t('new_code')}</button>
            </div>

            <div className="card-elevated overflow-hidden">
              {currentCodes.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <Database className="h-8 w-8 mb-2 opacity-40" />
                  <p className="text-sm">{t('select_category')}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>{t('col_code')}</th>
                        <th>{t('col_label')}</th>
                        <th>{t('col_label_en')}</th>
                        <th className="text-center">{t('col_order')}</th>
                        <th className="text-center">{t('col_active')}</th>
                        <th>{t('col_extra')}</th>
                        <th className="text-center">{t('col_action')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentCodes.map((code) => (
                        <tr key={`${code.category}-${code.code}`}>
                          <td className="cell-mono font-medium">{code.code}</td>
                          <td className="font-medium">{code.label}</td>
                          <td className="text-muted-foreground">{code.label_en ?? '-'}</td>
                          <td className="text-center cell-mono">{code.sort_order}</td>
                          <td className="text-center">
                            <span className={`badge-status ${code.is_active ? 'badge-green' : 'badge-gray'}`}>
                              {code.is_active ? t('status_active') : t('status_inactive')}
                            </span>
                          </td>
                          <td className="cell-mono text-muted-foreground text-[11px]">
                            {code.extra ? JSON.stringify(code.extra) : '-'}
                          </td>
                          <td className="text-center">
                            <button className="text-xs text-primary hover:underline mr-2">{t('btn_edit')}</button>
                            <button className="text-xs text-red-500 hover:underline">{t('btn_deactivate')}</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <p className="text-xs text-muted-foreground mt-3">{t('footer_note')}</p>
          </div>
        </div>
      )}
    </div>
  )
}
