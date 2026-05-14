'use server'

/**
 * 마스터 데이터 Server Actions — D09 Screen M1
 * 참조: D04 §1 items/item_aliases/color_variants/business_partners/price_lists
 *
 * 패턴:
 *   export const actionName = createAction({ ...options }, async (input, ctx) => { ... })
 *   - input: zod로 검증 (TODO: 스키마 추가)
 *   - ctx: UserContext (자동 인증/권한)
 *   - return: 비즈니스 데이터 (createAction이 ActionResult<T>로 감쌈)
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'
import { createServiceRoleClient } from '@solto/supabase/admin'
import type { Database } from '@solto/supabase'
import { logAudit } from '@/lib/audit'
import * as XLSX from 'xlsx'
import { createHash } from 'crypto'

// 개발 중: service role 사용 (RLS 우회). 인증 구현 후 createServerSupabaseClient로 전환
const getSupabase = () => createServiceRoleClient()

// Insert/Update 타입 alias — DB 타입과 1:1
type ItemInsert = Database['public']['Tables']['items']['Insert']
type ItemUpdate = Database['public']['Tables']['items']['Update']
type AliasInsert = Database['public']['Tables']['item_aliases']['Insert']
type ColorInsert = Database['public']['Tables']['color_variants']['Insert']
type BPInsert = Database['public']['Tables']['business_partners']['Insert']

type ExcelRow = unknown[]

interface AliasCandidate {
  item_id: string
  alias_name: string
  context_type: string
  context_id: string
  alias_type?: string
}

export interface ItemExcelImportResult {
  filename: string
  sheets: string[]
  itemsImported: number
  colorsImported: number
  aliasesImported: number
  skippedRows: number
  errors: string[]
}

interface ParsedItemWorkbook {
  items: ItemInsert[]
  colors: ColorInsert[]
  aliases: AliasCandidate[]
  skippedRows: number
  errors: string[]
}

type RawAiItem = {
  item_id?: string | null
  common_name?: string | null
  material_type?: string | null
  thickness_mm?: number | null
  full_width_cm?: number | null
  hs_code?: string | null
  country_of_origin?: string | null
  colors?: Array<{ color_name?: string | null; color_name_en?: string | null; coach_p_code?: string | null }>
  aliases?: AliasCandidate[]
}

const DEFAULT_HS_CODE = '59031090'
const DEFAULT_ORIGIN = 'KR'
// OpenRouter 단일 게이트웨이 (D06/D10)

function toText(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  return String(value).replace(/<[^>]+\/?>/g, '').trim()
}

function limitText(value: string, max: number) {
  const text = toText(value)
  return text ? text.slice(0, max) : null
}

function inferMaterial(material: string, name: string) {
  const src = `${material} ${name}`.toUpperCase()
  if (src.includes('PVC')) return 'PVC'
  if (src.includes('PU')) return 'PU'
  if (src.includes('GP4')) return 'GP4'
  if (src.includes('CANVAS') || src.includes('CNVS')) return 'CANVAS'
  if (src.includes('POLY')) return 'POLY'
  return material.trim().toUpperCase() || 'UNKNOWN'
}

function deterministicItemId(name: string) {
  const digest = createHash('sha1').update(name.toUpperCase()).digest('hex').slice(0, 12).toUpperCase()
  return `ITM-${digest}`
}

function deterministicColorId(itemId: string, colorName: string) {
  const digest = createHash('sha1').update(`${itemId}::${colorName}`.toUpperCase()).digest('hex').slice(0, 16).toUpperCase()
  return `CLR-${digest}`
}

// OpenRouter 단일 게이트웨이 (D06/D10)
import { chat, MODELS } from '@/lib/openrouter'
function modelName() {
  return process.env.MASTER_DATA_MODEL ?? process.env.OPENROUTER_PARSE_MODEL ?? MODELS.PARSE_FAST
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}

function addAlias(aliases: AliasCandidate[], alias: AliasCandidate) {
  if (!alias.item_id || !alias.alias_name) return
  aliases.push({
    ...alias,
    alias_name: alias.alias_name.slice(0, 500),
    context_type: alias.context_type.slice(0, 20),
    context_id: alias.context_id.slice(0, 50),
    alias_type: alias.alias_type ?? 'COMMON_NAME',
  })
}

function normalizeExcelHeader(value: unknown): string {
  return toText(value).toLowerCase().replace(/[^a-z0-9가-힣#]/g, '')
}

function findColumn(row: ExcelRow, candidates: string[]) {
  const normalized = row.map(normalizeExcelHeader)
  const keys = candidates.map((candidate) => normalizeExcelHeader(candidate))
  return normalized.findIndex((header) => keys.includes(header))
}

function parseCoachPCode(colorName: string) {
  return colorName.match(/\bP\d{4,6}\b/i)?.[0].toUpperCase() ?? null
}

function normalizeWeeklyCm(value: string) {
  const cm = toText(value)
  if (!cm) return null
  return cm.length <= 20 ? cm : null
}

function decimalOrNull(value: unknown, integerDigits: number, decimals: number) {
  if (value === null || value === undefined || value === '') return null
  const numberValue = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numberValue)) return null

  const maxAbs = 10 ** integerDigits
  if (Math.abs(numberValue) >= maxAbs) return null

  const rounded = Number(numberValue.toFixed(decimals))
  return Math.abs(rounded) >= maxAbs ? null : rounded
}

function parseMeasurement(value: string, unit: string, integerDigits: number, decimals: number) {
  const match = value.match(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${unit}`, 'i'))
  return decimalOrNull(match?.[1], integerDigits, decimals)
}

function parseWeeklyMasterColumns(workbook: XLSX.WorkBook): ParsedItemWorkbook {
  const items = new Map<string, ItemInsert>()
  const colors = new Map<string, ColorInsert>()
  const aliases: AliasCandidate[] = []
  let skippedRows = 0

  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName]
    if (!worksheet) continue
    const rows = XLSX.utils.sheet_to_json<ExcelRow>(worksheet, { header: 1, defval: '' })

    let cmIdx = -1
    let materialIdx = -1
    let colorIdx = -1

    for (const row of rows) {
      const nextCmIdx = findColumn(row, ['CM#', 'CM', 'CM No', 'CM Number'])
      const nextMaterialIdx = findColumn(row, ['Material Name', 'MK Article Name', 'Item', '아이템'])
      const nextColorIdx = findColumn(row, ['Full Color Name', 'Material Color', 'Color', '칼라'])

      if (nextMaterialIdx >= 0 && nextColorIdx >= 0) {
        cmIdx = nextCmIdx
        materialIdx = nextMaterialIdx
        colorIdx = nextColorIdx
        continue
      }

      if (materialIdx < 0 || colorIdx < 0) continue

      const materialName = toText(row[materialIdx])
      const fullColorName = toText(row[colorIdx])
      const cm = cmIdx >= 0 ? toText(row[cmIdx]) : ''

      if (!materialName && !fullColorName) continue
      if (!materialName) {
        skippedRows++
        continue
      }

      const itemId = normalizeWeeklyCm(cm) ?? deterministicItemId(materialName)
      const materialType = inferMaterial('', materialName).slice(0, 30)
      items.set(itemId, {
        item_id: itemId,
        common_name: materialName.slice(0, 200),
        material_type: materialType,
        thickness_mm: parseMeasurement(materialName, 'mm', 2, 2),
        full_width_cm: parseMeasurement(materialName, 'cm', 4, 1),
        hs_code: DEFAULT_HS_CODE,
        country_of_origin: DEFAULT_ORIGIN,
        old_cm_number: cm ? cm.slice(0, 20) : null,
        status: 'ACTIVE',
      })

      addAlias(aliases, { item_id: itemId, alias_name: materialName, context_type: 'INTERNAL', context_id: 'WEEKLY' })
      if (cm) addAlias(aliases, { item_id: itemId, alias_name: cm, context_type: 'INTERNAL', context_id: 'CM', alias_type: 'CODE' })

      if (fullColorName) {
        const coachPCode = parseCoachPCode(fullColorName)
        const colorId = deterministicColorId(itemId, fullColorName)
        colors.set(colorId, {
          color_id: colorId,
          item_id: itemId,
          color_name_en: fullColorName.slice(0, 200),
          coach_p_code: coachPCode,
          coach_cmp: coachPCode ? `${itemId}-${coachPCode}`.slice(0, 50) : null,
          status: 'ACTIVE',
        })
      }
    }
  }

  return {
    items: [...items.values()],
    colors: [...colors.values()],
    aliases,
    skippedRows,
    errors: [],
  }
}

function workbookPreview(workbook: XLSX.WorkBook) {
  return workbook.SheetNames.map((sheetName) => {
    const worksheet = workbook.Sheets[sheetName]
    if (!worksheet) return ''
    const rows = XLSX.utils.sheet_to_json<ExcelRow>(worksheet, { header: 1, defval: '' }).slice(0, 500)
    const text = rows
      .map((row) => row.map((cellValue) => toText(cellValue).replace(/\s+/g, ' ')).join('\t'))
      .join('\n')
    return `# Sheet: ${sheetName}\n${text}`
  })
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 70000)
}

function buildItemMasterPrompt(filename: string) {
  return `You are parsing an item master workbook for Solto ERP.
Return JSON only, no markdown. Extract item master records and aliases from the workbook preview.

Schema:
{
  "items": [
    {
      "item_id": string | null,
      "common_name": string,
      "material_type": string | null,
      "thickness_mm": number | null,
      "full_width_cm": number | null,
      "hs_code": string | null,
      "country_of_origin": string | null,
      "colors": [
        {
          "color_name_en": string,
          "coach_p_code": string | null
        }
      ],
      "aliases": [
        {
          "alias_name": string,
          "context_type": "BRAND" | "SUPPLIER" | "INTERNAL",
          "context_id": string,
          "alias_type": "COMMON_NAME" | "CODE"
        }
      ]
    }
  ]
}

Rules:
- common_name is required. Do not invent items from checklist, summary, factory/destination, vendor, or token dictionary sheets.
- For workbooks with Description sheets, each unique Description row is an item unless a stable master code sheet maps it to another master item.
- For weekly files, extract CM#, Full Color Name, and Material Name. CM# is the preferred item_id. Material Name is common_name. Full Color Name becomes a color under that item.
- item_id must be max 20 chars. If no stable master code exists, return null and the system will generate one.
- material_type should be short, for example PVC, PU, GP4, CANVAS, POLY, UNKNOWN.
- hs_code defaults to ${DEFAULT_HS_CODE} when unknown.
- country_of_origin defaults to ${DEFAULT_ORIGIN} when unknown.
- Keep short code fields within database limits.

File name: ${filename}`
}

async function parseItemWorkbookWithAi(workbook: XLSX.WorkBook, filename: string): Promise<ParsedItemWorkbook> {
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey || apiKey.includes('PLACEHOLDER')) {
    return {
      items: [],
      colors: [],
      aliases: [],
      skippedRows: 0,
      errors: ['OPENROUTER_API_KEY가 없어 AI fallback 파싱을 실행할 수 없습니다.'],
    }
  }

  let text = ''
  try {
    const result = await chat({
      model: modelName(),
      temperature: 0,
      max_tokens: 4096,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: buildItemMasterPrompt(filename) },
            { type: 'text', text: workbookPreview(workbook) },
          ],
        },
      ],
    })
    text = result.content
  } catch (error) {
    return {
      items: [],
      colors: [],
      aliases: [],
      skippedRows: 0,
      errors: [`AI fallback 파싱 실패: ${error instanceof Error ? error.message : String(error)}`],
    }
  }

  try {
    const raw = JSON.parse(text.replace(/^```json\s*|\s*```$/g, '').trim()) as {
      items?: RawAiItem[]
    }

    const items = new Map<string, ItemInsert>()
    const colors = new Map<string, ColorInsert>()
    const aliases: AliasCandidate[] = []

    for (const rawItem of raw.items ?? []) {
      const commonName = toText(rawItem.common_name)
      if (!commonName) continue
      const itemId = limitText(rawItem.item_id ?? '', 20) ?? deterministicItemId(commonName)
      items.set(itemId, {
        item_id: itemId,
        common_name: commonName.slice(0, 200),
        material_type: inferMaterial(rawItem.material_type ?? '', commonName).slice(0, 30),
        thickness_mm: rawItem.thickness_mm ?? null,
        full_width_cm: rawItem.full_width_cm ?? null,
        hs_code: limitText(rawItem.hs_code ?? DEFAULT_HS_CODE, 20) ?? DEFAULT_HS_CODE,
        country_of_origin: limitText(rawItem.country_of_origin ?? DEFAULT_ORIGIN, 10) ?? DEFAULT_ORIGIN,
        status: 'ACTIVE',
      })
      for (const alias of rawItem.aliases ?? []) {
        addAlias(aliases, {
          item_id: itemId,
          alias_name: alias.alias_name,
          context_type: alias.context_type || 'BRAND',
          context_id: alias.context_id || 'COMMON',
          alias_type: alias.alias_type ?? 'COMMON_NAME',
        })
      }
      for (const rawColor of rawItem.colors ?? []) {
        const colorName = toText(rawColor.color_name_en ?? rawColor.color_name)
        if (!colorName) continue
        const coachPCode = limitText(rawColor.coach_p_code ?? parseCoachPCode(colorName) ?? '', 20)
        const colorId = deterministicColorId(itemId, colorName)
        colors.set(colorId, {
          color_id: colorId,
          item_id: itemId,
          color_name_en: colorName.slice(0, 200),
          coach_p_code: coachPCode,
          coach_cmp: coachPCode ? `${itemId}-${coachPCode}`.slice(0, 50) : null,
          status: 'ACTIVE',
        })
      }
      addAlias(aliases, { item_id: itemId, alias_name: commonName, context_type: 'INTERNAL', context_id: 'SOLTO' })
    }

    return { items: [...items.values()], colors: [...colors.values()], aliases, skippedRows: 0, errors: [] }
  } catch (error) {
    return {
      items: [],
      colors: [],
      aliases: [],
      skippedRows: 0,
      errors: [`AI fallback 응답을 JSON으로 해석하지 못했습니다: ${error instanceof Error ? error.message : String(error)}`],
    }
  }
}

function sanitizeItemInsert(item: ItemInsert): ItemInsert {
  return {
    item_id: toText(item.item_id).slice(0, 20),
    common_name: toText(item.common_name).slice(0, 200),
    material_type: inferMaterial(toText(item.material_type), toText(item.common_name)).slice(0, 30),
    thickness_mm: decimalOrNull(item.thickness_mm, 2, 2),
    weight_gsm: item.weight_gsm ?? null,
    full_width_cm: decimalOrNull(item.full_width_cm, 4, 1),
    cutable_width_cm: decimalOrNull(item.cutable_width_cm, 4, 1),
    composition: limitText(item.composition ?? '', 500),
    backing_type: limitText(item.backing_type ?? '', 50),
    backing_code: limitText(item.backing_code ?? '', 20),
    film_code: limitText(item.film_code ?? '', 50),
    pattern_scale: limitText(item.pattern_scale ?? '', 20),
    has_script: limitText(item.has_script ?? '', 20),
    hs_code: limitText(item.hs_code ?? DEFAULT_HS_CODE, 20) ?? DEFAULT_HS_CODE,
    country_of_origin: limitText(item.country_of_origin ?? DEFAULT_ORIGIN, 10) ?? DEFAULT_ORIGIN,
    is_recycled: item.is_recycled ?? false,
    old_cm_number: limitText(item.old_cm_number ?? '', 20),
    new_cm_number: limitText(item.new_cm_number ?? '', 20),
    moq_sample_m: item.moq_sample_m ?? undefined,
    moq_production_m: item.moq_production_m ?? undefined,
    lead_time_sample_weeks: item.lead_time_sample_weeks ?? undefined,
    lead_time_production_weeks: item.lead_time_production_weeks ?? undefined,
    pdt_leadtime_weeks: item.pdt_leadtime_weeks ?? null,
    m_per_roll: decimalOrNull(item.m_per_roll, 4, 1),
    kg_per_roll: decimalOrNull(item.kg_per_roll, 4, 2),
    kg_per_m: decimalOrNull(item.kg_per_m, 3, 3),
    status: limitText(item.status ?? 'ACTIVE', 20) ?? 'ACTIVE',
  }
}

function isNumericOverflowError(error: { message?: string; code?: string }) {
  return error.code === '22003' || error.message?.toLowerCase().includes('numeric field overflow')
}

function stripItemNumericFields<T extends ItemInsert>(item: T): T {
  return {
    ...item,
    thickness_mm: null,
    weight_gsm: null,
    full_width_cm: null,
    cutable_width_cm: null,
    moq_sample_m: undefined,
    moq_production_m: undefined,
    lead_time_sample_weeks: undefined,
    lead_time_production_weeks: undefined,
    pdt_leadtime_weeks: null,
    m_per_roll: null,
    kg_per_roll: null,
    kg_per_m: null,
  }
}

function sanitizeColorInsert(color: ColorInsert): ColorInsert {
  return {
    color_id: toText(color.color_id).slice(0, 20),
    item_id: toText(color.item_id).slice(0, 20),
    color_name_en: toText(color.color_name_en).slice(0, 200),
    color_name_zh_tw: limitText(color.color_name_zh_tw ?? '', 200),
    color_name_zh_cn: limitText(color.color_name_zh_cn ?? '', 200),
    pantone_code: limitText(color.pantone_code ?? '', 20),
    coach_p_code: limitText(color.coach_p_code ?? '', 20),
    coach_cmp: limitText(color.coach_cmp ?? '', 50),
    pu_color_code: limitText(color.pu_color_code ?? '', 30),
    season_introduced: limitText(color.season_introduced ?? '', 20),
    season_expiry: limitText(color.season_expiry ?? '', 20),
    status: limitText(color.status ?? 'ACTIVE', 20) ?? 'ACTIVE',
  }
}

async function fetchExistingItemIds(supabase: ReturnType<typeof getSupabase>, itemIds: string[]) {
  const existing = new Set<string>()
  for (let i = 0; i < itemIds.length; i += 100) {
    const chunk = itemIds.slice(i, i + 100)
    const { data, error } = await supabase.from('items').select('item_id').in('item_id', chunk)
    if (error) throw error
    data?.forEach((row) => existing.add(row.item_id))
  }
  return existing
}

async function fetchExistingAliases(supabase: ReturnType<typeof getSupabase>, itemIds: string[]) {
  const existing = new Set<string>()
  for (let i = 0; i < itemIds.length; i += 100) {
    const chunk = itemIds.slice(i, i + 100)
    const { data, error } = await supabase
      .from('item_aliases')
      .select('item_id, alias_name, context_type, context_id')
      .in('item_id', chunk)
    if (error) throw error
    data?.forEach((row) => existing.add(`${row.item_id}::${row.context_type}::${row.context_id}::${row.alias_name ?? ''}`))
  }
  return existing
}

// ============================================================
// 아이템
// ============================================================

/** 아이템 목록 조회 (필터/검색/페이지네이션) */
// TODO: 인증 구현 후 public: false + requiredRoles 복원
export const getItems = createAction(
  { public: true },
  async (input: { search?: string; material_type?: string; status?: string; page?: number; pageSize?: number }) => {
    const supabase = getSupabase()
    const page = input.page ?? 1
    const pageSize = input.pageSize ?? 50
    const from = (page - 1) * pageSize
    const to = from + pageSize - 1

    let query = supabase
      .from('items')
      .select('*', { count: 'exact' })
      .order('common_name')
      .range(from, to)

    if (input.material_type) query = query.eq('material_type', input.material_type)
    if (input.status) query = query.eq('status', input.status)
    if (input.search) query = query.or(`common_name.ilike.%${input.search}%,item_id.ilike.%${input.search}%`)

    const { data, count, error } = await query
    if (error) throw error
    return { items: data ?? [], total: count ?? 0, page, pageSize }
  }
)

