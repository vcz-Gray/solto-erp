-- ============================================================
-- 00049 — 통계행 i18n + 위클리 분할 confirm 메시지
-- ============================================================

INSERT INTO i18n_terms (term_key, namespace, ko, en) VALUES
  -- 통계 행 (집계 드롭다운)
  ('weekly.agg_select_title',     'weekly', '집계 방식 선택',  'Select aggregation'),
  ('weekly.agg_compute',          'weekly', '계산',            'Calc'),
  ('weekly.agg_group_common',     'weekly', '공통',            'Common'),
  ('weekly.agg_group_number',     'weekly', '숫자',            'Number'),
  ('weekly.agg_group_date',       'weekly', '날짜',            'Date'),
  ('weekly.agg_group_boolean',    'weekly', '불리언',          'Boolean'),
  ('weekly.agg_none',             'weekly', '없음',            'None'),
  ('weekly.agg_count_all',        'weekly', '전체 개수',       'Count all'),
  ('weekly.agg_count_values',     'weekly', '값 있는 개수',    'Count values'),
  ('weekly.agg_count_unique',     'weekly', '중복 제외 개수',  'Count unique'),
  ('weekly.agg_count_empty',      'weekly', '빈 셀 개수',      'Count empty'),
  ('weekly.agg_count_not_empty',  'weekly', '채워진 셀 개수',  'Count filled'),
  ('weekly.agg_percent_empty',    'weekly', '빈 비율 %',       'Empty %'),
  ('weekly.agg_percent_not_empty','weekly', '채워진 비율 %',   'Filled %'),
  ('weekly.agg_sum',              'weekly', '합계',            'Sum'),
  ('weekly.agg_average',          'weekly', '평균',            'Average'),
  ('weekly.agg_median',           'weekly', '중앙값',          'Median'),
  ('weekly.agg_min',              'weekly', '최소',            'Min'),
  ('weekly.agg_max',              'weekly', '최대',            'Max'),
  ('weekly.agg_range',            'weekly', '범위(최대-최소)', 'Range (max-min)'),
  ('weekly.agg_earliest',         'weekly', '최초 날짜',       'Earliest date'),
  ('weekly.agg_latest',           'weekly', '최근 날짜',       'Latest date'),
  ('weekly.agg_date_range_days',  'weekly', '날짜 범위(일)',   'Date range (days)'),
  ('weekly.agg_checked_count',    'weekly', '체크 개수',       'Checked count'),
  ('weekly.agg_unchecked_count',  'weekly', '미체크 개수',     'Unchecked count'),
  ('weekly.agg_percent_checked',  'weekly', '체크 비율 %',     'Checked %'),

  -- 분할 confirm (placeholder 보간)
  ('weekly.confirm_split_two', 'weekly',
   '{item} ({qty}m) 을(를) sub-line 2개로 분할합니다. 계속할까요?',
   'Split {item} ({qty}m) into 2 sub-lines. Continue?'),
  ('weekly.confirm_split_one', 'weekly',
   '{item} ({qty}m) 을(를) 복제하여 sub-line 추가합니다. 계속할까요?',
   'Duplicate {item} ({qty}m) and add as sub-line. Continue?')
ON CONFLICT (term_key) DO NOTHING;
