-- "파싱"/"parse" → "AI 분석"/"AI analysis" 일괄 정정
-- (원래 00052 로 작성됐으나 origin/main 머지 시 번호 충돌 → 00059 로 재번호)
-- 사용자 요구: PO 영역에서 "파싱" 용어 폐기. UI 노출 문구를 "AI 분석" 으로 통일.

INSERT INTO i18n_terms (term_key, namespace, ko, en, vi, zh_cn) VALUES
  ('po.open_parse',                'po',       'AI 분석 화면 열기',  'Open AI analysis',          'Mở phân tích AI',             '打开 AI 分析'),
  ('po.retry_parse',               'po',       'AI 재분석',           'Re-analyze',                'Phân tích lại',               '重新分析'),
  ('po.status_parsing',            'po',       'AI 분석 중',          'AI analyzing',              'AI đang phân tích',           'AI 分析中'),
  ('po.status_parsed',             'po',       '확인 필요',           'Needs confirm',             'Cần xác nhận',                '需确认'),
  ('po.auto_parse',                'po',       'AI 자동 분석',        'Auto AI analysis',          'AI tự động phân tích',        'AI 自动分析'),
  ('po.upload_done',               'po',       '{n}개 업로드 — AI 분석 시작', 'Uploaded {n} file(s). AI analysis started.', 'Đã tải lên {n} tệp. Bắt đầu phân tích AI.', '已上传 {n} 个文件,AI 分析已开始。'),
  ('po.upload_done_manual_parse',  'po',       '{n}개 업로드 — AI 분석 보류', 'Uploaded {n} file(s). AI analysis paused.',  'Đã tải lên {n} tệp. Tạm dừng phân tích AI.', '已上传 {n} 个文件,AI 分析已暂停。'),
  ('po_parse.parsing',             'po_parse', 'AI 분석 중...',       'AI analyzing...',           'AI đang phân tích...',        'AI 分析中...'),
  ('po_parse.reparse',             'po_parse', 'AI 재분석',           'Re-analyze',                'Phân tích lại',               '重新分析'),
  ('po_parse.parsing_lines',       'po_parse', '라인 분석 중',        'Analyzing lines',           'Đang phân tích dòng',         '正在分析行项目')
ON CONFLICT (term_key) DO UPDATE SET
  ko = EXCLUDED.ko,
  en = EXCLUDED.en,
  vi = EXCLUDED.vi,
  zh_cn = EXCLUDED.zh_cn,
  updated_at = NOW();
