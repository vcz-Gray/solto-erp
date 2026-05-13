/**
 * PO SP 템플릿 라이브러리 (P1 — 2026-05-13)
 * 원천: PO-001~030 (20+ SP 양식 분석, raw-analysis/PO__all-formats.md)
 *
 * 작동:
 *   1. PO#/파일명/본문 키워드로 SP 자동 식별 → 해당 템플릿 적용
 *   2. 미매칭 시 LLM 폴백 (vision-multimodal)
 *   3. 모든 결과는 신뢰도 + warnings + suggestions 반환
 */

export interface PoSpTemplate {
  /** SP 식별자 (business_partners.bp_id가 있으면 매칭) */
  sp_key: string
  /** SP 표시명 */
  sp_name: string
  /** PO# prefix/패턴 (정규식) */
  po_number_patterns: RegExp[]
  /** PO 본문/파일명에 등장하는 식별 키워드 (한글/중문 포함) */
  identifiers: string[]
  /** 파일 형식별 추출 규칙 */
  xlsx_columns?: {
    description: number[]
    color: number[]
    qty: number[]
    unit_price: number[]
    division?: number[]
    destination?: number[]
    delivery_date?: number[]
    /** 헤더 행 인덱스 (스킵) */
    header_row?: number
  }
  /** 컬러 표기 언어 (zh_cn / zh_tw / ko / en) */
  color_language?: 'en' | 'zh_cn' | 'zh_tw' | 'ko' | 'mixed'
  /** 단가 단위 */
  currency_hint?: 'USD' | 'KRW' | 'CNY'
  /** 비고 */
  notes?: string
}

