-- ============================================================
-- Migration 00001: code_master (통합 룩업 테이블)
-- D04a 기반: 18개 카테고리를 1개 테이블로 통합
-- ============================================================

CREATE TABLE IF NOT EXISTS code_master (
  category    VARCHAR(30)   NOT NULL,
  code        VARCHAR(30)   NOT NULL,
  label       VARCHAR(100)  NOT NULL,
  label_en    VARCHAR(100),
  sort_order  INT           DEFAULT 0,
  is_active   BOOLEAN       DEFAULT TRUE,
  description VARCHAR(500),
  extra       JSONB,
  created_at  TIMESTAMPTZ   DEFAULT NOW(),
  updated_at  TIMESTAMPTZ   DEFAULT NOW(),

  PRIMARY KEY (category, code)
);

CREATE INDEX idx_code_master_category ON code_master(category);
CREATE INDEX idx_code_master_active ON code_master(category, is_active);

-- updated_at 자동 갱신 트리거
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_code_master_updated
  BEFORE UPDATE ON code_master
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- 초기 데이터: 18개 카테고리
-- ============================================================

-- ① BRAND (브랜드)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('BRAND', 'COACH',    'Coach',         'Coach',         1),
  ('BRAND', 'MK',       'Michael Kors',  'Michael Kors',  2),
  ('BRAND', 'KS',       'Kate Spade',    'Kate Spade',    3),
  ('BRAND', 'DOMESTIC', '국내 거래',      'Domestic',      4);

-- ② MATERIAL_TYPE (소재 타입)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('MATERIAL_TYPE', 'PVC', 'PVC', 'PVC', 1),
  ('MATERIAL_TYPE', 'PU',  'PU',  'PU',  2),
  ('MATERIAL_TYPE', 'GP4', 'GP4', 'GP4', 3);

-- ③ BP_TYPE (거래처 유형)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('BP_TYPE', 'CUSTOMER',  '고객',    'Customer',  1),
  ('BP_TYPE', 'SUPPLIER',  '공급자',   'Supplier',  2),
  ('BP_TYPE', 'FACTORY',   '공장',    'Factory',   3),
  ('BP_TYPE', 'FORWARDER', '포워더',   'Forwarder', 4),
  ('BP_TYPE', 'INTERNAL',  '내부',    'Internal',  5);

-- ④ BP_LEVEL (거래처 계층)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('BP_LEVEL', 'GROUP',   '그룹',  'Group',   1),
  ('BP_LEVEL', 'ENTITY',  '법인',  'Entity',  2),
  ('BP_LEVEL', 'FACTORY', '공장',  'Factory', 3);

-- ⑤ PAYMENT_TERMS (결제 조건)
INSERT INTO code_master (category, code, label, label_en, sort_order, extra) VALUES
  ('PAYMENT_TERMS', 'TT_30',     'T/T 30일',  'T/T 30 days',  1, '{"days": 30}'),
  ('PAYMENT_TERMS', 'TT_60',     'T/T 60일',  'T/T 60 days',  2, '{"days": 60}'),
  ('PAYMENT_TERMS', 'TT_90',     'T/T 90일',  'T/T 90 days',  3, '{"days": 90}'),
  ('PAYMENT_TERMS', 'TT_BEFORE', '선불',       'Prepaid',      4, '{"days": 0}'),
  ('PAYMENT_TERMS', 'CUSTOM',    '기타',       'Custom',       5, NULL);

-- ⑥ MATERIAL_CODE_SYSTEM (SP Material Code 체계)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('MATERIAL_CODE_SYSTEM', 'TPMK',   'TPMK (SUPERL)',    'TPMK',   1),
  ('MATERIAL_CODE_SYSTEM', 'LFAB',   'LFAB (KH)',        'LFAB',   2),
  ('MATERIAL_CODE_SYSTEM', 'S02_TE', 'S-02+TE (D''LUXE)','S02_TE', 3),
  ('MATERIAL_CODE_SYSTEM', 'FABMKS', 'FABMKS (풍국)',     'FABMKS', 4),
  ('MATERIAL_CODE_SYSTEM', 'NONE',   '없음',              'None',   5);

