/**
 * weekly_config + aggregations 네임스페이스 i18n 시드.
 * 위클리 컬럼 설정 모달 + 합계 행 라벨.
 */
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

for (const l of readFileSync('.env', 'utf8').split('\n')) {
  const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, '')
}

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const ENTRIES = [
  // weekly_config — 컬럼 설정 모달
  ['weekly_config', 'column_settings', '컬럼 설정', 'Column settings'],
  ['weekly_config', 'pin_drag_help', '컬럼별로 📌 핀을 눌러 좌측 고정 여부를 설정하세요. 순서는 드래그로 변경 가능합니다.', 'Click 📌 to pin columns to the left. Drag rows to reorder.'],
  ['weekly_config', 'section_visibility', '컬럼 가시성', 'Column visibility'],
  ['weekly_config', 'section_order_pin', '컬럼 순서 + 좌측 고정', 'Column order + pin'],
  ['weekly_config', 'pin_order_help', '핀이 활성화된 컬럼은 항상 최좌측에 모입니다. 핀 컬럼 간의 순서는 핀 토글 순서를 따릅니다.', 'Pinned columns are always grouped on the left.'],
  ['weekly_config', 'check_visible_first', '표시 컬럼을 먼저 체크하세요.', 'Check visible columns first.'],
  ['weekly_config', 'section_custom', '커스텀 필드', 'Custom fields'],
  ['weekly_config', 'custom_help', '위클리에 추가 컬럼을 만들어 행마다 값을 입력하세요.', 'Add extra columns and enter per-row values.'],
  ['weekly_config', 'custom_label_required', '라벨을 입력하세요.', 'Enter a label.'],
  ['weekly_config', 'custom_label_placeholder', '컬럼 이름 (예: 우선순위)', 'Column name (e.g. Priority)'],
  ['weekly_config', 'remove_custom', '커스텀 컬럼 제거', 'Remove custom column'],
  ['weekly_config', 'section_save_preset', '현재 설정을 프리셋으로 저장', 'Save current settings as preset'],
  ['weekly_config', 'save_preset_help', '필터·가시성·순서·고정·커스텀 컬럼이 함께 저장됩니다.', 'Filters, visibility, order, pin, and custom columns are all saved.'],
  ['weekly_config', 'preset_name_placeholder', '프리셋 이름 (예: MK 출고 검토용)', 'Preset name (e.g. MK shipping review)'],
  ['weekly_config', 'preset_name_required', '프리셋 이름을 입력하세요.', 'Enter a preset name.'],
  ['weekly_config', 'preset_saved', '프리셋 저장됨', 'Preset saved'],
  ['weekly_config', 'preset_applied', '프리셋 "{name}" 적용됨', 'Applied preset "{name}"'],
  ['weekly_config', 'preset_dropdown', '프리셋 ▼', 'Presets ▼'],
  ['weekly_config', 'preset_system', '시스템 기본', 'System defaults'],
  ['weekly_config', 'preset_group', '팀 공유', 'Team shared'],
  ['weekly_config', 'preset_private', '내 프리셋', 'My presets'],
  ['weekly_config', 'scope_private', '개인용', 'Private'],
  ['weekly_config', 'scope_group', '팀 공유', 'Team shared'],
  ['weekly_config', 'add', '추가', 'Add'],
  ['weekly_config', 'save', '저장', 'Save'],
  ['weekly_config', 'cancel', '취소', 'Cancel'],
  ['weekly_config', 'apply', '적용', 'Apply'],
  ['weekly_config', 'group_identity', '식별', 'Identity'],
  ['weekly_config', 'group_qty', '수량', 'Quantity'],
  ['weekly_config', 'group_price', '가격', 'Price'],
  ['weekly_config', 'group_schedule', '일정', 'Schedule'],
  ['weekly_config', 'group_document', '문서', 'Document'],
  ['weekly_config', 'group_quality_custom', '품질·커스텀', 'Quality / Custom'],

  // aggregations — 합계 행
  ['aggregations', 'compute', '계산', 'Compute'],
  ['aggregations', 'group_common', '공통', 'Common'],
  ['aggregations', 'group_number', '숫자', 'Number'],
  ['aggregations', 'group_date', '날짜', 'Date'],
  ['aggregations', 'group_boolean', '불리언', 'Boolean'],
  ['aggregations', 'none', '없음', 'None'],
  ['aggregations', 'count_all', '전체 개수', 'Count all'],
  ['aggregations', 'count_values', '값 있는 개수', 'Count values'],
  ['aggregations', 'count_unique', '중복 제외 개수', 'Count unique'],
  ['aggregations', 'count_empty', '빈 셀 개수', 'Count empty'],
  ['aggregations', 'count_not_empty', '채워진 셀 개수', 'Count not empty'],
  ['aggregations', 'percent_empty', '빈 비율 %', 'Percent empty'],
  ['aggregations', 'percent_not_empty', '채워진 비율 %', 'Percent not empty'],
  ['aggregations', 'sum', '합계', 'Sum'],
  ['aggregations', 'average', '평균', 'Average'],
  ['aggregations', 'median', '중앙값', 'Median'],
  ['aggregations', 'min', '최소', 'Min'],
  ['aggregations', 'max', '최대', 'Max'],
  ['aggregations', 'range', '범위(최대-최소)', 'Range (max-min)'],
  ['aggregations', 'earliest', '최초 날짜', 'Earliest date'],
  ['aggregations', 'latest', '최근 날짜', 'Latest date'],
  ['aggregations', 'date_range_days', '날짜 범위(일)', 'Date range (days)'],
  ['aggregations', 'checked_count', '체크 개수', 'Checked count'],
  ['aggregations', 'unchecked_count', '미체크 개수', 'Unchecked count'],
  ['aggregations', 'percent_checked', '체크 비율 %', 'Percent checked'],
]

const rows = ENTRIES.map(([namespace, key, ko, en]) => ({
  term_key: `${namespace}.${key}`,
  namespace,
  ko,
  en,
}))

const { error } = await sb
  .from('i18n_terms')
  .upsert(rows, { onConflict: 'term_key' })
if (error) throw new Error('i18n upsert: ' + error.message)
console.log('[i18n seed] upserted', rows.length, 'terms')
