#!/usr/bin/env node
/**
 * i18n_terms 시드 스크립트
 *
 *   node apps/web/scripts/seed-i18n.mjs
 *
 * 동작:
 *   - apps/web/src/messages/{en,ko,vi,zh_cn}.json 을 모두 읽어 평탄화
 *   - i18n_terms 테이블에 term_key 단위로 upsert
 *   - 기본 언어(ko)가 비어있으면 en을 fallback (ko NOT NULL 제약)
 *   - 기존 행은 보존하면서 신규 키만 추가, 누락된 번역만 채우는 모드 지원 (--mode=fill)
 *   - --mode=overwrite (기본 아님) 지정 시 모든 행 덮어쓰기
 *
 * 환경변수:
 *   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 */

import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const MESSAGES_DIR = join(__dirname, '..', 'src', 'messages')
const LOCALES = ['en', 'ko', 'vi', 'zh_cn']

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=')
    return [k, v ?? true]
  }),
)
const mode = args.mode === 'overwrite' ? 'overwrite' : 'fill'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(url, key, { auth: { persistSession: false } })

function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      flatten(v, key, out)
    } else {
      out[key] = String(v)
    }
  }
  return out
}

const flatByLocale = {}
for (const loc of LOCALES) {
  const path = join(MESSAGES_DIR, `${loc}.json`)
  const json = JSON.parse(readFileSync(path, 'utf8'))
  flatByLocale[loc] = flatten(json)
  console.log(`Loaded ${loc}: ${Object.keys(flatByLocale[loc]).length} keys`)
}

const allKeys = new Set()
for (const loc of LOCALES) {
  for (const k of Object.keys(flatByLocale[loc])) allKeys.add(k)
}
console.log(`Total unique keys: ${allKeys.size}`)

const rows = []
for (const term_key of allKeys) {
  const ns = term_key.split('.')[0] || 'common'
  const ko = flatByLocale.ko[term_key] ?? flatByLocale.en[term_key] ?? term_key
  const en = flatByLocale.en[term_key] ?? null
  const vi = flatByLocale.vi[term_key] ?? null
  const zh_cn = flatByLocale.zh_cn[term_key] ?? null
  rows.push({ term_key, namespace: ns, ko, en, vi, zh_cn })
}

console.log(`Mode: ${mode}`)
console.log(`Writing ${rows.length} rows...`)

if (mode === 'overwrite') {
  const { error } = await supabase
    .from('i18n_terms')
    .upsert(rows, { onConflict: 'term_key' })
  if (error) {
    console.error('Upsert failed:', error)
    process.exit(1)
  }
} else {
  // fill mode: insert new, fill missing translations on existing
  // Supabase 기본 1000행 제한 우회 — 페이지네이션
  const existing = []
  const PAGE = 1000
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('i18n_terms')
      .select('term_key, ko, en, vi, zh_cn')
      .range(from, from + PAGE - 1)
    if (error) {
      console.error('Read existing failed:', error)
      process.exit(1)
    }
    if (!data || data.length === 0) break
    existing.push(...data)
    if (data.length < PAGE) break
  }
  const existingMap = new Map(existing.map((r) => [r.term_key, r]))

  const inserts = []
  const updates = []
  for (const row of rows) {
    const prev = existingMap.get(row.term_key)
    if (!prev) {
      inserts.push(row)
      continue
    }
    const patch = { term_key: row.term_key }
    let changed = false
    for (const loc of ['ko', 'en', 'vi', 'zh_cn']) {
      if (!prev[loc] && row[loc]) {
        patch[loc] = row[loc]
        changed = true
      }
    }
    if (changed) updates.push(patch)
  }

  if (inserts.length) {
    const { error } = await supabase.from('i18n_terms').insert(inserts)
    if (error) {
      console.error('Insert failed:', error)
      process.exit(1)
    }
    console.log(`Inserted ${inserts.length} new keys`)
  } else {
    console.log('No new keys to insert')
  }
  if (updates.length) {
    for (const u of updates) {
      const { error } = await supabase.from('i18n_terms').update(u).eq('term_key', u.term_key)
      if (error) {
        console.error('Update failed:', u.term_key, error)
        process.exit(1)
      }
    }
    console.log(`Filled missing translations on ${updates.length} keys`)
  } else {
    console.log('No missing translations to fill')
  }
}

console.log('Done.')
