/**
 * 컬럼 집계 (Notion DB 스타일)
 *
 * 공통(타입 무관):
 *   - count_all : 전체 행 개수
 *   - count_values : 값이 있는(non-null/non-empty) 행 개수
 *   - count_unique : 중복 제외 값 개수
 *   - count_empty : 빈 셀 개수
 *   - count_not_empty : 빈 셀이 아닌 개수
 *   - percent_empty : 빈 비율 %
 *   - percent_not_empty : 채워진 비율 %
 *
 * 숫자:
 *   - sum / average / median / min / max / range
 *
 * 날짜 (string ISO 추정):
 *   - earliest / latest / date_range_days
 *
 * Boolean/Checkbox:
 *   - checked_count / unchecked_count / percent_checked
 */

export type AggregationType =
  | 'none'
  // 공통
  | 'count_all'
  | 'count_values'
  | 'count_unique'
  | 'count_empty'
  | 'count_not_empty'
  | 'percent_empty'
  | 'percent_not_empty'
  // 숫자
  | 'sum'
  | 'average'
  | 'median'
  | 'min'
  | 'max'
  | 'range'
  // 날짜
  | 'earliest'
  | 'latest'
  | 'date_range_days'
  // 불리언
  | 'checked_count'
  | 'unchecked_count'
  | 'percent_checked'

export interface AggregationOption {
  type: AggregationType
  /** i18n key (data_table.agg_<type>) */
  labelKey: string
  /** 영문 fallback */
  label: string
  group: 'common' | 'number' | 'date' | 'boolean'
}

export const AGGREGATION_OPTIONS: AggregationOption[] = [
  { type: 'none',              labelKey: 'agg_none',              label: '없음',           group: 'common' },
  { type: 'count_all',         labelKey: 'agg_count_all',         label: '전체 개수',      group: 'common' },
  { type: 'count_values',      labelKey: 'agg_count_values',      label: '값 있는 개수',   group: 'common' },
  { type: 'count_unique',      labelKey: 'agg_count_unique',      label: '중복 제외 개수', group: 'common' },
  { type: 'count_empty',       labelKey: 'agg_count_empty',       label: '빈 셀 개수',     group: 'common' },
  { type: 'count_not_empty',   labelKey: 'agg_count_not_empty',   label: '채워진 셀 개수', group: 'common' },
  { type: 'percent_empty',     labelKey: 'agg_percent_empty',     label: '빈 비율 %',      group: 'common' },
  { type: 'percent_not_empty', labelKey: 'agg_percent_not_empty', label: '채워진 비율 %',  group: 'common' },
  { type: 'sum',               labelKey: 'agg_sum',               label: '합계',           group: 'number' },
  { type: 'average',           labelKey: 'agg_average',           label: '평균',           group: 'number' },
  { type: 'median',            labelKey: 'agg_median',            label: '중앙값',         group: 'number' },
  { type: 'min',               labelKey: 'agg_min',               label: '최소',           group: 'number' },
  { type: 'max',               labelKey: 'agg_max',               label: '최대',           group: 'number' },
  { type: 'range',             labelKey: 'agg_range',             label: '범위(최대-최소)', group: 'number' },
  { type: 'earliest',          labelKey: 'agg_earliest',          label: '최초 날짜',      group: 'date' },
  { type: 'latest',            labelKey: 'agg_latest',            label: '최근 날짜',      group: 'date' },
  { type: 'date_range_days',   labelKey: 'agg_date_range_days',   label: '날짜 범위(일)',  group: 'date' },
  { type: 'checked_count',     labelKey: 'agg_checked_count',     label: '체크 개수',      group: 'boolean' },
  { type: 'unchecked_count',   labelKey: 'agg_unchecked_count',   label: '미체크 개수',    group: 'boolean' },
  { type: 'percent_checked',   labelKey: 'agg_percent_checked',   label: '체크 비율 %',    group: 'boolean' },
]

function isEmpty(v: unknown): boolean {
  return v == null || v === '' || (typeof v === 'string' && v.trim() === '')
}

function toNumber(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v === 'string') {
    const n = Number(v.replace(/[,$\s]/g, ''))
    return Number.isFinite(n) ? n : null
  }
  return null
}

function toDate(v: unknown): Date | null {
  if (v == null || v === '') return null
  if (v instanceof Date) return Number.isFinite(v.valueOf()) ? v : null
  const d = new Date(v as string)
  return Number.isFinite(d.valueOf()) ? d : null
}