-- ⑦ ALIAS_TYPE (아이템 Alias 유형)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('ALIAS_TYPE', 'CM_NUMBER',   'Coach CM#',        'CM Number',       1),
  ('ALIAS_TYPE', 'TPMK',        'TPMK (SUPERL)',    'TPMK',            2),
  ('ALIAS_TYPE', 'LFAB',        'LFAB (KH)',        'LFAB',            3),
  ('ALIAS_TYPE', 'S02_TE',      'S-02+TE (D''LUXE)','S02_TE',         4),
  ('ALIAS_TYPE', 'FABMKS',      'FABMKS (풍국)',     'FABMKS',          5),
  ('ALIAS_TYPE', 'BOM',         'BOM 코드',          'BOM Code',        6),
  ('ALIAS_TYPE', 'ARTICLE_NO',  '솔토 아티클#',      'Solto Article#',  7),
  ('ALIAS_TYPE', 'MK_WEEKLY',   'MK 위클리명',       'MK Weekly Name',  8),
  ('ALIAS_TYPE', 'MK_ARTICLE',  'MK Article',       'MK Article',      9),
  ('ALIAS_TYPE', 'PO_DESC',     'PO Description',   'PO Description', 10);

-- ⑧ DIVISION (사업부)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('DIVISION', 'OUTLET',    '아울렛',    'Outlet',    1),
  ('DIVISION', 'MAINLINE',  '메인라인',  'Mainline',  2),
  ('DIVISION', 'CUTUP',     '컷업',      'Cut-up',    3),
  ('DIVISION', 'OFF_PRICE', '오프프라이스','Off Price', 4);

-- ⑨ ORDER_TYPE (오더 타입)
INSERT INTO code_master (category, code, label, label_en, sort_order, description) VALUES
  ('ORDER_TYPE', 'BLANKET', '블랭킷',    'Blanket',  1, '바이어 예약 수량 (미확정)'),
  ('ORDER_TYPE', 'MTO',     '확정오더',   'MTO',      2, 'Made To Order (확정)'),
  ('ORDER_TYPE', 'PROJECT', '프로젝트',   'Project',  3, '프로젝트성 특별 오더');

-- ⑩ PRICE_LIST_TYPE (가격표 유형)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('PRICE_LIST_TYPE', 'SELLING',  '판매가',       'Selling',  1),
  ('PRICE_LIST_TYPE', 'BUYING',   '매입가',       'Buying',   2),
  ('PRICE_LIST_TYPE', 'FACTORY',  '공장가',       'Factory',  3),
  ('PRICE_LIST_TYPE', 'FOB',      'FOB',          'FOB',      4),
  ('PRICE_LIST_TYPE', 'CNF_SEA',  'CNF (해상)',   'CNF Sea',  5),
  ('PRICE_LIST_TYPE', 'CNF_AIR',  'CNF (항공)',   'CNF Air',  6),
  ('PRICE_LIST_TYPE', 'EXW',      'EXW',          'EXW',      7),
  ('PRICE_LIST_TYPE', 'TRANSFER', '이전가',       'Transfer', 8),
  ('PRICE_LIST_TYPE', 'FDS',      'FDS',          'FDS',      9);

-- ⑪ INCOTERM (무역 조건)
INSERT INTO code_master (category, code, label, label_en, sort_order, extra) VALUES
  ('INCOTERM', 'FOB',     'FOB',     'FOB',     1, '{"description": "Free On Board — 출발항까지 솔토 책임"}'),
  ('INCOTERM', 'CNF_SEA', 'CNF 해상', 'CNF Sea', 2, '{"description": "Cost and Freight (해상) — 도착항까지 운임 포함"}'),
  ('INCOTERM', 'CNF_AIR', 'CNF 항공', 'CNF Air', 3, '{"description": "Cost and Freight (항공)"}'),
  ('INCOTERM', 'EXW',     'EXW',     'EXW',     4, '{"description": "Ex Works — 공장 인도"}'),
  ('INCOTERM', 'DDP',     'DDP',     'DDP',     5, '{"description": "Delivered Duty Paid"}'),
  ('INCOTERM', 'CIF',     'CIF',     'CIF',     6, '{"description": "Cost, Insurance and Freight"}'),
  ('INCOTERM', 'DAP',     'DAP',     'DAP',     7, '{"description": "Delivered at Place"}');