/** 아이템 상세 조회 (+ aliases + colors) */
// TODO: 인증 구현 후 public: false + requiredRoles 복원
export const getItemDetail = createAction(
  { public: true },
  async (input: { item_id: string }) => {
    const supabase = getSupabase()

    const [itemRes, aliasRes, colorRes] = await Promise.all([
      supabase.from('items').select('*').eq('item_id', input.item_id).single(),
      supabase.from('item_aliases').select('*').eq('item_id', input.item_id).order('context_type'),
      supabase.from('color_variants').select('*').eq('item_id', input.item_id).order('color_name_en'),
    ])

    if (itemRes.error) throw itemRes.error
    return {
      item: itemRes.data,
      aliases: aliasRes.data ?? [],
      colors: colorRes.data ?? [],
    }
  }
)

/** 아이템 생성 — D04 §1.1 items 전체 필드 */
export const createItem = createAction(
  { requiredRoles: ['admin'], auditAction: 'item.create' },
  async (input: {
    item_id: string
    common_name: string
    material_type: string
    thickness_mm?: number | null
    weight_gsm?: number | null
    full_width_cm?: number | null
    cutable_width_cm?: number | null
    composition?: string | null
    backing_type?: string | null
    backing_code?: string | null
    film_code?: string | null
    pattern_scale?: string | null
    has_script?: string | null
    hs_code: string
    country_of_origin: string
    old_cm_number?: string | null
    new_cm_number?: string | null
    m_per_roll?: number | null
    kg_per_roll?: number | null
    kg_per_m?: number | null
    pdt_leadtime_weeks?: number | null
  }, ctx) => {
    const supabase = getSupabase()
    // NOTE: nullable 필드는 undefined 전달 시 DB default(null) 적용
    // supabase gen types 재생성 후 as 단언 제거 가능
    const { data, error } = await supabase.from('items').insert({
      ...input,
      created_by: ctx.userId,
      updated_by: ctx.userId,
    }).select().single()
    if (error) throw error
    return data
  }
)

