-- 위클리 PO# 셀 클릭 → PO 상세 라우팅 관련 i18n
-- (원래 00051 으로 작성됐으나 origin/main 머지 시 번호 충돌 → 00058 로 재번호)
INSERT INTO i18n_terms (term_key, namespace, ko, en, vi, zh_cn) VALUES
  ('weekly.open_po_detail', 'weekly', 'PO 상세 열기', 'Open PO detail', 'Mở chi tiết PO', '打开 PO 详情'),
  ('weekly.po_not_found',   'weekly', 'PO {n} 을(를) 찾을 수 없습니다', 'PO {n} not found', 'Không tìm thấy PO {n}', '未找到 PO {n}')
ON CONFLICT (term_key) DO UPDATE SET
  ko = EXCLUDED.ko,
  en = EXCLUDED.en,
  vi = EXCLUDED.vi,
  zh_cn = EXCLUDED.zh_cn,
  updated_at = NOW();
