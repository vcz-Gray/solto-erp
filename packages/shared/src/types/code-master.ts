/**
 * 코드 마스터 타입 (D04a)
 */

/** code_master DB 행 */
export interface CodeMasterItem {
  category: string
  code: string
  label: string
  label_en: string | null
  sort_order: number
  is_active: boolean
  description: string | null
  extra: Record<string, unknown> | null
}

/** 코드 마스터 카테고리 목록 */
export const CODE_CATEGORIES = [
  'BRAND',
  'MATERIAL_TYPE',
  'BP_TYPE',
  'BP_LEVEL',
  'PAYMENT_TERMS',
  'MATERIAL_CODE_SYSTEM',
  'ALIAS_TYPE',
  'DIVISION',
  'ORDER_TYPE',
  'PRICE_LIST_TYPE',
  'INCOTERM',
  'SHIPMENT_TYPE',
  'INVOICE_TYPE',
  'DEBIT_NOTE_TYPE',
  'NC_CODE',
  'TEST_CATEGORY',
  'TEST_LAB',
  'INSPECTOR_TYPE',
] as const

export type CodeCategory = (typeof CODE_CATEGORIES)[number]