/** 아이템 엑셀 가져오기 — AI 기반으로 마스터 항목 추출 */
export const importItemsFromExcel = createAction(
  { public: true, auditAction: 'item.import_excel' },
  async (input: { filename: string; contentBase64: string }, ctx): Promise<ItemExcelImportResult> => {
    const supabase = getSupabase()
    const buffer = Buffer.from(input.contentBase64, 'base64')
    const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true })
    const weeklyParsed = parseWeeklyMasterColumns(workbook)
    const parsed = weeklyParsed.items.length > 0 ? weeklyParsed : await parseItemWorkbookWithAi(workbook, input.filename)

    if (parsed.errors.length > 0 && parsed.items.length === 0 && parsed.colors.length === 0 && parsed.aliases.length === 0) {
      return {
        filename: input.filename,
        sheets: workbook.SheetNames,
        itemsImported: 0,
        colorsImported: 0,
        aliasesImported: 0,
        skippedRows: parsed.skippedRows,
        errors: parsed.errors,
      }
    }

    let itemsImported = 0
    if (parsed.items.length > 0) {
      const actorColumns = isUuid(ctx.userId) ? { created_by: ctx.userId, updated_by: ctx.userId } : {}
      const itemsToUpsert = parsed.items.map((item) => ({
        ...sanitizeItemInsert(item),
        ...actorColumns,
      }))
      let { data, error } = await supabase
        .from('items')
        .upsert(itemsToUpsert, { onConflict: 'item_id' })
        .select('item_id')

      if (error && isNumericOverflowError(error)) {
        const retryPayload = itemsToUpsert.map(stripItemNumericFields)
        const retry = await supabase
          .from('items')
          .upsert(retryPayload, { onConflict: 'item_id' })
          .select('item_id')
        data = retry.data
        error = retry.error
        if (!error) {
          parsed.errors.push('일부 numeric 규격 필드가 DB 범위를 초과해 빈 값으로 저장되었습니다.')
        }
      }

      if (error) {
        return {
          filename: input.filename,
          sheets: workbook.SheetNames,
          itemsImported: 0,
          colorsImported: 0,
          aliasesImported: 0,
          skippedRows: parsed.skippedRows,
          errors: [`아이템 저장 실패: ${error.message}`],
        }
      }
      itemsImported = data?.length ?? 0
    }

    let colorsImported = 0
    if (parsed.colors.length > 0) {
      const colorsToUpsert = parsed.colors.map(sanitizeColorInsert)
      const { data, error } = await supabase
        .from('color_variants')
        .upsert(colorsToUpsert, { onConflict: 'color_id' })
        .select('color_id')

      if (error) {
        return {
          filename: input.filename,
          sheets: workbook.SheetNames,
          itemsImported,
          colorsImported: 0,
          aliasesImported: 0,
          skippedRows: parsed.skippedRows,
          errors: [`컬러 저장 실패: ${error.message}`],
        }
      }
      colorsImported = data?.length ?? 0
    }

    const aliasItemIds = Array.from(new Set(parsed.aliases.map((alias) => alias.item_id)))
    const existingItemIds = aliasItemIds.length > 0 ? await fetchExistingItemIds(supabase, aliasItemIds) : new Set<string>()
    const existingAliases = aliasItemIds.length > 0 ? await fetchExistingAliases(supabase, aliasItemIds) : new Set<string>()
    const batchKeys = new Set<string>()
    const aliasesToInsert: AliasInsert[] = []

    for (const alias of parsed.aliases) {
      if (!existingItemIds.has(alias.item_id)) continue
      const key = `${alias.item_id}::${alias.context_type}::${alias.context_id}::${alias.alias_name}`
      if (existingAliases.has(key) || batchKeys.has(key)) continue
      batchKeys.add(key)
      aliasesToInsert.push({
        item_id: alias.item_id,
        alias_name: alias.alias_name,
        alias_code: null,
        context_type: alias.context_type,
        context_id: alias.context_id,
        alias_type: alias.alias_type ?? 'COMMON_NAME',
      })
    }

    let aliasesImported = 0
    for (let i = 0; i < aliasesToInsert.length; i += 100) {
      const chunk = aliasesToInsert.slice(i, i + 100)
      const { data, error } = await supabase.from('item_aliases').insert(chunk).select('alias_id')
      if (error) {
        return {
          filename: input.filename,
          sheets: workbook.SheetNames,
          itemsImported,
          colorsImported,
          aliasesImported,
          skippedRows: parsed.skippedRows,
          errors: [`Alias 저장 실패: ${error.message}`],
        }
      }
      aliasesImported += data?.length ?? 0
    }

    return {
      filename: input.filename,
      sheets: workbook.SheetNames,
      itemsImported,
      colorsImported,
      aliasesImported,
      skippedRows: parsed.skippedRows,
      errors: parsed.errors,
    }
  },
)

