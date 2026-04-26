'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { Database } from '@solto/supabase/types'
import { Plus, Save, RefreshCw, Trash2, X, Search, Loader2 } from 'lucide-react'
import { upsertTerm, deleteTerm, resetI18nCache, bulkUpsertTerms } from '@/actions/i18n-admin'

type Term = Database['public']['Tables']['i18n_terms']['Row']

interface Labels {
  title: string
  searchPlaceholder: string
  allNamespaces: string
  addKey: string
  resetCache: string
  saveChanges: string
  deleteKey: string
  confirmDelete: string
  coverage: string
  missing: string
  newKeyTitle: string
  termKey: string
  namespace: string
  description: string
}

interface Props {
  initialTerms: Term[]
  namespaces: string[]
  labels: Labels
}

const LOCALE_COLS: { code: 'ko' | 'en' | 'vi' | 'zh_cn'; flag: string; label: string }[] = [
  { code: 'en', flag: '🇺🇸', label: 'English' },
  { code: 'ko', flag: '🇰🇷', label: '한국어' },
  { code: 'vi', flag: '🇻🇳', label: 'Tiếng Việt' },
  { code: 'zh_cn', flag: '🇨🇳', label: '中文' },
]

export function I18nAdminClient({ initialTerms, namespaces, labels }: Props) {
  const router = useRouter()
  const [terms, setTerms] = useState<Term[]>(initialTerms)
  const [ns, setNs] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [edits, setEdits] = useState<Record<string, Partial<Term>>>({})
  const [showNew, setShowNew] = useState(false)
  const [busy, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<number | null>(null)

  const filtered = useMemo(() => {
    return terms.filter((t) => {
      if (ns !== 'all' && t.namespace !== ns) return false
      if (search) {
        const s = search.toLowerCase()
        if (
          !t.term_key.toLowerCase().includes(s) &&
          !(t.ko ?? '').toLowerCase().includes(s) &&
          !(t.en ?? '').toLowerCase().includes(s)
        ) {
          return false
        }
      }
      return true
    })
  }, [terms, ns, search])

  const coverage = useMemo(() => {
    const total = terms.length || 1
    const count = (col: keyof Term) =>
      terms.filter((r) => {
        const v = r[col]
        return typeof v === 'string' && v.length > 0
      }).length
    return {
      total: terms.length,
      ko: { n: count('ko'), pct: Math.round((count('ko') / total) * 100) },
      en: { n: count('en'), pct: Math.round((count('en') / total) * 100) },
      vi: { n: count('vi'), pct: Math.round((count('vi') / total) * 100) },
      zh_cn: { n: count('zh_cn'), pct: Math.round((count('zh_cn') / total) * 100) },
    }
  }, [terms])

  const dirty = Object.keys(edits).length

  const setCell = (term_key: string, col: keyof Term, value: string) => {
    setEdits((prev) => ({
      ...prev,
      [term_key]: { ...prev[term_key], [col]: value },
    }))
  }

  const cellValue = (row: Term, col: 'ko' | 'en' | 'vi' | 'zh_cn'): string => {
    const e = edits[row.term_key]
    if (e && col in e) return (e[col] as string | null) ?? ''
    return row[col] ?? ''
  }

  const isDirty = (term_key: string, col: keyof Term) => {
    const e = edits[term_key]
    return Boolean(e && col in e)
  }

  const handleSaveAll = () => {
    setError(null)
    const rows = Object.entries(edits).map(([term_key, patch]) => {
      const original = terms.find((t) => t.term_key === term_key)!
      return {
        termKey: term_key,
        namespace: (patch.namespace ?? original.namespace) as string,
        ko: (patch.ko ?? original.ko) as string,
        en: (patch.en ?? original.en) as string | null,
        vi: (patch.vi ?? original.vi) as string | null,
        zh_cn: (patch.zh_cn ?? original.zh_cn) as string | null,
        description: (patch.description ?? original.description) as string | null,
      }
    })

    startTransition(async () => {
      const result = await bulkUpsertTerms(rows)
      if (!result.success) {
        setError(result.error.message)
        return
      }
      // local state 반영
      setTerms((prev) =>
        prev.map((t) => {
          const e = edits[t.term_key]
          return e ? { ...t, ...e } : t
        }),
      )
      setEdits({})
      setSavedAt(Date.now())
      setTimeout(() => setSavedAt(null), 2500)
      router.refresh()
    })
  }

  const handleResetCache = () => {
    setError(null)
    startTransition(async () => {
      const r = await resetI18nCache()
      if (!r.success) setError(r.error.message)
      else router.refresh()
    })
  }

  const handleDelete = (term_key: string) => {
    if (!confirm(`${labels.confirmDelete}\n\n${term_key}`)) return
    setError(null)
    startTransition(async () => {
      const r = await deleteTerm(term_key)
      if (!r.success) {
        setError(r.error.message)
        return
      }
      setTerms((prev) => prev.filter((t) => t.term_key !== term_key))
      setEdits((prev) => {
        const cp = { ...prev }
        delete cp[term_key]
        return cp
      })
    })
  }

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{labels.title}</h1>
        <div className="flex items-center gap-2">
          {savedAt && <span className="text-xs text-green-600 font-medium">✓ saved</span>}
          <button
            type="button"
            onClick={handleResetCache}
            disabled={busy}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {labels.resetCache}
          </button>
          <button
            type="button"
            onClick={() => setShowNew(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium hover:bg-muted"
          >
            <Plus className="h-3.5 w-3.5" />
            {labels.addKey}
          </button>
          <button
            type="button"
            onClick={handleSaveAll}
            disabled={busy || dirty === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            {labels.saveChanges} {dirty > 0 && `(${dirty})`}
          </button>
        </div>
      </div>

      {/* Coverage */}
      <div className="flex flex-wrap gap-2">
        <span className="text-xs text-muted-foreground">{labels.coverage}:</span>
        {LOCALE_COLS.map((c) => {
          const cv = coverage[c.code]
          return (
            <span
              key={c.code}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-muted text-xs"
            >
              <span>{c.flag}</span>
              <span className="font-medium">
                {cv.pct}% <span className="text-muted-foreground">({cv.n}/{coverage.total})</span>
              </span>
            </span>
          )
        })}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={labels.searchPlaceholder}
            className="h-9 w-full rounded-md border bg-background pl-8 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <select
          value={ns}
          onChange={(e) => setNs(e.target.value)}
          className="h-9 rounded-md border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">{labels.allNamespaces} ({terms.length})</option>
          {namespaces.map((n) => {
            const c = terms.filter((t) => t.namespace === n).length
            return (
              <option key={n} value={n}>
                {n} ({c})
              </option>
            )
          })}
        </select>
      </div>

      {error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="border rounded-xl bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/40">
            <tr>
              <th className="text-left p-2 w-64 sticky left-0 bg-muted/40 z-10">{labels.termKey}</th>
              <th className="text-left p-2 w-24">{labels.namespace}</th>
              {LOCALE_COLS.map((c) => (
                <th key={c.code} className="text-left p-2">
                  {c.flag} {c.label}
                </th>
              ))}
              <th className="w-10 p-2" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((t) => (
              <tr key={t.term_key} className="border-t hover:bg-muted/30">
                <td className="p-2 font-mono text-xs text-muted-foreground sticky left-0 bg-card z-10">
                  {t.term_key}
                </td>
                <td className="p-2 text-xs">
                  <span className="px-1.5 py-0.5 rounded bg-muted">{t.namespace}</span>
                </td>
                {LOCALE_COLS.map((c) => {
                  const v = cellValue(t, c.code)
                  const dirty = isDirty(t.term_key, c.code)
                  return (
                    <td key={c.code} className="p-1">
                      <input
                        type="text"
                        value={v}
                        onChange={(e) => setCell(t.term_key, c.code, e.target.value)}
                        placeholder={!v ? labels.missing : ''}
                        className={`h-8 w-full rounded border bg-background px-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring ${
                          !v
                            ? 'border-red-300 placeholder:text-red-400'
                            : dirty
                              ? 'border-yellow-400 bg-yellow-50'
                              : 'border-transparent hover:border-input'
                        }`}
                      />
                    </td>
                  )
                })}
                <td className="p-1 text-center">
                  <button
                    type="button"
                    onClick={() => handleDelete(t.term_key)}
                    title={labels.deleteKey}
                    className="inline-flex h-7 w-7 items-center justify-center rounded hover:bg-red-50 text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="p-12 text-center text-sm text-muted-foreground">
                  No keys match the current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showNew && (
        <NewKeyModal
          namespaces={namespaces}
          labels={labels}
          onClose={() => setShowNew(false)}
          onCreated={(row) => {
            setTerms((prev) => [...prev, row])
            setShowNew(false)
            router.refresh()
          }}
        />
      )}
    </>
  )
}

function NewKeyModal({
  namespaces,
  labels,
  onClose,
  onCreated,
}: {
  namespaces: string[]
  labels: Labels
  onClose: () => void
  onCreated: (row: Term) => void
}) {
  const [termKey, setTermKey] = useState('')
  const [namespace, setNamespace] = useState(namespaces[0] ?? 'common')
  const [newNs, setNewNs] = useState('')
  const [ko, setKo] = useState('')
  const [en, setEn] = useState('')
  const [vi, setVi] = useState('')
  const [zh, setZh] = useState('')
  const [desc, setDesc] = useState('')
  const [busy, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const finalNs = newNs.trim() || namespace

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!termKey.includes('.')) {
      setError('term_key must be in the form "namespace.key" (e.g. menu.dashboard)')
      return
    }
    if (!ko && !en) {
      setError('Provide at least Korean or English value')
      return
    }
    startTransition(async () => {
      const r = await upsertTerm({
        termKey,
        namespace: finalNs,
        ko: ko || en,
        en: en || null,
        vi: vi || null,
        zh_cn: zh || null,
        description: desc || null,
      })
      if (!r.success) {
        setError(r.error.message)
        return
      }
      onCreated({
        term_key: termKey,
        namespace: finalNs,
        ko: ko || en,
        en: en || null,
        vi: vi || null,
        zh_cn: zh || null,
        zh_tw: null,
        description: desc || null,
        updated_at: new Date().toISOString(),
        updated_by: null,
      })
    })
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <form
          onSubmit={handleSubmit}
          className="bg-card border rounded-xl shadow-xl w-full max-w-lg p-5 pointer-events-auto space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">{labels.newKeyTitle}</h2>
            <button type="button" onClick={onClose} className="text-muted-foreground">
              <X className="h-4 w-4" />
            </button>
          </div>

          <Field label={labels.termKey} required>
            <input
              type="text"
              value={termKey}
              onChange={(e) => setTermKey(e.target.value)}
              placeholder="menu.dashboard"
              required
              className="h-9 w-full rounded-md border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring font-mono"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label={labels.namespace}>
              <select
                value={namespace}
                onChange={(e) => setNamespace(e.target.value)}
                disabled={!!newNs}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-50"
              >
                {namespaces.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="New namespace (optional)">
              <input
                type="text"
                value={newNs}
                onChange={(e) => setNewNs(e.target.value)}
                placeholder="e.g. weekly"
                className="h-9 w-full rounded-md border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="🇺🇸 English">
              <input
                type="text"
                value={en}
                onChange={(e) => setEn(e.target.value)}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              />
            </Field>
            <Field label="🇰🇷 한국어">
              <input
                type="text"
                value={ko}
                onChange={(e) => setKo(e.target.value)}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              />
            </Field>
            <Field label="🇻🇳 Tiếng Việt">
              <input
                type="text"
                value={vi}
                onChange={(e) => setVi(e.target.value)}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              />
            </Field>
            <Field label="🇨🇳 中文">
              <input
                type="text"
                value={zh}
                onChange={(e) => setZh(e.target.value)}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              />
            </Field>
          </div>

          <Field label={labels.description}>
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Notes for translators"
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            />
          </Field>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-md border text-sm font-medium hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="h-9 px-4 rounded-md bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {busy ? '...' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}

function Field({
  label,
  required,
  children,
}: {
  label: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  )
}
