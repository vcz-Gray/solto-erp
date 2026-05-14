/**
 * MK 마스터 시드 — JSB FAL26 PO 25라인 매칭용 최소 시드.
 *
 * 생성:
 *   - 6개 items (SAFFIANO 계열 + COATED TWILL 계열)
 *   - item_aliases: 각 raw_description 별 매핑 (po-parser.ts L290 ILIKE 정확 매칭)
 *   - color_variants: 아이템 × 컬러 (P1 색상 매칭 — L337 item_id+color_name_en)
 *
 * 멱등: upsert로 안전 재실행.
 */

import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

for (const line of readFileSync('.env', 'utf8').split('\n')) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, '')
}

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

// 6 items — 모두 PVC backing, MK 시즌 FAL26
const ITEMS = [
  { item_id: 'MK-SAF-SM-DS', common_name: 'SAFFIANO SM DOUBLE SIDED', thickness_mm: 1.8, alias: '(MK) DOUBLE SIDED MK SIG SM/SAFFIANO PVC BACKING (1.8MM THICKNESS) -SOLTO (A)' },
  { item_id: 'MK-SAF-DS',    common_name: 'SAFFIANO DOUBLE SIDED',    thickness_mm: 1.8, alias: '(MK) DOUBLE SIDED SAFFIANO PVC -SOLTO (A)' },
  { item_id: 'MK-TWL-MD',    common_name: 'COATED TWILL MD (OUTLET)', thickness_mm: 1.2, alias: '(MK) MK SIG COATED TWILL MD (2CM/OUTLET-137CM)-SOLTO (A)' },
  { item_id: 'MK-TWL-SM',    common_name: 'COATED TWILL SM (OUTLET)', thickness_mm: 1.0, alias: '(MK) MK SIG COATED TWILL SM (1.2CM/OUTLET)-SOLTO (A)' },
  { item_id: 'MK-TWL-XS',    common_name: 'COATED TWILL XS (OUTLET)', thickness_mm: 0.9, alias: '(MK) MK SIG COATED TWILL XS (0.9CM/OUTLET-139.5CM)-SOLTO (A)' },
  { item_id: 'MK-SAF',       common_name: 'SAFFIANO',                  thickness_mm: 1.0, alias: '(MK) SAFFIANO PVC 10-SOLTO (A)' },
]

const COMMON = {
  material_type: 'PVC',
  full_width_cm: 137,
  cutable_width_cm: 135,
  composition: 'PVC coated polyester',
  backing_type: 'WOVEN',
  hs_code: '3921.13.99',
  country_of_origin: 'VN',
  status: 'ACTIVE',
}

// 컬러 마스터 (JSB PO 발생 컬러 전부 집계)
const COLOR_SETS = {
  'MK-SAF-SM-DS': ['BLACK/BLACK', 'BROWN/LUGGAGE', 'MAROON/LIGHT TONAL/MAROON', 'NUTMEG/NUTMEG', 'OPTIC WHITE/ALUMINUM/OPTIC WHITE', 'VANILLA/LUGGAGE', 'VANILLA/POWDER BLUSH'],
  'MK-SAF-DS': ['BLACK/BLACK', 'LIGHT CREAM/LIGHT CREAM', 'LILAC/LILAC', 'LUGGAGE/LUGGAGE', 'MAROON/MAROON', 'MUSHROOM/MUSHROOM', 'NUTMEG/NUTMEG', 'OPTIC WHITE/OPTIC WHITE', 'OREGANO/OREGANO', 'PEARL GREY/PEARL GREY', 'POWDER BLUSH/POWDER BLUSH'],
  'MK-TWL-MD': ['LUGGAGE/BAROLO', 'SOFT PINK/DARK TONAL'],
  'MK-TWL-SM': ['AMAZON GREEN/LIGHT TONAL', 'BLACK', 'BROWN', 'CAMEL/DARK TONAL', 'LILAC/LIGHT TONAL', 'MAROON/LIGHT TONAL', 'MUSHROOM/LIGHT TONAL', 'NUTMEG/LIGHT TONAL', 'OPTIC WHITE/ALUMINUM', 'OREGANO/LIGHT TONAL', 'PEARL GREY/OPTIC WHITE', 'POWDER BLUSH/DARK TONAL', 'SUNSET ROSE/SOFT PINK', 'VANILLA'],
  'MK-TWL-XS': ['VANILLA'],
  'MK-SAF': ['BLACK', 'LIGHT CREAM', 'LILAC', 'LUGGAGE', 'MAROON', 'MUSHROOM', 'NUTMEG', 'OPTIC WHITE', 'OREGANO', 'PEARL GREY', 'POWDER BLUSH', 'VANILLA'],
}

function slug(s) {
  return s.replace(/[^A-Z0-9]+/gi, '_').replace(/^_|_$/g, '').slice(0, 14).toUpperCase()
}

const log = (...a) => console.log('[seed]', ...a)

// 1) items upsert
const itemRows = ITEMS.map((i) => ({
  item_id: i.item_id,
  common_name: i.common_name,
  thickness_mm: i.thickness_mm,
  ...COMMON,
}))
{
  const { error } = await sb.from('items').upsert(itemRows, { onConflict: 'item_id' })
  if (error) throw new Error('items upsert: ' + error.message)
  log('items upserted:', itemRows.length)
}

// 2) item_aliases (BRAND=MK, alias_name = raw_description)
const aliasRows = ITEMS.map((i) => ({
  item_id: i.item_id,
  context_type: 'BRAND',
  context_id: 'MK',
  alias_code: i.item_id,
  alias_name: i.alias,
  alias_type: 'BRAND_NAME',
  is_primary: true,
}))
{
  const { error } = await sb.from('item_aliases').upsert(aliasRows, { onConflict: 'context_type,context_id,alias_code' })
  if (error) throw new Error('item_aliases upsert: ' + error.message)
  log('item_aliases upserted:', aliasRows.length)
}

// 3) color_variants per item × color
const colorRows = []
for (const [item_id, colors] of Object.entries(COLOR_SETS)) {
  for (const c of colors) {
    colorRows.push({
      color_id: `${item_id}-${slug(c)}`.slice(0, 20),
      item_id,
      color_name_en: c,
      season_introduced: 'FAL26',
      status: 'ACTIVE',
    })
  }
}
// dedupe by color_id
const uniqueColors = Object.values(Object.fromEntries(colorRows.map((r) => [r.color_id, r])))
{
  const { error } = await sb.from('color_variants').upsert(uniqueColors, { onConflict: 'color_id' })
  if (error) throw new Error('color_variants upsert: ' + error.message)
  log('color_variants upserted:', uniqueColors.length)
}

log('✅ MK master seed done.')
