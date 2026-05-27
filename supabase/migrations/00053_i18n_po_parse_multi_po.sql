-- PO 파싱 상세 — 멀티 PO (한 파일에 여러 PO# 가 섞인 코치 RMS export 등) 관련 i18n
INSERT INTO i18n_terms (term_key, namespace, ko, en, vi, zh_cn) VALUES
  ('po_parse.missing_header_for_po',     'po_parse', 'PO {po}: 거래선/PO#/브랜드 누락',                    'PO {po}: SP / PO# / brand missing',                       'PO {po}: Thiếu SP / PO# / nhãn hiệu',                          'PO {po}:缺少SP/PO#/品牌'),
  ('po_parse.no_valid_lines_for_po',     'po_parse', 'PO {po}: 확정 가능한 라인 없음 (아이템/컬러/수량/마스터 단가 모두 필요)', 'PO {po}: no valid lines (item / color / qty / master price all required)', 'PO {po}: Không có dòng hợp lệ (cần đủ mục/màu/số lượng/giá chính)', 'PO {po}:无有效行(需完整 物料/颜色/数量/主单价)'),
  ('po_parse.no_active_po',              'po_parse', '활성 PO 가 선택되지 않음',                            'No active PO selected',                                   'Chưa chọn PO đang xử lý',                                      '未选择活动PO'),
  ('po_parse.confirmed_one',             'po_parse', 'PO {po}: {n}건 위클리 반영',                          'PO {po}: {n} orders → Weekly',                            'PO {po}: {n} đơn → Weekly',                                    'PO {po}:{n}单 → Weekly'),
  ('po_parse.confirmed_many',            'po_parse', '{posCount}개 PO, {n}건 위클리 반영',                  '{posCount} POs, {n} orders → Weekly',                     '{posCount} PO, {n} đơn → Weekly',                              '{posCount}个PO,{n}单 → Weekly'),
  ('po_parse.partial_fail',              'po_parse', '{n}개 PO 실패',                                       '{n} POs failed',                                          'Thất bại {n} PO',                                              '{n}个PO失败'),
  ('po_parse.confirm_all',               'po_parse', '전체 확정 ({n})',                                     'Confirm All ({n})',                                       'Xác nhận tất cả ({n})',                                        '全部确认 ({n})'),
  ('po_parse.confirm_all_tooltip',       'po_parse', '이 파일에 있는 모든 PO 그룹을 일괄 확정',              'Confirm every PO group in this file',                      'Xác nhận tất cả nhóm PO trong tệp này',                        '确认本文件中所有PO组'),
  ('po_parse.confirm_this_po',           'po_parse', '현재 PO 확정',                                        'Confirm this PO',                                         'Xác nhận PO này',                                              '确认当前PO'),
  ('po_parse.multi_po_label',            'po_parse', '파일 내 {n}개 PO',                                    '{n} POs in file',                                         '{n} PO trong tệp',                                             '文件内{n}个PO')
ON CONFLICT (term_key) DO UPDATE SET
  ko = EXCLUDED.ko,
  en = EXCLUDED.en,
  vi = EXCLUDED.vi,
  zh_cn = EXCLUDED.zh_cn,
  updated_at = NOW();