/** 아이템 수정 */
export const updateItem = createAction(
  { requiredRoles: ['admin'], auditAction: 'item.update' },
  async (input: {
    item_id: string
    common_name?: string
    material_type?: string
    thickness_mm?: number | null
    full_width_cm?: number | null
    status?: string
    // 나머지 필드도 동일 패턴으로 추가 가능
  }, ctx) => {
    const { item_id, ...updates } = input
    const supabase = getSupabase()
    const { data, error } = await supabase
      .from('items')
      .update({ ...updates, updated_by: ctx.userId })
      .eq('item_id', item_id)
      .select()
      .single()
    if (error) throw error
    return data
  }
)

// ============================================================
// 아이템 Alias
// ============================================================

/** Alias 추가 — PO 파싱 시 자동 매칭의 핵심 */
export const createItemAlias = createAction(
  { requiredRoles: ['admin', 'mk_order', 'coach_order'], auditAction: 'alias.create' },
  async (input: { item_id: string; alias_name: string; context_type: string; context_id: string; alias_type?: string }) => {
    const supabase = getSupabase()
    const { data, error } = await supabase.from('item_aliases').insert({
      item_id: input.item_id,
      alias_name: input.alias_name,
      context_type: input.context_type,
      context_id: input.context_id,
      alias_code: null,
      alias_type: input.alias_type ?? 'COMMON_NAME',
    }).select().single()
    if (error) throw error
    return data
  }
)