export const PO_TEMPLATES: PoSpTemplate[] = [
  // === SUPERL 그룹 (EH/EK/ES/CP) — PO-005/006/010/011/012/024 ===
  {
    sp_key: 'SUPERL_CAM',
    sp_name: 'SUPERL CAMBODIA',
    po_number_patterns: [/^EH-?\d{6}\/\d{4,5}$/i, /\bEH-?20\d{4}\/\d{4,5}/i],
    identifiers: ['SUPERL', 'EH-'],
    xlsx_columns: {
      description: [3, 4, 5],
      color: [6, 7],
      qty: [8, 9],
      unit_price: [10, 11],
      header_row: 1,
    },
    color_language: 'en',
    currency_hint: 'USD',
  },
  {
    sp_key: 'SIGLO',
    sp_name: 'SIGLO (CAMBODIA)',
    po_number_patterns: [/^EK-?\d{6}\/\d{4,5}$/i],
    identifiers: ['SIGLO', 'EK-'],
    color_language: 'en',
  },
  {
    sp_key: 'MONTEREY',
    sp_name: 'MONTEREY (PH)',
    po_number_patterns: [/^ES-?\d{6}\/\d{4,5}$/i],
    identifiers: ['MONTEREY', 'ES-'],
    color_language: 'en',
  },
  {
    sp_key: 'SUPERL_HK',
    sp_name: 'SUPERL (HK)',
    po_number_patterns: [/^CP-?\d{6}\/\d{4,5}$/i],
    identifiers: ['CP-', 'SUPERL HK'],
    color_language: 'en',
  },
  {
    sp_key: 'DLUXE_GROUP',
    sp_name: "D'LUXE GROUP",
    po_number_patterns: [/^\d{10}MKTE\s?[BP]$/i, /\bMKTE\s?[BP]\b/i],
    identifiers: ["D'LUXE", 'DLUXE', 'MKTE'],
    xlsx_columns: {
      description: [4, 5, 0, 1],
      color: [11, 7, 6, 2],
      qty: [12, 10, 7, 3],
      unit_price: [13, 8, 4],
      header_row: 5,
    },
    color_language: 'en',
    currency_hint: 'USD',
    notes: 'MKTE B=Blank/Solid, MKTE P=Print',
  },

  // === JS CORPORATION (JSB/JSJ) — PO-001/002 ===
  // 실측: 헤더 row13 (BUYER/SEASON/Item/Spec/Unit/Color/Q'ty/U/Price/Amount)
  //       데이터 row14+ (cols 0:buyer, 1:season, 4:item, 7:spec, 9:unit, 11:color, 12:qty, 13:price)
  {
    sp_key: 'JS_CORP_JSB',
    sp_name: 'JS CORPORATION (Dongguan)',
    po_number_patterns: [/^1\d{6}-\d{3}$/, /^JSB/],
    identifiers: ['JS CORPORATION', 'JS BUILDING', 'JSB', 'BOYOLALI'],
    xlsx_columns: {
      description: [4],
      color: [11],
      qty: [12],
      unit_price: [13],
      header_row: 14,
    },
    color_language: 'en',
    currency_hint: 'USD',
  },
  {
    sp_key: 'JS_CORP_JSJ',
    sp_name: 'JS CORPORATION (Jakarta)',
    po_number_patterns: [/^JSJ/, /^1\d{6}-07\d$/],
    identifiers: ['JS CORPORATION', 'JS JAKARTA', 'Jakarta', 'JSJ'],
    xlsx_columns: {
      description: [4],
      color: [11],
      qty: [12],
      unit_price: [13],
      header_row: 14,
    },
    color_language: 'en',
    currency_hint: 'USD',
  },

  // === POWER LOONG — PO-004 ===
  // 실측: 헤더 row10 (PO NO/DESCRIPTION/SPECIFICATION/COLOR/QUANTITY/UNIT/PRICE/AMOUNT/NOTES)
  //       데이터 row11+ (cols 0:po, 1:desc, 2:spec, 3:color, 4:qty, 5:unit, 6:price)
  {
    sp_key: 'POWER_LOONG',
    sp_name: 'POWER LOONG SHOES',
    po_number_patterns: [/^BL\d{6}-/i, /^BL\d{6}\/\d/i],
    identifiers: ['POWER LOONG', 'POWER LOONG SHOES', '保龙', 'POWERLOO'],
    xlsx_columns: {
      description: [1],
      color: [3],
      qty: [4],
      unit_price: [6],
      header_row: 11,
    },
    color_language: 'mixed',
    currency_hint: 'USD',
    notes: '중국어+영어 혼합 — col3 컬러는 중국어',
  },

  // === VENTURA — PO-007/008 ===
  {
    sp_key: 'VENTURA_BD',
    sp_name: 'VENTURA (Bangladesh)',
    po_number_patterns: [/^BWA\d{6}$/i],
    identifiers: ['VENTURA', 'Ventura', 'BWA'],
    color_language: 'en',
  },
  {
    sp_key: 'VENTURA_CAM',
    sp_name: 'VENTURA (Cambodia)',
    po_number_patterns: [/^CWA\d{6}$/i],
    identifiers: ['Ventura Leatherware', 'CWA'],
    color_language: 'en',
  },

  // === STELLA — PO-009/027 ===
  {
    sp_key: 'STELLA_MACAU',
    sp_name: 'STELLA International (Macau)',
    po_number_patterns: [/^DDPOGD\d{8}$/i],
    identifiers: ['STELLA INTERNATIONAL', 'DDPOGD'],
    color_language: 'en',
  },
  {
    sp_key: 'CERES_TP',
    sp_name: 'CERES FOOTWEAR (TP)',
    po_number_patterns: [/^TPPOGD\d{8}/i, /^TPPOGD\d+[+]\d+/i],
    identifiers: ['CERES FOOTWEAR', 'TPPOGD'],
    color_language: 'en',
  },

  // === PT.QUEEN — PO-003 ===
  {
    sp_key: 'PT_QUEEN',
    sp_name: 'PT.QUEEN PACIFIC SUKSESABADI',
    po_number_patterns: [/^F\d{2}\s?-\s?C\d{3,4}/i],
    identifiers: ['PT.QUEEN', 'QUEEN PACIFIC', 'MS YAO'],
    color_language: 'en',
  },

  // === CNDEGRE — PO-015/016 ===
  {
    sp_key: 'CNDEGRE',
    sp_name: 'CNDEGRE INTERNATIONAL',
    po_number_patterns: [/^ISO\d{5,6}$/i],
    identifiers: ['CNDEGRE', '合同书', 'ISO'],
    color_language: 'zh_cn',
    currency_hint: 'CNY',
    notes: '중국어 合同书 형식',
  },

  // === SUNGJIN — PO-017 ===
  {
    sp_key: 'SUNGJIN',
    sp_name: 'SUNGJIN INC',
    po_number_patterns: [/^S2\d{1}MK\d{4}$/i],
    identifiers: ['SUNGJIN', '성진', '동대문구'],
    color_language: 'ko',
    currency_hint: 'KRW',
  },

  // === KH EXPORTS — PO-018/025 ===
  {
    sp_key: 'KH_EXPORTS',
    sp_name: 'KH EXPORTS INDIA',
    po_number_patterns: [/^MK\d{5,6}$/i, /^KH\d{6}-\d{3}$/i, /^77\d{3,4}$/],
    identifiers: ['K H EXPORTS', 'KH EXPORTS', '订单', 'MATERIAL PURCHASE ORDER', 'POONAMALLEE'],
    xlsx_columns: {
      description: [1, 2],
      color: [10],
      qty: [17],
      unit_price: [24],
      header_row: 15,
    },
    color_language: 'mixed',
    currency_hint: 'USD',
    notes: '인도 KH — Description+LFAB 코드 2행 구조',
  },

  // === DONGGUAN LIDUO — PO-019 ===
  {
    sp_key: 'LIDUO',
    sp_name: 'DONGGUAN LIDUO SHOES',
    po_number_patterns: [/^MKF\d{2}\d{6}-\d/i],
    identifiers: ['LIDUO', '丽多'],
    xlsx_columns: {
      description: [4, 5],
      color: [6, 7],
      qty: [8],
      unit_price: [9],
      header_row: 1,
    },
    color_language: 'mixed',
    currency_hint: 'USD',
    notes: '16컬럼 체계적 양식',
  },

  // === HUA QIANG — PO-025 (KH 명의) ===
  {
    sp_key: 'HUA_QIANG',
    sp_name: 'HUA QIANG (HK)',
    po_number_patterns: [/^KH\d{6}-\d{3}$/i],
    identifiers: ['HUA QIANG', '华强', '订购单'],
    color_language: 'zh_cn',
    notes: '중국어 订购单 양식',
  },

  // === MERIT ASCENT — PO-013 ===
  {
    sp_key: 'MERIT_ASCENT',
    sp_name: 'MERIT ASCENT',
    po_number_patterns: [/^JT\d{9}$/i],
    identifiers: ['MERIT ASCENT'],
    color_language: 'mixed',
    notes: 'JPG 사진 캡처 — OCR 필요',
  },

  // === JY LUX FOOTWEAR — PO-014 ===
  {
    sp_key: 'JY_LUX',
    sp_name: 'JY LUX FOOTWEAR',
    po_number_patterns: [/^JY\d{9}$/i],
    identifiers: ['JY LUX', 'DIM TAI'],
    color_language: 'mixed',
    notes: 'JPG 사진 캡처 — OCR 필요',
  },

  // === PROSPECT/TRIPLE FOCUS — PO-021/022 ===
  {
    sp_key: 'PROSPECT_FOCUS',
    sp_name: 'PROSPECT FOCUS',
    po_number_patterns: [/^PO#?\s?4\d{5}$/i, /\b408\d{3}\b/],
    identifiers: ['PROSPECT FOCUS', 'Matthew Zou', 'D1 BULK'],
    color_language: 'mixed',
  },
  {
    sp_key: 'TRIPLE_FOCUS',
    sp_name: 'TRIPLE FOCUS',
    po_number_patterns: [/^PO#?\s?6\d{5}$/i, /\b605\d{3}\b/],
    identifiers: ['TRIPLE FOCUS', 'D3D4'],
    color_language: 'mixed',
  },

  // === BELT MASTER — PO-023 ===
  {
    sp_key: 'BELT_MASTER',
    sp_name: 'BELT MASTER',
    po_number_patterns: [/^BMS\d{8}$/i],
    identifiers: ['BELT MASTER', '萬益', '万益', '皮革'],
    color_language: 'zh_tw',
    notes: '대만/중국어',
  },

  // === TANGERINE SKIES — PO-028 ===
  {
    sp_key: 'TANGERINE',
    sp_name: 'TANGERINE SKIES',
    po_number_patterns: [/^TSC-\d{4,5}$/i],
    identifiers: ['TANGERINE', 'HARYANA'],
    color_language: 'en',
  },

  // === THUAN PHAT (=FUQING) — PO-026 ===
  {
    sp_key: 'THUAN_PHAT',
    sp_name: 'THUAN PHAT (FUQING)',
    po_number_patterns: [/^XINGHAI$/i, /XINGHAI/i],
    identifiers: ['THUAN PHAT', 'FUQING', '大货采购单'],
    color_language: 'zh_cn',
  },

  // === SHEEN BRIDGE — PO-029 ===
  {
    sp_key: 'SHEEN_BRIDGE',
    sp_name: 'SHEEN BRIDGE',
    po_number_patterns: [/^VN\d{11}SO$/i],
    identifiers: ['SHEEN BRIDGE', '대만'],
    color_language: 'zh_tw',
  },

  // === PROPERWELL VIETNAM — PO-030 ===
  {
    sp_key: 'PROPERWELL',
    sp_name: 'PROPERWELL VIETNAM',
    po_number_patterns: [/^VNPP\d{8}$/i],
    identifiers: ['PROPERWELL', 'NEW ORDER', '빈즈엉'],
    color_language: 'en',
  },

  // === 기타 (Official) ===
  {
    sp_key: 'OFFICIAL_EK',
    sp_name: 'Official Purchase (EK853)',
    po_number_patterns: [/^EK\d{3}$/i],
    identifiers: ['Official purchase order', 'JAMES LEE', 'KELLY JUNG'],
    color_language: 'en',
  },
]

/**
 * PO 텍스트/파일명/PO#로 SP 템플릿 자동 추정
 */
export function detectPoTemplate(
  text: string,
  fileName: string,
  poNumber?: string,
): { template: PoSpTemplate | null; confidence: number; reason: string } {
  const haystack = `${text}\n${fileName}\n${poNumber ?? ''}`.toUpperCase()

  // 1) PO# 정규식 우선
  if (poNumber) {
    for (const t of PO_TEMPLATES) {
      for (const re of t.po_number_patterns) {
        if (re.test(poNumber)) {
          return { template: t, confidence: 0.95, reason: `PO# 패턴 매칭 (${re})` }
        }
      }
    }
  }

  // 2) 본문 키워드 식별
  const scores: Array<{ t: PoSpTemplate; score: number }> = []
  for (const t of PO_TEMPLATES) {
    let score = 0
    for (const id of t.identifiers) {
      if (haystack.includes(id.toUpperCase())) score += 1
    }
    if (score > 0) scores.push({ t, score })
  }
  scores.sort((a, b) => b.score - a.score)
  if (scores.length > 0 && scores[0]!.score >= 1) {
    const conf = Math.min(0.92, 0.6 + scores[0]!.score * 0.1)
    return {
      template: scores[0]!.t,
      confidence: conf,
      reason: `키워드 매칭 (${scores[0]!.score}건)`,
    }
  }

  return { template: null, confidence: 0, reason: '템플릿 미매칭 — LLM 폴백' }
}

/**
 * SP 템플릿 + Description 정규화 규칙 — 30+ MK 변형 처리
 * 원천: MKD-006 §8a (ITEM NAME 30+ 변형)
 */
export interface ItemMatchResult {
  base_construction: string | null
  size_class: string | null
  backing: string | null
  sub_line: string | null
  special_feature: string | null
  normalized: string
  confidence: number
  warnings: string[]
}

const MK_ITEM_PATTERNS: Array<{ regex: RegExp; result: Partial<ItemMatchResult> }> = [
  // Base construction — 더 구체적인 패턴 먼저 (이름이 길수록 우선)
  { regex: /BIAGIO[^.]*PEBBLE\s*PVC/i, result: { base_construction: 'BIAGIO PEBBLE PVC', confidence: 0.92 } },
  { regex: /BIAGIO/i, result: { base_construction: 'BIAGIO PEBBLE PVC', confidence: 0.88 } },
  { regex: /HERITAGE\s*COATED\s*CANVAS/i, result: { base_construction: 'HERITAGE CANVAS', confidence: 0.9 } },
  { regex: /GLOSSY\s*COATED\s*TWILL/i, result: { base_construction: 'GLOSSY COATED TWILL', sub_line: 'OBSOLETE', confidence: 0.88, warnings: ['SP_OBSOLETE_LINE'] } },
  { regex: /COATED\s*TWILL/i, result: { base_construction: 'COATED TWILL', confidence: 0.88 } },
  { regex: /SAFFIANO/i, result: { base_construction: 'SAFFIANO', confidence: 0.86 } },
  { regex: /SEMI\s*LUX/i, result: { base_construction: 'SEMI LUX', confidence: 0.84 } },
  { regex: /PEBBLE\s*PVC/i, result: { base_construction: 'PEBBLE PVC', confidence: 0.82 } },
  { regex: /SIG\s+SM/i, result: { base_construction: 'MK SIG SM', confidence: 0.9 } },
  { regex: /SIG\s+MD/i, result: { base_construction: 'MK SIG MD', confidence: 0.9 } },
  { regex: /SIG\s+XS/i, result: { base_construction: 'MK SIG XS', confidence: 0.9 } },
  { regex: /RUBBER\s*TEXTURE/i, result: { base_construction: 'RUBBER TEXTURE', confidence: 0.85 } },
  // Size class
  { regex: /\b(SM|MD|XS|EM)\b/i, result: { size_class: '$1' } },
  // Sub-line
  { regex: /\bOUTLET\b/i, result: { sub_line: 'OUTLET' } },
  { regex: /\bMAINLINE\b/i, result: { sub_line: 'MAINLINE' } },
  { regex: /SOFT\s*UNLINED/i, result: { sub_line: 'SOFT UNLINED' } },
  { regex: /ULTRA\s*THIN/i, result: { sub_line: 'ULTRA THIN' } },
  { regex: /NEW\s*LOGO\s*SIZE/i, result: { sub_line: 'NEW LOGO SIZE' } },
  // Backing
  { regex: /CANVAS\s*BACK(ING)?/i, result: { backing: 'CANVAS' } },
  { regex: /OUTLET\s*BACK(ING)?|OFF\s*PRICE\s*BACK(ING)?/i, result: { backing: 'OUTLET/OFF-PRICE' } },
  // Special features
  { regex: /UNDER\s*GLASS|UNDERGLASS/i, result: { special_feature: 'UNDER GLASS' } },
  { regex: /SMOOTH\s*PATENT/i, result: { special_feature: 'SMOOTH PATENT' } },
  { regex: /DOUBLE\s*SIDED|DBLSD/i, result: { special_feature: 'DOUBLE SIDED' } },
  // Coach T-codes
  { regex: /T-?\d{4,5}-?\d{0,2}/i, result: { base_construction: 'COACH T-CODE', confidence: 0.95 } },
]

// 더 구체적인 base 매칭이 일반 SIG SM/MD/XS를 덮어쓰지 않도록 우선순위
const SPECIFIC_BASES = new Set([
  'COATED TWILL',
  'HERITAGE CANVAS',
  'GLOSSY COATED TWILL',
  'SAFFIANO',
  'SEMI LUX',
  'BIAGIO PEBBLE PVC',
  'PEBBLE PVC',
  'RUBBER TEXTURE',
  'COACH T-CODE',
])

export function matchMkItem(rawDescription: string): ItemMatchResult {
  const result: ItemMatchResult = {
    base_construction: null,
    size_class: null,
    backing: null,
    sub_line: null,
    special_feature: null,
    normalized: rawDescription,
    confidence: 0,
    warnings: [],
  }
  let bestConf = 0
  // Fallback: 비접속 "MK SIG ... SM" — sub_line이 사이에 들어간 케이스 (SOFT UNLINED / ULTRA THIN / NEW LOGO / etc.)
  if (/MK\s+SIG\b/i.test(rawDescription)) {
    const sizeMatch = rawDescription.match(/\b(SM|MD|XS|EM)\b/i)
    if (sizeMatch) {
      result.base_construction = `MK SIG ${sizeMatch[1]!.toUpperCase()}`
      result.size_class = sizeMatch[1]!.toUpperCase()
      bestConf = 0.85
    }
  }
  for (const { regex, result: r } of MK_ITEM_PATTERNS) {
    const m = rawDescription.match(regex)
    if (m) {
      // base_construction 우선순위:
      //  - 더 긴 / 더 구체적 매칭 보존 ("BIAGIO PEBBLE PVC" > "PEBBLE PVC")
      //  - SPECIFIC_BASES가 비특이(일반 MK SIG SM 등)를 덮어씀
      if (r.base_construction) {
        const incoming = r.base_construction
        const current = result.base_construction
        const isIncomingSpecific = SPECIFIC_BASES.has(incoming)
        const isCurrentSpecific = current ? SPECIFIC_BASES.has(current) : false
        const currentContainsIncoming = !!current && current.toUpperCase().includes(incoming.toUpperCase())
        const incomingContainsCurrent = !!current && incoming.toUpperCase().includes(current.toUpperCase())
        if (!current) {
          result.base_construction = incoming
        } else if (isIncomingSpecific && !isCurrentSpecific) {
          result.base_construction = incoming
        } else if (currentContainsIncoming) {
          // 현재가 더 구체적/긴 표현 → 유지
        } else if (incomingContainsCurrent) {
          result.base_construction = incoming
        }
      }
      if (r.size_class) result.size_class = m[1]?.toUpperCase() ?? r.size_class
      // 한 번 설정되면 덮어쓰지 않음 (먼저 매칭된 패턴이 더 특이하다고 가정)
      if (r.backing && !result.backing) result.backing = r.backing
      if (r.sub_line && !result.sub_line) result.sub_line = r.sub_line
      if (r.special_feature && !result.special_feature) result.special_feature = r.special_feature
      if (r.warnings) result.warnings.push(...r.warnings)
      const conf = r.confidence ?? (r.special_feature || r.sub_line || r.backing ? 0.55 : 0)
      if (conf > bestConf) bestConf = conf
    }
  }
  result.confidence = bestConf

  // 정규화 문자열
  const parts: string[] = []
  if (result.base_construction) parts.push(result.base_construction)
  if (result.size_class && !result.base_construction?.includes(result.size_class)) parts.push(result.size_class)
  if (result.sub_line) parts.push(`(${result.sub_line})`)
  if (result.backing) parts.push(`w/ ${result.backing}`)
  if (result.special_feature) parts.push(result.special_feature)
  result.normalized = parts.join(' ').trim() || rawDescription

  if (bestConf < 0.7) result.warnings.push('LOW_CONFIDENCE')
  if (/[一-鿿]/.test(rawDescription)) result.warnings.push('CHINESE_DETECTED')

  return result
}

/**
 * 컬러 매핑 — 다국어 컬러명 → color_variants 후보
 * 중국어/한국어 컬러명 + 정규화 결과 + 자체 매핑 사전 사용
 */
const COLOR_DICT: Record<string, string> = {
  // 중국어 → 영어
  '棕色': 'BROWN',
  '黑色': 'BLACK',
  '白色': 'WHITE',
  '红色': 'RED',
  '蓝色': 'BLUE',
  '绿色': 'GREEN',
  '黄色': 'YELLOW',
  '灰色': 'GREY',
  '粉色': 'PINK',
  '紫色': 'PURPLE',
  // 한국어
  '검정': 'BLACK',
  '흰색': 'WHITE',
  '갈색': 'BROWN',
  '회색': 'GREY',
  '남색': 'NAVY',
}

export function normalizeColor(raw: string): { normalized: string; warnings: string[] } {
  const warnings: string[] = []
  let normalized = raw.trim()
  for (const [src, dst] of Object.entries(COLOR_DICT)) {
    if (normalized.includes(src)) {
      normalized = normalized.replace(src, dst)
      warnings.push('CHINESE_DETECTED')
    }
  }
  return { normalized: normalized.toUpperCase(), warnings }
}
