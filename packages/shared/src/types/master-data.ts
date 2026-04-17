/**
 * 마스터 데이터 타입 (D04 §1)
 */

/** 아이템 */
export interface Item {
  item_id: string
  common_name: string
  material_type: string
  thickness_mm: number | null
  weight_gsm: number | null
  full_width_cm: number | null
  cutable_width_cm: number | null
  composition: string | null
  backing_type: string | null
  backing_code: string | null
  film_code: string | null
  pattern_scale: string | null
  has_script: string | null
  hs_code: string
  country_of_origin: string
  is_recycled: boolean
  old_cm_number: string | null
  new_cm_number: string | null
  moq_sample_m: number
  moq_production_m: number
  lead_time_sample_weeks: number
  lead_time_production_weeks: number
  pdt_leadtime_weeks: number | null
  m_per_roll: number | null
  kg_per_roll: number | null
  kg_per_m: number | null
  status: 'ACTIVE' | 'ARCHIVED' | 'DISCONTINUED'
}

/** 아이템 Alias */
export interface ItemAlias {
  alias_id: number
  item_id: string
  context_type: 'BRAND' | 'SP' | 'INTERNAL'
  context_id: string
  alias_code: string | null
  alias_name: string | null
  alias_type: string
  is_primary: boolean
}

/** 컬러 변형 */
export interface ColorVariant {
  color_id: string
  item_id: string
  color_name_en: string
  color_name_zh_tw: string | null
  color_name_zh_cn: string | null
  pantone_code: string | null
  coach_p_code: string | null
  coach_cmp: string | null
  pu_color_code: string | null
  season_introduced: string | null
  season_expiry: string | null
  status: 'ACTIVE' | 'CARRY_OVER' | 'EXPIRED' | 'ARCHIVED'
}

/** 거래처 (SP/공장/포워더 통합) */
export interface BusinessPartner {
  bp_id: string
  bp_type: string
  bp_level: string
  parent_bp_id: string | null
  legal_name: string
  kr_display_name: string | null
  vn_display_name: string | null
  country: string
  address: string | null
  currency: string
  payment_terms: string
  payment_terms_days: number | null
  solto_vendor_code: string | null
  po_prefix: string | null
  material_code_system: string | null
  fob_port: string | null
  tax_id: string | null
  has_own_erp: boolean
  contact_name: string | null
  contact_email: string | null
  status: 'ACTIVE' | 'INACTIVE'
  brands?: string[]  // bp_brands JOIN 결과
}

/** 솔토 법인 */
export interface SoltoEntity {
  entity_id: string
  legal_name: string
  entity_type: 'CORPORATION' | 'PERSONAL' | 'VN_DTP'
  functional_currency: string
  tax_id: string | null
  bank_account: string | null
  routing_rule: string | null
}