// ============================================================
// 거래선 (Business Partners / SP)
// ============================================================

/** 거래선 목록 조회 */
export const getBusinessPartners = createAction(
  { requiredRoles: ['admin', 'executive', 'mk_order', 'coach_order', 'shipping', 'accounting'] },
  async (input: { search?: string; bp_type?: string; country?: string; page?: number; pageSize?: number }) => {
    const supabase = getSupabase()
    const page = input.page ?? 1
    const pageSize = input.pageSize ?? 50
    const from = (page - 1) * pageSize

    let query = supabase
      .from('business_partners')
      .select('*', { count: 'exact' })
      .order('kr_display_name')
      .range(from, from + pageSize - 1)

    if (input.bp_type) query = query.eq('bp_type', input.bp_type)
    if (input.country) query = query.eq('country', input.country)
    if (input.search) query = query.or(`legal_name.ilike.%${input.search}%,kr_display_name.ilike.%${input.search}%`)

    const { data, count, error } = await query
    if (error) throw error
    return { partners: data ?? [], total: count ?? 0, page, pageSize }
  }
)

/** 거래선 생성 */
export const createBusinessPartner = createAction(
  { requiredRoles: ['admin'], auditAction: 'bp.create' },
  async (input: {
    bp_id: string
    bp_type: string
    legal_name: string
    kr_display_name: string
    country: string
    // TODO: vn_display_name, parent_bp_id, payment_terms 등 D04 §1.4 참조
  }) => {
    const supabase = getSupabase()
    const { data, error } = await supabase.from('business_partners').insert({
      ...input,
      bp_level: 'ENTITY',
    }).select().single()
    if (error) throw error
    return data
  }
)

// ============================================================
// 컬러 Variant
// ============================================================