-- ⑫ SHIPMENT_TYPE (출하 유형)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('SHIPMENT_TYPE', 'KR_EXPORT',        '한국 해외 출고', 'KR Export',        1),
  ('SHIPMENT_TYPE', 'VN_EXPORT',        '베트남 출고',    'VN Export',        2),
  ('SHIPMENT_TYPE', 'KR_DOMESTIC',      '국내 출고',      'KR Domestic',      3),
  ('SHIPMENT_TYPE', 'VN_SAMPLE',        'VN 샘플',       'VN Sample',        4),
  ('SHIPMENT_TYPE', 'FILM',             '전사지',         'Film',             5),
  ('SHIPMENT_TYPE', 'CPS_COMPENSATION', '보상 출고',      'CPS Compensation', 6);

-- ⑬ INVOICE_TYPE (인보이스 유형)
INSERT INTO code_master (category, code, label, label_en, sort_order, extra) VALUES
  ('INVOICE_TYPE', 'K',    'KR 해외',      'KR Export',          1, '{"prefix": "K"}'),
  ('INVOICE_TYPE', 'V',    'VN 출고',       'VN Export',          2, '{"prefix": "V"}'),
  ('INVOICE_TYPE', 'G',    '국내 거래명세표','Domestic Statement', 3, '{"prefix": "G"}'),
  ('INVOICE_TYPE', 'ZERO', '전사지',        'Film Transfer',      4, '{"prefix": "0"}');

-- ⑭ DEBIT_NOTE_TYPE (내부 비용 유형)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('DEBIT_NOTE_TYPE', 'DTP_SAMPLE', 'DTP 샘플 비용', 'DTP Sample',  1),
  ('DEBIT_NOTE_TYPE', 'DTP_BULK',   'DTP 벌크 비용', 'DTP Bulk',    2),
  ('DEBIT_NOTE_TYPE', 'DESIGN',     '디자인 비용',   'Design',      3),
  ('DEBIT_NOTE_TYPE', 'RECOLOR',    '리컬러 비용',   'Recolor',     4);

-- ⑮ NC_CODE (부적합 코드)
INSERT INTO code_master (category, code, label, label_en, sort_order, extra) VALUES
  ('NC_CODE', 'ARTICLE', '아이템 오류', 'Article Error', 1, '{"description": "아이템 종류 잘못 납품"}'),
  ('NC_CODE', 'COLOR',   '컬러 오류',   'Color Error',   2, '{"description": "컬러 불일치"}'),
  ('NC_CODE', 'DEFECT',  '결함',        'Defect',        3, '{"description": "원단 결함 (찢김/오염 등)"}'),
  ('NC_CODE', 'OTHER',   '기타',        'Other',         4, NULL);

-- ⑯ TEST_CATEGORY (테스트 카테고리)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('TEST_CATEGORY', 'PHYSICAL', '물리 테스트', 'Physical', 1),
  ('TEST_CATEGORY', 'CHEMICAL', '화학 테스트', 'Chemical', 2),
  ('TEST_CATEGORY', 'FW',       '풋웨어',     'Footwear', 3),
  ('TEST_CATEGORY', 'RSL',      'RSL',        'RSL',      4);

-- ⑰ TEST_LAB (테스트 기관)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('TEST_LAB', 'SGS',        'SGS (외부 인증)',  'SGS',        1),
  ('TEST_LAB', 'FULIN',      'FULIN 자체 시험소','FULIN Lab',  2),
  ('TEST_LAB', 'KR_FACTORY', '한국 공장',        'KR Factory', 3);

-- ⑱ INSPECTOR_TYPE (검사 유형)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('INSPECTOR_TYPE', 'FULIN_DAILY',   'FULIN 일일 검사',  'FULIN Daily',   1),
  ('INSPECTOR_TYPE', 'FOUR_POINT_KR', '4Point 검사 (KR)', '4-Point KR',    2),
  ('INSPECTOR_TYPE', 'SGS_AUDIT',     'SGS 감사',         'SGS Audit',     3);

-- ============================================================
-- RLS Policy
-- ============================================================

ALTER TABLE code_master ENABLE ROW LEVEL SECURITY;

-- 모든 인증된 사용자: 읽기 가능
CREATE POLICY "code_master_select" ON code_master
  FOR SELECT TO authenticated
  USING (true);

-- 쓰기: 인증된 사용자 (admin 제한은 user_profiles 생성 후 별도 migration에서 강화)
CREATE POLICY "code_master_insert" ON code_master
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "code_master_update" ON code_master
  FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL);