export function computeAggregation(
  rows: unknown[],
  accessor: (row: unknown) => unknown,
  type: AggregationType,
): { value: string; raw: number | null } {
  if (type === 'none' || rows.length === 0) return { value: '', raw: null }
  const values = rows.map(accessor)
  const nonEmpty = values.filter((v) => !isEmpty(v))
  const total = rows.length

  switch (type) {
    case 'count_all':
      return { value: total.toLocaleString(), raw: total }
    case 'count_values':
      return { value: nonEmpty.length.toLocaleString(), raw: nonEmpty.length }
    case 'count_unique': {
      const set = new Set(nonEmpty.map((v) => String(v)))
      return { value: set.size.toLocaleString(), raw: set.size }
    }
    case 'count_empty': {
      const n = total - nonEmpty.length
      return { value: n.toLocaleString(), raw: n }
    }
    case 'count_not_empty':
      return { value: nonEmpty.length.toLocaleString(), raw: nonEmpty.length }
    case 'percent_empty': {
      const p = total === 0 ? 0 : ((total - nonEmpty.length) / total) * 100
      return { value: `${p.toFixed(1)}%`, raw: p }
    }
    case 'percent_not_empty': {
      const p = total === 0 ? 0 : (nonEmpty.length / total) * 100
      return { value: `${p.toFixed(1)}%`, raw: p }
    }
    case 'sum': {
      const nums = nonEmpty.map(toNumber).filter((n): n is number => n != null)
      const s = nums.reduce((a, b) => a + b, 0)
      return { value: formatNumber(s), raw: s }
    }
    case 'average': {
      const nums = nonEmpty.map(toNumber).filter((n): n is number => n != null)
      if (!nums.length) return { value: '-', raw: null }
      const a = nums.reduce((x, y) => x + y, 0) / nums.length
      return { value: formatNumber(a), raw: a }
    }
    case 'median': {
      const nums = nonEmpty.map(toNumber).filter((n): n is number => n != null).sort((a, b) => a - b)
      if (!nums.length) return { value: '-', raw: null }
      const mid = Math.floor(nums.length / 2)
      const m = nums.length % 2 === 0 ? (nums[mid - 1]! + nums[mid]!) / 2 : nums[mid]!
      return { value: formatNumber(m), raw: m }
    }
    case 'min': {
      const nums = nonEmpty.map(toNumber).filter((n): n is number => n != null)
      if (!nums.length) return { value: '-', raw: null }
      const m = Math.min(...nums)
      return { value: formatNumber(m), raw: m }
    }
    case 'max': {
      const nums = nonEmpty.map(toNumber).filter((n): n is number => n != null)
      if (!nums.length) return { value: '-', raw: null }
      const m = Math.max(...nums)
      return { value: formatNumber(m), raw: m }
    }
    case 'range': {
      const nums = nonEmpty.map(toNumber).filter((n): n is number => n != null)
      if (!nums.length) return { value: '-', raw: null }
      const r = Math.max(...nums) - Math.min(...nums)
      return { value: formatNumber(r), raw: r }
    }
    case 'earliest': {
      const dates = nonEmpty.map(toDate).filter((d): d is Date => d != null)
      if (!dates.length) return { value: '-', raw: null }
      const e = new Date(Math.min(...dates.map((d) => d.valueOf())))
      return { value: e.toISOString().slice(0, 10), raw: e.valueOf() }
    }
    case 'latest': {
      const dates = nonEmpty.map(toDate).filter((d): d is Date => d != null)
      if (!dates.length) return { value: '-', raw: null }
      const e = new Date(Math.max(...dates.map((d) => d.valueOf())))
      return { value: e.toISOString().slice(0, 10), raw: e.valueOf() }
    }
    case 'date_range_days': {
      const dates = nonEmpty.map(toDate).filter((d): d is Date => d != null)
      if (dates.length < 2) return { value: '-', raw: null }
      const ms = Math.max(...dates.map((d) => d.valueOf())) - Math.min(...dates.map((d) => d.valueOf()))
      const days = Math.round(ms / 86400000)
      return { value: `${days}일`, raw: days }
    }
    case 'checked_count': {
      const n = nonEmpty.filter((v) => v === true || v === 'true' || v === 1).length
      return { value: n.toLocaleString(), raw: n }
    }
    case 'unchecked_count': {
      const n = nonEmpty.filter((v) => v === false || v === 'false' || v === 0).length
      return { value: n.toLocaleString(), raw: n }
    }
    case 'percent_checked': {
      const checked = nonEmpty.filter((v) => v === true || v === 'true' || v === 1).length
      const p = total === 0 ? 0 : (checked / total) * 100
      return { value: `${p.toFixed(1)}%`, raw: p }
    }
  }
}

function formatNumber(n: number): string {
  if (Number.isInteger(n)) return n.toLocaleString()
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