/** 컬러 목록 조회 (아이템별 필터) */
export const getColorVariants = createAction(
  {
    requiredRoles: [
      'admin',
      'executive',
      'development',
      'vn_design',
      'mk_order',
      'coach_order',
      'vn_pdt_mk',
      'vn_sales',
      'shipping',
      'accounting',
    ],
  },
  async (input: { item_id?: string; search?: string }) => {
    const supabase = getSupabase()
    let query = supabase.from('color_variants').select('*, items(common_name)').order('color_name_en')

    if (input.item_id) query = query.eq('item_id', input.item_id)
    if (input.search) query = query.or(`color_name_en.ilike.%${input.search}%,coach_p_code.ilike.%${input.search}%`)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

// ============================================================
// 가격 (Price Lists)
// ============================================================

// ============================================================
// 가격 (price_lists + price_list_items) — D09 §M1.4 + §3435
// 다차원: item × bp(SP) × destination_country × incoterm × price_source × min_qty
// 유효기간은 price_lists 헤더(valid_from / valid_to)에서 관리
// ============================================================

export interface PriceListItemRow {
  pli_id: number
  price_list_id: string
  item_id: string
  bp_id: string | null
  destination_country: string | null
  incoterm: string | null
  price: number
  min_qty: number | null
  price_source: string
  // join 필드
  item_name: string | null
  sp_name: string | null
  price_list_type: string | null
  currency: string | null
  valid_from: string | null
  valid_to: string | null
  is_active: boolean
}

/** 가격 목록 조회 (인덱스 화면) */
export const getPriceListItems = createAction(
  { requiredRoles: ['admin', 'executive', 'accounting'] },
  async (input: {
    search?: string
    item_id?: string
    bp_id?: string
    price_list_type?: string  // SELLING / BUYING / FACTORY / FOB / CNF_SEA / ...
    price_source?: string      // NEW / ML / CARRY_OVER / SURCHARGE
    status?: 'all' | 'active' | 'expired'
    page?: number
    pageSize?: number
  }) => {
    const supabase = getSupabase()
    const page = input.page ?? 1
    const pageSize = input.pageSize ?? 100
    const from = (page - 1) * pageSize
    const to = from + pageSize - 1

    let q = supabase
      .from('price_list_items')
      .select(
        `
        pli_id, price_list_id, item_id, bp_id, destination_country, incoterm,
        price, min_qty, price_source,
        items:item_id ( common_name ),
        business_partners:bp_id ( kr_display_name, legal_name ),
        price_lists!inner (
          price_list_id, price_list_type, currency, valid_from, valid_to, description
        )
      `,
        { count: 'exact' },
      )
      .range(from, to)

    if (input.item_id) q = q.eq('item_id', input.item_id)
    if (input.bp_id) q = q.eq('bp_id', input.bp_id)
    if (input.price_source) q = q.eq('price_source', input.price_source)
    if (input.price_list_type) q = q.eq('price_lists.price_list_type', input.price_list_type)

    const today = new Date().toISOString().slice(0, 10)
    if (input.status === 'active') {
      q = q.lte('price_lists.valid_from', today).or(`valid_to.is.null,valid_to.gte.${today}`, { foreignTable: 'price_lists' })
    } else if (input.status === 'expired') {
      q = q.lt('price_lists.valid_to', today)
    }

    const { data, error, count } = await q
    if (error) throw error

    type Row = NonNullable<typeof data>[number]
    const today2 = new Date().toISOString().slice(0, 10)
    const rows: PriceListItemRow[] = (data ?? []).map((r: Row) => {
      const items = r.items as { common_name?: string } | null
      const bp = r.business_partners as { kr_display_name?: string; legal_name?: string } | null
      const pl = r.price_lists as { valid_from?: string; valid_to?: string | null; price_list_type?: string; currency?: string } | null
      const valid_from = pl?.valid_from ?? null
      const valid_to = pl?.valid_to ?? null
      const is_active =
        (!valid_from || valid_from <= today2) && (!valid_to || valid_to >= today2)
      return {
        pli_id: r.pli_id,
        price_list_id: r.price_list_id,
        item_id: r.item_id,
        bp_id: r.bp_id,
        destination_country: r.destination_country,
        incoterm: r.incoterm,
        price: Number(r.price),
        min_qty: r.min_qty,
        price_source: r.price_source ?? 'NEW',
        item_name: items?.common_name ?? null,
        sp_name: bp?.kr_display_name ?? bp?.legal_name ?? null,
        price_list_type: pl?.price_list_type ?? null,
        currency: pl?.currency ?? null,
        valid_from,
        valid_to,
        is_active,
      }
    })

    // text search (item_name 또는 sp_name)
    const filtered = input.search
      ? rows.filter((r) => {
          const s = input.search!.toLowerCase()
          return (
            r.item_name?.toLowerCase().includes(s) ||
            r.item_id.toLowerCase().includes(s) ||
            r.sp_name?.toLowerCase().includes(s) ||
            r.bp_id?.toLowerCase().includes(s)
          )
        })
      : rows

    return { items: filtered, total: count ?? filtered.length, page, pageSize }
  },
)

/** 가격 헤더(price_list) 신규 생성 — 다차원 단가 그룹 */
export const createPriceList = createAction(
  { requiredRoles: ['admin', 'accounting'] },
  async (
    input: {
      price_list_id: string
      price_list_type: string
      currency: string
      valid_from: string
      valid_to?: string | null
      description?: string
    },
    ctx,
  ) => {
    const supabase = getSupabase()
    const { data, error } = await supabase
      .from('price_lists')
      .insert({
        price_list_id: input.price_list_id,
        price_list_type: input.price_list_type,
        currency: input.currency,
        valid_from: input.valid_from,
        valid_to: input.valid_to ?? null,
        description: input.description ?? null,
        created_by: ctx.userId ?? null,
      })
      .select()
      .single()
    if (error) throw error
    return data
  },
)

/** 가격 라인 추가/수정 (upsert by UNIQUE 키) — audit_log 자동 기록 */
export const upsertPriceListItem = createAction(
  { requiredRoles: ['admin', 'accounting'] },
  async (
    input: {
      pli_id?: number
      price_list_id: string
      item_id: string
      bp_id?: string | null
      destination_country?: string | null
      incoterm?: string | null
      price: number
      min_qty?: number | null
      price_source: 'NEW' | 'ML' | 'CARRY_OVER' | 'SURCHARGE'
    },
    ctx,
  ) => {
    const supabase = getSupabase()
    const payload = {
      price_list_id: input.price_list_id,
      item_id: input.item_id,
      bp_id: input.bp_id ?? null,
      destination_country: input.destination_country ?? null,
      incoterm: input.incoterm ?? null,
      price: input.price,
      min_qty: input.min_qty ?? null,
      price_source: input.price_source,
    }
    if (input.pli_id != null) {
      // 변경 전 값 조회 (감사용)
      const { data: before } = await supabase
        .from('price_list_items')
        .select('*')
        .eq('pli_id', input.pli_id)
        .single()
      const { data, error } = await supabase
        .from('price_list_items')
        .update(payload)
        .eq('pli_id', input.pli_id)
        .select()
        .single()
      if (error) throw error
      await logAudit({
        table_name: 'price_list_items',
        record_id: String(input.pli_id),
        action: 'UPDATE',
        user_id: ctx.userId ?? null,
        before: before ?? undefined,
        after: data ?? undefined,
      })
      return data
    } else {
      const { data, error } = await supabase
        .from('price_list_items')
        .insert(payload)
        .select()
        .single()
      if (error) throw error
      if (data) {
        await logAudit({
          table_name: 'price_list_items',
          record_id: String(data.pli_id),
          action: 'INSERT',
          user_id: ctx.userId ?? null,
          after: data,
        })
      }
      return data
    }
  },
)

/** 가격 항목 삭제 — audit_log 자동 기록 (운영은 헤더의 valid_to 만료가 권장) */
export const deletePriceListItem = createAction(
  { requiredRoles: ['admin'] },
  async (input: { pli_id: number }, ctx) => {
    const supabase = getSupabase()
    const { data: before } = await supabase
      .from('price_list_items')
      .select('*')
      .eq('pli_id', input.pli_id)
      .single()
    const { error } = await supabase.from('price_list_items').delete().eq('pli_id', input.pli_id)
    if (error) throw error
    if (before) {
      await logAudit({
        table_name: 'price_list_items',
        record_id: String(input.pli_id),
        action: 'DELETE',
        user_id: ctx.userId ?? null,
        before,
      })
    }
    return { ok: true }
  },
)

/** price_list 헤더 만료 (valid_to 설정) — 한 번에 그 헤더에 속한 모든 라인 만료 */
export const expirePriceList = createAction(
  { requiredRoles: ['admin', 'accounting'] },
  async (input: { price_list_id: string; expire_on?: string }) => {
    const supabase = getSupabase()
    const expireOn = input.expire_on ?? new Date().toISOString().slice(0, 10)
    const { data, error } = await supabase
      .from('price_lists')
      .update({ valid_to: expireOn })
      .eq('price_list_id', input.price_list_id)
      .select()
      .single()
    if (error) throw error
    return data
  },
)

/**
 * 활성 단가 자동 조회 — PI / 위클리에서 호출
 *
 * 우선순위 (가장 구체적 → 일반):
 *   1. SURCHARGE (있으면 가산용)
 *   2. NEW + (item, bp 정확 매치 + qty 충족 + incoterm 매치 + destination 매치)
 *   3. CARRY_OVER (이월)
 *   4. NEW + (bp 무관, brand 디폴트 가격)
 *
 * 반환: 1개 항목 (없으면 null)
 */
export const getActivePrice = createAction(
  { public: true },  // 내부 헬퍼 — PI 발행/위클리에서 호출
  async (input: {
    item_id: string
    bp_id?: string | null
    qty_m?: number
    destination_country?: string | null
    incoterm?: string | null
    price_list_type?: string  // 기본: SELLING (PI/위클리), BUYING(매입), FACTORY 등
  }): Promise<{
    pli_id: number
    price: number
    currency: string
    price_source: string
    price_list_id: string
  } | null> => {
    const supabase = getSupabase()
    const today = new Date().toISOString().slice(0, 10)
    const desiredType = input.price_list_type ?? 'SELLING'

    // 후보 라인 조회
    const q = supabase
      .from('price_list_items')
      .select(
        `pli_id, price, price_source, price_list_id, bp_id, min_qty, destination_country, incoterm,
         price_lists!inner ( price_list_type, currency, valid_from, valid_to )`,
      )
      .eq('item_id', input.item_id)
      .eq('price_lists.price_list_type', desiredType)
      .lte('price_lists.valid_from', today)

    const { data, error } = await q
    if (error) throw error

    type Cand = NonNullable<typeof data>[number]
    const today2 = today
    const valid = (data ?? []).filter((r: Cand) => {
      const pl = r.price_lists as { valid_to?: string | null; currency?: string }
      return !pl?.valid_to || pl.valid_to >= today2
    })

    // 가장 구체적인 매치 점수
    function score(r: Cand): number {
      let s = 0
      if (input.bp_id && r.bp_id === input.bp_id) s += 100
      else if (!r.bp_id) s += 10  // 디폴트 가격
      else return -1  // bp 미스매치 (다른 SP 전용가) → 제외
      if (input.destination_country && r.destination_country === input.destination_country) s += 50
      else if (!r.destination_country) s += 5
      else return -1
      if (input.incoterm && r.incoterm === input.incoterm) s += 25
      else if (!r.incoterm) s += 2
      else return -1
      if (input.qty_m != null && r.min_qty != null) {
        if (input.qty_m >= r.min_qty) s += r.min_qty
        else return -1  // 최소수량 미달
      }
      // 우선순위: SURCHARGE > NEW > CARRY_OVER > ML
      const sourcePri: Record<string, number> = { SURCHARGE: 4, NEW: 3, CARRY_OVER: 2, ML: 1 }
      s += (sourcePri[r.price_source ?? 'NEW'] ?? 0) * 1000
      return s
    }

    const ranked = valid
      .map((r: Cand) => ({ r, s: score(r) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => b.s - a.s)

    if (ranked.length === 0) return null
    const top = ranked[0]!.r
    const pl = top.price_lists as { currency?: string }
    return {
      pli_id: top.pli_id,
      price: Number(top.price),
      currency: pl?.currency ?? 'USD',
      price_source: top.price_source ?? 'NEW',
      price_list_id: top.price_list_id,
    }
  },
)

/**
 * 활성 단가 후보 목록 — 위클리/PO 확정 단가 드롭다운용
 *
 * D04/INT-010 §4.2~§4.4: 단가는 master 등록분만 사용. 사용자 임의 입력 금지.
 * 반환: 해당 item × bp 의 현재 활성(valid_from ≤ today ≤ valid_to) 단가 전체.
 * 정렬: SURCHARGE → NEW → CARRY_OVER → ML, 같은 source 내 effective_from desc.
 */
export const listActivePrices = createAction(
  { public: true },
  async (input: {
    item_id: string
    bp_id?: string | null
    qty_m?: number | null
    destination_country?: string | null
    incoterm?: string | null
    price_list_type?: string // 기본 SELLING
  }): Promise<
    Array<{
      pli_id: number
      price: number
      currency: string
      price_source: 'NEW' | 'ML' | 'CARRY_OVER' | 'SURCHARGE'
      min_qty: number | null
      destination_country: string | null
      incoterm: string | null
      valid_from: string
      valid_to: string | null
      notes: string | null
    }>
  > => {
    const supabase = getSupabase()
    const today = new Date().toISOString().slice(0, 10)
    const desiredType = input.price_list_type ?? 'SELLING'

    const { data, error } = await supabase
      .from('price_list_items')
      .select(
        `pli_id, price, price_source, bp_id, min_qty, destination_country, incoterm,
         price_lists!inner ( price_list_type, currency, valid_from, valid_to )`,
      )
      .eq('item_id', input.item_id)
      .eq('price_lists.price_list_type', desiredType)
      .lte('price_lists.valid_from', today)
    if (error) throw error

    type Row = NonNullable<typeof data>[number]
    const rows = (data ?? []).filter((r: Row) => {
      const pl = r.price_lists as { valid_to?: string | null }
      if (pl?.valid_to && pl.valid_to < today) return false
      // bp 필터: 입력된 bp 또는 디폴트(bp_id null) 만 허용. 타 bp 전용가는 제외.
      if (input.bp_id && r.bp_id && r.bp_id !== input.bp_id) return false
      if (input.destination_country && r.destination_country && r.destination_country !== input.destination_country) return false
      if (input.incoterm && r.incoterm && r.incoterm !== input.incoterm) return false
      if (input.qty_m != null && r.min_qty != null && input.qty_m < r.min_qty) return false
      return true
    })

    const sourceOrder: Record<string, number> = { SURCHARGE: 4, NEW: 3, CARRY_OVER: 2, ML: 1 }
    const result = rows.map((r: Row) => {
      const pl = r.price_lists as { currency?: string; valid_from?: string; valid_to?: string | null }
      return {
        pli_id: r.pli_id,
        price: Number(r.price),
        currency: pl?.currency ?? 'USD',
        price_source: (r.price_source ?? 'NEW') as 'NEW' | 'ML' | 'CARRY_OVER' | 'SURCHARGE',
        min_qty: r.min_qty ?? null,
        destination_country: r.destination_country ?? null,
        incoterm: r.incoterm ?? null,
        valid_from: pl?.valid_from ?? today,
        valid_to: pl?.valid_to ?? null,
        notes: null,
      }
    })
    result.sort((a, b) => {
      const ds = (sourceOrder[b.price_source] ?? 0) - (sourceOrder[a.price_source] ?? 0)
      if (ds !== 0) return ds
      return (b.valid_from ?? '').localeCompare(a.valid_from ?? '')
    })
    return result
  },
)

/** 가격 변경 이력 (audit_log 기반) */
export const getPriceHistory = createAction(
  { requiredRoles: ['admin', 'executive', 'accounting'] },
  async (input: { item_id?: string; bp_id?: string; pli_id?: number; limit?: number }) => {
    const supabase = getSupabase()
    let q = supabase
      .from('audit_log')
      .select('*')
      .eq('table_name', 'price_list_items')
      .order('created_at', { ascending: false })
      .limit(input.limit ?? 100)

    if (input.pli_id != null) q = q.eq('record_id', String(input.pli_id))
    // item_id / bp_id 필터는 metadata 검색 — JSONB 검사
    const { data, error } = await q
    if (error) throw error
    let rows = data ?? []
    if (input.item_id || input.bp_id) {
      rows = rows.filter((r) => {
        const cf = (r.changed_fields ?? {}) as { before?: Record<string, unknown>; after?: Record<string, unknown> }
        const after = cf.after ?? {}
        const before = cf.before ?? {}
        if (input.item_id && after.item_id !== input.item_id && before.item_id !== input.item_id) return false
        if (input.bp_id && after.bp_id !== input.bp_id && before.bp_id !== input.bp_id) return false
        return true
      })
    }
    return rows
  },
)

/** SP 옵션 조회 (드롭다운용) — bp_type 필터 */
export const getSuppliersForSelect = createAction(
  { public: true },
  async (input: { bp_type?: string; limit?: number }) => {
    const supabase = getSupabase()
    let q = supabase
      .from('business_partners')
      .select('bp_id, kr_display_name, legal_name, bp_type, country')
      .order('kr_display_name')
      .limit(input.limit ?? 200)
    if (input.bp_type) q = q.eq('bp_type', input.bp_type)
    const { data, error } = await q
    if (error) throw error
    return data ?? []
  },
)

// ============================================================
// 코드 마스터 (룩업)
// ============================================================

/** 코드 마스터 카테고리별 조회 — 전 화면에서 사용 */
export const getCodeMaster = createAction(
  { public: true }, // 코드 마스터는 인증 없이 조회 가능
  async (input: { category?: string }) => {
    const supabase = getSupabase()
    let query = supabase
      .from('code_master')
      .select('*')
      .eq('is_active', true)
      .order('sort_order')

    if (input.category) query = query.eq('category', input.category)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)
